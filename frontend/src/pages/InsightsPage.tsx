import { useQuery } from '@tanstack/react-query'
import { lrpApi } from '@/api/lrpApi'
import { EmptyState, Panel, Spinner } from '@/components/ui'
import { formatDateTime, formatMoney } from '@/lib/phone'
import { useQueryErrorToast } from '@/toast/useQueryErrorToast'

export function InsightsPage() {
  const forecasts = useQuery({
    queryKey: ['forecasts'],
    queryFn: () => lrpApi.forecasts(),
  })
  const anomalies = useQuery({
    queryKey: ['anomalies'],
    queryFn: () => lrpApi.anomalies(),
  })
  useQueryErrorToast(forecasts.error, forecasts.isError, 'Forecasts')
  useQueryErrorToast(anomalies.error, anomalies.isError, 'Anomalies')

  return (
    <div className="page stack-lg">
      <header className="page-header">
        <div>
          <h1>Forecasts & anomalies</h1>
          <p className="muted">
            Forecasts are projections, not observed facts. Anomalies are statistical signals.
          </p>
        </div>
      </header>

      <Panel title="Forecasts" subtitle="Clearly labeled model projections">
        {forecasts.isLoading ? <Spinner label="Loading forecasts" /> : null}
        {forecasts.isError ? (
          <EmptyState title="Forecasts unavailable">
            <p>Could not load projections from the API.</p>
          </EmptyState>
        ) : null}
        {forecasts.data?.items.length === 0 ? (
          <EmptyState title="No forecasts returned" />
        ) : null}
        <div className="insight-grid">
          {forecasts.data?.items.map((item) => (
            <article key={item.runId} className="insight-card forecast">
              <p>
                <span className="tag tag-forecast">Forecast</span>
              </p>
              <h3>{item.metricId}</h3>
              <p className="kpi-value">
                {item.projectedValue != null
                  ? formatMoney(item.projectedValue)
                  : '—'}
              </p>
              <ul className="plain-list tiny">
                <li>
                  Method: {item.method} v{item.modelVersion}
                </li>
                <li>
                  Period: {String(item.period.start).slice(0, 10)} →{' '}
                  {String(item.period.end).slice(0, 10)}
                </li>
                {item.confidenceInterval ? (
                  <li>
                    Confidence: {formatMoney(item.confidenceInterval.low)} –{' '}
                    {formatMoney(item.confidenceInterval.high)}
                  </li>
                ) : null}
                <li>Generated: {formatDateTime(String(item.generatedAt))}</li>
              </ul>
              <ul className="plain-list tiny">
                {item.caveats.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Panel>

      <Panel title="Anomalies" subtitle="Not confirmed incidents">
        {anomalies.isLoading ? <Spinner label="Loading anomalies" /> : null}
        {anomalies.isError ? (
          <EmptyState title="Anomalies unavailable">
            <p>Could not load anomaly signals from the API.</p>
          </EmptyState>
        ) : null}
        {anomalies.data?.items.length === 0 ? (
          <EmptyState title="No anomalies returned" />
        ) : null}
        <div className="insight-grid">
          {anomalies.data?.items.map((item) => (
            <article key={item.runId} className="insight-card anomaly">
              <p>
                <span className="tag tag-anomaly">Anomaly · {item.severity}</span>
              </p>
              <h3>{item.metricId}</h3>
              <p className="kpi-value">
                {item.observedValue != null
                  ? formatMoney(item.observedValue)
                  : '—'}
              </p>
              <ul className="plain-list tiny">
                <li>
                  Method: {item.method} v{item.modelVersion}
                </li>
                <li>
                  Period: {String(item.period.start).slice(0, 10)} →{' '}
                  {String(item.period.end).slice(0, 10)}
                </li>
                {item.expectedRange ? (
                  <li>
                    Expected: {formatMoney(item.expectedRange.low)} –{' '}
                    {formatMoney(item.expectedRange.high)}
                  </li>
                ) : null}
                <li>Generated: {formatDateTime(String(item.generatedAt))}</li>
              </ul>
              <ul className="plain-list tiny">
                {item.caveats.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  )
}
