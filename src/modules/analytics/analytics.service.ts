import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AnalyticsResultKind,
  AuditAction,
  UserRole,
  UserStatus,
} from '../../common/enums';
import { RequestUser } from '../../common/guards/jwt-auth.guard';
import { AuditService } from '../audit/audit.service';
import { GeographyService } from '../geography/geography.service';
import { APPROVED_METRICS, getMetricOrThrow } from './catalog/metric-catalog';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import { LLM_PORT } from './llm/llm.port';
import type { LlmPort } from './llm/llm.port';
import {
  GUEST_AUTH_REQUIRED_MESSAGE,
  isPersonalOrRecordDrivenQuestion,
  isTaxGuidanceQuestion,
} from './llm/question-normalize';
import { enrichAnalyticsResponse } from './response/response-enrichment';
import { QueryPlan } from './query/query-plan';
import { ReportingQueryExecutor } from './query/reporting-query.executor';

@Injectable()
export class AnalyticsService {
  constructor(
    @Inject(LLM_PORT) private readonly llm: LlmPort,
    private readonly executor: ReportingQueryExecutor,
    private readonly geography: GeographyService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Public guest path: same intent → allowlisted execution pipeline,
   * scoped to the demo agency. Never elevates beyond demo catalog data.
   */
  async guestQuery(dto: AnalyticsQueryDto) {
    // Personal / record-driven asks always require an account.
    if (isPersonalOrRecordDrivenQuestion(dto.question)) {
      await this.audit.record({
        actorUserId: null,
        action: AuditAction.ANALYTICS_UNSUPPORTED,
        resourceType: 'guest_analytics_query',
        metadata: { kind: 'requires_auth', guest: true },
      });
      return enrichAnalyticsResponse(
        {
          kind: AnalyticsResultKind.CLARIFICATION,
          clarificationQuestion: GUEST_AUTH_REQUIRED_MESSAGE,
          explanation:
            'Guest asked for personal or record-driven information — sign-in required.',
          requiresAuth: true,
        },
        dto.question,
        { guest: true },
      );
    }

    // Tax rates / filing guidance: answer helpfully without inventing figures.
    if (isTaxGuidanceQuestion(dto.question)) {
      await this.audit.record({
        actorUserId: null,
        action: AuditAction.ANALYTICS_UNSUPPORTED,
        resourceType: 'guest_analytics_query',
        metadata: { kind: 'tax_guidance', guest: true },
      });
      return enrichAnalyticsResponse(
        {
          kind: AnalyticsResultKind.CLARIFICATION,
          clarificationQuestion:
            'Happy to help you navigate this carefully. For tax rates, assessments, and legal filing steps, please use the official LIRS eTax portal at https://etax.lirs.net/ — that’s where Lagos publishes the accurate guidance. I can’t invent rates here. If useful, I can still pull approved revenue metrics like total collections or revenue by LGA.',
          explanation: 'Directed guest to official LIRS eTax for tax guidance.',
        },
        dto.question,
        { guest: true },
      );
    }

    const demoAgencyId =
      this.config.get<string>('demo.agencyId') ??
      '00000000-0000-4000-8000-000000000001';

    const guestUser: RequestUser = {
      userId: '00000000-0000-4000-8000-000000000099',
      agencyId: demoAgencyId,
      role: UserRole.PLATFORM_ADMIN,
      status: UserStatus.ACTIVE,
      phoneE164: '+00000000000',
    };

    const response = await this.query(guestUser, dto, { guest: true });
    if (response.kind === AnalyticsResultKind.RESULT) {
      const resultResponse = response as typeof response & {
        caveats?: string[];
      };
      return {
        ...resultResponse,
        caveats: [
          ...(resultResponse.caveats ?? []),
          'Guest demo — sign in for your agency’s authorized metrics and geography.',
        ],
      };
    }
    return response;
  }

  async query(
    user: RequestUser,
    dto: AnalyticsQueryDto,
    options: { guest?: boolean } = {},
  ) {
    const catalogSummary = APPROVED_METRICS.map(
      (m) => `${m.id}: ${m.description}`,
    ).join('\n');

    // Strip PII unless explicitly permitted.
    const allowPii = this.config.get<boolean>('llm.allowPii') === true;
    const questionForModel = allowPii
      ? dto.question
      : this.stripLikelyPii(dto.question);

    const intent = await this.llm.mapQuestionToIntent(
      questionForModel,
      catalogSummary,
    );

    const actorUserId = options.guest ? null : user.userId;

    if (intent.status === 'clarification') {
      await this.audit.record({
        actorUserId,
        action: AuditAction.ANALYTICS_UNSUPPORTED,
        resourceType: options.guest ? 'guest_analytics_query' : 'analytics_query',
        metadata: { kind: 'clarification', guest: !!options.guest },
      });
      return enrichAnalyticsResponse(
        {
          kind: AnalyticsResultKind.CLARIFICATION,
          clarificationQuestion: intent.clarificationQuestion,
          explanation: intent.explanation,
        },
        dto.question,
        options,
      );
    }

    if (intent.status === 'unsupported' || !intent.metricId) {
      await this.audit.record({
        actorUserId,
        action: AuditAction.ANALYTICS_UNSUPPORTED,
        resourceType: options.guest ? 'guest_analytics_query' : 'analytics_query',
        metadata: { kind: 'unsupported', guest: !!options.guest },
      });
      return enrichAnalyticsResponse(
        {
          kind: AnalyticsResultKind.UNSUPPORTED,
          message:
            intent.unsupportedReason ??
            'I appreciate the question — it isn’t in the approved analytics catalog I can measure here. Try a revenue total, LGA breakdown, or collection count, and I’ll gladly help.',
        },
        dto.question,
        options,
      );
    }

    // Authorization is decided here — never by the model.
    const geoIds = await this.geography.filterAuthorizedIds(
      user,
      dto.geographicUnitIds,
    );

    const metric = getMetricOrThrow(intent.metricId);
    for (const dim of intent.dimensions ?? []) {
      if (!metric.allowedDimensions.includes(dim)) {
        return {
          kind: AnalyticsResultKind.UNSUPPORTED,
          message: `Dimension ${dim} is not approved for ${metric.id}`,
        };
      }
    }

    const plan: QueryPlan = {
      metricId: intent.metricId,
      dimensions: intent.dimensions ?? [],
      startDate: intent.filters?.startDate ?? this.defaultStart(),
      endDate: intent.filters?.endDate ?? this.defaultEnd(),
      geographicUnitIds: geoIds ?? [],
      agencyId: user.agencyId,
      minAggregationCount: this.geography.getMinAggregationCount(),
    };

    this.executor.validatePlan(plan);
    const { result, source } = await this.executor.execute(plan);

    await this.audit.record({
      actorUserId,
      action: AuditAction.ANALYTICS_QUERY,
      resourceType: options.guest ? 'guest_analytics_query' : 'analytics_query',
      resourceId: plan.metricId,
      metadata: {
        metricId: plan.metricId,
        dimensions: plan.dimensions,
        timeRange: { start: plan.startDate, end: plan.endDate },
        guest: !!options.guest,
      },
    });

    return enrichAnalyticsResponse(
      {
        kind: AnalyticsResultKind.RESULT,
        metricId: plan.metricId,
        explanation:
          intent.explanation ??
          `Here’s what I found for ${plan.metricId} from the approved catalog.`,
        timeRange: { startDate: plan.startDate, endDate: plan.endDate },
        dataSource: {
          kind: source.kind,
          label: options.guest
            ? `${source.label} (guest demo agency)`
            : source.label,
          freshnessAsOf: source.asOf.toISOString(),
        },
        disclosure: {
          minAggregationCount: plan.minAggregationCount,
          suppressedForDisclosure: result.suppressedForDisclosure,
        },
        result: {
          rows: result.rows,
          rowCount: result.rowCount,
        },
        caveats: [
          options.guest
            ? 'Guest results use the demo agency catalog and allowlisted metrics only.'
            : 'Results are limited to your agency and authorized geography.',
          'Only approved metrics and filters are available.',
        ],
      },
      dto.question,
      options,
    );
  }

  private stripLikelyPii(question: string): string {
    return question
      .replace(/\+?\d[\d\s\-()]{7,}\d/g, '[PHONE]')
      .replace(
        /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
        '[EMAIL]',
      );
  }

  private defaultStart(): string {
    const d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  }

  private defaultEnd(): string {
    return new Date().toISOString().slice(0, 10);
  }
}