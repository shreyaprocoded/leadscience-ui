import { useMemo } from 'react'
import { DataTable, ExportCsvButton, PageShell, ProgressBar, StatusPill, Tabs, useUrlTab, type Column } from '../../components'
import { useFixtures } from '../../hooks/useFixtures'
import { DASH, int, money, pct, safeDiv } from '../../lib/format'
import { formatIST, NOW_MS } from '../../lib/time'
import type { Buyer, Cap, CapOutEvent } from '../../types'

const TABS = ['live', 'history', 'summary'] as const
type Tab = (typeof TABS)[number]
const DAY = 86_400_000

const usage = (c: Cap) => safeDiv(c.used, c.limit) * 100
const amount = (c: Cap, n: number) => (c.metric === 'Revenue' ? money(n) : int(n))

interface SummaryRow { buyer: Buyer; caps: number; avgUsage: number; cappedNow: number; capOuts30d: number }

export function CapOutsPage() {
  const f = useFixtures()
  const [tab, setTab] = useUrlTab<Tab>(TABS, 'live')

  const campaign = (id: string) => f.campaigns.find((c) => c.id === id)
  const buyerName = (campaignId: string) => {
    const c = campaign(campaignId)
    return (c && f.buyers.find((b) => b.id === c.buyerId)?.name) ?? DASH
  }
  const capCampaign = (capId: string) => f.caps.find((c) => c.id === capId)?.campaignId ?? ''

  const liveCols: Column<Cap>[] = [
    { id: 'campaign', header: 'Campaign', cell: (c) => campaign(c.campaignId)?.name ?? DASH, sortable: true, sortValue: (c) => campaign(c.campaignId)?.name ?? '' },
    { id: 'buyer', header: 'Buyer', cell: (c) => buyerName(c.campaignId), sortable: true, sortValue: (c) => buyerName(c.campaignId) },
    { id: 'scope', header: 'Scope', cell: (c) => c.scope },
    { id: 'metric', header: 'Metric', cell: (c) => c.metric },
    { id: 'used', header: 'Used/Limit', align: 'right', cell: (c) => `${amount(c, c.used)} / ${amount(c, c.limit)}` },
    {
      id: 'usage', header: 'Usage', sortable: true, sortValue: usage,
      cell: (c) => (
        <span className="inline-flex items-center gap-2">
          <ProgressBar value={usage(c)} />
          {usage(c) >= 100 && <StatusPill status="Capped" />}
        </span>
      ),
    },
    { id: 'resets', header: 'Resets (IST)', cell: (c) => formatIST(c.resetsAt), sortable: true, sortValue: (c) => c.resetsAt },
  ]

  const historyCols: Column<CapOutEvent>[] = [
    { id: 'campaign', header: 'Campaign', cell: (e) => campaign(capCampaign(e.capId))?.name ?? DASH },
    { id: 'hit', header: 'Hit (IST)', cell: (e) => formatIST(e.hitAt), sortable: true, sortValue: (e) => e.hitAt },
    { id: 'resumed', header: 'Resumed (IST)', cell: (e) => (e.resumedAt ? formatIST(e.resumedAt) : <StatusPill status="Capped" />) },
  ]

  const summary = useMemo<SummaryRow[]>(() => {
    const out: SummaryRow[] = []
    for (const buyer of f.buyers) {
      const ids = new Set(f.campaigns.filter((c) => c.buyerId === buyer.id).map((c) => c.id as string))
      const caps = f.caps.filter((c) => ids.has(c.campaignId))
      if (caps.length === 0) continue
      const capIds = new Set(caps.map((c) => c.id))
      out.push({
        buyer,
        caps: caps.length,
        avgUsage: safeDiv(caps.reduce((a, c) => a + usage(c), 0), caps.length),
        cappedNow: caps.filter((c) => usage(c) >= 100).length,
        capOuts30d: f.capOuts.filter((e) => capIds.has(e.capId) && Date.parse(e.hitAt) >= NOW_MS - 30 * DAY).length,
      })
    }
    return out
  }, [f])

  const summaryCols: Column<SummaryRow>[] = [
    { id: 'buyer', header: 'Buyer', cell: (r) => r.buyer.name, sortable: true, csv: (r) => r.buyer.name },
    { id: 'caps', header: 'Caps', align: 'right', cell: (r) => int(r.caps), sortable: true, csv: (r) => r.caps },
    { id: 'avg', header: 'Avg usage', align: 'right', cell: (r) => pct(r.avgUsage / 100), sortable: true, sortValue: (r) => r.avgUsage, csv: (r) => pct(r.avgUsage / 100) },
    { id: 'capped', header: 'Capped now', align: 'right', cell: (r) => int(r.cappedNow), sortable: true, csv: (r) => r.cappedNow },
    { id: 'outs', header: 'Cap-outs last 30d', align: 'right', cell: (r) => int(r.capOuts30d), sortable: true, csv: (r) => r.capOuts30d },
  ]

  return (
    <PageShell>
      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          label="Cap-out views"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'live', label: 'Live', count: f.caps.length },
            { id: 'history', label: 'History', count: f.capOuts.length },
            { id: 'summary', label: 'Summary' },
          ]}
        />
        {tab === 'summary' && <div className="ml-auto"><ExportCsvButton filename="cap-outs-summary" rows={summary} columns={summaryCols} /></div>}
      </div>
      {tab === 'live' && <DataTable columns={liveCols} rows={f.caps} rowKey={(c) => c.id} defaultSort={{ id: 'usage', dir: 'desc' }} emptyText="No caps configured." />}
      {tab === 'history' && <DataTable columns={historyCols} rows={f.capOuts} rowKey={(e) => e.id} defaultSort={{ id: 'hit', dir: 'desc' }} emptyText="No cap-outs in this period." />}
      {tab === 'summary' && <DataTable columns={summaryCols} rows={summary} rowKey={(r) => r.buyer.id} defaultSort={{ id: 'capped', dir: 'desc' }} emptyText="No cap data yet." />}
    </PageShell>
  )
}
