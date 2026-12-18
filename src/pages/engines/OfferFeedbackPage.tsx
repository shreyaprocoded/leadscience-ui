import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge, Button, Card, ColumnsMenu, DataTable, DateRangePicker, EmptyState, ExportCsvButton, FiltersBar, Input, Modal, PageShell, ProgressBar, Select,
  StatCard, Tabs, countActive, useUrlTab, type Column, type FilterField, type FilterValues,
} from '../../components'
import { EngineBody, ExampleData } from '../../components/engines'
import { useToast } from '../../app/providers/ToastProvider'
import { useEnginesState } from '../../engines/EnginesState'
import { useChartColors } from '../../hooks/useChartColors'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures } from '../../hooks/useFixtures'
import { nextRun, predictYes } from '../../lib/engines'
import { int, pct } from '../../lib/format'
import { NOW_IST_ISO, formatIST, inRange, rangeForPreset, type DateRange } from '../../lib/time'
import { US_STATES } from '../../mocks/static'
import { VERTICALS } from '../../types'
import type { FeedbackRecord, IntelligenceLead } from '../../types/engines'

const DESC = 'Offer Feedback Engine: every decision and its outcome, used to retrain the models.'
const TABS = ['log', 'dataset', 'model'] as const
const featText = (f: FeedbackRecord['features']) => `${f.gender[0] ?? '?'} · ${f.age || '?'} · ${f.state} · $${int(f.debt)} · ${f.homeowner ? 'owns' : 'rents'}`

function useBuyerName() {
  const buyers = useFixtures().buyers
  const m = useMemo(() => new Map<string, string>(buyers.map((b) => [b.id, b.name])), [buyers])
  return (id: string) => m.get(id) ?? id
}

function ReasonChart({ title, rows }: { title: string; rows: { reason: string; count: number }[] }) {
  const c = useChartColors()
  return (
    <Card title={title}>
      {rows.length ? (
        <div className="h-48" role="img" aria-label={title}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={c.grid} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.grid }} />
              <YAxis type="category" dataKey="reason" interval={0} width={128} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: c.surface, border: `1px solid ${c.grid}`, borderRadius: 6, fontSize: 12, color: c.fg }} cursor={{ fill: c.grid, opacity: 0.4 }} />
              <Bar dataKey="count" name="Records" fill={c.bar} maxBarSize={14} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <p className="text-sm">No data for this period</p>}
    </Card>
  )
}

function snapshot(l: IntelligenceLead | undefined): FeedbackRecord['features'] {
  const v = (k: keyof IntelligenceLead['fields']) => (l && l.fields[k].state === 'filled' ? (l.fields[k] as { value: string }).value : '')
  return {
    gender: v('gender') || 'Unknown', age: Number(v('age')) || 0, state: v('state') || '-', debt: Number(v('debtAmount').replace(/[$,]/g, '')) || 0,
    homeowner: v('homeowner') === 'Yes', creditBand: v('creditBand') || 'Unknown', employment: v('employment') || 'Unknown', source: (v('source') || 'Form fill') as FeedbackRecord['features']['source'],
  }
}

const BLANK = { lead: '', offer: '', buyer: '', strategy: '', prob: '0.50', response: '', reason: '', notes: '' }

function RecordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const fx = useFixtures()
  const e = fx.engines
  const { strategies, addFeedback } = useEnginesState()
  const toast = useToast()
  const [v, setV] = useState(BLANK)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => { if (open) { setV(BLANK); setErrors({}) } }, [open])
  const lead = e.intelligenceLeads.find((l) => l.id === v.lead)
  const set = (k: keyof typeof BLANK) => (x: string) => setV((s) => ({ ...s, [k]: x, ...(k === 'response' ? { reason: '' } : {}) }))
  const submit = () => {
    const req: [keyof typeof BLANK, string][] = [['lead', 'Lead'], ['offer', 'Offer'], ['buyer', 'Buyer'], ['strategy', 'Strategy'], ['response', 'Response'], ['reason', 'Reason']]
    const errs = Object.fromEntries(req.filter(([k]) => !v[k]).map(([k, l]) => [k, `${l} is required.`]))
    setErrors(errs)
    if (Object.keys(errs).length) return
    addFeedback({
      id: `fb-local-${Math.random().toString(36).slice(2, 8)}`, at: NOW_IST_ISO, leadId: v.lead, offer: v.offer, buyerId: v.buyer as FeedbackRecord['buyerId'],
      strategy: v.strategy as FeedbackRecord['strategy'], selectionProb: Math.min(1, Math.max(0, Number(v.prob) || 0.5)),
      response: v.response as 'Yes' | 'No', reason: v.reason, features: snapshot(lead), notes: v.notes.trim() || undefined,
    })
    toast({ title: 'Feedback recorded (demo)' })
    onClose()
  }
  const sel = (k: keyof typeof BLANK, label: string, options: (string | { value: string; label: string })[]) => (
    <div>
      <Select label={`${label} *`} value={v[k]} placeholder="Select..." options={options} onChange={set(k)} />
      {errors[k] && <p className="mt-1 text-xs text-danger-fg">{errors[k]}</p>}
    </div>
  )
  return (
    <Modal open={open} onClose={onClose} title="Record feedback" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Record feedback</Button></>}>
      <div className="space-y-3">
        {sel('lead', 'Lead', e.intelligenceLeads.map((l) => ({ value: l.id, label: `${l.id.slice(0, 8)}… · ${l.vertical}` })))}
        {lead && <p className="text-xs text-muted">Lead features: {featText(snapshot(lead))}</p>}
        {sel('offer', 'Offer', e.offers)}
        {sel('buyer', 'Buyer', fx.buyers.map((b) => ({ value: b.id, label: b.name })))}
        {sel('strategy', 'Strategy', strategies.map((s) => ({ value: s.code, label: `${s.code} ${s.name}` })))}
        <Input type="number" step="0.05" min="0" max="1" label="Selection probability (0 to 1)" value={v.prob} onChange={(ev) => set('prob')(ev.target.value)} />
        {sel('response', 'Response', ['Yes', 'No'])}
        {sel('reason', 'Reason', v.response ? e.feedbackReasons[v.response as 'Yes' | 'No'] : [])}
        <Input label="Notes" value={v.notes} onChange={(ev) => set('notes')(ev.target.value)} />
      </div>
    </Modal>
  )
}

function LogTab() {
  const e = useFixtures().engines
  const { feedback } = useEnginesState()
  const name = useBuyerName()
  const [range, setRange] = useState<DateRange>(() => rangeForPreset('Last 30 Days'))
  const [filters, setFilters] = useState<FilterValues>({})
  const [hidden, setHidden] = useColumnVisibility()
  const [recording, setRecording] = useState(false)
  const rows = useMemo(() => feedback.filter((f) => inRange(Date.parse(f.at), range) && (!filters.offer || f.offer === filters.offer) && (!filters.response || f.response === filters.response) && (!filters.reason || f.reason === filters.reason)), [feedback, range, filters])
  const byReason = (resp: 'Yes' | 'No') => e.feedbackReasons[resp].map((reason) => ({ reason, count: rows.filter((r) => r.response === resp && r.reason === reason).length })).filter((x) => x.count > 0)
  const fields: FilterField[] = [
    { id: 'offer', label: 'Offer', type: 'select', options: e.offers },
    { id: 'response', label: 'Response', type: 'select', options: ['Yes', 'No'] },
    { id: 'reason', label: 'Reason', type: 'select', options: [...e.feedbackReasons.Yes, ...e.feedbackReasons.No] },
  ]
  const columns: Column<FeedbackRecord>[] = [
    { id: 'at', header: 'When (IST)', sortable: true, sortValue: (f) => f.at, cell: (f) => <span className="num whitespace-nowrap">{formatIST(f.at)}</span>, csv: (f) => formatIST(f.at) },
    { id: 'lead', header: 'Lead', cell: (f) => <span className="font-mono text-xs">{f.leadId.slice(0, 8)}…</span>, csv: (f) => f.leadId },
    { id: 'offer', header: 'Offer', hideable: true, cell: (f) => f.offer, csv: (f) => f.offer },
    { id: 'buyer', header: 'Buyer', hideable: true, cell: (f) => name(f.buyerId), csv: (f) => name(f.buyerId) },
    { id: 'strategy', header: 'Strategy', cell: (f) => <span className="font-mono text-xs">{f.strategy}</span>, csv: (f) => f.strategy },
    { id: 'prob', header: 'Selection probability', align: 'right', hideable: true, cell: (f) => <span className="num">{f.selectionProb.toFixed(2)}</span>, csv: (f) => f.selectionProb },
    { id: 'response', header: 'Response', cell: (f) => <Badge tone={f.response === 'Yes' ? 'success' : 'ok'}>{f.response}</Badge>, csv: (f) => f.response },
    { id: 'reason', header: 'Reason', cell: (f) => f.reason, csv: (f) => f.reason },
    { id: 'features', header: 'Lead features', hideable: true, cell: (f) => <span className="whitespace-nowrap text-xs">{featText(f.features)}</span>, csv: (f) => featText(f.features) },
    { id: 'notes', header: 'Notes', hideable: true, cell: (f) => f.notes ?? <span className="text-muted">-</span>, csv: (f) => f.notes ?? '' },
  ]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-wrap items-end gap-2">
          <DateRangePicker value={range} onChange={setRange} />
          <FiltersBar fields={fields} value={filters} onApply={setFilters} onClear={() => setFilters({})} />
          <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
          <ExportCsvButton filename="offer-feedback" rows={rows} columns={columns} />
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setRecording(true)}>Record feedback</Button>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ReasonChart title="Why offers were accepted" rows={byReason('Yes')} />
        <ReasonChart title="Why offers were declined" rows={byReason('No')} />
      </div>
      <DataTable columns={columns} rows={rows} rowKey={(f) => f.id} hiddenColumns={hidden} pageSize={25}
        emptyText="No feedback yet." emptyHint="Record an offer response to start the training dataset."
        filteredEmptyText="No feedback matches these filters." filtered={countActive(filters) > 0 || feedback.length > 0} />
      <RecordModal open={recording} onClose={() => setRecording(false)} />
    </div>
  )
}

