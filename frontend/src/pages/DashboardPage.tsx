import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { lrpApi } from '@/api/lrpApi'
import { useAuth } from '@/auth/AuthContext'
import { Banner, EmptyState, Panel, Spinner } from '@/components/ui'
import { formatDateTime, formatMoney, roleLabel } from '@/lib/phone'
import { useQueryErrorToast } from '@/toast/useQueryErrorToast'

export function DashboardPage() {
  const { user } = useAuth()
  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => lrpApi.dashboardSummary(),
  })
  const geoQuery = useQuery({
    queryKey: ['dashboard', 'geography'],
    queryFn: () => lrpApi.dashboardGeography(),
  })
  useQueryErrorToast(summaryQuery.error, summaryQuery.isError, 'Dashboard')
  useQueryErrorToast(geoQuery.error, geoQuery.isError, 'Geography chart')

  if (summaryQuery.isLoading) return <Spinner label="Loading dashboard" />
  if (summaryQuery.isError) {
    return (
      <EmptyState title="Could not load dashboard">
        <p>Check that the API is running and you are signed in with access.</p>
      </EmptyState>
    )
  }

  const summary = summaryQuery.data!
  const chartData =
    geoQuery.data?.units
      .filter((u) => u.level === 'lga' || u.level === 'ward')
      .slice(0, 8)
      .map((u) => ({
        name: u.name,
        revenue: u.totalRevenue,
      })) ?? []

  const freshness = summary.dataSource.freshnessAsOf
  const stale =
    Date.now() - new Date(freshness).getTime() > 24 * 60 * 60 * 1000

  return (
    <div className="page stack-lg">
      <header className="page-header">
        <div>
          <h1>Intelligence dashboard</h1>
          <p className="muted">
            Observed revenue for your agency. Role shown for presentation only:{' '}
            <strong>{roleLabel(user?.role ?? '')}</strong>.
          </p>
        </div>
      </header>

      <Banner tone={stale ? 'warning' : 'info'} title="Data freshness">
        Source: {summary.dataSource.label}. Last updated{' '}
        {formatDateTime(freshness)}
        {stale ? ' — data may be stale.' : '.'}
      </Banner>

      <div className="kpi-grid">
        {summary.kpis.map((kpi) => (
          <article key={kpi.id} className="kpi">
            <p className="muted tiny">{kpi.label}</p>
            <p className="kpi-value">
              {kpi.currency ? formatMoney(kpi.value, kpi.currency) : kpi.value.toLocaleString()}
            </p>
            <p className="tiny">
              {kpi.isForecast ? (
                <span className="tag tag-forecast">Forecast</span>
              ) : (
                <span className="tag tag-measured">Measured</span>
              )}
            </p>
          </article>
        ))}
      </div>

      <Panel
        title="Authorized geography (sample)"
        subtitle="Only units returned by the API. Aggregation may hide small groups."
      >
        {geoQuery.isLoading ? <Spinner label="Loading geography" /> : null}
        {geoQuery.isError ? (
          <EmptyState title="Geography chart unavailable">
            <p>Revenue by location could not be loaded.</p>
          </EmptyState>
        ) : null}
        {geoQuery.data && chartData.length === 0 ? (
          <EmptyState title="No geographic series returned">
            Your permitted scope may be empty or below disclosure thresholds.
          </EmptyState>
        ) : null}
        {chartData.length > 0 ? (
          <div className="chart-wrap" role="img" aria-label="Revenue by geography bar chart">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d5e0dc" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatMoney(Number(v))} />
                <Bar dataKey="revenue" fill="#0b4f48" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </Panel>

      <Panel title="Definitions & caveats">
        <ul className="plain-list">
          {summary.caveats.map((c) => (
            <li key={c}>{c}</li>
          ))}
          <li>
            Geography scope: {summary.geographyScope.mode}
            {summary.geographyScope.unitCount != null
              ? ` (${summary.geographyScope.unitCount} units)`
              : ''}
          </li>
        </ul>
      </Panel>
    </div>
  )
}
