import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '@/api/client'
import { appConfig } from '@/api/config'
import { lrpApi } from '@/api/lrpApi'
import type { AnalyticsQueryResponse } from '@/api/types'
import { useAuth } from '@/auth/AuthContext'
import { Banner, Button } from '@/components/ui'
import { SendIcon } from '@/components/icons'
import { LOGO_URL } from '@/lib/brand'
import { formatDateTime, formatMoney } from '@/lib/phone'
import { chatQuestionSchema } from '@/lib/validation'

type ChatItem = {
  id: string
  role: 'user' | 'assistant'
  text: string
  payload?: AnalyticsQueryResponse
}

const SUGGESTIONS = [
  'What was total revenue last month?',
  'Show revenue by LGA for the last 30 days',
  'How many collections this year?',
  'What is the average payment recently?',
]

export function HomeChatPage() {
  const { user, logout } = useAuth()
  const [question, setQuestion] = useState('')
  const [items, setItems] = useState<ChatItem[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)
  const empty = items.length === 0

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [items, busy])

  async function ask(raw: string) {
    const parsed = chatQuestionSchema.safeParse({ question: raw })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid question')
      return
    }
    setError(null)
    setQuestion('')
    const q = parsed.data.question
    setItems((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'user', text: q },
    ])
    setBusy(true)
    try {
      const payload = await lrpApi.analyticsQuery({ question: q })
      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: assistantText(payload),
          payload,
        },
      ])
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Request failed'
      setError(message)
      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: `The API returned an error: ${message}`,
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void ask(question)
  }

  return (
    <div className="gpt-shell">
      <header className="gpt-top">
        <div className="gpt-brand">
          <img src={LOGO_URL} alt="" className="gpt-logo" />
          <div>
            <p className="display-font gpt-title">{appConfig.appName}</p>
            <p className="subtext tiny">
              {user?.agency.name ?? 'Agency'} · approved metrics only
            </p>
          </div>
        </div>
        <nav className="gpt-nav" aria-label="Workspace">
          <Link to="/app">Dashboard</Link>
          <Link to="/app/geography">Geography</Link>
          <Link to="/app/insights">Insights</Link>
          <Link to="/terms">Terms</Link>
          <Button type="button" variant="ghost" onClick={() => void logout()}>
            Log out
          </Button>
        </nav>
      </header>

      <main className="gpt-main" id="main">
        {empty ? (
          <section className="gpt-hero">
            <h1 className="display-font">Ask about approved revenue data</h1>
            <p className="subtext">
              Answers come only from the API — with the metric, period, source and
              freshness attached. Nothing is invented in the browser.
            </p>
            <div className="suggestion-grid">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="suggestion-card"
                  onClick={() => void ask(s)}
                >
                  <span aria-hidden>→</span>
                  <span>{s}</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="gpt-thread" aria-live="polite">
            {items.map((item) => (
              <article
                key={item.id}
                className={`gpt-msg ${item.role}`}
              >
                {item.role === 'assistant' ? (
                  <img src={LOGO_URL} alt="" className="gpt-avatar" />
                ) : (
                  <div className="gpt-avatar user-avatar" aria-hidden>
                    {(user?.firstName?.[0] ?? 'U').toUpperCase()}
                  </div>
                )}
                <div className="gpt-msg-body">
                  <p>{item.text}</p>
                  {item.payload?.kind === 'result' && item.payload.metricId ? (
                    <ResultCard payload={item.payload} />
                  ) : null}
                  {item.payload?.kind === 'clarification' ? (
                    <Banner tone="warning" title="Clarification">
                      {item.payload.clarificationQuestion}
                    </Banner>
                  ) : null}
                  {item.payload?.kind === 'unsupported' ? (
                    <Banner tone="danger" title="Unsupported">
                      {item.payload.message}
                    </Banner>
                  ) : null}
                </div>
              </article>
            ))}
            {busy ? <p className="subtext gpt-thinking">Retrieving approved metrics…</p> : null}
            <div ref={endRef} />
          </section>
        )}
      </main>

      <footer className="gpt-composer-wrap">
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <form className="gpt-composer" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="gpt-q">
            Ask a revenue question
          </label>
          <input
            id="gpt-q"
            className="gpt-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about approved revenue data…"
            disabled={busy}
          />
          <button
            type="submit"
            className="gpt-send"
            disabled={busy || !question.trim()}
            aria-label="Send question"
          >
            <SendIcon />
          </button>
        </form>
        <p className="composer-note subtext tiny">
          Frontend does not decide permissions. API responses remain authoritative.
          {items.length > 0 ? (
            <>
              {' '}
              <button type="button" className="linkish" onClick={() => setItems([])}>
                New chat
              </button>
            </>
          ) : null}
        </p>
      </footer>
    </div>
  )
}

function assistantText(payload: AnalyticsQueryResponse): string {
  if (payload.kind === 'clarification') {
    return payload.clarificationQuestion ?? 'Please clarify your question.'
  }
  if (payload.kind === 'unsupported') {
    return payload.message ?? 'That question is not supported.'
  }
  return payload.explanation ?? 'Results from the approved catalog.'
}

function ResultCard({ payload }: { payload: AnalyticsQueryResponse }) {
  const row = payload.result?.rows[0]
  const revenue =
    row && typeof row.totalRevenue === 'number' ? row.totalRevenue : null
  return (
    <div className="result-glass">
      <span className="tag tag-measured">Measured</span>
      <ul className="plain-list tiny">
        <li>Metric: {payload.metricId}</li>
        <li>
          Period: {payload.timeRange?.startDate} → {payload.timeRange?.endDate}
        </li>
        <li>
          Source: {payload.dataSource?.label}
          {payload.dataSource?.freshnessAsOf
            ? ` · ${formatDateTime(payload.dataSource.freshnessAsOf)}`
            : ''}
        </li>
        {revenue != null ? <li>Value: {formatMoney(revenue)}</li> : null}
      </ul>
    </div>
  )
}
