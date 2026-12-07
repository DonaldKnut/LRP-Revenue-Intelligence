import { PublicHomePage } from '@/pages/PublicHomePage'

/** `/` — marketing homepage. Chat UI lives at `/chat`; auth only when logging in. */
export function HomeGate() {
  return <PublicHomePage />
}
