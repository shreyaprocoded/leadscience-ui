import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Minus, Pause, Play, RotateCcw, StepForward } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge, Button, Card, DataTable, EmptyState, ExportCsvButton, FiltersBar, Input, PageShell, ProgressBar, Select, StatCard, Tabs, countActive, useUrlTab,
  type Column, type FilterField, type FilterValues,
} from '../../components'
import { EngineBody, ExampleData } from '../../components/engines'
import { useChartColors } from '../../hooks/useChartColors'
import { useFixtures } from '../../hooks/useFixtures'
import { ensemble, rankByScore, rankDeltas } from '../../lib/engines'
import { cn } from '../../lib/classnames'
import { formatIST } from '../../lib/time'
import { int } from '../../lib/format'
import type { MatchPair, ModelCardData } from '../../types/engines'

const DESC = 'Buyer Matching & Ranking Engine: which buyers will accept a lead, and in what order to offer it.'
const TABS = ['matching', 'ranking'] as const
const f3 = (x: number) => x.toFixed(3)

function useBuyerName() {
  const buyers = useFixtures().buyers
  const m = useMemo(() => new Map<string, string>(buyers.map((b) => [b.id, b.name])), [buyers])
  return (id: string) => m.get(id) ?? id
}

function ModelCard({ m }: { m: ModelCardData }) {
  return (
    <Card title={m.name} actions={<ExampleData />}>
      <div className="text-xs text-muted">{m.version} · Trained (IST) {formatIST(m.trainedAt)} · {int(m.rows)} rows</div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {([['AUC', m.auc], ['Precision', m.precision], ['Recall', m.recall]] as const).map(([k, v]) => (
          <div key={k}><div className="text-xs text-muted">{k}</div><div className="num text-stat font-semibold">{f3(v)}</div></div>
        ))}
      </div>
    </Card>
  )
}

function MatchingTab() {
  const e = useFixtures().engines
  const name = useBuyerName()
  const c = useChartColors()
  const [threshold, setThreshold] = useState(e.ensemble.threshold)
  const [model, setModel] = useState<'xgb' | 'lgb'>('xgb')
  const [filters, setFilters] = useState<FilterValues>({})
  const cfg = { ...e.ensemble, threshold }
  type Row = MatchPair & { score: number; match: boolean }
  const rows: Row[] = useMemo(
    () => e.matchPairs.map((p) => ({ ...p, ...ensemble(p, cfg) })).filter((r) => (!filters.lead || r.leadId === filters.lead) && (!filters.match || (filters.match === 'Yes') === r.match)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [e.matchPairs, threshold, filters],
  )
  if (!e.matchPairs.length) return <EmptyState title="No match scores yet." />
  const leadIds = [...new Set(e.matchPairs.map((p) => p.leadId))]
  const fields: FilterField[] = [
    { id: 'lead', label: 'Lead', type: 'select', options: leadIds.map((id) => ({ value: id, label: `${id.slice(0, 8)}…` })) },
    { id: 'match', label: 'Match', type: 'select', options: ['Yes', 'No'] },
  ]
  const columns: Column<Row>[] = [
    { id: 'lead', header: 'Lead', cell: (r) => <span className="font-mono text-xs">{r.leadId.slice(0, 8)}…</span>, csv: (r) => r.leadId },
    { id: 'buyer', header: 'Buyer', cell: (r) => name(r.buyerId), csv: (r) => name(r.buyerId), sortable: true, sortValue: (r) => name(r.buyerId) },
    { id: 'xgb', header: 'XGBoost score', align: 'right', sortable: true, sortValue: (r) => r.xgb, cell: (r) => <span className="num">{f3(r.xgb)}</span>, csv: (r) => r.xgb },
    { id: 'lgb', header: 'LightGBM score', align: 'right', sortable: true, sortValue: (r) => r.lgb, cell: (r) => <span className="num">{f3(r.lgb)}</span>, csv: (r) => r.lgb },
    { id: 'score', header: 'Ensemble score', align: 'right', sortable: true, sortValue: (r) => r.score, cell: (r) => <span className="num font-medium">{f3(r.score)}</span>, csv: (r) => r.score },
    { id: 'match', header: 'Match', cell: (r) => <Badge tone={r.match ? 'success' : 'ok'}>{r.match ? 'Yes' : 'No'}</Badge>, csv: (r) => (r.match ? 'Yes' : 'No') },
  ]
  const fi = [...e.featureImportance].sort((a, b) => b[model] - a[model])
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{e.matchModels.map((m) => <ModelCard key={m.name} m={m} />)}</div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_1fr]">
        <Card title="Ensemble">
          <p className="text-sm">Weights: XGBoost {e.ensemble.wXgb.toFixed(2)} · LightGBM {e.ensemble.wLgb.toFixed(2)}</p>
          <p className="mt-1 text-xs text-muted">Ensemble score = 0.55 × XGBoost + 0.45 × LightGBM. A buyer matches when the score is at or above the threshold.</p>
          <Input className="mt-3 w-40" type="number" step="0.05" min="0" max="1" label="Match threshold" value={threshold}
            onChange={(ev) => { const v = Number(ev.target.value); if (!Number.isNaN(v)) setThreshold(Math.min(1, Math.max(0, v))) }} />
        </Card>
        <Card title="Feature importance" actions={<><ExampleData /><Tabs size="sm" label="Model" value={model} onChange={setModel} tabs={[{ id: 'xgb', label: 'XGBoost' }, { id: 'lgb', label: 'LightGBM' }]} /></>}>
          <div className="h-72" role="img" aria-label="Feature importance bars">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fi} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={c.grid} horizontal={false} />
                <XAxis type="number" tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.grid }} />
                <YAxis type="category" dataKey="feature" interval={0} width={96} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: c.surface, border: `1px solid ${c.grid}`, borderRadius: 6, fontSize: 12, color: c.fg }} cursor={{ fill: c.grid, opacity: 0.4 }} />
                <Bar dataKey={model} name="Importance" fill={c.bar} maxBarSize={14} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <Card title="Match scores" padded={false} actions={<><FiltersBar fields={fields} value={filters} onApply={setFilters} onClear={() => setFilters({})} /><ExportCsvButton filename="match-scores" rows={rows} columns={columns} /></>}>
        <DataTable columns={columns} rows={rows} rowKey={(r) => `${r.leadId}_${r.buyerId}`} pageSize={25} defaultSort={{ id: 'score', dir: 'desc' }}
          emptyText="No match scores yet." filteredEmptyText="No match scores match these filters." filtered={countActive(filters) > 0} />
      </Card>
    </div>
  )
}

