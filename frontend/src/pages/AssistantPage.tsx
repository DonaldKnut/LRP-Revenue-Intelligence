import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { lrpApi } from '@/api/lrpApi'
import type { AnalyticsQueryResponse } from '@/api/types'
import { Banner, Button, Panel, TextInput } from '@/components/ui'
import { formatDateTime, formatMoney } from '@/lib/phone'
import { errorMessage } from '@/toast/errorMessage'
import { useToast } from '@/toast/ToastContext'

type ChatItem = {
  id: string
  role: 'user' | 'assistant'
  text: string
  payload?: AnalyticsQueryResponse
  at: string
}

const HISTORY_KEY = 'lrp_ri_assistant_history'

function loadHistory(): ChatItem[] {
  try {
    const raw = sessionStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    return JSON.parse(raw) as ChatItem[]
  } catch {
    return []
  }
}

export function AssistantPage() {
  const toast = useToast()
  const [question, setQuestion] = useState('')
  const [items, setItems] = useState<ChatItem[]>(() => loadHistory())
  const [busy, setBusy] = useState(false)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(HISTORY_KEY, JSON.stringify(items))
    } catch {
      /* ignore */
    }
  }, [items])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [items, busy])

  function clearHistory() {
    setItems([])
    sessionStorage.removeItem(HISTORY_KEY)
    toast.info('Conversation cleared.', 'Assistant')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const q = question.trim()
    if (!q || busy) return
    setQuestion('')
    const userItem: ChatItem = {
      id: crypto.randomUUID(),
      role: 'user',
      text: q,
      at: new Date().toISOString(),
    }
    setItems((prev) => [...prev, userItem])
    setBusy(true)
    try {
      const payload = await lrpApi.analyticsQuery({ question: q })
      const text = renderAssistantText(payload)
      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text,
          payload,
          at: new Date().toISOString(),
        },
      ])
      if (payload.kind === 'unsupported') {
        toast.warning(payload.message ?? 'Unsupported query', 'Assistant')
      }
    } catch (err) {
      const message = errorMessage(err, 'Assistant request failed')
      toast.error(message, 'Assistant')
      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: `Error from API: ${message}`,
          at: new Date().toISOString(),
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page assistant-page">
      <header className="page-header">
        <div>
          <h1>Natural-language assistant</h1>
          <p className="muted">
            Answers use only approved metrics returned by the API. Figures are never invented in the browser.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={clearHistory}>
          New conversation
        </Button>
      </header>

      <Panel title="Conversation">
        <div className="chat-log" aria-live="polite">
          {items.length === 0 ? (
            <p className="muted">
              Ask about total revenue, collections, or geography that you are authorized to see.
            </p>
          ) : null}
          {items.map((item) => (
            <article
              key={item.id}
              className={`chat-bubble ${item.role}`}
              aria-label={item.role === 'user' ? 'Your question' : 'Assistant reply'}
            >
              <p>{item.text}</p>
              {item.payload?.kind === 'result' && item.payload.metricId ? (
                <ResultMeta payload={item.payload} />
              ) : null}
              {item.payload?.kind === 'clarification' ? (
                <Banner tone="warning" title="Clarification needed">
                  {item.payload.clarificationQuestion}
                </Banner>
              ) : null}
              {item.payload?.kind === 'unsupported' ? (
                <Banner tone="danger" title="Unsupported query">
                  {item.payload.message}
                </Banner>
              ) : null}
              <p className="tiny muted">{formatDateTime(item.at)}</p>
            </article>
          ))}
          {busy ? <p className="muted">Working…</p> : null}
          <div ref={endRef} />
        </div>

        <form className="chat-compose" onSubmit={(e) => void onSubmit(e)}>
          <label className="sr-only" htmlFor="assistant-q">
            Ask a revenue question
          </label>
          <TextInput
            id="assistant-q"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. What was total revenue last month by LGA?"
            disabled={busy}
          />
          <Button type="submit" disabled={busy || !question.trim()}>
            Ask
          </Button>
        </form>
      </Panel>
    </div>
  )
}

function renderAssistantText(payload: AnalyticsQueryResponse): string {
  if (payload.kind === 'clarification') {
    return payload.clarificationQuestion ?? 'Please clarify your question.'
  }
  if (payload.kind === 'unsupported') {
    return payload.message ?? 'That question is not supported.'
  }
  return payload.explanation ?? 'Here are the results from the approved catalog.'
}

function ResultMeta({ payload }: { payload: AnalyticsQueryResponse }) {
  const row = payload.result?.rows[0]
  const revenue =
    row && typeof row.totalRevenue === 'number' ? row.totalRevenue : null

  return (
    <div className="result-meta">
      <p>
        <span className="tag tag-measured">Measured result</span>
      </p>
      <ul className="plain-list tiny">
        <li>Metric: {payload.metricId}</li>
        <li>
          Period: {payload.timeRange?.startDate} → {payload.timeRange?.endDate}
        </li>
        <li>
          Source: {payload.dataSource?.label} (fresh{' '}
          {payload.dataSource?.freshnessAsOf
            ? formatDateTime(payload.dataSource.freshnessAsOf)
            : '—'}
          )
        </li>
        {revenue != null ? <li>Value: {formatMoney(revenue)}</li> : null}
        <li>Rows returned: {payload.result?.rowCount ?? 0}</li>
      </ul>
      {payload.caveats?.length ? (
        <ul className="plain-list tiny">
          {payload.caveats.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
