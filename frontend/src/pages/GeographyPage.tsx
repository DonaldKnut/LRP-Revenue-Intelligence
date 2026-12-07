import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { lrpApi } from '@/api/lrpApi'
import { Banner, EmptyState, Panel, Spinner } from '@/components/ui'
import { formatDateTime, formatMoney } from '@/lib/phone'
import { useQueryErrorToast } from '@/toast/useQueryErrorToast'

export function GeographyPage() {
  const [level, setLevel] = useState<'all' | 'lga' | 'ward' | 'street'>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['dashboard', 'geography'],
    queryFn: () => lrpApi.dashboardGeography(),
  })
  useQueryErrorToast(query.error, query.isError, 'Geography')

  const units = useMemo(() => {
    const list = query.data?.units ?? []
    return level === 'all' ? list : list.filter((u) => u.level === level)
  }, [query.data, level])

  const selected = units.find((u) => u.id === selectedId) ?? units[0] ?? null

  if (query.isLoading) return <Spinner label="Loading geography" />
  if (query.isError) {
    return (
      <EmptyState title="Geography unavailable">
        <p>The API did not return geographic units for your access.</p>
      </EmptyState>
    )
  }

  const data = query.data!

  return (
    <div className="page stack-lg">
      <header className="page-header">
        <div>
          <h1>Geographic intelligence</h1>
          <p className="muted">
            Boundaries and names come only from the API. Unauthorized areas are not listed.
          </p>
        </div>
      </header>

      <Banner tone="info">
        Source: {data.dataSource.label}. Fresh as of{' '}
        {formatDateTime(data.dataSource.freshnessAsOf)}. Aggregation threshold:{' '}
        {data.aggregationThreshold} collections.
      </Banner>

      <div className="toolbar" role="group" aria-label="Aggregation level">
        {(['all', 'lga', 'ward', 'street'] as const).map((l) => (
          <button
            key={l}
            type="button"
            className={level === l ? 'chip active' : 'chip'}
            onClick={() => {
              setLevel(l)
              setSelectedId(null)
            }}
          >
            {l === 'all' ? 'All levels' : l.toUpperCase()}
          </button>
        ))}
      </div>

      {units.length === 0 ? (
        <EmptyState title="No geography returned">
          The API did not return units for this filter. That may mean empty scope or suppression.
        </EmptyState>
      ) : (
        <div className="geo-layout">
          <Panel title="Table view" subtitle={`Selected level: ${level}`}>
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Authorized geographic units</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Level</th>
                    <th scope="col">Revenue</th>
                    <th scope="col">Collections</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map((u) => (
                    <tr
                      key={u.id}
                      className={selected?.id === u.id ? 'row-selected' : undefined}
                    >
                      <td>
                        <button
                          type="button"
                          className="linkish"
                          onClick={() => setSelectedId(u.id)}
                        >
                          {u.name}
                        </button>
                      </td>
                      <td>{u.level}</td>
                      <td>{formatMoney(u.totalRevenue)}</td>
                      <td>{u.collectionCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            title="Map placeholder"
            subtitle="No invented boundaries — use official GIS layers when LRP provides them."
          >
            {selected ? (
              <div className="map-card" aria-live="polite">
                <p className="brand-font map-title">{selected.name}</p>
                <p className="muted tiny">
                  Code {selected.code} · Level {selected.level}
                </p>
                <p>
                  <strong>{formatMoney(selected.totalRevenue)}</strong>
                </p>
                <p className="tiny muted">
                  Collections: {selected.collectionCount}. Parent:{' '}
                  {selected.parentId ?? 'none (top level)'}.
                </p>
                <p className="tiny">
                  Visual map tiles require an approved basemap decision from LRP.
                  Until then, this panel shows the selected API unit only.
                </p>
              </div>
            ) : (
              <EmptyState title="Select a unit" />
            )}
          </Panel>
        </div>
      )}

      <Panel title="Caveats">
        <ul className="plain-list">
          {data.caveats.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
