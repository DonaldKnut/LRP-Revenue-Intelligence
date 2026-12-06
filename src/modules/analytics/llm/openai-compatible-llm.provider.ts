import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MetricId } from '../catalog/metric-catalog';
import { IntentMapping, LlmPort } from './llm.port';
import {
  isPayeProfileQuestion,
  normalizeAnalyticsQuestion,
} from './question-normalize';
import { StubLlmProvider } from './stub-llm.provider';

const ALLOWED_METRICS = new Set<string>([
  'total_revenue',
  'revenue_by_lga',
  'revenue_by_ward',
  'revenue_by_street',
  'collection_count',
  'avg_payment',
]);

const LLM_TIMEOUT_MS = 20_000;

/**
 * LLM intent mapper.
 * - provider=gemini → native Gemini generateContent API
 * - provider=openai|azure|private → OpenAI Chat Completions–compatible HTTP
 */
@Injectable()
export class OpenAiCompatibleLlmProvider implements LlmPort, OnModuleInit {
  private readonly logger = new Logger(OpenAiCompatibleLlmProvider.name);

  constructor(
    private readonly config: ConfigService,
    private readonly fallback: StubLlmProvider,
  ) {}

  onModuleInit() {
    const provider = (
      this.config.get<string>('llm.provider') ?? 'stub'
    ).toLowerCase();
    const hasKey = Boolean(this.config.get<string>('llm.apiKey'));
    const model = this.config.get<string>('llm.model') ?? '';
    this.logger.log(
      `LLM ready · provider=${provider} · model=${model || 'n/a'} · key=${hasKey ? 'set' : 'missing'} · mode=${provider === 'gemini' ? 'native-gemini' : 'openai-compat'}`,
    );
  }

