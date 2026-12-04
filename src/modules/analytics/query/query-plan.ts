import { DimensionId, MetricId } from '../catalog/metric-catalog';

export interface QueryPlan {
  metricId: MetricId;
  dimensions: DimensionId[];
  startDate: string;
  endDate: string;
  geographicUnitIds: string[];
  agencyId: string;
  minAggregationCount: number;
}

export interface QueryExecutionResult {
  rows: Record<string, unknown>[];
  rowCount: number;
  suppressedForDisclosure: boolean;
}