import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { Button, Input, PageShell, Select, StatCard, Tabs, Toggle } from '../../components'
import { useFixtures } from '../../hooks/useFixtures'
import { selectDashboard, type DashboardParams, type Totals } from '../../lib/aggregate'
import { DASH, int, money, pct } from '../../lib/format'
import { TODAY, addDays, daysBetween, formatISTTime, rangeForPreset } from '../../lib/time'
import { VERTICALS, type Vertical } from '../../types'
import { HealthCard } from './HealthCard'
import { RevenueChart } from './RevenueChart'
import { TopTables } from './TopTables'

type RangeKey = 'today' | '7d' | '30d' | 'custom'
const RANGE_TABS: { id: RangeKey; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'custom', label: 'Custom' },
]
const MAX_DAYS = 93
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

function customError(from: string, to: string): string {
  if (!DAY_RE.test(from) || !DAY_RE.test(to)) return 'Pick both dates.'
  const n = daysBetween(from, to)
  if (n < 1) return 'End date is before start date.'
  if (n > MAX_DAYS) return `At most ${MAX_DAYS} days.`
  if (to > TODAY) return 'End date is in the future.'
  return ''
}

/** URL query is the source of truth: ?range=&from=&to=&vertical=&test=1 */
function readParams(q: URLSearchParams): { key: RangeKey; params: DashboardParams } {
  const raw = q.get('range')
  const key: RangeKey = RANGE_TABS.some((t) => t.id === raw) ? (raw as RangeKey) : 'today'
  const v = q.get('vertical') ?? ''
  const vertical: Vertical | '' = (VERTICALS as readonly string[]).includes(v) ? (v as Vertical) : ''
  const includeTest = q.get('test') === '1'
  let range = rangeForPreset(key === 'today' ? 'Today' : key === '7d' ? 'Last 7 Days' : key === '30d' ? 'Last 30 Days' : 'Custom')
  if (key === 'custom') {
    const from = q.get('from') ?? range.from
    const to = q.get('to') ?? range.to
    if (!customError(from, to)) range = { preset: 'Custom', from, to }
  }
  return { key, params: { from: range.from, to: range.to, vertical, includeTest } }
}

function previousLabel(key: RangeKey, days: number): string {
  if (key === 'today' || days === 1) return 'Previous day'
  return `Previous ${days} days`
}

interface CardDef { label: string; value: (t: Totals) => string; help?: string }
const CARDS: CardDef[] = [
  { label: 'Received', value: (t) => int(t.received) },
  { label: 'Sold', value: (t) => int(t.sold) },
  { label: 'Sell-through', value: (t) => pct(t.sellThrough), help: 'Sold divided by received.' },
  { label: 'Accept rate', value: (t) => pct(t.acceptRate), help: 'Accepted posts divided by posts. Test leads excluded.' },
  { label: 'Redirect sales', value: (t) => int(t.redirectSales) },
  { label: 'Redirect opened', value: (t) => int(t.redirectOpened) },
  { label: 'Redirect %', value: (t) => (t.redirectPct === null ? DASH : pct(t.redirectPct)), help: 'Redirect opened divided by redirect sales.' },
  { label: 'Revenue', value: (t) => money(t.revenue) },
  { label: 'Avg sold price', value: (t) => money(t.avgSoldPrice), help: 'Revenue divided by sold.' },
  { label: 'EPL', value: (t) => money(t.epl), help: 'Earnings per lead: revenue divided by received.' },
  { label: 'Publisher payout', value: (t) => money(t.payout) },
  { label: 'Admin margin', value: (t) => money(t.margin), help: 'Revenue minus publisher payout.' },
]

export function DashboardPage() {
  const fixtures = useFixtures()
  const [q, setQ] = useSearchParams()
  const { key, params } = readParams(q)
  const { from, to, vertical, includeTest } = params
  const data = useMemo(() => selectDashboard(fixtures, { from, to, vertical, includeTest }), [fixtures, from, to, vertical, includeTest])
  const [refreshedAt, setRefreshedAt] = useState(() => Date.now())
  const [draft, setDraft] = useState({ from: q.get('from') ?? addDays(TODAY, -6), to: q.get('to') ?? TODAY })
  const draftError = customError(draft.from, draft.to)

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(q)
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    setQ(next, { replace: true })
  }
  const setRange = (k: RangeKey) =>
    update(k === 'custom' ? { range: k, from: draft.from, to: draft.to } : { range: k === 'today' ? null : k, from: null, to: null })
  const setDraftDay = (field: 'from' | 'to', value: string) => {
    const d = { ...draft, [field]: value }
    setDraft(d)
    if (!customError(d.from, d.to)) update({ from: d.from, to: d.to })
  }

  const days = daysBetween(params.from, params.to)
  const prevLabel = previousLabel(key, days)
  const href = `/pub-report?from=${params.from}&to=${params.to}`
  const { current, previous } = data

  return (
    <PageShell
      width="contained"
      info="Totals for the selected IST days. Each figure opens Publisher Performance for the same dates."
      actions={<Tabs label="Date range" tabs={RANGE_TABS} value={key} onChange={setRange} />}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <Select
            className="w-48"
            label="Vertical"
            value={params.vertical}
            placeholder="All verticals"
            options={[...VERTICALS]}
            onChange={(v) => update({ vertical: v })}
          />
          <div className="pb-1.5">
            <Toggle label="Include test leads" checked={params.includeTest} onChange={(v) => update({ test: v ? '1' : null })} />
          </div>
          {key === 'custom' && (
            <>
              <Input type="date" label="From" value={draft.from} max={TODAY} onChange={(e) => setDraftDay('from', e.target.value)} />
              <Input type="date" label="To" value={draft.to} max={TODAY} onChange={(e) => setDraftDay('to', e.target.value)} error={draftError} />
            </>
          )}
        </div>
        <div className="text-right text-xs text-muted">
          <div className="flex items-center justify-end gap-1 text-sm text-fg">
            <span className="num">Last refreshed: {formatISTTime(refreshedAt)} IST</span>
            <Button size="sm" variant="ghost" aria-label="Refresh" onClick={() => setRefreshedAt(Date.now())}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>
          <div>Days are counted in India time (IST).</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {CARDS.map((c) => (
          <StatCard
            key={c.label}
            label={c.label}
            value={c.value(current)}
            previous={previous.received === 0 || (c.label === 'Redirect %' && previous.redirectPct === null) ? undefined : c.value(previous)}
            previousLabel={prevLabel}
            href={href}
            help={c.help}
          />
        ))}
      </div>
      <div className="space-y-2 text-xs text-muted">
        {current.received === 0 && <p className="text-sm text-fg">No leads in this period. Try a longer range, or turn on Include test leads.</p>}
        <p>Each figure opens Publisher Performance for these dates.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        <RevenueChart points={data.series} hasData={current.received > 0} />
        <HealthCard health={data.health} />
      </div>
      <TopTables campaigns={data.campaigns} buyers={data.buyers} publishers={data.publishers} />
    </PageShell>
  )
}
