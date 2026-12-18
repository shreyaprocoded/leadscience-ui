import type { ReactNode } from 'react'
import { DataTable, ProgressBar, type Column, type SortState } from '../../components'
import type { BuyerRow, CampaignRow, PublisherRow } from '../../lib/aggregate'
import { int, money, pct } from '../../lib/format'

const BY_REVENUE: SortState = { id: 'revenue', dir: 'desc' }

const num = <T,>(id: string, header: string, get: (r: T) => number, fmt: (n: number) => string, extra: Partial<Column<T>> = {}): Column<T> => ({
  id, header, align: 'right', cell: (r) => fmt(get(r)), sortValue: get, csv: get, ...extra,
})

const campaignCols: Column<CampaignRow>[] = [
  { id: 'campaign', header: 'Campaign', cell: (r) => r.campaign, helper: 'Campaigns that leads in this period were posted to.' },
  { id: 'buyer', header: 'Buyer', cell: (r) => r.buyer, helper: 'The buyer that owns the campaign.' },
  num('received', 'Received', (r) => r.received, int, { helper: 'Leads posted to this campaign.' }),
  num('sold', 'Sold', (r) => r.sold, int, { helper: 'Leads this campaign bought.' }),
  num('sellThrough', 'Sell-through', (r) => r.sellThrough, (n) => pct(n), { helper: 'Sold divided by received.' }),
  num('revenue', 'Revenue', (r) => r.revenue, money, { sortable: true, helper: 'Price of sold leads.' }),
  num('epl', 'EPL', (r) => r.epl, money),
  num('payout', 'Publisher payout', (r) => r.payout, money),
  num('margin', 'Admin margin', (r) => r.margin, money),
]

const buyerCols: Column<BuyerRow>[] = [
  { id: 'buyer', header: 'Buyer', cell: (r) => r.buyer, helper: 'Buyers posted to in this period.' },
  num('posts', 'Posts', (r) => r.posts, int, { helper: 'Posts to this buyer, test leads excluded.' }),
  num('accepted', 'Accepted', (r) => r.accepted, int, { helper: 'Posts the buyer accepted.' }),
  num('rejected', 'Rejected', (r) => r.rejected, int, { helper: 'Posts the buyer rejected.' }),
  num('errors', 'Errors', (r) => r.errors, int, { helper: 'Posts that timed out or failed.' }),
  num('acceptRate', 'Accept rate', (r) => r.acceptRate, (n) => pct(n), { helper: 'Accepted divided by posts.' }),
  num('revenue', 'Revenue', (r) => r.revenue, money, { sortable: true, helper: 'Price of sold leads.' }),
  num('payout', 'Publisher payout', (r) => r.payout, money),
  num('margin', 'Admin margin', (r) => r.margin, money),
  { id: 'capUsage', header: 'Cap usage', cell: (r) => <ProgressBar value={r.capUsage} />, csv: (r) => r.capUsage, helper: 'Share of the buyer cap used.' },
]

const publisherCols: Column<PublisherRow>[] = [
  { id: 'publisher', header: 'Publisher', cell: (r) => r.publisher },
  num('received', 'Received', (r) => r.received, int),
  num('sold', 'Sold', (r) => r.sold, int),
  num('sellThrough', 'Sell-through', (r) => r.sellThrough, (n) => pct(n)),
  num('revenue', 'Revenue', (r) => r.revenue, money, { sortable: true }),
  num('payout', 'Payout', (r) => r.payout, money),
  num('margin', 'Margin', (r) => r.margin, money),
]

function Section({ title, footnote, children }: { title: string; footnote?: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-medium">{title}</h2>
      {children}
      {footnote && <p className="text-xs text-muted">{footnote}</p>}
    </section>
  )
}

export function TopTables({ campaigns, buyers, publishers }: { campaigns: CampaignRow[]; buyers: BuyerRow[]; publishers: PublisherRow[] }) {
  return (
    <>
      <Section title="Top campaigns">
        <DataTable columns={campaignCols} rows={campaigns} rowKey={(r) => r.id} defaultSort={BY_REVENUE} emptyText="No campaigns received leads in this period." />
      </Section>
      <Section title="Top buyers" footnote="Posts exclude test leads.">
        <DataTable columns={buyerCols} rows={buyers} rowKey={(r) => r.id} defaultSort={BY_REVENUE} emptyText="No buyers were posted to in this period." />
      </Section>
      <Section title="Top publishers">
        <DataTable columns={publisherCols} rows={publishers} rowKey={(r) => r.id} defaultSort={BY_REVENUE} emptyText="No publishers sent leads in this period." />
      </Section>
    </>
  )
}