  async mapQuestionToIntent(
    question: string,
    catalogSummary: string,
  ): Promise<IntentMapping> {
    const { normalized, notes } = normalizeAnalyticsQuestion(question);

    if (isPayeProfileQuestion(normalized)) {
      return this.fallback.mapQuestionToIntent(normalized, catalogSummary);
    }

    const provider = (
      this.config.get<string>('llm.provider') ?? 'stub'
    ).toLowerCase();
    const apiKey = this.config.get<string>('llm.apiKey') ?? '';
    const model =
      this.config.get<string>('llm.model') ?? 'gemini-3.1-flash-lite';

    if (!apiKey) {
      this.logger.warn('LLM_API_KEY missing — falling back to stub interpreter');
      return this.withNotes(
        await this.fallback.mapQuestionToIntent(normalized, catalogSummary),
        notes,
      );
    }

    try {
      const system = this.buildSystemPrompt(catalogSummary);
      const content =
        provider === 'gemini'
          ? await this.callGeminiNative(apiKey, model, system, normalized)
          : await this.callOpenAiCompat(apiKey, model, system, normalized);

      if (!content) {
        return this.withNotes(
          await this.fallback.mapQuestionToIntent(normalized, catalogSummary),
          notes,
        );
      }

      return this.parseCompletion(
        content,
        notes,
        normalized,
        catalogSummary,
      );
    } catch (err) {
      this.logger.warn(
        `LLM call failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return this.withNotes(
        await this.fallback.mapQuestionToIntent(normalized, catalogSummary),
        notes,
      );
    }
  }

  private buildSystemPrompt(catalogSummary: string): string {
    return [
      'You are the Lagos Revenue Intelligence assistant for the Lagos Revenue Portal (LRP).',
      'Map user messages to a strict JSON intent. Return ONLY JSON with keys:',
      'status (mapped|clarification|unsupported), metricId, dimensions, filters, clarificationQuestion, unsupportedReason, explanation.',
      'filters may include startDate and endDate as YYYY-MM-DD.',
      'Allowed metricIds only: total_revenue, revenue_by_lga, revenue_by_ward, revenue_by_street, collection_count, avg_payment.',
      'Allowed dimensions: lga, ward, street, period_month, agency.',
      'Tone: warm, polite, friendly, empathetic, and natural. Vary your wording — do not repeat the same canned sentence every time.',
        'Greetings / “what’s next” / small talk → status clarification with a short welcome, what you can do (approved revenue metrics, geography, general tax guidance via LIRS eTax), and invite a next step.',
        'Tax how-to / tax rates / where to pay / LIRS → status clarification: guide them empathetically to official LIRS eTax at https://etax.lirs.net/; never invent amounts, rates, or TINs; offer to run an approved metric if useful.',
        'Whenever you mention LIRS eTax, include the full URL https://etax.lirs.net/ in clarificationQuestion or explanation.',
        'Personal records, profile IDs, TINs, individual lookups, “my account/my records”, or anything record-driven → status clarification telling them warmly to sign in or create an account; never invent personal data.',
        'PAYE / payee id → clarification: sign in to create an LRP PAYE Profile ID (platform reference only, not an official tax ID).',
        'When status is mapped, write a brief friendly explanation of what you are measuring.',
        'Never invent SQL. Never invent metrics outside the allowlist. Never invent official tax IDs, tax rates, or personal records.',
      'Catalog:',
      catalogSummary,
    ].join('\n');
  }

  private async callGeminiNative(
    apiKey: string,
    model: string,
    system: string,
    userText: string,
  ): Promise<string | null> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const res = await this.fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: userText }] }],
          generationConfig: {
            temperature: 0.55,
            responseMimeType: 'application/json',
          },
        }),
      },
      LLM_TIMEOUT_MS,
    );

    if (!res.ok) {
      const errText = await res.text();
      this.logger.warn(`Gemini HTTP ${res.status}: ${errText.slice(0, 300)}`);
      return null;
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  }

  private async callOpenAiCompat(
    apiKey: string,
    model: string,
    system: string,
    userText: string,
  ): Promise<string | null> {
    const baseUrl = (this.config.get<string>('llm.baseUrl') ?? '').replace(
      /\/$/,
      '',
    );
    if (!baseUrl) {
      this.logger.warn('LLM_BASE_URL missing for openai-compat provider');
      return null;
    }

    const body: Record<string, unknown> = {
      model,
      temperature: 0.55,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userText },
      ],
    };

    let res = await this.fetchWithTimeout(
      `${baseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
      LLM_TIMEOUT_MS,
    );

    if (!res.ok && res.status === 400) {
      delete body.response_format;
      res = await this.fetchWithTimeout(
        `${baseUrl}/chat/completions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        },
        LLM_TIMEOUT_MS,
      );
    }

    if (!res.ok) {
      const errText = await res.text();
      this.logger.warn(`LLM HTTP ${res.status}: ${errText.slice(0, 300)}`);
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? null;
  }

  private async fetchWithTimeout(
    url: string,
    init: RequestInit,
    timeoutMs: number,
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private async parseCompletion(
    contentRaw: string,
    notes: string[],
    normalized: string,
    catalogSummary: string,
  ): Promise<IntentMapping> {
    let content = contentRaw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: {
      status?: string;
      metricId?: string;
      dimensions?: string[];
      filters?: { startDate?: string; endDate?: string };
      clarificationQuestion?: string;
      unsupportedReason?: string;
      explanation?: string;
    };
    try {
      parsed = JSON.parse(content) as typeof parsed;
    } catch {
      this.logger.warn('LLM returned non-JSON — falling back to stub');
      return this.withNotes(
        await this.fallback.mapQuestionToIntent(normalized, catalogSummary),
        notes,
      );
    }

    const status =
      parsed.status === 'mapped' ||
      parsed.status === 'clarification' ||
      parsed.status === 'unsupported'
        ? parsed.status
        : 'clarification';

    if (
      status === 'mapped' &&
      (!parsed.metricId || !ALLOWED_METRICS.has(parsed.metricId))
    ) {
      return this.withNotes(
        await this.fallback.mapQuestionToIntent(normalized, catalogSummary),
        notes,
      );
    }

    const explanationParts = [
      ...notes,
      parsed.explanation?.trim() ||
        'Happy to help — I’ve matched your question to an approved analytics intent.',
    ];

    return {
      status,
      metricId: (parsed.metricId as MetricId | undefined) ?? undefined,
      dimensions: (parsed.dimensions as IntentMapping['dimensions']) ?? [
        'period_month',
      ],
      filters: parsed.filters,
      clarificationQuestion: parsed.clarificationQuestion,
      unsupportedReason: parsed.unsupportedReason,
      explanation: explanationParts.join(' '),
    };
  }

  private withNotes(base: IntentMapping, notes: string[]): IntentMapping {
    if (!notes.length) return base;
    const joined = notes.join(' ');
    return {
      ...base,
      explanation: [joined, base.explanation].filter(Boolean).join(' '),
      clarificationQuestion: base.clarificationQuestion
        ? `${joined} ${base.clarificationQuestion}`
        : base.clarificationQuestion,
    };
  }
}