interface DatasetRow { id: string; gender: string; age: number; state: string; debt_amount: number; homeowner: number; credit_band: string; employment: string; source: string; strategy: string; selection_prob: number; label: number }
function toDataset(fb: FeedbackRecord[]): DatasetRow[] {
  return fb.map((f) => ({ id: f.id, gender: f.features.gender, age: f.features.age, state: f.features.state, debt_amount: f.features.debt, homeowner: f.features.homeowner ? 1 : 0, credit_band: f.features.creditBand, employment: f.features.employment, source: f.features.source, strategy: f.strategy, selection_prob: f.selectionProb, label: f.response === 'Yes' ? 1 : 0 }))
}
const DS_KEYS = ['gender', 'age', 'state', 'debt_amount', 'homeowner', 'credit_band', 'employment', 'source', 'strategy', 'selection_prob', 'label'] as const

function DatasetTab() {
  const { feedback } = useEnginesState()
  const rows = useMemo(() => toDataset(feedback), [feedback])
  if (!rows.length) return <EmptyState title="No training rows yet." />
  const yes = rows.filter((r) => r.label === 1).length / rows.length
  const columns: Column<DatasetRow>[] = DS_KEYS.map((k) => ({ id: k, header: k, cell: (r: DatasetRow) => <span className="num font-mono text-xs">{String(r[k])}</span>, csv: (r: DatasetRow) => r[k] }))
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <StatCard label="Rows" value={int(rows.length)} previousLabel="From" previous="feedback log" />
        <StatCard label="Features" value="8" previousLabel="Plus" previous="strategy, probability" />
        <StatCard label="Yes share" value={pct(yes, 0)} previousLabel="Label" previous="1" />
        <StatCard label="No share" value={pct(1 - yes, 0)} previousLabel="Label" previous="0" />
      </div>
      <Card title="Class balance">
        <div className="text-sm">Yes {pct(yes, 0)} · No {pct(1 - yes, 0)}</div>
        <ProgressBar neutral hideLabel value={yes * 100} className="mt-2 w-full" barClassName="w-full" />
      </Card>
      <Card title="Preview" padded={false} actions={<ExportCsvButton filename="training-dataset" rows={rows} columns={columns} />}>
        <DataTable columns={columns} rows={rows.slice(0, 20)} rowKey={(r) => r.id} emptyText="No training rows yet." />
      </Card>
    </div>
  )
}

