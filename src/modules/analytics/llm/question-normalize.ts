/**
 * Light normalization before intent mapping.
 * Corrects common tax/product misspellings without inventing metrics.
 * Notes are written for the user — polite, graceful, never scolding.
 */
export function normalizeAnalyticsQuestion(raw: string): {
  normalized: string;
  notes: string[];
} {
  const notes: string[] = [];
  let q = raw.trim().replace(/\s+/g, ' ');

  const payeIdMatch = q.match(
    /\b(pay+e+id|payeeid|paye[\s_-]*id|payee[\s_-]*id)\b/i,
  );
  if (payeIdMatch) {
    q = q.replace(payeIdMatch[0], 'LRP PAYE Profile ID');
    notes.push(
      'Thanks for asking — I took that to mean an LRP PAYE Profile ID (a helpful platform reference, not an official government tax ID).',
    );
  }

  if (/\brevenuee\b/i.test(q)) {
    q = q.replace(/\brevenuee\b/gi, 'revenue');
    notes.push('Happy to help — I read that as “revenue”.');
  }

  if (/\bl\.g\.a\b/i.test(q)) {
    q = q.replace(/\bl\.g\.a\b/gi, 'LGA');
    notes.push('Understood — using LGA for local government area.');
  }

  if (/\bpaye\b/i.test(q) && !/LRP PAYE Profile ID/i.test(q)) {
    q = q.replace(/\bpaye\b/gi, 'PAYE');
    notes.push('Noted — I’ll use PAYE as the usual spelling.');
  }

  return { normalized: q, notes: [...new Set(notes)] };
}

export function isPayeProfileQuestion(question: string): boolean {
  const q = question.toLowerCase();
  return (
    /lrp\s*paye\s*profile\s*id/.test(q) ||
    /paye\s*profile/.test(q) ||
    /generate.*(paye|profile|id)/.test(q) ||
    /how.*(get|create|generate).*(paye|profile)/.test(q) ||
    /what.*(is|does).*paye/.test(q) ||
    /my\s+paye/.test(q) ||
    /can i (get|generate|create).*paye/.test(q)
  );
}

/** Greetings / small-talk — not metric queries. */
export function isGreetingOrChitchat(question: string): boolean {
  const q = question.toLowerCase().trim().replace(/['"`]+$/g, '');
  if (
    /^(hi|hello|hey|good\s*(morning|afternoon|evening)|howdy|yo)\b/.test(q)
  ) {
    return true;
  }
  if (
    /^(hi|hello|hey)\b.*(there|friend|team)?\b.*?(what'?s\s+next|how are you|help)?/.test(
      q,
    )
  ) {
    return true;
  }
  if (/^(what'?s\s+next|what can you do|help me|thanks|thank you)\b/.test(q)) {
    return true;
  }
  return false;
}

/** Practical tax guidance (not a measured metric). */
export function isTaxGuidanceQuestion(question: string): boolean {
  const q = question.toLowerCase();
  return (
    /how (do|can|to).*(pay|file|remit).*tax/.test(q) ||
    /where.*(pay|file).*tax/.test(q) ||
    /lirs|e-?tax|tax guide|compliance/.test(q) ||
    /what (does|do) tax (support|pay for|fund)/.test(q) ||
    /tax\s*rate|rates?\s+for\s+tax|personal\s+income\s+tax|withholding\s+tax/.test(
      q,
    )
  );
}

/**
 * Personal / record-driven asks — guest users must sign in.
 * Covers profile IDs, individual lookups, and private account data.
 * Pure “what is PAYE?” education stays available to guests.
 */
export function isPersonalOrRecordDrivenQuestion(question: string): boolean {
  const q = question.toLowerCase();

  if (isPayeProfileQuestion(question)) {
    const isDefinitionOnly =
      /\b(what (is|does)|explain|mean)\b/.test(q) &&
      !/\b(my|mine|generate|create|issue|get me|give me)\b/.test(q);
    if (!isDefinitionOnly) return true;
  }

  if (
    /\b(my|mine)\s+(record|records|account|profile|details|info|information|data|payment|payments|receipt|receipts|file|history|balance|assessment|tin|id)\b/.test(
      q,
    )
  ) {
    return true;
  }

  if (
    /\b(personal|private|confidential)\s+(record|records|info|information|data|details|file)\b/.test(
      q,
    )
  ) {
    return true;
  }

  if (
    /\b(look\s*up|lookup|find|search|retrieve|fetch|pull)\b.*\b(person|people|taxpayer|employee|individual|payer|citizen|customer|user)\b/.test(
      q,
    ) ||
    /\b(person|taxpayer|employee|individual)\b.*\b(record|records|details|profile|by name|by phone)\b/.test(
      q,
    )
  ) {
    return true;
  }

  if (
    /\b(tin|bvn|nin|passport|national id|tax id|tax identification)\b/.test(q) ||
    /\bwho is\b/.test(q) ||
    /\bsalary of\b/.test(q) ||
    /\b(show|get|give|tell)\s+me\s+my\b/.test(q)
  ) {
    return true;
  }

  if (
    /\b(generate|create|issue|open)\b.*\b(my\s+)?(id|profile|account|paye)\b/.test(
      q,
    )
  ) {
    return true;
  }

  return false;
}

export const GUEST_AUTH_REQUIRED_MESSAGE =
  'I’d love to help with that — personal records, profile IDs, and individual account details need a signed-in workspace so we can protect privacy and apply your agency permissions. Create an account or sign in to continue. Meanwhile, I can still answer general revenue questions (totals, LGA breakdowns, collection counts), or you can use the official LIRS eTax portal at https://etax.lirs.net/ for payments and assessments.';

