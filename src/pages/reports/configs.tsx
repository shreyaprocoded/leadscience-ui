import { Link } from 'react-router-dom'
import type { Column, FilterField, SortState } from '../../components'
import { StatusPill } from '../../components'
import { DASH, int, money, pct, safeDiv } from '../../lib/format'
import { formatIST } from '../../lib/time'
import { VERTICALS, type ExitOffer, type Fixtures, type Lead, type PostErrorRow } from '../../types'
import {
  lookups, percentile, selectBuyerPerformance, selectExitOffers, selectFilterReasons, selectLeadReport, selectPostErrors,
  selectPublisherPerformance, selectRejectReasons, selectResponseTimes, selectStateReport, type BuyerPerfRow, type FilterReasonRow,
  type PublisherPerfRow, type RejectReasonStat, type ReportParams, type ResponseTimeStat, type StateRow,
} from './selectors'

export type { ReportParams } from './selectors'

export interface SummaryItem { label: string; value: string }

export interface ReportDef<R> {
  /** Unique; also the CSV file name. */
  csvName: string
  rowKey: (row: R) => string
  columns: (fx: Fixtures) => Column<R>[]
  filters: (fx: Fixtures) => FilterField[]
  select: (fx: Fixtures, p: ReportParams) => R[]
  summary: (rows: R[]) => SummaryItem[]
  defaultSort?: SortState
  /** Shown under the description when the range does not apply to some data. */
  note?: string
}

// The row type is private to each config; ReportPage only threads rows from select() back into columns/summary.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ReportConfig = ReportDef<any>
const define = <R,>(d: ReportDef<R>): ReportConfig => d

// Column helpers: screen shows formatted values, CSV holds plain numbers.
const text = <R,>(id: string, header: string, get: (r: R) => string): Column<R> => ({ id, header, cell: get, csv: get, sortable: true })
const count = <R,>(id: string, header: string, get: (r: R) => number): Column<R> => ({
  id, header, align: 'right', sortable: true, cell: (r) => int(get(r)), csv: get, sortValue: get,
})
const cents = <R,>(id: string, header: string, get: (r: R) => number): Column<R> => ({
  id, header, align: 'right', sortable: true, cell: (r) => money(get(r)), csv: (r) => (get(r) / 100).toFixed(2), sortValue: get,
})
const ratio = <R,>(id: string, header: string, get: (r: R) => number): Column<R> => ({
  id, header, align: 'right', sortable: true, cell: (r) => pct(get(r)), csv: (r) => (get(r) * 100).toFixed(1), sortValue: get,
})
const time = <R,>(id: string, header: `${string} (IST)`, get: (r: R) => string): Column<R> => ({
  id, header, sortable: true, cell: (r) => formatIST(get(r)), csv: (r) => formatIST(get(r)), sortValue: (r) => Date.parse(get(r)),
})
const mono = <R,>(id: string, header: string, get: (r: R) => string): Column<R> => ({
  id, header, cell: (r) => <span className="font-mono text-xs">{get(r)}</span>, csv: get,
})

// Filter fields.
const byName = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label)
const verticalF: FilterField = { id: 'vertical', label: 'Vertical', type: 'select', options: [...VERTICALS] }
const testF: FilterField = { id: 'test', label: 'Include test leads', type: 'toggle' }
const publisherF = (fx: Fixtures): FilterField => ({
  id: 'publisher', label: 'Publisher', type: 'select', options: fx.publishers.map((p) => ({ value: p.id, label: p.name })).sort(byName),
})
const buyerF = (fx: Fixtures): FilterField => ({
  id: 'buyer', label: 'Buyer', type: 'select', options: fx.buyers.map((b) => ({ value: b.id, label: b.name })).sort(byName),
})

/** Reason with the highest summed count, or "-". */
function topBy<R>(rows: R[], key: (r: R) => string, n: (r: R) => number): string {
  const totals = new Map<string, number>()
  for (const r of rows) totals.set(key(r), (totals.get(key(r)) ?? 0) + n(r))
  let best: [string, number] | undefined
  for (const e of totals) if (!best || e[1] > best[1]) best = e
  return best ? best[0] : DASH
}
const total = <R,>(rows: R[], f: (r: R) => number) => rows.reduce((a, r) => a + f(r), 0)

const publisherPerformance = define<PublisherPerfRow>({
  csvName: 'publisher-performance',
  rowKey: (r) => r.key,
  filters: (fx) => [verticalF, publisherF(fx), testF],
  select: selectPublisherPerformance,
  defaultSort: { id: 'revenue', dir: 'desc' },
  columns: (fx) => {
    const L = lookups(fx)
    return [
      text('publisher', 'Publisher', (r) => L.publisher(r.publisherId)),
      text('channel', 'Channel', (r) => L.channel(r.channelId)),
      count('received', 'Received', (r) => r.received),
      count('sold', 'Sold', (r) => r.sold),
      ratio('sellThrough', 'Sell-through', (r) => safeDiv(r.sold, r.received)),
      cents('revenue', 'Revenue', (r) => r.revenue),
      cents('payout', 'Payout', (r) => r.payout),
      cents('margin', 'Margin', (r) => r.revenue - r.payout),
      cents('epl', 'EPL', (r) => safeDiv(r.revenue, r.received)),
    ]
  },
  summary: (rows) => {
    const revenue = total(rows, (r) => r.revenue)
    const payout = total(rows, (r) => r.payout)
    return [
      { label: 'Received', value: int(total(rows, (r) => r.received)) },
      { label: 'Sold', value: int(total(rows, (r) => r.sold)) },
      { label: 'Revenue', value: money(revenue) },
      { label: 'Payout', value: money(payout) },
      { label: 'Margin', value: money(revenue - payout) },
    ]
  },
})