function ModelTab() {
  const fx = useFixtures()
  const e = fx.engines
  const { runs, addRun, feedback, strategies } = useEnginesState()
  const toast = useToast()
  const [progress, setProgress] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setInterval>>()
  useEffect(() => () => clearInterval(timer.current), [])
  const latest = runs.find((r) => r.status === 'Completed')
  const retrain = () => {
    setProgress(0)
    let p = 0
    timer.current = setInterval(() => {
      p += 2.5
      if (p >= 100) {
        clearInterval(timer.current)
        setProgress(null)
        const run = nextRun(runs, feedback.length, NOW_IST_ISO)
        addRun(run)
        toast({ title: `Run ${run.run} completed (demo)`, body: `Accuracy ${run.accuracy.toFixed(3)}` })
      } else setProgress(p)
    }, 100)
  }
  const [inp, setInp] = useState({ offer: e.offers[0] ?? '', vertical: VERTICALS[0] as string, buyer: fx.buyers[0]?.id ?? '', state: 'TX', strategy: 'RMX2', homeowner: 'Yes', creditBand: 'Good' })
  const [pred, setPred] = useState<number | null>(null)
  const [predicting, setPredicting] = useState(false)
  const predict = () => {
    setPredicting(true)
    setTimeout(() => { setPred(predictYes({ ...inp, homeowner: inp.homeowner === 'Yes' })); setPredicting(false) }, 400)
  }
  const noData = !runs.length
  return (
    <div className="space-y-4">
      <Card title="Offer response model" actions={<><ExampleData /><Button variant="primary" loading={progress !== null} disabled={progress !== null || !feedback.length} title={!feedback.length ? 'Needs training data' : undefined} onClick={retrain}>{progress !== null ? 'Training…' : 'Retrain'}</Button></>}>
        {latest ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <StatCard label="Current accuracy" value={latest.accuracy.toFixed(3)} previousLabel="Run" previous={String(latest.run)} />
            <StatCard label="AUC" value={latest.auc.toFixed(3)} previousLabel="Run" previous={String(latest.run)} />
            <StatCard label="F1" value={latest.f1.toFixed(3)} previousLabel="Run" previous={String(latest.run)} />
            <StatCard label="Training rows" value={int(latest.rows)} previousLabel="Dataset now" previous={int(feedback.length)} />
          </div>
        ) : <EmptyState title="No training runs yet." />}
        {progress !== null && (
          <div className="mt-4 space-y-1" aria-live="polite">
            <div className="text-sm">Training on {int(feedback.length)} rows…</div>
            <ProgressBar neutral value={progress} className="w-full" barClassName="w-full" />
          </div>
        )}
      </Card>
      <Card title="Training runs" padded={false}>
        <DataTable columns={[
          { id: 'run', header: 'Run', cell: (r) => <span className="num">Run {r.run}</span> },
          { id: 'at', header: 'Started (IST)', cell: (r) => <span className="num">{formatIST(r.startedAt)}</span> },
          { id: 'rows', header: 'Rows', align: 'right', cell: (r) => <span className="num">{int(r.rows)}</span> },
          { id: 'acc', header: 'Accuracy', align: 'right', cell: (r) => <span className="num">{r.status === 'Failed' ? '-' : r.accuracy.toFixed(3)}</span> },
          { id: 'auc', header: 'AUC', align: 'right', cell: (r) => <span className="num">{r.status === 'Failed' ? '-' : r.auc.toFixed(3)}</span> },
          { id: 'f1', header: 'F1', align: 'right', cell: (r) => <span className="num">{r.status === 'Failed' ? '-' : r.f1.toFixed(3)}</span> },
          { id: 'st', header: 'Status', cell: (r) => <Badge tone={r.status === 'Completed' ? 'success' : 'danger'}>{r.status}</Badge> },
        ]} rows={runs} rowKey={(r) => String(r.run)} emptyText="No training runs yet." />
      </Card>
      <Card title="Predict" actions={<ExampleData />}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Select label="Offer" value={inp.offer} onChange={(v) => setInp({ ...inp, offer: v })} options={e.offers} disabled={noData} />
          <Select label="Vertical" value={inp.vertical} onChange={(v) => setInp({ ...inp, vertical: v })} options={[...VERTICALS]} disabled={noData} />
          <Select label="Buyer" value={inp.buyer} onChange={(v) => setInp({ ...inp, buyer: v })} options={fx.buyers.map((b) => ({ value: b.id, label: b.name }))} disabled={noData} />
          <Select label="State" value={inp.state} onChange={(v) => setInp({ ...inp, state: v })} options={[...US_STATES]} disabled={noData} />
          <Select label="Strategy" value={inp.strategy} onChange={(v) => setInp({ ...inp, strategy: v })} options={strategies.map((s) => s.code)} disabled={noData} />
          <Select label="Homeowner" value={inp.homeowner} onChange={(v) => setInp({ ...inp, homeowner: v })} options={['Yes', 'No']} disabled={noData} />
          <Select label="Credit band" value={inp.creditBand} onChange={(v) => setInp({ ...inp, creditBand: v })} options={['Excellent', 'Good', 'Fair', 'Poor']} disabled={noData} />
          <div className="flex items-end"><Button variant="primary" loading={predicting} disabled={noData} onClick={predict}>Predict</Button></div>
        </div>
        {pred !== null && (
          <div className="mt-4">
            <div className="text-sm font-medium">Yes probability {pct(pred, 0)}</div>
            <ProgressBar neutral hideLabel value={pred * 100} className="mt-1 w-full" barClassName="w-full" />
          </div>
        )}
        <p className="mt-3 text-xs text-muted">Mock estimate from fixed coefficients. No model is called.</p>
      </Card>
    </div>
  )
}

export function OfferFeedbackPage() {
  const [tab, setTab] = useUrlTab(TABS, 'log')
  return (
    <PageShell description={DESC}>
      <Tabs label="Offer feedback views" value={tab} onChange={setTab} tabs={[{ id: 'log', label: 'Feedback log' }, { id: 'dataset', label: 'Training dataset' }, { id: 'model', label: 'Model' }]} />
      <EngineBody>{tab === 'log' ? <LogTab /> : tab === 'dataset' ? <DatasetTab /> : <ModelTab />}</EngineBody>
    </PageShell>
  )
}
