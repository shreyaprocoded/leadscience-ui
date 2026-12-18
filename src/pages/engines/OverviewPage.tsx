import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, CornerLeftUp } from 'lucide-react'
import { Card, PageShell } from '../../components'
import { ExampleData } from '../../components/engines'
import { useFixtures } from '../../hooks/useFixtures'
import { useEnginesState } from '../../engines/EnginesState'
import { coverage } from '../../lib/engines'
import { int, pct } from '../../lib/format'
import { formatIST } from '../../lib/time'

interface Node { key: string; title: string; blurb: string; to: string; kpi: string }

export function OverviewPage() {
  const f = useFixtures()
  const e = f.engines
  const { strategies, feedback, runs } = useEnginesState()
  const leads30 = e.dailyBySource.reduce((s, d) => s + d['Form fill'] + d['Media buying'] + d['Web scrapers'], 0)
  const avgCov = e.intelligenceLeads.length ? Math.round(e.intelligenceLeads.reduce((s, l) => s + coverage(l.fields).pct, 0) / e.intelligenceLeads.length) : null
  const auc = e.matchModels[0]?.auc
  const top = [...strategies].sort((a, b) => b.revenue - a.revenue)[0]
  const yes = feedback.length ? feedback.filter((x) => x.response === 'Yes').length / feedback.length : null
  const lastRun = runs.find((r) => r.status === 'Completed')

  const row1: Node[] = [
    { key: 'acq', title: 'Lead Acquisition', blurb: 'Form fill · Media buying · Web scrapers', to: '/engines/acquisition', kpi: `Leads 30d: ${int(leads30)}` },
    { key: 'intel', title: 'Lead Intelligence', blurb: 'Structured summary covering every field', to: '/engines/intelligence', kpi: `Avg coverage: ${avgCov === null ? '-' : `${avgCov}%`}` },
    { key: 'match', title: 'Matching & Ranking', blurb: 'XGBoost + LightGBM match, XGBoost + LambdaMART rank', to: '/engines/buyer-matching', kpi: `Match AUC: ${auc === undefined ? '-' : auc.toFixed(3)}` },
    { key: 'rmx', title: 'RedirectMax', blurb: 'Strategy RMX1 to RMX6, picked per decision', to: '/engines/redirectmax', kpi: `Top strategy: ${top ? top.code : '-'}` },
  ]
  const row2: Node[] = [
    { key: 'buyer', title: 'Buyer', blurb: 'The offer reaches the chosen buyer', to: '/buyers', kpi: `Buyers: ${int(f.buyers.length)}` },
    { key: 'accepted', title: 'Offer accepted? Yes / No', blurb: 'The response and its reason are recorded', to: '/engines/offer-feedback', kpi: `Yes rate: ${yes === null ? '-' : pct(yes, 0)}` },
    { key: 'store', title: 'Feedback store', blurb: 'Every decision with its outcome', to: '/engines/offer-feedback?tab=dataset', kpi: `Feedback records: ${int(feedback.length)}` },
    { key: 'retrain', title: 'Model retraining', blurb: 'Models learn from the feedback', to: '/engines/offer-feedback?tab=model', kpi: `Last retrain (IST): ${lastRun ? formatIST(lastRun.startedAt).slice(0, 17) : '-'}` },
  ]
  const nodeEl = (n: Node) => (
    <Link key={n.key} to={n.to} className="block min-w-0 flex-1 rounded-card border border-border bg-surface p-3 hover:bg-surface-2">
      <div className="text-sm font-medium">{n.title}</div>
      <div className="mt-0.5 text-xs text-muted">{n.blurb}</div>
      <div className="num mt-2 text-xs text-muted">{n.kpi}</div>
    </Link>
  )
  const rowEl = (nodes: Node[]) => (
    <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
      {nodes.map((n, i) => (
        <Fragment key={n.key}>
          {nodeEl(n)}
          {i < nodes.length - 1 && <ArrowRight className="mx-auto h-4 w-4 shrink-0 rotate-90 text-muted md:rotate-0" aria-hidden />}
        </Fragment>
      ))}
    </div>
  )

  return (
    <PageShell description="How a lead moves from acquisition to a recorded outcome, and how each outcome feeds the models.">
      <Card title="Pipeline" actions={<ExampleData />}>
        <div className="space-y-2" role="figure" aria-label="Engines pipeline">
          {rowEl(row1)}
          <div className="flex justify-end pr-[12%]"><ArrowDown className="h-4 w-4 text-muted" aria-hidden /></div>
          {rowEl(row2)}
          <div className="mt-2 flex items-center gap-2 rounded-ctl border border-dashed border-border px-3 py-2 text-xs text-muted">
            <CornerLeftUp className="h-4 w-4 shrink-0" aria-hidden />
            <span><span className="font-medium text-fg">Retrain</span>: Model retraining feeds back into Matching & Ranking and RedirectMax.</span>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted">
          Leads come in from form fills, media buying and web scrapers. Each lead is summarized so no field is missed, matched and ranked against buyers, and RedirectMax picks the strategy for the offer. Whether the buyer's offer is accepted, and why, is stored and used to retrain the matching, ranking and strategy models.
        </p>
      </Card>
    </PageShell>
  )
}
