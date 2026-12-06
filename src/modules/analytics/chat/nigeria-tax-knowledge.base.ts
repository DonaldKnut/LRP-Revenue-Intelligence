export interface TaxKnowledgeChunk {
  id: string;
  title: string;
  category: string;
  body: string;
  tags: string[];
  officialHint?: string;
  didYouKnow?: string;
}

/**
 * Curated Nigerian tax / compliance corpus for grounded retrieval
 * (parity with aspnet Lrp.Application.Chat.NigeriaTaxKnowledgeBase).
 * Not a substitute for counsel — verify current FIRS / State IRS notices.
 */
export const TAX_KNOWLEDGE_CHUNKS: TaxKnowledgeChunk[] = [
  {
    id: 'constitutional-framework',
    title: 'Who taxes what in Nigeria',
    category: 'framework',
    tags: ['constitution', 'firs', 'state', 'lga', 'jurisdiction', 'federal', 'powers'],
    officialHint:
      '1999 Constitution (as amended); Taxes and Levies (Approved List for Collection) Act',
    didYouKnow:
      'Nigeria’s tax system is multi-tier: Federal (FIRS), State Internal Revenue Services, and Local Governments — confusing jurisdiction is a common compliance failure.',
    body:
      'Nigeria’s taxing powers are split across tiers of government:\n' +
      '- Federal Inland Revenue Service (FIRS): companies income tax, petroleum profits / hydrocarbon taxes, VAT (administered federally), stamp duties, tertiary education tax, and other federal taxes.\n' +
      '- State Internal Revenue Services (e.g. LIRS in Lagos): personal income tax of individuals resident in the state (PAYE for employees), direct assessment, withholding tax on individuals, land use charges/related levies, and some stamp duties.\n' +
      '- Local Governments: permitted levies on the approved list (e.g. shop rates, outdoor advertising in some contexts) — not a free-for-all of new taxes.\n' +
      'Conflict often arises when an LGA or agency invents a levy outside the approved list. Revenue officers should map each stream to a lawful head of charge.',
  },
  {
    id: 'paye-pit',
    title: 'PAYE / Personal Income Tax',
    category: 'pit',
    tags: ['paye', 'pit', 'salary', 'employee', 'employer', 'withholding', 'personal income', 'band', 'relief'],
    officialHint:
      'Personal Income Tax Act (PITA) as amended; State IRS PAYE regulations; Finance Acts',
    didYouKnow:
      'Employers are agents of the tax authority for PAYE — late remittance can attract penalties and interest even if the employee already ‘paid’ via payroll deduction.',
    body:
      'PAYE is how employees’ Personal Income Tax is collected monthly by employers and remitted to the relevant State IRS (or FIRS for certain categories).\n' +
      'Core compliance duties for employers:\n' +
      '1) Register for PAYE with the correct State IRS.\n' +
      '2) Deduct tax using current bands, reliefs, and approved computation rules (including Consolidated Relief Allowance where applicable).\n' +
      '3) Remit within the statutory timeline (commonly by the 10th of the following month — confirm current State IRS circular).\n' +
      '4) File employer returns and keep evidence of remittance.\n' +
      '5) Keep payroll, contracts, and tax computation workpapers for audit.\n' +
      'Effects of failure: back-duty assessments, penalties, interest, possible restriction of tax clearance, reputational and procurement blockers.\n' +
      'Always verify current bands and reliefs after each Finance Act — do not hard-code outdated schedules.',
  },
  {
    id: 'vat',
    title: 'Value Added Tax (VAT)',
    category: 'vat',
    tags: ['vat', '7.5', 'invoice', 'input', 'output', 'firs', 'exempt', 'zero'],
    officialHint:
      'VAT Act as amended; FIRS VAT guidelines; Finance Acts (rate commonly cited at 7.5%)',
    didYouKnow:
      'Not every receipt is VATable — exempt and zero-rated supplies are different, and misclassification is a frequent audit finding.',
    body:
      'VAT is a consumption tax administered by FIRS on taxable supplies of goods and services.\n' +
      'Typical compliance cycle:\n' +
      '- Register when required (thresholds and rules evolve — check FIRS).\n' +
      '- Charge VAT on taxable outputs; claim allowable input VAT subject to rules.\n' +
      '- Issue compliant tax invoices.\n' +
      '- File and remit on FIRS timelines (historically monthly; confirm current calendar).\n' +
      'Exempt vs zero-rated matters: exempt supplies generally do not allow input recovery the same way; zero-rated are taxable at 0% with different recovery implications.\n' +
      'Revenue intelligence angle: VAT spikes/drops by LGA or sector can signal registration gaps or under-declaration — investigate with geo/authz-safe aggregates, not taxpayer PII.',
  },
  {
    id: 'cit',
    title: 'Companies Income Tax (CIT)',
    category: 'cit',
    tags: ['cit', 'company', 'corporate', 'profit', 'firs', 'small company', 'assessable'],
    officialHint:
      'Companies Income Tax Act (CITA); Finance Acts (including small company reliefs where in force)',
    didYouKnow:
      '‘Small company’ reliefs (where available under current Finance Act definitions) can materially change effective rates — size and turnover tests matter.',
    body:
      'CIT taxes the profits of companies accruing in, derived from, brought into, or received in Nigeria (subject to sourcing rules and treaties).\n' +
      'Filing: self-assessment returns to FIRS with audited accounts where required; instalment/payment on account rules may apply.\n' +
      'Related obligations often travel with CIT: Tertiary Education Tax (TET) and, for some groups, transfer-pricing documentation.\n' +
      'Effects: CIT gaps show up in collection vs sector benchmarks; intelligence products should separate observed collections from forecasts and never invent unpaid assessments.',
  },
  {
    id: 'wht',
    title: 'Withholding Tax (WHT)',
    category: 'wht',
    tags: ['wht', 'withholding', 'contract', 'rent', 'dividend', 'interest', 'royalty', 'credit'],
    officialHint: 'PITA/CITA WHT provisions; FIRS and State IRS WHT rate circulars',
    didYouKnow:
      'WHT is usually a payment on account of the recipient’s tax — wrong rate or wrong authority (State vs FIRS) creates both under-remittance and credit disputes.',
    body:
      'WHT is deducted at source on specified payments (e.g. contracts, rent, dividends, interest, royalties — categories and rates differ and change).\n' +
      'Key controls:\n' +
      '- Correct rate for the payment type and residency of the recipient.\n' +
      '- Remit to the correct authority (individual vs corporate; State vs FIRS).\n' +
      '- Issue WHT credit notes so beneficiaries can claim credits.\n' +
      'Revenue ops: monitoring WHT vs contract awards by geography can highlight leakage, but aggregation thresholds must protect small-cell disclosure.',
  },
  {
    id: 'tin-tcc',
    title: 'TIN, registration, and Tax Clearance',
    category: 'compliance',
    tags: ['tin', 'registration', 'tcc', 'tax clearance', 'identity', 'firs', 'state'],
    officialHint: 'FIRS TIN processes; State IRS registration; Tax Clearance Certificate practice',
    didYouKnow:
      'A Tax Clearance Certificate is often a gate for government contracts and banking/regulatory processes — collection strategy and compliance enablement are linked.',
    body:
      'Tax Identification Number (TIN) uniquely identifies taxpayers across systems. Registration with FIRS and/or State IRS is foundational.\n' +
      'Tax Clearance Certificates (TCCs) evidence that returns/payments are in order for a period — requirements and issuance rules should be confirmed with the issuing authority.\n' +
      'For LRP: internal PAYE profile IDs are system identifiers for the platform — they are not official FIRS/State tax IDs unless an authorized issuer integration says so.',
  },
  {
    id: 'penalties',
    title: 'Penalties, interest, and enforcement effects',
    category: 'enforcement',
    tags: ['penalty', 'interest', 'enforcement', 'audit', 'assessment', 'distraint', 'offence'],
    officialHint:
      'Relevant tax statutes’ penalty/interest sections; FIRS/State IRS enforcement manuals',
    didYouKnow:
      'Interest often runs automatically on unpaid tax; penalties can stack separately — ‘we remitted late but in full’ can still be expensive.',
    body:
      'Typical enforcement ladder (varies by tax type and authority):\n' +
      '1) Query / additional assessment after audit or risk review.\n' +
      '2) Statutory penalties for late filing, late payment, incorrect returns, or failure to deduct/remit.\n' +
      '3) Interest on unpaid tax.\n' +
      '4) Recovery actions (demand notices, garnishee-like processes, distraint in some regimes, prosecution for offences).\n' +
      'Business effects: cash-flow shock, procurement disqualification, director/officer exposure, and loss of trust.\n' +
      'Intelligence products should frame anomalies as signals for investigation — not proven fraud — unless a competent authority has determined otherwise.',
  },
  {
    id: 'finance-acts',
    title: 'Finance Acts and keeping advice current',
    category: 'framework',
    tags: ['finance act', 'amendment', 'rate change', 'policy', 'budget'],
    officialHint: 'Annual Finance Acts; Appropriation; FIRS public notices',
    didYouKnow:
      'Many ‘permanent’ tax rules in Nigeria are actually moving targets updated almost yearly through Finance Acts.',
    body:
      'Nigeria frequently adjusts tax policy through Finance Acts tied to the federal budget cycle. Rates, thresholds, incentives, and administrative rules can change with little operational lag.\n' +
      'Robust advisory behaviour:\n' +
      '- Cite the concept and the need to check the latest Finance Act/FIRS circular.\n' +
      '- Prefer process and control guidance over frozen numeric tables when uncertain.\n' +
      '- Separate law/policy explanation from live revenue figures pulled from LRP SQL/EBS.',
  },
  {
    id: 'state-vs-federal',
    title: 'State IRS vs FIRS — practical splits',
    category: 'framework',
    tags: ['lirs', 'state irs', 'firs', 'paye', 'cit', 'conflict', 'double'],
    officialHint:
      'PITA; CITA; Taxes and Levies Approved List; judicial authorities on tax jurisdiction',
    didYouKnow:
      'Double taxation disputes often come from overlapping claims (e.g. which State gets PAYE for remote/hybrid workers) — residency and place-of-work rules matter.',
    body:
      'Rule of thumb (always verify):\n' +
      '- Company profits → FIRS (CIT).\n' +
      '- Employee PAYE → State of residence (with notable federal exceptions).\n' +
      '- VAT → FIRS.\n' +
      '- WHT → depends on the underlying tax and taxpayer type.\n' +
      'Agencies building LGA/ward dashboards should not blur federal VAT with state PAYE into one ‘tax’ KPI without labelling the legal head of charge.',
  },
  {
    id: 'employer-checklist',
    title: 'Employer compliance checklist (Nigeria)',
    category: 'compliance',
    tags: ['checklist', 'employer', 'payroll', 'compliance', 'controls', 'audit ready'],
    officialHint: 'State IRS employer guides; PITA; labour + tax intersection',
    didYouKnow:
      'Many assessments start from weak payroll master data: ghost workers, wrong residency State, or benefits-in-kind omitted from PAYE.',
    body:
      'High-value controls for employers:\n' +
      '1) Correct State IRS registration and remittance accounts.\n' +
      '2) Accurate employee residency / location coding.\n' +
      '3) Include taxable benefits and allowances per current rules.\n' +
      '4) Reconcile payroll gross → PAYE → remittance schedule monthly.\n' +
      '5) Archive payment evidence and returns.\n' +
      '6) Monitor contractors: employee vs independent contractor misclassification shifts PAYE vs WHT.\n' +
      '7) Prepare for joint labour/tax reviews after expansion or M&A.\n' +
      'LRP can support supervision with geo-aggregated collection trends — not by exposing individual payslips through the chat channel.',
  },
  {
    id: 'lga-revenue',
    title: 'LGA and IGR intelligence lens',
    category: 'igr',
    tags: ['lga', 'igr', 'levy', 'approved list', 'street', 'ward', 'collections'],
    officialHint:
      'Taxes and Levies (Approved List for Collection) Act; State/LGA bye-laws consistent with the list',
    didYouKnow:
      'Illegal or ultra vires levies create both citizen distrust and fragile IGR — sustainable revenue needs lawful heads of charge.',
    body:
      'Internally generated revenue (IGR) analysis for States/LGAs should tag each stream to a lawful levy/tax.\n' +
      'Chat + analytics design:\n' +
      '- Use authorized geography only.\n' +
      '- Suppress small cells below disclosure thresholds.\n' +
      '- Explain whether a number is observed collection, forecast, or anomaly score.\n' +
      '- Pair ‘what happened to collections in Ward X?’ with compliance context (registration drives, enforcement calendars, seasonal patterns) without naming taxpayers.',
  },
  {
    id: 'incentives',
    title: 'Incentives and special regimes (overview)',
    category: 'policy',
    tags: ['pioneer', 'incentive', 'oil', 'gas', 'free zone', 'exemption', 'relief'],
    officialHint:
      'Industrial Development (Income Tax Relief) / pioneer frameworks; oil & gas fiscal laws; export free zone rules — as applicable',
    didYouKnow:
      'Incentives reduce tax expenditure for government — intelligence should track relief uptake separately from baseline collections where data allows.',
    body:
      'Nigeria uses incentives (pioneer status, sector reliefs, free/export zones, oil & gas fiscal terms) to attract investment. Each has eligibility, certification, and clawback risks.\n' +
      'Advice posture: explain the existence and compliance conditions at a high level; send users to the granting authority for eligibility determinations. Never invent a company’s incentive status in chat.',
  },
  {
    id: 'data-ethics',
    title: 'Tax data ethics in revenue intelligence',
    category: 'ethics',
    tags: ['privacy', 'pii', 'disclosure', 'ethics', 'ndpr', 'secrecy'],
    officialHint: 'Tax secrecy provisions; NDPR; organisational data policies',
    didYouKnow:
      'Tax administrations worldwide treat taxpayer secrecy as foundational — analytics platforms must enforce it technically, not only in policy PDFs.',
    body:
      'LRP chat must:\n' +
      '- Never dump raw taxpayer PII into model prompts unless explicitly permitted by policy.\n' +
      '- Prefer aggregated, authorization-scoped metrics from SQL/EBS.\n' +
      '- Label uncertainty; distinguish law explanation from live figures.\n' +
      '- Refuse requests to bypass geography/agency authorization.\n' +
      'NDPR and tax secrecy expectations reinforce minimization, purpose limitation, and access control.',
  },
];

