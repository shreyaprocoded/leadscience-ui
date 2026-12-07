import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge, Card, ColumnsMenu, DataTable, DateRangePicker, EmptyState, ExportCsvButton, FiltersBar, PageShell, ProgressBar, StatCard, StatusPill,
  countActive, type Column, type FilterField, type FilterValues,
} from '../../components'
import { BackTo, EngineBody, ExampleData } from '../../components/engines'
import { useChartColors } from '../../hooks/useChartColors'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures } from '../../hooks/useFixtures'
import { int, money } from '../../lib/format'
import { formatDay, formatIST, rangeForPreset, type DateRange } from '../../lib/time'
import { SOURCE_TYPES, type AcquisitionSource, type DailyBySource } from '../../types/engines'

const DESC = 'Lead Acquisition Engine: where leads come from, by source type.'

function useTooltipStyle() {
  const c = useChartColors()
  return { contentStyle: { background: c.surface, border: `1px solid ${c.grid}`, borderRadius: 6, fontSize: 12, color: c.fg }, labelStyle: { color: c.fg } }
}

export function AcquisitionPage() {
  const f = useFixtures().engines
  const c = useChartColors()
  const tt = useTooltipStyle()
  const navigate = useNavigate()
  const [range, setRange] = useState<DateRange>(() => rangeForPreset('Last 30 Days'))
  const [filters, setFilters] = useState<FilterValues>({})
  const [hidden, setHidden] = useColumnVisibility()

  const days = useMemo(() => f.dailyBySource.filter((d) => d.day >= range.from && d.day <= range.to), [f.dailyBySource, range])
  const factor = f.dailyBySource.length ? days.length / f.dailyBySource.length : 0
  const byType = (t: (typeof SOURCE_TYPES)[number]) => days.reduce((s, d) => s + d[t], 0)
  const avgQuality = (t: string) => {
    const xs = f.sources.filter((s) => s.type === t)
    return xs.length ? Math.round(xs.reduce((s, x) => s + x.quality, 0) / xs.length) : undefined
  }
  const rows = useMemo(
    () => f.sources
      .filter((s) => !filters.type || s.type === filters.type)
      .map((s) => ({ ...s, leads: Math.round(s.leads * factor), sold: Math.round(s.sold * factor), revenue: Math.round(s.revenue * factor) })),
    [f.sources, filters, factor],
  )
  const fields: FilterField[] = [{ id: 'type', label: 'Type', type: 'select', options: SOURCE_TYPES }]
  const columns: Column<AcquisitionSource>[] = [
    { id: 'name', header: 'Source', sortable: true, sortValue: (s) => s.name, csv: (s) => s.name, cell: (s) => <Link to={`/engines/acquisition/${s.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-primary hover:underline">{s.name}</Link> },
    { id: 'type', header: 'Type', hideable: true, csv: (s) => s.type, cell: (s) => <Badge>{s.type}</Badge> },
    { id: 'leads', header: 'Leads', align: 'right', sortable: true, sortValue: (s) => s.leads, csv: (s) => s.leads, cell: (s) => <span className="num">{int(s.leads)}</span> },
    { id: 'sold', header: 'Sold', align: 'right', sortable: true, hideable: true, sortValue: (s) => s.sold, csv: (s) => s.sold, cell: (s) => <span className="num">{int(s.sold)}</span> },
    { id: 'revenue', header: 'Revenue', align: 'right', sortable: true, hideable: true, sortValue: (s) => s.revenue, csv: (s) => (s.revenue / 100).toFixed(2), cell: (s) => <span className="num">{money(s.revenue)}</span> },
    { id: 'quality', header: 'Quality score', sortable: true, hideable: true, sortValue: (s) => s.quality, csv: (s) => s.quality, cell: (s) => <div className="flex items-center gap-2"><span className="num w-7">{s.quality}</span><ProgressBar neutral hideLabel value={s.quality} /></div> },
  ]

  return (
    <PageShell description={DESC}>
      <EngineBody>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SOURCE_TYPES.map((t) => {
            const q = avgQuality(t)
            return <StatCard key={t} label={t} value={int(byType(t))} previousLabel="Quality score" previous={q === undefined ? undefined : String(q)} />
          })}
        </div>
        <Card title="Leads by source type" actions={<><ExampleData /><DateRangePicker presets={['Last 7 Days', 'Last 30 Days', 'Custom']} value={range} onChange={setRange} maxDays={30} /></>}>
          {days.length && f.sources.length ? (
            <div className="h-64" role="img" aria-label="Stacked bars of daily leads per source type">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={c.grid} vertical={false} />
                  <XAxis dataKey="day" tickFormatter={(d: string) => formatDay(d)} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.grid }} minTickGap={12} />
                  <YAxis allowDecimals={false} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
                  <Tooltip {...tt} labelFormatter={(d) => formatDay(String(d))} cursor={{ fill: c.grid, opacity: 0.4 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: c.axis }} />
                  {SOURCE_TYPES.map((t, i) => <Bar key={t} dataKey={t} stackId="a" fill={c.series[i]} maxBarSize={24} isAnimationActive={false} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-sm">No data for this period</p>}
        </Card>
        <Card title="Sources" actions={<><FiltersBar fields={fields} value={filters} onApply={setFilters} onClear={() => setFilters({})} /><ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} /><ExportCsvButton filename="acquisition-sources" rows={rows} columns={columns} /></>} padded={false}>
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(s) => s.id}
            hiddenColumns={hidden}
            defaultSort={{ id: 'leads', dir: 'desc' }}
            onRowClick={(s) => navigate(`/engines/acquisition/${s.id}`)}
            emptyText="No sources yet."
            emptyHint="Sources appear here once leads arrive."
            filteredEmptyText="No sources match these filters."
            filtered={countActive(filters) > 0}
          />
        </Card>
      </EngineBody>
    </PageShell>
  )
}

export function SourceDetailPage() {
  const { sourceId } = useParams()
  const fx = useFixtures()
  const e = fx.engines
  const c = useChartColors()
  const tt = useTooltipStyle()
  const s = e.sources.find((x) => x.id === sourceId)
  if (!s)
    return (
      <PageShell heading="Source not found">
        <BackTo to="/engines/acquisition" label="Lead Acquisition" />
        <EmptyState title="Source not found" hint="It may have been removed." />
      </PageShell>
    )
  const trend = e.dailyBySource.map((d: DailyBySource) => ({ day: d.day, leads: Math.round(d[s.type] * s.share) }))
  const q = s.qualityBreakdown
  const recent = fx.leads.slice(0, 8)
  return (
    <PageShell heading={s.name} description={`${s.type} source · Lead Acquisition Engine`}>
      <BackTo to="/engines/acquisition" label="Lead Acquisition" />
      <EngineBody>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <StatCard label="Leads" value={int(s.leads)} previousLabel="Last 30 days" previous={int(s.leads)} />
          <StatCard label="Sold" value={int(s.sold)} previousLabel="Last 30 days" previous={int(s.sold)} />
          <StatCard label="Revenue" value={money(s.revenue)} previousLabel="Last 30 days" previous={money(s.revenue)} />
          <StatCard label="Quality" value={String(s.quality)} previousLabel="Out of" previous="100" />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
          <Card title="Trend" actions={<ExampleData />}>
            <div className="h-56" role="img" aria-label="Daily leads for this source">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={c.grid} vertical={false} />
                  <XAxis dataKey="day" tickFormatter={(d: string) => formatDay(d)} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.grid }} minTickGap={12} />
                  <YAxis allowDecimals={false} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
                  <Tooltip {...tt} labelFormatter={(d) => formatDay(String(d))} />
                  <Line dataKey="leads" name="Leads" stroke={c.line} strokeWidth={2} dot={{ r: 2, fill: c.line }} type="monotone" isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Quality breakdown">
            <div className="space-y-3">
              {([['Valid phone', q.validPhone], ['Valid email', q.validEmail], ['TCPA consent', q.tcpa], ['Duplicates', q.duplicates], ['Contactable', q.contactable]] as const).map(([k, v]) => (
                <div key={k}>
                  <div className="flex justify-between text-xs"><span>{k}</span><span className="num">{v}%</span></div>
                  <ProgressBar neutral hideLabel value={v} barClassName="w-full" className="w-full" />
                </div>
              ))}
            </div>
          </Card>
        </div>
        <Card title="Recent leads" padded={false}>
          <DataTable
            columns={[
              { id: 'at', header: 'Received (IST)', cell: (l) => <span className="num">{formatIST(l.receivedAt)}</span> },
              { id: 'id', header: 'Lead', cell: (l) => <Link to={`/leads/${l.id}`} className="font-mono text-xs text-primary hover:underline">{l.id.slice(0, 8)}…</Link> },
              { id: 'v', header: 'Vertical', cell: (l) => l.vertical },
              { id: 'st', header: 'Status', cell: (l) => <StatusPill status={l.status} /> },
              { id: 'p', header: 'Price', align: 'right', cell: (l) => <span className="num">{l.price === undefined ? '-' : money(l.price)}</span> },
            ]}
            rows={recent}
            rowKey={(l) => l.id}
            emptyText="No leads from this source yet."
          />
        </Card>
      </EngineBody>
    </PageShell>
  )
}
