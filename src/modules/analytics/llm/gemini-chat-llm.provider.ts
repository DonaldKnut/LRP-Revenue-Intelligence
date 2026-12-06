import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ChatCompletionRequest,
  ChatCompletionResult,
  ChatLlmPort,
} from './chat-llm.port';

/**
 * Completion provider for the tax/revenue assistant.
 *
 * - `LLM_PROVIDER=gemini`  → native Google Generative Language API.
 * - `openai | azure | private | openrouter` → OpenAI-compatible /chat/completions
 *   against `LLM_BASE_URL`.
 *
 * Both paths degrade gracefully: any failure throws, and the chat service falls
 * back to the curated knowledge base. No DB credentials ever reach the model.
 */
@Injectable()
export class GeminiChatLlmProvider implements ChatLlmPort {
  private readonly logger = new Logger(GeminiChatLlmProvider.name);

  constructor(private readonly config: ConfigService) {}

  get providerName(): string {
    return (this.config.get<string>('llm.provider') ?? 'gemini').toLowerCase();
  }

  private get apiKey(): string | undefined {
    return this.config.get<string>('llm.apiKey') || undefined;
  }

  private get model(): string {
    return this.config.get<string>('llm.model') ?? 'gemini-2.0-flash';
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  /** Fetch with a hard timeout so a slow provider can never hang a chat request. */
  private async request(
    url: string,
    init: RequestInit,
    timeoutMs = 12000,
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async complete(
    request: ChatCompletionRequest,
  ): Promise<ChatCompletionResult> {
    const provider = this.providerName;
    if (provider === 'gemini') {
      return this.completeGemini(request);
    }
    return this.completeOpenAiCompatible(request);
  }

  private async completeGemini(
    request: ChatCompletionRequest,
  ): Promise<ChatCompletionResult> {
    const apiKey = this.apiKey;
    if (!apiKey) {
      throw new Error('LLM_API_KEY is not set');
    }

    const system = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');
    const contents = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: request.temperature ?? 0.3,
        maxOutputTokens: request.maxTokens ?? 1200,
        ...(request.json ? { responseMimeType: 'application/json' } : {}),
      },
    };
    if (system) {
      body.systemInstruction = { parts: [{ text: system }] };
    }

    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/` +
      `${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await this.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 200);
      throw new Error(`Gemini ${res.status}: ${detail}`);
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('') ?? '';

    if (!text.trim()) {
      throw new Error('Gemini returned no content');
    }

    return { content: text, provider: 'gemini', model: this.model };
  }

  private async completeOpenAiCompatible(
    request: ChatCompletionRequest,
  ): Promise<ChatCompletionResult> {
    const apiKey = this.apiKey;
    if (!apiKey) {
      throw new Error('LLM_API_KEY is not set');
    }

    const base = (
      this.config.get<string>('llm.baseUrl') ?? 'https://api.openai.com/v1'
    ).replace(/\/$/, '');
    const url = `${base}/chat/completions`;

    const body: Record<string, unknown> = {
      model: this.model,
      messages: request.messages,
      temperature: request.temperature ?? 0.3,
      max_tokens: request.maxTokens ?? 1200,
      ...(request.json ? { response_format: { type: 'json_object' } } : {}),
    };

    const res = await this.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 200);
      this.logger.warn(`${this.providerName} completion failed: ${detail}`);
      throw new Error(`${this.providerName} ${res.status}: ${detail}`);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content ?? '';
    if (!text.trim()) {
      throw new Error('LLM returned no content');
    }

    return { content: text, provider: this.providerName, model: this.model };
  }
}
