import {
  isGreetingOrChitchat,
  isPersonalOrRecordDrivenQuestion,
  isTaxGuidanceQuestion,
} from '../llm/question-normalize';

export type ResponseLink = {
  id: string;
  label: string;
  href: string;
  kind: 'official' | 'app' | 'help';
  description?: string;
};

export type ResponseSuggestion = {
  id: string;
  label: string;
  prompt: string;
};

const LIRS_ETAX: ResponseLink = {
  id: 'lirs-etax',
  label: 'Open LIRS eTax',
  href: 'https://etax.lirs.net/',
  kind: 'official',
  description: 'Official Lagos tax portal for assessments and payments',
};

const LIRS_HOME: ResponseLink = {
  id: 'lirs-home',
  label: 'Visit LIRS',
  href: 'https://lirs.gov.ng/',
  kind: 'official',
  description: 'Lagos Internal Revenue Service',
};

const SIGN_IN: ResponseLink = {
  id: 'sign-in',
  label: 'Sign in',
  href: '/login',
  kind: 'app',
  description: 'Open your agency workspace',
};

const CREATE_ACCOUNT: ResponseLink = {
  id: 'register',
  label: 'Create account',
  href: '/register',
  kind: 'app',
  description: 'Get started with verified access',
};

const DEFAULT_SUGGESTIONS: ResponseSuggestion[] = [
  {
    id: 'rev-30',
    label: 'Revenue last 30 days',
    prompt: 'Summarize total revenue for the last 30 days',
  },
  {
    id: 'rev-lga',
    label: 'Revenue by LGA',
    prompt: 'Show revenue by LGA for the last 30 days',
  },
  {
    id: 'collections',
    label: 'Collection count',
    prompt: 'How many collections this year?',
  },
];

/** Ensure official portal mentions include a real URL the UI can promote. */
export function ensureOfficialUrls(text: string): string {
  if (!text) return text;
  let out = text;
  if (
    /\blirs\s*e-?tax\b/i.test(out) &&
    !/https?:\/\/etax\.lirs\.net/i.test(out)
  ) {
    out = out.replace(
      /\b(LIRS\s*e-?Tax(?:\s+portal)?)\b/gi,
      '$1 (https://etax.lirs.net/)',
    );
  }
  if (/\blirs\b/i.test(out) && !/https?:\/\/(etax\.)?lirs\./i.test(out)) {
    // Light touch — only when eTax wasn't already injected
    if (!/etax\.lirs\.net/i.test(out)) {
      out = `${out.trim()} You can open the official portal at https://etax.lirs.net/.`;
    }
  }
  return out;
}

export function inferLinks(input: {
  question: string;
  kind: string;
  text: string;
  requiresAuth?: boolean;
  guest?: boolean;
}): ResponseLink[] {
  const links: ResponseLink[] = [];
  const blob = `${input.question}\n${input.text}`.toLowerCase();

  if (input.requiresAuth) {
    links.push(SIGN_IN, CREATE_ACCOUNT);
  }

  if (
    isTaxGuidanceQuestion(input.question) ||
    /lirs|e-?tax|tax rate|assessment|pay tax|file tax|remit/.test(blob) ||
    /etax\.lirs\.net/.test(blob)
  ) {
    links.push(LIRS_ETAX, LIRS_HOME);
  }

  if (isPersonalOrRecordDrivenQuestion(input.question) && !input.requiresAuth) {
    links.push(SIGN_IN);
  }

  if (isGreetingOrChitchat(input.question) && input.guest) {
    if (!links.some((l) => l.id === LIRS_ETAX.id)) links.push(LIRS_ETAX);
  }

  // Dedupe by id
  const seen = new Set<string>();
  return links.filter((l) => {
    if (seen.has(l.id)) return false;
    seen.add(l.id);
    return true;
  });
}

export function inferSuggestions(input: {
  question: string;
  kind: string;
  requiresAuth?: boolean;
}): ResponseSuggestion[] {
  if (input.requiresAuth) {
    return DEFAULT_SUGGESTIONS.slice(0, 2);
  }
  if (isGreetingOrChitchat(input.question) || input.kind !== 'result') {
    return DEFAULT_SUGGESTIONS;
  }
  // After a measured result, offer a natural next step
  if (/lga|geography|location/.test(input.question.toLowerCase())) {
    return [
      DEFAULT_SUGGESTIONS[0],
      DEFAULT_SUGGESTIONS[2],
    ];
  }
  return [DEFAULT_SUGGESTIONS[1], DEFAULT_SUGGESTIONS[2]];
}

export function enrichAnalyticsResponse<T extends Record<string, unknown>>(
  response: T,
  question: string,
  options: { guest?: boolean } = {},
): T & {
  links: ResponseLink[];
  suggestions: ResponseSuggestion[];
} {
  const kind = String(response.kind ?? '');
  const requiresAuth = Boolean(response.requiresAuth);
  const text = String(
    response.clarificationQuestion ??
      response.message ??
      response.explanation ??
      '',
  );

  const withUrls =
    kind === 'clarification'
      ? {
          ...response,
          clarificationQuestion: ensureOfficialUrls(text),
        }
      : kind === 'unsupported'
        ? {
            ...response,
            message: ensureOfficialUrls(text),
          }
        : {
            ...response,
            explanation: ensureOfficialUrls(
              String(response.explanation ?? text),
            ),
          };

  const finalText = String(
    withUrls.clarificationQuestion ??
      withUrls.message ??
      withUrls.explanation ??
      '',
  );

  return {
    ...withUrls,
    links: inferLinks({
      question,
      kind,
      text: finalText,
      requiresAuth,
      guest: options.guest,
    }),
    suggestions: inferSuggestions({ question, kind, requiresAuth }),
  };
}
