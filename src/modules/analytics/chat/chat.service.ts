import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditAction, UserRole, UserStatus } from '../../../common/enums';
import type { RequestUser } from '../../../common/guards/jwt-auth.guard';
import { AuditService } from '../../audit/audit.service';
import { AnalyticsService } from '../analytics.service';
import { APPROVED_METRICS } from '../catalog/metric-catalog';
import { AnalyticsQueryDto } from '../dto/analytics-query.dto';
import { GuestAnalyticsQueryDto } from '../dto/guest-analytics-query.dto';
import { CHAT_LLM_PORT } from '../llm/chat-llm.port';
import type { ChatLlmPort } from '../llm/chat-llm.port';
import { retrieveTaxKnowledge } from './nigeria-tax-knowledge.base';
import type { TaxKnowledgeChunk } from './nigeria-tax-knowledge.base';
import { LLM_SYSTEM, ROUTER_SYSTEM } from './prompts';

const GUEST_USER_ID = '00000000-0000-4000-8000-0000000000a1';
const DEFAULT_DEMO_AGENCY_ID = '00000000-0000-4000-8000-000000000001';

type RouteIntent = 'tax_law' | 'revenue_ops' | 'mixed' | 'clarification';

interface RoutePlan {
  intent: RouteIntent;
  needsRevenue: boolean;
  metricId?: string;
  clarification?: string;
}

interface RevenuePayload {
  kind: string;
  metricId?: string;
  explanation?: string;
  timeRange?: { startDate: string; endDate: string };
  dataSource?: { kind: string; label: string; freshnessAsOf: string };
  disclosure?: { minAggregationCount: number; suppressedForDisclosure: boolean };
  result?: { rows: Record<string, unknown>[]; rowCount: number };
  caveats?: string[];
  message?: string;
  clarificationQuestion?: string;
}

export interface ResponseLink {
  id: string;
  label: string;
  href: string;
  kind: 'official' | 'app' | 'help';
  description?: string;
}

export interface ResponseSuggestion {
  id: string;
  label: string;
  prompt: string;
}

export interface ChatAnswer {
  kind: 'result' | 'clarification' | 'unsupported';
  explanation?: string;
  message?: string;
  clarificationQuestion?: string;
  metricId?: string;
  requiresAuth?: boolean;
  links?: ResponseLink[];
  suggestions?: ResponseSuggestion[];
  timeRange?: { startDate: string; endDate: string };
  dataSource?: { kind: string; label: string; freshnessAsOf: string };
  disclosure?: { minAggregationCount: number; suppressedForDisclosure: boolean };
  result?: { rows: Record<string, unknown>[]; rowCount: number };
  caveats?: string[];
}

