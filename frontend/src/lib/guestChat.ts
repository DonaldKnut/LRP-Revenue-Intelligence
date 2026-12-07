/** Free guest questions before auth is required. */
export const GUEST_QUESTION_LIMIT = 4

/** Bump key when the limit changes so stale session counts reset. */
const STORAGE_KEY = `lrp.guest.questionCount.v${GUEST_QUESTION_LIMIT}`

export const THINKING_STAGES = [
  'Reading your question…',
  'Normalizing terms against the approved catalog…',
  'Mapping intent to allowlisted metrics…',
  'Running the parameterized reporting query…',
  'Attaching source and freshness…',
] as const

export function getGuestQuestionCount(): number {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    const n = raw ? Number(raw) : 0
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  } catch {
    return 0
  }
}

export function getGuestQuestionsRemaining(): number {
  return Math.max(0, GUEST_QUESTION_LIMIT - getGuestQuestionCount())
}

export function incrementGuestQuestionCount(): number {
  const next = getGuestQuestionCount() + 1
  try {
    sessionStorage.setItem(STORAGE_KEY, String(next))
  } catch {
    /* ignore */
  }
  return next
}

export function resetGuestQuestionCount() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}
