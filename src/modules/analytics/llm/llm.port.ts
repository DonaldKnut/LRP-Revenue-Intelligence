import { DimensionId, MetricId } from '../catalog/metric-catalog';

export const LLM_PORT = Symbol('LLM_PORT');

export interface IntentMapping {
  status: 'mapped' | 'clarification' | 'unsupported';
  metricId?: MetricId;
  dimensions?: DimensionId[];
  filters?: {
    startDate?: string;
    endDate?: string;
    geographyLevel?: 'lga' | 'ward' | 'street';
    geographyNames?: string[];
  };
  clarificationQuestion?: string;
  unsupportedReason?: string;
  explanation?: string;
}

/**
 * Language model used only for intent mapping onto the approved catalog.
 * Must never receive DB credentials or decide authorization.
 */
export interface LlmPort {
  mapQuestionToIntent(
    question: string,
    catalogSummary: string,
  ): Promise<IntentMapping>;
}