const buyerPerformance = define<BuyerPerfRow>({
  csvName: 'buyer-performance',
  rowKey: (r) => r.key,
  filters: (fx) => [verticalF, buyerF(fx), testF],
  select: selectBuyerPerformance,
  defaultSort: { id: 'revenue', dir: 'desc' },
  columns: (fx) => {
    const L = lookups(fx)
    return [
      text('buyer', 'Buyer', (r) => L.buyer(r.buyerId)),
      text('campaign', 'Campaign', (r) => L.campaign(r.campaignId)),
      count('posts', 'Posts', (r) => r.posts),
      count('accepted', 'Accepted', (r) => r.accepted),
      count('rejected', 'Rejected', (r) => r.rejected),
      count('errors', 'Errors', (r) => r.errors),
      ratio('acceptRate', 'Accept rate', (r) => safeDiv(r.accepted, r.posts)),
      cents('avgPrice', 'Avg price', (r) => safeDiv(r.revenue, r.accepted)),
      cents('revenue', 'Revenue', (r) => r.revenue),
    ]
  },
  summary: (rows) => {
    const posts = total(rows, (r) => r.posts)
    const accepted = total(rows, (r) => r.accepted)
    return [
      { label: 'Posts', value: int(posts) },
      { label: 'Accepted', value: int(accepted) },
      { label: 'Accept rate', value: pct(safeDiv(accepted, posts)) },
      { label: 'Revenue', value: money(total(rows, (r) => r.revenue)) },
    ]
  },
})

const rejectReasons = define<RejectReasonStat>({
  csvName: 'reject-reasons',
  rowKey: (r) => r.id,
  filters: (fx) => [buyerF(fx)],
  select: selectRejectReasons,
  defaultSort: { id: 'count', dir: 'desc' },
  note: 'Each reason counts all rejects up to its last-seen time; the range matches on last seen.',
  columns: (fx) => {
    const L = lookups(fx)
    return [
      text('reason', 'Reason', (r) => r.reason),
      text('buyer', 'Buyer', (r) => L.buyer(r.buyerId)),
      count('count', 'Count', (r) => r.count),
      ratio('share', 'Share', (r) => r.share),
      time('lastSeen', 'Last seen (IST)', (r) => r.lastSeen),
    ]
  },
  summary: (rows) => [
    { label: 'Total rejects', value: int(total(rows, (r) => r.count)) },
    { label: 'Top reason', value: topBy(rows, (r) => r.reason, (r) => r.count) },
  ],
})

const responseTimes = define<ResponseTimeStat>({
  csvName: 'response-times',
  rowKey: (r) => r.key,
  filters: (fx) => [buyerF(fx), verticalF, testF],
  select: selectResponseTimes,
  defaultSort: { id: 'p95', dir: 'desc' },
  columns: (fx) => {
    const L = lookups(fx)
    return [
      text('buyer', 'Buyer', (r) => L.buyer(r.buyerId)),
      count('posts', 'Posts', (r) => r.posts),
      count('median', 'Median ms', (r) => r.medianMs),
      count('p95', 'p95 ms', (r) => r.p95Ms),
      count('timeouts', 'Timeouts', (r) => r.timeouts),
    ]
  },
  summary: (rows) => {
    const all = rows.flatMap((r) => r.all)
    return [
      { label: 'Median ms', value: all.length ? int(percentile(all, 0.5)) : DASH },
      { label: 'p95 ms', value: all.length ? int(percentile(all, 0.95)) : DASH },
    ]
  },
})

const leadReports = define<Lead>({
  csvName: 'lead-reports',
  rowKey: (r) => r.id,
  filters: (fx) => [
    verticalF,
    publisherF(fx),
    { id: 'status', label: 'Status', type: 'select', options: ['Sold', 'Filtered', 'Rejected', 'Error'] },
    testF,
  ],
  select: selectLeadReport,
  defaultSort: { id: 'received', dir: 'desc' },
  columns: (fx) => {
    const L = lookups(fx)
    return [
      mono('id', 'Lead ID', (r) => r.id),
      time('received', 'Received (IST)', (r) => r.receivedAt),
      text('vertical', 'Vertical', (r) => r.vertical),
      text('publisher', 'Publisher', (r) => L.publisher(r.publisherId)),
      text('state', 'State', (r) => r.state),
      { id: 'status', header: 'Status', sortable: true, cell: (r) => <StatusPill status={r.status} />, csv: (r) => r.status },
      { id: 'price', header: 'Price', align: 'right', sortable: true, cell: (r) => (r.price === undefined ? DASH : money(r.price)), csv: (r) => (r.price === undefined ? '' : (r.price / 100).toFixed(2)), sortValue: (r) => r.price ?? -1 },
      { id: 'view', header: 'Viewed link', cell: (r) => <Link className="text-primary underline-offset-2 hover:underline" to={`/leads/${r.id}`}>View lead</Link> },
    ]
  },
  summary: (rows) => [
    { label: 'Leads', value: int(rows.length) },
    { label: 'Sold', value: int(rows.filter((r) => r.status === 'Sold').length) },
  ],
})