const MIN_TOKEN_LENGTH = 2;

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[\s\n\t,.;:?!()/-]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > MIN_TOKEN_LENGTH),
  );
}

function scoreChunk(
  chunk: TaxKnowledgeChunk,
  tokens: Set<string>,
  questionLower: string,
): number {
  let score = 0;
  for (const tag of chunk.tags) {
    if (tokens.has(tag) || questionLower.includes(tag.toLowerCase())) {
      score += 3;
    }
  }
  for (const word of tokenize(`${chunk.title} ${chunk.category}`)) {
    if (tokens.has(word)) score += 2;
  }
  for (const token of tokens) {
    if (chunk.body.toLowerCase().includes(token)) score += 1;
  }
  return score;
}

/** Ranked retrieval with a sensible default grounding set. */
export function retrieveTaxKnowledge(
  question: string,
  take = 5,
): TaxKnowledgeChunk[] {
  const tokens = tokenize(question);
  const questionLower = question.toLowerCase();
  const scored = TAX_KNOWLEDGE_CHUNKS.map((chunk) => ({
    chunk,
    score: scoreChunk(chunk, tokens, questionLower),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, take)
    .map((x) => x.chunk);

  if (scored.length === 0) {
    return TAX_KNOWLEDGE_CHUNKS.filter((c) =>
      ['constitutional-framework', 'finance-acts', 'data-ethics'].includes(c.id),
    );
  }
  return scored;
}