const DEFAULT_TAX_CAVEATS = [
  'This is decision-support for revenue/compliance teams — not formal legal advice.',
  'Nigerian tax rules change via Finance Acts and circulars; verify current official positions.',
  'Agency collection figures (if shown) come only from authorized analytics — never model invention.',
  'Internal LRP PAYE profile IDs are not official tax identifiers unless an authorized issuer says so.',
];

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly analytics: AnalyticsService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
    @Inject(CHAT_LLM_PORT) private readonly llm: ChatLlmPort,
  ) {}

  async askUser(
    user: RequestUser,
    dto: AnalyticsQueryDto,
  ): Promise<ChatAnswer> {
    return this.answer(user, dto.question, dto.geographicUnitIds, false);
  }

  async askGuest(dto: GuestAnalyticsQueryDto): Promise<ChatAnswer> {
    const question = dto.question.trim();
    if (this.isPersonalRequest(question)) {
      return this.authGateResponse();
    }
    const agencyId =
      this.config.get<string>('demo.agencyId') ?? DEFAULT_DEMO_AGENCY_ID;
    const guestUser: RequestUser = {
      userId: GUEST_USER_ID,
      agencyId,
      role: UserRole.AGENCY_USER,
      status: UserStatus.ACTIVE,
      phoneE164: '',
    };
    return this.answer(guestUser, question, undefined, true);
  }

  private async answer(
    user: RequestUser,
    question: string,
    geographicUnitIds: string[] | undefined,
    guest: boolean,
  ): Promise<ChatAnswer> {
    const allowPii = this.config.get<boolean>('llm.allowPii') === true;
    const safe = allowPii ? question.trim() : this.stripPii(question.trim());
    const knowledge = retrieveTaxKnowledge(safe, 6);
    const route = await this.route(safe, knowledge);

    let revenue: RevenuePayload | null = null;
    if (route.needsRevenue) {
      try {
        const result = (await this.analytics.query(user, {
          question: safe,
          geographicUnitIds,
        })) as RevenuePayload;
        if (result.kind === 'result') {
          revenue = result;
        } else if (result.kind === 'clarification' && !route.clarification) {
          route.clarification = result.clarificationQuestion;
        }
      } catch (err) {
        this.logger.warn(
          `Revenue enrichment skipped: ${(err as Error).message}`,
        );
      }
    }

    if (route.intent === 'clarification' && route.clarification && !revenue) {
      await this.safeAudit(user, route.intent, false, guest);
      return {
        kind: 'clarification',
        clarificationQuestion: route.clarification,
        explanation: route.clarification,
        links: this.buildLinks(guest, false),
        suggestions: this.buildSuggestions('clarification'),
        caveats: [],
      };
    }

    let answerText: string;
    if (this.llm.isConfigured()) {
      try {
        answerText = await this.synthesize(safe, knowledge, route, revenue);
      } catch (err) {
        this.logger.warn(
          `LLM synthesis failed; grounded fallback: ${(err as Error).message}`,
        );
        answerText = this.groundedAnswer(safe, knowledge, route, revenue);
      }
    } else {
      answerText = this.groundedAnswer(safe, knowledge, route, revenue);
    }

    await this.safeAudit(user, route.intent, Boolean(revenue), guest);
    return this.resultResponse(answerText, revenue, route, guest);
  }

  private async safeAudit(
    user: RequestUser,
    intent: string,
    usedRevenue: boolean,
    guest: boolean,
  ): Promise<void> {
    try {
      await this.audit.record({
        actorUserId: user.userId,
        action: AuditAction.ANALYTICS_QUERY,
        resourceType: 'chat_query',
        metadata: { intent, usedRevenue, guest },
      });
    } catch (err) {
      this.logger.warn(`Chat audit failed: ${(err as Error).message}`);
    }
  }

  private async route(
    question: string,
    knowledge: TaxKnowledgeChunk[],
  ): Promise<RoutePlan> {
    const heuristic = this.heuristicRoute(question);
    if (!this.llm.isConfigured()) {
      return heuristic;
    }
    try {
      const catalog = APPROVED_METRICS.map((m) => m.id).join(', ');
      const completion = await this.llm.complete({
        temperature: 0,
        maxTokens: 300,
        json: true,
        messages: [
          { role: 'system', content: ROUTER_SYSTEM },
          {
            role: 'user',
            content:
              `Approved metrics: ${catalog}\n` +
              `Knowledge ids: ${knowledge.map((k) => k.id).join(', ')}\n` +
              `User: ${question}`,
          },
        ],
      });
      const parsed = JSON.parse(this.extractJson(completion.content)) as {
        intent?: string;
        needs_revenue_data?: boolean;
        metric_id?: string;
        clarification?: string;
      };
      return {
        intent: this.normalizeIntent(parsed.intent),
        needsRevenue: Boolean(parsed.needs_revenue_data),
        metricId: parsed.metric_id,
        clarification: parsed.clarification?.trim() || undefined,
      };
    } catch (err) {
      this.logger.warn(`LLM routing failed: ${(err as Error).message}`);
      return heuristic;
    }
  }

  private normalizeIntent(intent?: string): RouteIntent {
    const value = (intent ?? '').toLowerCase();
    if (value === 'revenue_ops' || value === 'mixed' || value === 'clarification') {
      return value;
    }
    return 'tax_law';
  }

  private heuristicRoute(question: string): RoutePlan {
    const q = question.toLowerCase();
    const revenueHints = [
      'collection',
      'revenue',
      'kpi',
      'dashboard',
      'how much',
      'total',
      'lga',
      'ward',
      'street',
      'trend',
      'anomaly',
      'forecast',
    ];
    const lawHints = [
      'law',
      'act',
      'vat',
      'paye',
      'cit',
      'wht',
      'compliance',
      'penalty',
      'interest',
      'firs',
      'tin',
      'levy',
      'finance act',
      'employer',
      'remit',
      'lirs',
      'tax',
      'assessment',
      'deduction',
      'relief',
    ];

    const wantsRevenue = revenueHints.some((h) => q.includes(h));
    const wantsLaw = lawHints.some((h) => q.includes(h));

    if (wantsRevenue && wantsLaw) {
      return {
        intent: 'mixed',
        needsRevenue: true,
        metricId: q.includes('lga') ? 'revenue_by_lga' : 'total_revenue',
      };
    }
    if (wantsRevenue) {
      return {
        intent: 'revenue_ops',
        needsRevenue: true,
        metricId: q.includes('lga') ? 'revenue_by_lga' : 'total_revenue',
      };
    }
    if (q.split(/\s+/).filter(Boolean).length < 3) {
      return {
        intent: 'clarification',
        needsRevenue: false,
        clarification:
          'Which Nigerian tax topic should we cover (PAYE, VAT, CIT, WHT, LGA levies), and do you also want live collection figures for your authorized geography?',
      };
    }
    return { intent: 'tax_law', needsRevenue: false };
  }

  private isPersonalRequest(question: string): boolean {
    const q = question.toLowerCase();
    const personal = /\b(my|me|mine|i am|i'm|our account)\b/;
    const record =
      /\b(profile|account|payslip|pay slip|payment|record|tin|tax id|receipt|invoice|statement|balance|refund|assessment|remittance|personal)\b/;
    return personal.test(q) && record.test(q);
  }

  private stripPii(question: string): string {
    return question
      .replace(/\+?\d[\d\s\-()]{7,}\d/g, '[PHONE]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]');
  }

  private extractJson(content: string): string {
    const trimmed = content.trim();
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return trimmed.slice(start, end + 1);
    }
    return trimmed;
  }

  private async synthesize(
    question: string,
    knowledge: TaxKnowledgeChunk[],
    route: RoutePlan,
    revenue: RevenuePayload | null,
  ): Promise<string> {
    const knowledgeBlock = knowledge
      .map(
        (k) =>
          `### ${k.title} (${k.id})\nCategory: ${k.category}\n` +
          `Official hint: ${k.officialHint ?? ''}\n` +
          `Did you know: ${k.didYouKnow ?? ''}\n${k.body}`,
      )
      .join('\n\n');
    const analyticsBlock = revenue
      ? JSON.stringify(revenue)
      : '(no live revenue payload)';

    const completion = await this.llm.complete({
      temperature: this.config.get<number>('llm.temperature') ?? 0.3,
      maxTokens: this.config.get<number>('llm.maxTokens') ?? 1200,
      json: true,
      messages: [
        { role: 'system', content: LLM_SYSTEM },
        {
          role: 'user',
          content:
            `Intent: ${route.intent}\nNeeds revenue data: ${route.needsRevenue}\n\n` +
            `GROUNDING — Nigerian tax knowledge:\n${knowledgeBlock}\n\n` +
            `GROUNDING — live analytics JSON (authorization already enforced):\n${analyticsBlock}\n\n` +
            `Current user question:\n${question}\n\n` +
            `Write a clear, practical answer. Use short paragraphs or simple dashes. Never invent Naira amounts.`,
        },
      ],
    });

    const parsed = JSON.parse(this.extractJson(completion.content)) as {
      answer?: string;
    };
    const answer = (parsed.answer ?? '').trim();
    return answer || completion.content.trim();
  }

  private groundedAnswer(
    question: string,
    knowledge: TaxKnowledgeChunk[],
    route: RoutePlan,
    revenue: RevenuePayload | null,
  ): string {
    const parts: string[] = [];
    parts.push(
      route.needsRevenue && revenue
        ? 'Here is a grounded answer using approved agency data and curated Nigerian tax guidance.'
        : 'Here is grounded guidance from the LRP Nigerian tax knowledge base.',
    );
    parts.push(`You asked: ${question}`);

    for (const chunk of knowledge.slice(0, 4)) {
      parts.push(`${chunk.title}\n${chunk.body}`);
    }

    if (revenue) {
      const row = revenue.result?.rows?.[0];
      const metricLabel = revenue.metricId ?? 'approved metric';
      if (row && typeof row.totalRevenue === 'number') {
        const extra =
          typeof row.collectionCount === 'number'
            ? `, ${row.collectionCount} collections`
            : '';
        parts.push(
          `Authorized revenue snapshot (${metricLabel}, ${revenue.timeRange?.startDate} to ${revenue.timeRange?.endDate}): ` +
            `total revenue ${row.totalRevenue.toLocaleString('en-NG')}${extra}. ` +
            `Source: ${revenue.dataSource?.label ?? 'reporting layer'}.`,
        );
      } else {
        parts.push(
          `Authorized revenue snapshot (${metricLabel}) is available from the ` +
            `${revenue.dataSource?.label ?? 'reporting layer'}. See the attached metric, period and source.`,
        );
      }
    }

    if (!this.llm.isConfigured()) {
      parts.push(
        'Live model synthesis is unavailable (no LLM key), so this answer is retrieval-grounded from the curated knowledge base.',
      );
    }

    return parts.join('\n\n');
  }

  private resultResponse(
    answerText: string,
    revenue: RevenuePayload | null,
    route: RoutePlan,
    guest: boolean,
  ): ChatAnswer {
    const response: ChatAnswer = {
      kind: 'result',
      explanation: answerText,
      links: this.buildLinks(guest, Boolean(revenue)),
      suggestions: this.buildSuggestions(
        revenue ? 'revenue_ops' : route.intent,
      ),
      caveats: [...(revenue?.caveats ?? []), ...DEFAULT_TAX_CAVEATS],
    };
    if (revenue) {
      response.metricId = revenue.metricId;
      response.timeRange = revenue.timeRange;
      response.dataSource = revenue.dataSource;
      response.disclosure = revenue.disclosure;
      response.result = revenue.result;
    }
    return response;
  }

  private authGateResponse(): ChatAnswer {
    return {
      kind: 'result',
      requiresAuth: true,
      explanation:
        'That request needs your signed-in workspace. Sign in to access personal records, profile IDs, assessments, and account details securely.',
      message: 'Sign in required for personal records.',
      links: [
        {
          id: 'signin',
          label: 'Sign in',
          href: '/login',
          kind: 'app',
          description: 'Access your agency workspace',
        },
      ],
      suggestions: [
        {
          id: 's-paye',
          label: 'PAYE duties',
          prompt: 'Explain PAYE remittance duties and penalties',
        },
        {
          id: 's-rev',
          label: 'Revenue snapshot',
          prompt: 'Summarize total revenue for the last 30 days',
        },
      ],
      caveats: DEFAULT_TAX_CAVEATS,
    };
  }

  private buildLinks(guest: boolean, hasRevenue: boolean): ResponseLink[] {
    const links: ResponseLink[] = [
      {
        id: 'lirs-etax',
        label: 'LIRS eTax',
        href: 'https://etax.lirs.net/',
        kind: 'official',
        description: 'Official Lagos tax portal',
      },
      {
        id: 'firs',
        label: 'FIRS',
        href: 'https://www.firs.gov.ng/',
        kind: 'official',
        description: 'Federal Inland Revenue Service',
      },
    ];
    if (!guest) {
      links.push({
        id: 'dashboard',
        label: 'Open dashboard',
        href: '/app',
        kind: 'app',
        description: hasRevenue
          ? 'Explore this in your workspace'
          : 'Revenue dashboards & geography',
      });
    }
    return links;
  }

  private buildSuggestions(
    kind: RouteIntent | 'clarification',
  ): ResponseSuggestion[] {
    if (kind === 'revenue_ops' || kind === 'mixed') {
      return [
        {
          id: 's-lga',
          label: 'Revenue by LGA',
          prompt: 'Show revenue by LGA for the last 30 days',
        },
        {
          id: 's-count',
          label: 'Collection count',
          prompt: 'How many collections this year?',
        },
        {
          id: 's-avg',
          label: 'Average payment',
          prompt: 'What is the average payment recently?',
        },
        {
          id: 's-paye',
          label: 'PAYE duties',
          prompt: 'Explain PAYE remittance duties and penalties',
        },
      ];
    }
    return [
      {
        id: 's-paye',
        label: 'PAYE duties',
        prompt: 'Explain PAYE remittance duties and penalties',
      },
      {
        id: 's-vat',
        label: 'VAT vs WHT',
        prompt: 'How does VAT differ from withholding tax?',
      },
      {
        id: 's-employer',
        label: 'Employer checklist',
        prompt: 'What records should an employer keep for a tax audit?',
      },
      {
        id: 's-rev',
        label: 'Revenue snapshot',
        prompt: 'Summarize total revenue for the last 30 days',
      },
    ];
  }
}
