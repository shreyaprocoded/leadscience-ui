import { useMemo, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Card, DataTable, PageShell, StatusPill, Tabs, useUrlTab, type Column, LinkButton } from '../../components'
import { useFixtures } from '../../hooks/useFixtures'
import { buildLookups } from '../../lib/aggregate'
import { DASH, int, money } from '../../lib/format'
import { formatET, formatIST, toIso } from '../../lib/time'
import type { BuyerId, CampaignId, IsoUtc, PixelEvent, Post } from '../../types'

const TAB_IDS = ['summary', 'posts', 'pixels', 'timeline'] as const
type TabId = (typeof TAB_IDS)[number]
const TABS: { id: TabId; label: string }[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'posts', label: 'Posts' },
  { id: 'pixels', label: 'Postback & pixel log' },
  { id: 'timeline', label: 'Timeline' },
]

/** Tab title rule (plan section 3): first 8 chars of the id plus an ellipsis. */
const shortId = (id: string) => (id.length > 8 ? `${id.slice(0, 8)}…` : id)

const pixelCols: Column<PixelEvent>[] = [
  { id: 'kind', header: 'Kind', cell: (p) => p.kind },
  { id: 'fired', header: 'Fired (IST)', cell: (p) => formatIST(p.firedAt) },
  { id: 'url', header: 'URL', cell: (p) => <span className="break-all font-mono text-xs">{p.url}</span> },
  { id: 'status', header: 'Status', align: 'right', cell: (p) => p.httpStatus },
]

function BackLink() {
  return (
    <Link to="/leads" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
      <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
      Leads
    </Link>
  )
}

export function LeadDetailPage() {
  const { id = '' } = useParams()
  const f = useFixtures()
  const lk = useMemo(() => buildLookups(f), [f])
  const lead = useMemo(() => f.leads.find((l) => l.id === id) ?? f.liveReserve.find((l) => l.id === id), [f, id])
  const [tab, setTab] = useUrlTab(TAB_IDS, 'summary')

  const posts = useMemo(() => f.posts.filter((p) => p.leadId === id).sort((a, b) => Date.parse(a.postedAt) - Date.parse(b.postedAt)), [f.posts, id])
  const pixels = useMemo(() => f.pixelEvents.filter((p) => p.leadId === id), [f.pixelEvents, id])

  const buyerName = (bid: BuyerId | undefined) => (bid ? lk.buyers.get(bid)?.name ?? bid : DASH)
  const campaignName = (cid: CampaignId | undefined) => (cid ? lk.campaigns.get(cid)?.name ?? cid : DASH)

  const postCols: Column<Post>[] = [
    { id: 'buyer', header: 'Buyer', cell: (p) => buyerName(p.buyerId) },
    { id: 'campaign', header: 'Campaign', cell: (p) => campaignName(p.campaignId) },
    { id: 'posted', header: 'Posted (IST)', cell: (p) => formatIST(p.postedAt) },
    { id: 'outcome', header: 'Outcome', cell: (p) => <StatusPill status={p.outcome} /> },
    { id: 'ms', header: 'Response ms', align: 'right', cell: (p) => int(p.responseMs) },
    { id: 'error', header: 'Error code', cell: (p) => (p.errorCode ? <span className="font-mono text-xs">{p.errorCode}</span> : DASH) },
    { id: 'price', header: 'Price', align: 'right', cell: (p) => (p.price === undefined ? DASH : money(p.price)) },
  ]

  if (!lead) {
    return (
      <PageShell heading={`Lead ${id}`} tabTitle={`Lead ${shortId(id)}`}>
        <BackLink />
        <Card>
          <p className="text-sm font-medium">Lead not found</p>
          <p className="mt-1 text-xs text-muted">
            No lead has this ID. <Link to="/leads" className="text-primary hover:underline">Back to leads</Link>
          </p>
        </Card>
      </PageShell>
    )
  }

  const received = Date.parse(lead.receivedAt)
  const timeline: { at: IsoUtc; label: string }[] = [
    { at: lead.receivedAt, label: 'Received' },
    { at: toIso(received + 400), label: lead.status === 'Filtered' ? `Filter checked: ${lead.filterReason ?? 'filtered'}` : 'Filter checked: passed' },
    ...posts.map((p) => ({ at: p.postedAt, label: `Posted to ${buyerName(p.buyerId)} (${campaignName(p.campaignId)}): ${p.outcome}` })),
    ...posts.filter((p) => p.outcome === 'Accepted').map((p) => ({ at: toIso(Date.parse(p.postedAt) + p.responseMs), label: `Sold to ${buyerName(p.buyerId)}` })),
    ...f.redirectOpens.filter((o) => o.leadId === lead.id).map((o) => ({ at: o.at, label: `Redirect opened: ${o.result}` })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))

  const summary: [string, ReactNode][] = [
    ['Vertical', lead.vertical],
    ['Publisher', lk.publishers.get(lead.publisherId)?.name ?? lead.publisherId],
    ['Channel', lk.channels.get(lead.channelId)?.name ?? lead.channelId],
    ['Campaign', campaignName(lead.campaignId)],
    ['Buyer', buyerName(lead.buyerId)],
    ['Price', lead.price === undefined ? DASH : money(lead.price)],
    ['Payout', lead.payout === undefined ? DASH : money(lead.payout)],
    ['Margin', lead.price !== undefined && lead.payout !== undefined ? money(lead.price - lead.payout) : DASH],
    ['State', lead.state],
    ['Email', lead.email],
    ['Phone', lead.phone],
    ['Test lead', lead.isTest ? 'Yes' : 'No'],
  ]
  if (lead.filterReason) summary.push(['Filter reason', lead.filterReason])
  if (lead.rejectReason) summary.push(['Reject reason', lead.rejectReason])

  return (
    <PageShell heading={`Lead ${lead.id}`} tabTitle={`Lead ${shortId(lead.id)}`} actions={<><LinkButton to={`/engines/intelligence?lead=${encodeURIComponent(lead.id)}`}>Lead Intelligence summary</LinkButton><StatusPill status={lead.status} /></>}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink />
        <span className="num text-sm text-muted">Received (ET): {formatET(lead.receivedAt)}</span>
      </div>
      <Tabs label="Lead sections" tabs={TABS.map((t) => ({ ...t, count: t.id === 'posts' ? posts.length : t.id === 'pixels' ? pixels.length : undefined }))} value={tab} onChange={setTab} />

      {tab === 'summary' && (
        <Card>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {summary.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="num text-sm">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      {tab === 'posts' && <DataTable columns={postCols} rows={posts} rowKey={(p) => p.id} emptyText="No posts for this lead." />}
      {tab === 'pixels' && <DataTable columns={pixelCols} rows={pixels} rowKey={(p) => p.id} emptyText="No postbacks or pixels fired." />}
      {tab === 'timeline' && (
        <Card>
          {timeline.length === 0 ? (
            <p className="text-sm">No events yet.</p>
          ) : (
            <ol className="relative space-y-4 border-l border-border pl-4">
              {timeline.map((e, i) => (
                <li key={i} className="relative">
                  <span aria-hidden className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                  <div className="text-sm">{e.label}</div>
                  <div className="num text-xs text-muted">{formatIST(e.at)} IST</div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}
    </PageShell>
  )
}
