import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnalyticsResultKind, AuditAction } from '../../common/enums';
import { RequestUser } from '../../common/guards/jwt-auth.guard';
import { AuditService } from '../audit/audit.service';
import { GeographyService } from '../geography/geography.service';
import { APPROVED_METRICS, getMetricOrThrow } from './catalog/metric-catalog';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import { LLM_PORT } from './llm/llm.port';
import type { LlmPort } from './llm/llm.port';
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

  async query(user: RequestUser, dto: AnalyticsQueryDto) {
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

    if (intent.status === 'clarification') {
      await this.audit.record({
        actorUserId: user.userId,
        action: AuditAction.ANALYTICS_UNSUPPORTED,
        resourceType: 'analytics_query',
        metadata: { kind: 'clarification' },
      });
      return {
        kind: AnalyticsResultKind.CLARIFICATION,
        clarificationQuestion: intent.clarificationQuestion,
      };
    }

    if (intent.status === 'unsupported' || !intent.metricId) {
      await this.audit.record({
        actorUserId: user.userId,
        action: AuditAction.ANALYTICS_UNSUPPORTED,
        resourceType: 'analytics_query',
        metadata: { kind: 'unsupported' },
      });
      return {
        kind: AnalyticsResultKind.UNSUPPORTED,
        message:
          intent.unsupportedReason ??
          'Question is not supported by the approved analytics catalog.',
      };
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
      actorUserId: user.userId,
      action: AuditAction.ANALYTICS_QUERY,
      resourceType: 'analytics_query',
      resourceId: plan.metricId,
      metadata: {
        metricId: plan.metricId,
        dimensions: plan.dimensions,
        timeRange: { start: plan.startDate, end: plan.endDate },
      },
    });

    return {
      kind: AnalyticsResultKind.RESULT,
      metricId: plan.metricId,
      explanation:
        intent.explanation ??
        `Results for approved metric ${plan.metricId}.`,
      timeRange: { startDate: plan.startDate, endDate: plan.endDate },
      dataSource: {
        kind: source.kind,
        label: source.label,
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
        'Results are limited to your agency and authorized geography.',
        'Only approved metrics and filters are available.',
      ],
    };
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