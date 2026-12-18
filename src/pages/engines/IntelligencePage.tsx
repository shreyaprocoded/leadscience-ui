import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Minus, RefreshCw } from 'lucide-react'
import { Button, Card, DateRangePicker, EmptyState, PageShell, ProgressBar, Select, StatCard, Tabs } from '../../components'
import { EngineBody, ExampleData, QwenBadge } from '../../components/engines'
import { useFixtures } from '../../hooks/useFixtures'
import { buildSummary, coverage, leadSummary, summarizeInputs } from '../../lib/engines'
import { pct } from '../../lib/format'
import { inRange, rangeForPreset, type DateRange } from '../../lib/time'
import { FIELD_LABELS } from '../../mocks/engines'
import { VERTICALS } from '../../types'
import type { FieldDef, IntelligenceLead } from '../../types/engines'

const DESC = 'Lead Intelligence Engine: every lead is summarized against a fixed field schema so no main point is missed.'
const TABS = ['lead', 'data'] as const
const GROUPS: FieldDef['group'][] = ['Identity', 'Contact', 'Financial', 'Compliance', 'Source']

/** 1.5 s mock "regenerate": cycles the canned variants. */
function useRegenerate(resetKey: string) {
  const [variant, setVariant] = useState(0)
  const [busy, setBusy] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => { setVariant(0); setBusy(false); clearTimeout(t.current) }, [resetKey])
  useEffect(() => () => clearTimeout(t.current), [])
  const run = () => {
    setBusy(true)
    t.current = setTimeout(() => { setVariant((v) => (v + 1) % 3); setBusy(false) }, 1500)
  }
  return { variant, busy, run }
}

function SummaryCard({ paragraph, insights, busy, onRegenerate, disabled }: { paragraph: string; insights: string[]; busy: boolean; onRegenerate: () => void; disabled?: boolean }) {
  return (
    <Card title="Summary" actions={<><QwenBadge /><Button size="sm" icon={RefreshCw} loading={busy} disabled={disabled} onClick={onRegenerate}>Regenerate</Button></>}>
      <div className={busy ? 'opacity-50' : undefined} aria-live="polite">
        <p className="text-sm">{paragraph}</p>
        <div className="mt-3 text-xs font-medium text-muted">Key insights</div>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{insights.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
      <p className="mt-3 text-xs text-muted">Mock summary text. No model is called.</p>
    </Card>
  )
}

function LeadTab({ leads, schema }: { leads: IntelligenceLead[]; schema: FieldDef[] }) {
  const [params, setParams] = useSearchParams()
  const id = params.get('lead') ?? leads[0]?.id ?? ''
  const lead = leads.find((l) => l.id === id)
  const regen = useRegenerate(id)
  if (!leads.length) return <EmptyState title="No leads to summarize yet." hint="Summaries appear once leads arrive." />
  const setLead = (v: string) => { const p = new URLSearchParams(params); p.set('lead', v); p.delete('tab'); setParams(p, { replace: true }) }
  return (
    <div className="space-y-4">
      <Select className="w-80" label="Lead" value={lead ? id : ''} placeholder={lead ? undefined : 'Pick a lead'} onChange={setLead}
        options={leads.map((l) => ({ value: l.id, label: `${l.id.slice(0, 8)}… · ${l.vertical}` }))} />
      {!lead ? (
        <EmptyState title="No summary for this lead." hint={<Link to="/leads" className="text-primary hover:underline">Go to Leads</Link>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <LeadChecklist lead={lead} schema={schema} />
          <SummaryCard {...leadSummary(lead, FIELD_LABELS, regen.variant)} busy={regen.busy} onRegenerate={regen.run} />
        </div>
      )}
    </div>
  )
}

function LeadChecklist({ lead, schema }: { lead: IntelligenceLead; schema: FieldDef[] }) {
  const cov = coverage(lead.fields)
  return (
    <Card title="Structured summary" actions={<span className="num text-sm">Coverage {cov.pct}% · {cov.filled} of {cov.total} fields</span>}>
      <ProgressBar neutral hideLabel value={cov.pct} className="w-full" barClassName="w-full" />
      <div className="mt-3 space-y-3">
        {GROUPS.map((g) => (
          <div key={g}>
            <div className="text-xs font-medium text-muted">{g}</div>
            <ul className="mt-1 divide-y divide-border">
              {schema.filter((f) => f.group === g).map((f) => {
                const v = lead.fields[f.key]
                return (
                  <li key={f.key} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                    <span>{f.label}</span>
                    <span className="flex items-center gap-2">
                      {v.state === 'filled' ? <span className="num">{v.value}</span> : <span className="text-muted">Missing</span>}
                      {v.state === 'filled'
                        ? <Check className="h-4 w-4 text-success-fg" aria-label="covered" />
                        : <Minus className="h-4 w-4 text-muted" aria-label="missing" />}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  )
}

function DataTab({ leads }: { leads: IntelligenceLead[] }) {
  const [range, setRange] = useState<DateRange>(() => rangeForPreset('Last 7 Days'))
  const [vertical, setVertical] = useState('')
  const sel = useMemo(() => leads.filter((l) => inRange(Date.parse(l.receivedAt), range) && (!vertical || l.vertical === vertical)), [leads, range, vertical])
  const regen = useRegenerate(`${range.from}_${range.to}_${vertical}`)
  const stats = summarizeInputs(sel, FIELD_LABELS)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <DateRangePicker value={range} onChange={setRange} />
        <Select className="w-48" label="Vertical" value={vertical} placeholder="All verticals" options={[...VERTICALS]} onChange={setVertical} />
      </div>
      {!sel.length ? (
        <EmptyState title="No leads to summarize yet." hint="Summaries appear once leads arrive." />
      ) : (
        <>
          <Card title="Input stats" actions={<ExampleData />}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-6">
              <StatCard label="Leads" value={String(stats.leads)} previousLabel="In range" previous={String(stats.leads)} />
              <StatCard label="Average field coverage" value={`${stats.avgCoverage}%`} previousLabel="Fields" previous="16" />
              <StatCard label="Most-missing field" value={stats.mostMissing} previousLabel="Ask earlier" previous="in the form" />
              <StatCard label="Sold share" value={pct(stats.soldShare, 0)} previousLabel="Of leads" previous="in range" />
              <StatCard label="Top state" value={stats.topState} previousLabel="By leads" previous="count" />
              <StatCard label="Top vertical" value={stats.topVertical} previousLabel="By leads" previous="count" />
            </div>
          </Card>
          <SummaryCard {...buildSummary(stats, regen.variant)} busy={regen.busy} onRegenerate={regen.run} />
        </>
      )}
    </div>
  )
}

export function IntelligencePage() {
  const e = useFixtures().engines
  const [params, setParams] = useSearchParams()
  // `?lead=` forces the Lead tab (cross-link from Lead detail).
  const active: (typeof TABS)[number] = params.get('lead') ? 'lead' : params.get('tab') === 'data' ? 'data' : 'lead'
  const setTab = (t: (typeof TABS)[number]) => setParams(t === 'data' ? { tab: 'data' } : {}, { replace: true })
  return (
    <PageShell description={DESC} actions={<QwenBadge />}>
      <Tabs label="Lead Intelligence views" value={active} onChange={setTab} tabs={[{ id: 'lead', label: 'Lead' }, { id: 'data', label: 'Leads data' }]} />
      <EngineBody>
        {active === 'lead' ? <LeadTab leads={e.intelligenceLeads} schema={e.fieldSchema} /> : <DataTab leads={e.intelligenceLeads} />}
      </EngineBody>
    </PageShell>
  )
}
