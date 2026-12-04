import { Injectable } from '@nestjs/common';
import { IntentMapping, LlmPort } from './llm.port';

/**
 * Deterministic keyword mapper for local/dev and tests.
 * Replace with a privately hosted or approved external provider via LLM_PROVIDER.
 */
@Injectable()
export class StubLlmProvider implements LlmPort {
  async mapQuestionToIntent(
    question: string,
    _catalogSummary: string,
  ): Promise<IntentMapping> {
    const q = question.toLowerCase();

    if (!q.trim()) {
      return {
        status: 'clarification',
        clarificationQuestion:
          'Please ask a revenue question, for example: total revenue last month by LGA.',
      };
    }

    if (
      q.includes('forecast') ||
      q.includes('predict') ||
      q.includes('who is') ||
      q.includes('delete') ||
      q.includes('salary')
    ) {
      return {
        status: 'unsupported',
        unsupportedReason:
          'This question is outside the approved analytics catalog. Use forecast endpoints for projections.',
      };
    }

    if (q.includes('street')) {
      return {
        status: 'mapped',
        metricId: 'revenue_by_street',
        dimensions: ['street', 'period_month'],
        filters: this.inferDates(q),
        explanation: 'Mapped to revenue by street from approved catalog.',
      };
    }

    if (q.includes('ward')) {
      return {
        status: 'mapped',
        metricId: 'revenue_by_ward',
        dimensions: ['ward', 'period_month'],
        filters: this.inferDates(q),
        explanation: 'Mapped to revenue by ward from approved catalog.',
      };
    }

    if (q.includes('lga') || q.includes('local government')) {
      return {
        status: 'mapped',
        metricId: 'revenue_by_lga',
        dimensions: ['lga', 'period_month'],
        filters: this.inferDates(q),
        explanation: 'Mapped to revenue by LGA from approved catalog.',
      };
    }

    if (q.includes('average') || q.includes('avg')) {
      return {
        status: 'mapped',
        metricId: 'avg_payment',
        dimensions: ['period_month'],
        filters: this.inferDates(q),
        explanation: 'Mapped to average payment from approved catalog.',
      };
    }

    if (q.includes('count') || q.includes('how many')) {
      return {
        status: 'mapped',
        metricId: 'collection_count',
        dimensions: ['period_month'],
        filters: this.inferDates(q),
        explanation: 'Mapped to collection count from approved catalog.',
      };
    }

    if (q.includes('revenue') || q.includes('collection') || q.includes('total')) {
      return {
        status: 'mapped',
        metricId: 'total_revenue',
        dimensions: ['period_month'],
        filters: this.inferDates(q),
        explanation: 'Mapped to total revenue from approved catalog.',
      };
    }

    return {
      status: 'clarification',
      clarificationQuestion:
        'Did you mean total revenue, revenue by LGA/ward/street, collection count, or average payment?',
    };
  }

  private inferDates(q: string): { startDate?: string; endDate?: string } {
    const now = new Date();
    if (q.includes('last month')) {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
      return {
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
      };
    }
    if (q.includes('this year') || q.includes('ytd')) {
      return {
        startDate: `${now.getUTCFullYear()}-01-01`,
        endDate: now.toISOString().slice(0, 10),
      };
    }
    // Default: trailing 30 days
    const end = now;
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return {
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
    };
  }
}