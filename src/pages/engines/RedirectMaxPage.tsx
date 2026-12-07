import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge, Button, Card, DataTable, EmptyState, FormModal, InfoTip, PageShell, ProgressBar, Select, StatCard, Toggle,
  type Column, type FormField, type FormValues,
} from '../../components'
import { BackTo, EngineBody, ExampleData } from '../../components/engines'
import { useToast } from '../../app/providers/ToastProvider'
import { useEnginesState } from '../../engines/EnginesState'
import { useChartColors } from '../../hooks/useChartColors'
import { useFixtures } from '../../hooks/useFixtures'
import { nextRmxCode, thompsonProbs } from '../../lib/engines'
import { int, money, pct } from '../../lib/format'
import { addDays, formatDay, formatIST, TODAY } from '../../lib/time'
import type { Strategy, StrategyStatus } from '../../types/engines'

const DESC = 'RedirectMax Engine: a set of redirect strategies and the model that picks one per decision. Strategy names, rules and numbers are illustrative example data.'
const TONE: Record<StrategyStatus, 'success' | 'warn' | 'ok'> = { Active: 'success', Testing: 'warn', Paused: 'ok', Draft: 'ok' }
const isExcluded = (s: Strategy) => s.status === 'Paused' || s.status === 'Draft'

function StrategyPill({ s }: { s: Strategy }) {
  return <Badge tone={TONE[s.status]} outlined={s.status === 'Draft'}>{s.status}</Badge>
}
const days14 = Array.from({ length: 14 }, (_, i) => addDays(TODAY, i - 13))

function DecisionModel({ strategies }: { strategies: Strategy[] }) {
  const e = useFixtures().engines
  const { autoMode, setAutoMode } = useEnginesState()
  const [ctxId, setCtxId] = useState(e.banditContexts[0]?.id ?? '')
  const ctx = e.banditContexts.find((c) => c.id === ctxId)
  const arms = strategies.map((s) => {
    const lift = ctx?.lift[s.code] ?? 0
    return { code: s.code, alpha: Math.max(1, s.alpha * (1 + lift)), beta: Math.max(1, s.beta * (1 - lift)), excluded: isExcluded(s) }
  })
  const probs = useMemo(() => thompsonProbs(arms, 42 + e.banditContexts.findIndex((c) => c.id === ctxId)), [JSON.stringify(arms), ctxId]) // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = [...arms].filter((a) => !a.excluded).sort((a, b) => (probs[b.code] ?? 0) - (probs[a.code] ?? 0))[0]?.code
  const [manual, setManual] = useState('')
  const pick = autoMode ? chosen : manual || chosen
  const meanOf = (code?: string) => { const a = arms.find((x) => x.code === code); return a ? a.alpha / (a.alpha + a.beta) : 0 }
  if (!strategies.length || !e.banditContexts.length) return <Card title="Strategy decision model"><EmptyState title="No decisions yet." /></Card>
  return (
    <Card title={<span className="inline-flex items-center gap-1.5">Strategy decision model <InfoTip text="Contextual bandit using Thompson sampling: each strategy has a Beta(a, b) posterior; one value is sampled per strategy and the highest wins." /></span>} actions={<ExampleData />}>
      <div className="flex flex-wrap items-end gap-4">
        <Select className="w-80" label="Decision" value={ctxId} onChange={setCtxId} options={e.banditContexts.map((c) => ({ value: c.id, label: c.label }))} />
        <div className="pb-1.5"><Toggle label="Auto (dynamic) mode" checked={autoMode} onChange={setAutoMode} /></div>
        {autoMode ? (
          <div className="pb-1.5"><Badge tone="success">Chosen: {chosen ?? '-'}</Badge></div>
        ) : (
          <Select className="w-56" label="Manual: pick strategy" value={manual || chosen || ''} onChange={setManual} options={strategies.filter((s) => s.status !== 'Draft').map((s) => ({ value: s.code, label: `${s.code} ${s.name}` }))} />
        )}
      </div>
      {!autoMode && <p className="mt-2 text-xs text-muted">Manual choice overrides the model for this decision (demo).</p>}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_240px]">
        <div className="space-y-2" aria-label="Selection probability per strategy">
          {strategies.map((s) => {
            const p = probs[s.code] ?? 0
            return (
              <div key={s.code} className={`flex items-center gap-3 rounded-ctl px-2 py-1 text-sm ${s.code === pick ? 'bg-surface-2 font-medium' : ''}`}>
                <span className="w-14 font-mono text-xs">{s.code}</span>
                <span className="w-44 truncate">{s.name}</span>
                {isExcluded(s) ? <span className="text-xs text-muted">excluded</span> : <><ProgressBar neutral hideLabel value={p * 100} barClassName="w-48" /><span className="num w-12 text-right">{pct(p, 0)}</span></>}
              </div>
            )
          })}
        </div>
        <StatCard label="Expected acceptance" value={pct(meanOf(pick), 0)} previousLabel="Strategy" previous={pick ?? '-'} />
      </div>
      <div className="mt-4">
        <DataTable columns={[
          { id: 'c', header: 'Strategy', cell: (a) => <span className="font-mono text-xs">{a.code}</span> },
          { id: 'b', header: 'Beta(a, b)', cell: (a) => <span className="num">Beta({a.alpha.toFixed(1)}, {a.beta.toFixed(1)})</span> },
          { id: 'm', header: 'Mean', align: 'right', cell: (a) => <span className="num">{(a.alpha / (a.alpha + a.beta)).toFixed(2)}</span> },
          { id: 'o', header: 'Observations', align: 'right', cell: (a) => <span className="num">{int(a.alpha + a.beta - 2)}</span> },
        ]} rows={arms} rowKey={(a) => a.code} emptyText="No decisions yet." />
      </div>
    </Card>
  )
}

