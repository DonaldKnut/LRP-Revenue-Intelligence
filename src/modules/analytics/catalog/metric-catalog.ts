export type MetricId =
  | 'total_revenue'
  | 'revenue_by_lga'
  | 'revenue_by_ward'
  | 'revenue_by_street'
  | 'collection_count'
  | 'avg_payment';

export type DimensionId = 'lga' | 'ward' | 'street' | 'period_month' | 'agency';

export interface ApprovedMetric {
  id: MetricId;
  label: string;
  description: string;
  allowedDimensions: DimensionId[];
  /** Named parameterized SQL template keys — never free-form SQL. */
  queryKey: string;
}

export interface ApprovedFilter {
  id: string;
  type: 'date_range' | 'geography' | 'agency';
}

/**
 * Allowlist of metrics and dimensions. The LLM may only map to these IDs.
 */
export const APPROVED_METRICS: ApprovedMetric[] = [
  {
    id: 'total_revenue',
    label: 'Total revenue',
    description: 'Sum of collected revenue for the selected filters',
    allowedDimensions: ['period_month', 'lga', 'ward', 'street', 'agency'],
    queryKey: 'total_revenue',
  },
  {
    id: 'revenue_by_lga',
    label: 'Revenue by LGA',
    description: 'Revenue aggregated by local government area',
    allowedDimensions: ['period_month', 'lga'],
    queryKey: 'revenue_by_lga',
  },
  {
    id: 'revenue_by_ward',
    label: 'Revenue by ward',
    description: 'Revenue aggregated by ward',
    allowedDimensions: ['period_month', 'lga', 'ward'],
    queryKey: 'revenue_by_ward',
  },
  {
    id: 'revenue_by_street',
    label: 'Revenue by street',
    description: 'Revenue aggregated by street',
    allowedDimensions: ['period_month', 'lga', 'ward', 'street'],
    queryKey: 'revenue_by_street',
  },
  {
    id: 'collection_count',
    label: 'Collection count',
    description: 'Number of collection transactions',
    allowedDimensions: ['period_month', 'lga', 'ward', 'agency'],
    queryKey: 'collection_count',
  },
  {
    id: 'avg_payment',
    label: 'Average payment',
    description: 'Average payment amount',
    allowedDimensions: ['period_month', 'lga', 'ward', 'agency'],
    queryKey: 'avg_payment',
  },
];

export function getMetricOrThrow(id: string): ApprovedMetric {
  const metric = APPROVED_METRICS.find((m) => m.id === id);
  if (!metric) {
    throw new Error(`Metric not in allowlist: ${id}`);
  }
  return metric;
}