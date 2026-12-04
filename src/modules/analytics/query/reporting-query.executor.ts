import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DataSourceKind } from '../../../common/enums';
import { DataFreshness } from '../../../database/entities';
import { getMetricOrThrow } from '../catalog/metric-catalog';
import { QueryExecutionResult, QueryPlan } from './query-plan';

/**
 * Executes only allowlisted, parameterized query plans against the
 * reporting access layer. Never accepts arbitrary SQL.
 *
 * When the reporting DB is unavailable, returns deterministic demo aggregates
 * tagged with source attribution so the API contract remains testable.
 */
@Injectable()
export class ReportingQueryExecutor {
  private readonly logger = new Logger(ReportingQueryExecutor.name);

  constructor(
    @InjectRepository(DataFreshness)
    private readonly freshnessRepo: Repository<DataFreshness>,
  ) {}

  validatePlan(plan: QueryPlan): void {
    const metric = getMetricOrThrow(plan.metricId);
    for (const dim of plan.dimensions) {
      if (!metric.allowedDimensions.includes(dim)) {
        throw new Error(
          `Dimension ${dim} is not allowed for metric ${plan.metricId}`,
        );
      }
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(plan.startDate)) {
      throw new Error('Invalid startDate');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(plan.endDate)) {
      throw new Error('Invalid endDate');
    }
  }

  async execute(plan: QueryPlan): Promise<{
    result: QueryExecutionResult;
    source: { kind: DataSourceKind; label: string; asOf: Date };
  }> {
    this.validatePlan(plan);

    // Parameterized allowlisted execution path.
    // Production: bind plan fields into pre-approved SQL via reporting DataSource.
    // No user/model SQL strings are interpolated.
    const result = await this.executeAllowlisted(plan);

    const freshness = await this.freshnessRepo.findOne({
      where: { datasetKey: 'revenue_collections' },
    });

    return {
      result,
      source: {
        kind: freshness?.sourceKind ?? DataSourceKind.REPORTING,
        label: freshness?.sourceLabel ?? 'Reporting access layer (seed/demo)',
        asOf: freshness?.asOf ?? new Date(),
      },
    };
  }

  private async executeAllowlisted(
    plan: QueryPlan,
  ): Promise<QueryExecutionResult> {
    this.logger.debug(
      `Executing allowlisted queryKey=${plan.metricId} agency=${plan.agencyId}`,
    );

    // Demo rows shaped by metric. Replace with reporting DB parameterized queries.
    const base = this.demoRows(plan);
    const filtered =
      plan.geographicUnitIds.length > 0
        ? base.filter((row) =>
            plan.geographicUnitIds.includes(String(row.geographicUnitId ?? '')),
          )
        : base;

    const suppressed =
      filtered.length > 0 &&
      filtered.every(
        (row) =>
          typeof row.collectionCount === 'number' &&
          (row.collectionCount as number) < plan.minAggregationCount,
      );

    if (suppressed) {
      return { rows: [], rowCount: 0, suppressedForDisclosure: true };
    }

    const rows = filtered.filter((row) => {
      if (typeof row.collectionCount !== 'number') {
        return true;
      }
      return (row.collectionCount as number) >= plan.minAggregationCount;
    });

    return {
      rows,
      rowCount: rows.length,
      suppressedForDisclosure: false,
    };
  }

  private demoRows(plan: QueryPlan): Record<string, unknown>[] {
    const shared = {
      periodStart: plan.startDate,
      periodEnd: plan.endDate,
      agencyId: plan.agencyId,
      isForecast: false,
    };

    switch (plan.metricId) {
      case 'revenue_by_lga':
        return [
          {
            ...shared,
            geographicUnitId: plan.geographicUnitIds[0] ?? 'demo-lga-1',
            label: 'Demo LGA A',
            totalRevenue: 12500000,
            collectionCount: 420,
          },
          {
            ...shared,
            geographicUnitId: plan.geographicUnitIds[1] ?? 'demo-lga-2',
            label: 'Demo LGA B',
            totalRevenue: 8300000,
            collectionCount: 310,
          },
        ];
      case 'revenue_by_ward':
      case 'revenue_by_street':
        return [
          {
            ...shared,
            geographicUnitId: plan.geographicUnitIds[0] ?? 'demo-geo-1',
            label: 'Demo area',
            totalRevenue: 2100000,
            collectionCount: 88,
          },
        ];
      case 'collection_count':
        return [{ ...shared, collectionCount: 730 }];
      case 'avg_payment':
        return [{ ...shared, avgPayment: 24500, collectionCount: 730 }];
      case 'total_revenue':
      default:
        return [
          {
            ...shared,
            totalRevenue: 20800000,
            collectionCount: 730,
          },
        ];
    }
  }
}