function ProgressiveReranking() {
  const e = useFixtures().engines
  const name = useBuyerName()
  const [leadId, setLeadId] = useState(e.progressiveLeads[0]?.leadId ?? '')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const t = useRef<ReturnType<typeof setInterval>>()
  const pl = e.progressiveLeads.find((p) => p.leadId === leadId)
  const last = pl ? pl.steps.length - 1 : 0
  useEffect(() => { setStep(0); setPlaying(false) }, [leadId])
  useEffect(() => {
    if (!playing) return
    t.current = setInterval(() => setStep((s) => (s >= last ? s : s + 1)), 900)
    return () => clearInterval(t.current)
  }, [playing, last])
  useEffect(() => { if (step >= last) setPlaying(false) }, [step, last])
  if (!pl) return null
  const cur = pl.steps[step]!.scores
  const prev = pl.steps[Math.max(0, step - 1)]!.scores
  const order = rankByScore(cur)
  const prevOrder = rankByScore(prev)
  const deltas = rankDeltas(prevOrder, order)
  const added = pl.steps.slice(1, step + 1).map((s) => s.field)
  const next = pl.steps[step + 1]?.field
  const ROW = 40
  return (
    <Card title="Progressive re-ranking" actions={<ExampleData />}>
      <p className="text-xs text-muted">Buyers are re-scored and re-ordered each time a lead field becomes known.</p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Select className="w-72" label="Lead" value={leadId} onChange={setLeadId} options={e.progressiveLeads.map((p) => ({ value: p.leadId, label: p.label }))} />
        <Button icon={StepForward} disabled={step >= last} onClick={() => setStep((s) => Math.min(last, s + 1))}>Step</Button>
        <Button icon={playing ? Pause : Play} disabled={!playing && step >= last} onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</Button>
        <Button icon={RotateCcw} variant="ghost" onClick={() => { setPlaying(false); setStep(0) }}>Reset</Button>
        <span className="num pb-1.5 text-sm">Step {step} of {last}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {added.length ? added.map((x) => <Badge key={x} tone="success">{x}</Badge>) : <span className="text-xs text-muted">Baseline: no fields added yet.</span>}
      </div>
      {next && <p className="mt-1 text-xs text-muted">Next: {next}</p>}
      <span className="sr-only" aria-live="polite">{step > 0 ? `Step ${step}: added ${pl.steps[step]!.field}. Top buyer: ${name(order[0] ?? '')}.` : ''}</span>
      <div className="relative mt-3 rounded-card border border-border" style={{ height: order.length * ROW }}>
        {Object.keys(cur).map((id) => {
          const rank = order.indexOf(id)
          const d = step === 0 ? 0 : deltas[id] ?? 0
          const sd = step === 0 ? 0 : (cur[id] ?? 0) - (prev[id] ?? 0)
          return (
            <div key={id} className="absolute inset-x-0 flex items-center gap-3 border-b border-border px-3 text-sm transition-transform duration-300 motion-reduce:transition-none" style={{ height: ROW, transform: `translateY(${rank * ROW}px)` }}>
              <span className="num w-6 text-muted">{rank + 1}</span>
              <span className="w-12">
                {d > 0 ? <span className="inline-flex items-center text-success-fg"><ArrowUp className="h-3.5 w-3.5" aria-hidden />{d}</span>
                  : d < 0 ? <span className="inline-flex items-center text-danger-fg"><ArrowDown className="h-3.5 w-3.5" aria-hidden />{-d}</span>
                  : <Minus className="h-3.5 w-3.5 text-muted" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1 truncate">{name(id)}</span>
              <span className="num w-14 text-right">{f3(cur[id] ?? 0)}</span>
              <span className={cn('num w-14 text-right text-xs', sd > 0 ? 'text-success-fg' : sd < 0 ? 'text-danger-fg' : 'text-muted')}>{step === 0 ? '' : `${sd >= 0 ? '+' : ''}${sd.toFixed(2)}`}</span>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function RankingTab() {
  const e = useFixtures().engines
  const name = useBuyerName()
  const [leadId, setLeadId] = useState(e.rankingLeads[0]?.leadId ?? '')
  const [model, setModel] = useState<'xgb' | 'lambdamart'>('lambdamart')
  if (!e.rankingLeads.length) return <EmptyState title="No ranking data yet." />
  const rl = e.rankingLeads.find((r) => r.leadId === leadId) ?? e.rankingLeads[0]!
  const scores = rl.scores[model]
  const ranked = rankByScore(scores).map((id, i) => ({ id, rank: i + 1, score: scores[id] ?? 0 }))
  const metrics = e.rankerMetrics.find((m) => (model === 'xgb' ? m.model === 'XGBoost ranker' : m.model === 'LambdaMART'))
  const best = (k: 'ndcg5' | 'ndcg10' | 'map') => Math.max(...e.rankerMetrics.map((m) => m[k]))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Select className="w-72" label="Lead" value={rl.leadId} onChange={setLeadId} options={e.rankingLeads.map((r) => ({ value: r.leadId, label: `${r.leadId.slice(0, 8)}…` }))} />
        <Tabs size="sm" label="Ranking model" value={model} onChange={setModel} tabs={[{ id: 'xgb', label: 'XGBoost ranker' }, { id: 'lambdamart', label: 'LambdaMART' }]} />
        <ExampleData />
      </div>
      {metrics && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard label="NDCG@5" value={f3(metrics.ndcg5)} previousLabel="Model" previous={metrics.model} />
          <StatCard label="NDCG@10" value={f3(metrics.ndcg10)} previousLabel="Model" previous={metrics.model} />
          <StatCard label="MAP" value={f3(metrics.map)} previousLabel="Model" previous={metrics.model} />
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Ranked buyers" padded={false}>
          <DataTable columns={[
            { id: 'rank', header: 'Rank', cell: (r) => <span className="num">{r.rank}</span> },
            { id: 'buyer', header: 'Buyer', cell: (r) => name(r.id) },
            { id: 'score', header: 'Score', cell: (r) => <div className="flex items-center gap-2"><span className="num w-12">{f3(r.score)}</span><ProgressBar neutral hideLabel value={r.score * 100} /></div> },
          ]} rows={ranked} rowKey={(r) => r.id} emptyText="No ranking data yet." />
        </Card>
        <Card title="Model comparison" padded={false}>
          <DataTable columns={[
            { id: 'm', header: 'Model', cell: (m) => m.model },
            ...(['ndcg5', 'ndcg10', 'map'] as const).map((k) => ({ id: k, header: k === 'ndcg5' ? 'NDCG@5' : k === 'ndcg10' ? 'NDCG@10' : 'MAP', align: 'right' as const, cell: (m: (typeof e.rankerMetrics)[number]) => <span className={cn('num', m[k] === best(k) && 'font-semibold')}>{f3(m[k])}</span> })),
            { id: 'v', header: 'Version', cell: (m) => <span className="font-mono text-xs">{m.version}</span> },
          ]} rows={e.rankerMetrics} rowKey={(m) => m.model} emptyText="No models yet." />
        </Card>
      </div>
      <ProgressiveReranking />
    </div>
  )
}

export function BuyerMatchingPage() {
  const [tab, setTab] = useUrlTab(TABS, 'matching')
  return (
    <PageShell description={DESC}>
      <Tabs label="Matching and ranking" value={tab} onChange={setTab} tabs={[{ id: 'matching', label: 'Matching · XGBoost + LightGBM' }, { id: 'ranking', label: 'Ranking · XGBoost + LambdaMART' }]} />
      <EngineBody>{tab === 'matching' ? <MatchingTab /> : <RankingTab />}</EngineBody>
    </PageShell>
  )
}
