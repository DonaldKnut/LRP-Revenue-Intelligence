import { Injectable } from '@nestjs/common';
import { IntentMapping, LlmPort } from './llm.port';
import {
  isGreetingOrChitchat,
  isPayeProfileQuestion,
  isTaxGuidanceQuestion,
  normalizeAnalyticsQuestion,
} from './question-normalize';

/**
 * Deterministic keyword mapper for local/dev and tests.
 * Tone: warm, polite, graceful corrections — never curt or scolding.
 */
@Injectable()
export class StubLlmProvider implements LlmPort {
  async mapQuestionToIntent(
    question: string,
    _catalogSummary: string,
  ): Promise<IntentMapping> {
    const { normalized, notes } = normalizeAnalyticsQuestion(question);
    const q = normalized.toLowerCase();
    const notePrefix = notes.length ? `${notes.join(' ')} ` : '';

    if (!q.trim()) {
      return {
        status: 'clarification',
        clarificationQuestion:
          'Happy to help — when you’re ready, ask a revenue question. For example: “total revenue last month by LGA.”',
      };
    }

    if (isGreetingOrChitchat(normalized)) {
      return {
        status: 'clarification',
        clarificationQuestion:
          'Hi — welcome. I’m your Lagos Revenue Intelligence assistant. I can look up approved revenue metrics (totals, LGA / ward / street, collection counts), explain LRP PAYE Profile IDs, and point you to official LIRS eTax for payments. What would you like to explore first?',
        explanation: 'Friendly greeting and capability overview.',
      };
    }

    if (isTaxGuidanceQuestion(normalized)) {
      return {
        status: 'clarification',
        clarificationQuestion:
          'Glad you asked — for paying or filing, use the official LIRS eTax portal and confirm the assessment, payee, and amount there. On this chat I can also measure approved agency revenue metrics, or explain that an LRP PAYE Profile ID is a platform reference only (not an official tax ID). Would you like a revenue snapshot, geography breakdown, or a quick PAYE profile explanation?',
        explanation: 'Tax guidance with official route and offer to help on metrics.',
      };
    }

    if (isPayeProfileQuestion(normalized)) {
      return {
        status: 'clarification',
        clarificationQuestion:
          `${notePrefix}` +
          'I understand wanting an ID you can use with confidence. After you sign in, LRP can issue an LRP PAYE Profile ID — that’s a platform profile reference only, not an official government tax ID, TIN, or payment reference. ' +
          'For official assessments and payments, LIRS eTax is the right place. ' +
          'In the meantime, I’m here for approved revenue questions — totals, LGA breakdowns, collection counts, and more. What would you like to look at?',
        explanation:
          'Gently clarified a PAYE / payee-id request: LRP Profile ID vs an official tax identifier.',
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
          'I appreciate the question — that one sits outside the approved analytics catalog I can measure here. For projections, the forecasts area is a better fit, and I’m happy to help with revenue totals, geography, or collection counts instead.',
      };
    }

    if (q.includes('street')) {
      return {
        status: 'mapped',
        metricId: 'revenue_by_street',
        dimensions: ['street', 'period_month'],
        filters: this.inferDates(q),
        explanation: `${notePrefix}Here’s revenue by street from the approved catalog.`,
      };
    }

    if (q.includes('ward')) {
      return {
        status: 'mapped',
        metricId: 'revenue_by_ward',
        dimensions: ['ward', 'period_month'],
        filters: this.inferDates(q),
        explanation: `${notePrefix}Here’s revenue by ward from the approved catalog.`,
      };
    }

    if (q.includes('lga') || q.includes('local government')) {
      return {
        status: 'mapped',
        metricId: 'revenue_by_lga',
        dimensions: ['lga', 'period_month'],
        filters: this.inferDates(q),
        explanation: `${notePrefix}Here’s revenue by LGA from the approved catalog.`,
      };
    }

    if (q.includes('average') || q.includes('avg')) {
      return {
        status: 'mapped',
        metricId: 'avg_payment',
        dimensions: ['period_month'],
        filters: this.inferDates(q),
        explanation: `${notePrefix}Here’s average payment from the approved catalog.`,
      };
    }

    if (q.includes('count') || q.includes('how many')) {
      return {
        status: 'mapped',
        metricId: 'collection_count',
        dimensions: ['period_month'],
        filters: this.inferDates(q),
        explanation: `${notePrefix}Here’s collection count from the approved catalog.`,
      };
    }

    if (
      q.includes('revenue') ||
      q.includes('collection') ||
      q.includes('total') ||
      q.includes('summarize')
    ) {
      return {
        status: 'mapped',
        metricId: 'total_revenue',
        dimensions: ['period_month'],
        filters: this.inferDates(q),
        explanation: `${notePrefix}Here’s total revenue from the approved catalog.`,
      };
    }

    return {
      status: 'clarification',
      clarificationQuestion:
        `${notePrefix}` +
        'I want to get this right for you. Did you mean total revenue, revenue by LGA/ward/street, collection count, or average payment? ' +
        'If you were asking about an LRP PAYE Profile ID, just say so — I’m happy to explain how that works (it’s a platform ID, not an official tax ID).',
    };
  }

  private inferDates(q: string): { startDate?: string; endDate?: string } {
    const now = new Date();
    if (q.includes('last month')) {
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1),
      );
      const end = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0),
      );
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
    const end = now;
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return {
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
    };
  }
}