const stateReport = define<StateRow>({
  csvName: 'state-report',
  rowKey: (r) => r.state,
  filters: (fx) => [verticalF, publisherF(fx), testF],
  select: selectStateReport,
  defaultSort: { id: 'received', dir: 'desc' },
  columns: () => [
    text('state', 'State', (r) => r.state),
    count('received', 'Received', (r) => r.received),
    count('sold', 'Sold', (r) => r.sold),
    ratio('sellThrough', 'Sell-through', (r) => safeDiv(r.sold, r.received)),
    cents('revenue', 'Revenue', (r) => r.revenue),
    cents('epl', 'EPL', (r) => safeDiv(r.revenue, r.received)),
  ],
  summary: (rows) => [
    { label: 'States', value: int(rows.length) },
    { label: 'Top state', value: topBy(rows, (r) => r.state, (r) => r.received) },
  ],
})

const postErrors = define<PostErrorRow>({
  csvName: 'post-errors',
  rowKey: (r) => r.id,
  filters: (fx) => [
    buyerF(fx),
    { id: 'code', label: 'Code', type: 'select', options: [...new Set(fx.postErrors.map((e) => e.code))].sort() },
  ],
  select: selectPostErrors,
  defaultSort: { id: 'at', dir: 'desc' },
  columns: (fx) => {
    const L = lookups(fx)
    return [
      time('at', 'Time (IST)', (r) => r.at),
      text('buyer', 'Buyer', (r) => L.buyer(r.buyerId)),
      text('campaign', 'Campaign', (r) => L.campaign(r.campaignId)),
      mono('code', 'Code', (r) => r.code),
      text('message', 'Message', (r) => r.message),
      { id: 'lead', header: 'Lead ID', cell: (r) => <Link className="font-mono text-xs text-primary hover:underline" to={`/leads/${r.leadId}`}>{r.leadId}</Link>, csv: (r) => r.leadId },
    ]
  },
  summary: (rows) => [
    { label: 'Errors', value: int(rows.length) },
    { label: 'Affected buyers', value: int(new Set(rows.map((r) => r.buyerId)).size) },
  ],
})

const filterReasons = define<FilterReasonRow>({
  csvName: 'filter-reasons',
  rowKey: (r) => r.key,
  filters: (fx) => [verticalF, publisherF(fx), testF],
  select: selectFilterReasons,
  defaultSort: { id: 'count', dir: 'desc' },
  columns: (fx) => {
    const L = lookups(fx)
    return [
      text('reason', 'Reason', (r) => r.reason),
      text('publisher', 'Publisher', (r) => L.publisher(r.publisherId)),
      count('count', 'Count', (r) => r.count),
      ratio('share', 'Share', (r) => r.share),
    ]
  },
  summary: (rows) => [
    { label: 'Filtered leads', value: int(total(rows, (r) => r.count)) },
    { label: 'Top reason', value: topBy(rows, (r) => r.reason, (r) => r.count) },
  ],
})

const exitOfferReport = define<ExitOffer>({
  csvName: 'exit-offer-report',
  rowKey: (r) => r.id,
  filters: (fx) => [buyerF(fx), verticalF],
  select: selectExitOffers,
  defaultSort: { id: 'revenue', dir: 'desc' },
  note: 'Exit offer totals are all-time; the date range does not filter them.',
  columns: (fx) => {
    const L = lookups(fx)
    return [
      text('offer', 'Offer', (r) => r.name),
      text('buyer', 'Buyer', (r) => L.buyer(r.buyerId)),
      count('shown', 'Shown', (r) => r.shown),
      count('converted', 'Converted', (r) => r.converted),
      ratio('rate', 'Rate', (r) => safeDiv(r.converted, r.shown)),
      cents('revenue', 'Revenue', (r) => r.revenue),
    ]
  },
  summary: (rows) => [
    { label: 'Shown', value: int(total(rows, (r) => r.shown)) },
    { label: 'Converted', value: int(total(rows, (r) => r.converted)) },
    { label: 'Revenue', value: money(total(rows, (r) => r.revenue)) },
  ],
})

export type ReportId =
  | 'publisherPerformance' | 'buyerPerformance' | 'rejectReasons' | 'responseTimes' | 'leadReports'
  | 'stateReport' | 'postErrors' | 'filterReasons' | 'exitOfferReport'

export const REPORT_CONFIGS: Record<ReportId, ReportConfig> = {
  publisherPerformance, buyerPerformance, rejectReasons, responseTimes, leadReports, stateReport, postErrors, filterReasons, exitOfferReport,
}