export function RedirectMaxPage() {
  const { strategies, addStrategy } = useEnginesState()
  const c = useChartColors()
  const toast = useToast()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [adding, setAdding] = useState(false)
  useEffect(() => {
    if (hash !== '#strategy-library') return
    const t = setTimeout(() => document.getElementById('strategy-library')?.scrollIntoView?.({ block: 'start' }), 400)
    return () => clearTimeout(t)
  }, [hash])
  const code = nextRmxCode(strategies)
  const totalUses = strategies.reduce((s, x) => s + x.uses, 0)
  const redirects = strategies.reduce((s, x) => s + Math.round(x.uses * x.redirectPct), 0)
  const revenue = strategies.reduce((s, x) => s + x.revenue, 0)
  const top = [...strategies].sort((a, b) => b.revenue - a.revenue)[0]
  const chart = days14.map((d, i) => ({ day: d, ...Object.fromEntries(strategies.filter((s) => !s.local).map((s) => [s.code, s.daily[i] ?? 0])) }))
  const columns: Column<Strategy>[] = [
    { id: 'code', header: 'Code', cell: (s) => <Link to={`/engines/redirectmax/strategies/${s.code}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-primary hover:underline">{s.code}</Link> },
    { id: 'name', header: 'Name', cell: (s) => s.name },
    { id: 'status', header: 'Status', cell: (s) => <StrategyPill s={s} /> },
    { id: 'uses', header: 'Uses', align: 'right', sortable: true, sortValue: (s) => s.uses, cell: (s) => <span className="num">{int(s.uses)}</span> },
    { id: 'rp', header: 'Redirect %', align: 'right', cell: (s) => <span className="num">{s.uses ? pct(s.redirectPct) : '-'}</span> },
    { id: 'epc', header: 'EPC', align: 'right', cell: (s) => <span className="num">{s.uses ? money(s.epc) : '-'}</span> },
    { id: 'rev', header: 'Revenue', align: 'right', sortable: true, sortValue: (s) => s.revenue, cell: (s) => <span className="num">{money(s.revenue)}</span> },
  ]
  const fields: FormField[] = [
    { id: 'name', label: 'Name', type: 'text', required: true },
    { id: 'description', label: 'Description', type: 'text', required: true },
    { id: 'steps', label: 'Steps (one per line)', type: 'textarea', required: true },
    { id: 'when', label: 'When to use', type: 'text' },
    { id: 'status', label: 'Status', type: 'select', options: ['Draft', 'Testing', 'Active', 'Paused'] },
  ]
  const submit = (v: FormValues) => {
    addStrategy({
      code, name: String(v.name).trim(), description: String(v.description).trim(), steps: String(v.steps).split('\n').map((x) => x.trim()).filter(Boolean),
      whenToUse: String(v.when ?? '').trim(), status: (String(v.status || 'Draft') as StrategyStatus), uses: 0, redirectPct: 0, epc: 0, revenue: 0, alpha: 1, beta: 1, daily: [], local: true,
    })
    toast({ title: `${code} added (demo)` })
  }
  return (
    <PageShell description={DESC}>
      <EngineBody>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <StatCard label="Redirects (30d)" value={int(redirects)} previousLabel="Decisions" previous={int(totalUses)} />
          <StatCard label="Redirect rate" value={totalUses ? pct(redirects / totalUses) : '-'} previousLabel="All strategies" previous="30d" />
          <StatCard label="Revenue" value={money(revenue)} previousLabel="All strategies" previous="30d" />
          <StatCard label="Top strategy" value={top ? top.code : '-'} previousLabel="By revenue" previous={top?.name ?? '-'} />
        </div>
        <Card title="Redirects by strategy" actions={<ExampleData />}>
          {strategies.length ? (
            <div className="h-60" role="img" aria-label="Stacked daily uses per strategy, last 14 days">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={c.grid} vertical={false} />
                  <XAxis dataKey="day" tickFormatter={(d: string) => formatDay(d)} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.grid }} />
                  <YAxis allowDecimals={false} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
                  <Tooltip contentStyle={{ background: c.surface, border: `1px solid ${c.grid}`, borderRadius: 6, fontSize: 12, color: c.fg }} labelFormatter={(d) => formatDay(String(d))} cursor={{ fill: c.grid, opacity: 0.4 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: c.axis }} />
                  {strategies.filter((s) => !s.local).map((s, i) => <Bar key={s.code} dataKey={s.code} stackId="a" fill={c.series[i % c.series.length]} maxBarSize={24} isAnimationActive={false} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-sm">No data for this period</p>}
        </Card>
        <div id="strategy-library" className="scroll-mt-4">
          <Card title="Strategy Library" padded={false} actions={<><ExampleData what="Example rules" /><Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>New strategy</Button></>}>
            <DataTable columns={columns} rows={strategies} rowKey={(s) => s.code} onRowClick={(s) => navigate(`/engines/redirectmax/strategies/${s.code}`)}
              emptyText="No strategies yet." emptyAction={{ label: 'New strategy', onClick: () => setAdding(true) }} />
          </Card>
        </div>
        <DecisionModel strategies={strategies} />
      </EngineBody>
      <FormModal open={adding} title={`New strategy · Code: ${code}`} fields={fields} initial={{ status: 'Draft' }} submitLabel="Add strategy" onSubmit={submit} onClose={() => setAdding(false)} />
    </PageShell>
  )
}

export function StrategyDetailPage() {
  const { code } = useParams()
  const { strategies, feedback } = useEnginesState()
  const buyers = useFixtures().buyers
  const c = useChartColors()
  const s = strategies.find((x) => x.code === code)
  if (!s)
    return (
      <PageShell heading="Strategy not found">
        <BackTo to="/engines/redirectmax" label="RedirectMax" />
        <EmptyState title="Strategy not found" />
      </PageShell>
    )
  const usage = s.daily.length ? days14.map((d, i) => ({ day: d, uses: s.daily[i] ?? 0 })) : []
  const decisions = feedback.filter((f) => f.strategy === s.code).slice(0, 25)
  const bname = (id: string) => buyers.find((b) => b.id === id)?.name ?? id
  return (
    <PageShell heading={`${s.code} ${s.name}`} actions={<><ExampleData what="Example rules" /><StrategyPill s={s} /></>}>
      <BackTo to="/engines/redirectmax" label="RedirectMax" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <StatCard label="Uses" value={int(s.uses)} previousLabel="Last" previous="30 days" />
        <StatCard label="Redirect %" value={s.uses ? pct(s.redirectPct) : '-'} previousLabel="Last" previous="30 days" />
        <StatCard label="EPC" value={s.uses ? money(s.epc) : '-'} previousLabel="Last" previous="30 days" />
        <StatCard label="Revenue" value={money(s.revenue)} previousLabel="Last" previous="30 days" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Description"><p className="text-sm">{s.description}</p></Card>
        <Card title="Rules"><ol className="list-decimal space-y-1 pl-5 text-sm">{s.steps.map((x) => <li key={x}>{x}</li>)}</ol></Card>
        <Card title="When to use"><p className="text-sm">{s.whenToUse || '-'}</p></Card>
      </div>
      <Card title="Usage, last 14 days">
        {usage.some((u) => u.uses > 0) ? (
          <div className="h-52" role="img" aria-label="Daily uses">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usage} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={c.grid} vertical={false} />
                <XAxis dataKey="day" tickFormatter={(d: string) => formatDay(d)} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.grid }} />
                <YAxis allowDecimals={false} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
                <Tooltip contentStyle={{ background: c.surface, border: `1px solid ${c.grid}`, borderRadius: 6, fontSize: 12, color: c.fg }} labelFormatter={(d) => formatDay(String(d))} />
                <Bar dataKey="uses" name="Uses" fill={c.bar} maxBarSize={24} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyState title="No usage yet." />}
      </Card>
      <Card title="Recent decisions" padded={false}>
        <DataTable columns={[
          { id: 'at', header: 'When (IST)', cell: (f) => <span className="num">{formatIST(f.at)}</span> },
          { id: 'lead', header: 'Lead', cell: (f) => <span className="font-mono text-xs">{f.leadId.slice(0, 8)}…</span> },
          { id: 'buyer', header: 'Buyer', cell: (f) => bname(f.buyerId) },
          { id: 'p', header: 'Selection probability', align: 'right', cell: (f) => <span className="num">{f.selectionProb.toFixed(2)}</span> },
          { id: 'r', header: 'Response', cell: (f) => <Badge tone={f.response === 'Yes' ? 'success' : 'ok'}>{f.response}</Badge> },
        ]} rows={decisions} rowKey={(f) => f.id} emptyText="No decisions yet." />
      </Card>
    </PageShell>
  )
}
