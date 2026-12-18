import type { BuyerId, CampaignId, ChannelId, ExitOffer, Fixtures, Lead, Post, PostErrorRow, PublisherId, RejectReasonRow, Vertical } from '../../types'
import type { FilterValues } from '../../components'
import { inRange, type DateRange } from '../../lib/time'

export interface ReportParams {
  range: DateRange
  filters: FilterValues
}

/** Id -> display name maps, built once per fixtures object. */
export interface Lookups {
  buyer: (id: string) => string
  campaign: (id: string) => string
  publisher: (id: string) => string
  channel: (id: string) => string
  campaignVertical: (id: string) => Vertical | undefined
  leads: Map<string, Lead>
}

const cache = new WeakMap<Fixtures, Lookups>()
const namer = (items: { id: string; name: string }[]) => {
  const m = new Map(items.map((x) => [x.id, x.name] as const))
  return (id: string) => m.get(id) ?? id
}

export function lookups(fx: Fixtures): Lookups {
  const hit = cache.get(fx)
  if (hit) return hit
  const verticals = new Map<string, Vertical>(fx.campaigns.map((c) => [c.id, c.vertical] as const))
  const made: Lookups = {
    buyer: namer(fx.buyers),
    campaign: namer(fx.campaigns),
    publisher: namer(fx.publishers),
    channel: namer(fx.channels),
    campaignVertical: (id) => verticals.get(id),
    leads: new Map<string, Lead>(fx.leads.map((l) => [l.id, l] as const)),
  }
  cache.set(fx, made)
  return made
}

const on = (v: string | undefined) => v !== undefined && v !== ''
const includeTest = (p: ReportParams) => p.filters.test === 'true'

export function groupBy<T>(items: T[], key: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>()
  for (const x of items) {
    const k = key(x)
    const list = m.get(k)
    if (list) list.push(x)
    else m.set(k, [x])
  }
  return m
}

const sum = <T>(items: T[], f: (x: T) => number) => items.reduce((a, x) => a + f(x), 0)

/** Nearest-rank percentile of `values` (0 when empty). */
export function percentile(values: number[], q: number): number {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(q * s.length) - 1))] ?? 0
}

/** Leads received in range; test leads excluded unless toggled; vertical/publisher/status/state filters. */
function leadsFor(fx: Fixtures, p: ReportParams): Lead[] {
  const f = p.filters
  return fx.leads.filter(
    (l) =>
      inRange(Date.parse(l.receivedAt), p.range) &&
      (includeTest(p) || !l.isTest) &&
      (!on(f.vertical) || l.vertical === f.vertical) &&
      (!on(f.publisher) || l.publisherId === f.publisher) &&
      (!on(f.status) || l.status === f.status) &&
      (!on(f.state) || l.state === f.state),
  )
}

/** Posts in range for non-test leads (unless toggled); buyer/vertical filters. */
function postsFor(fx: Fixtures, p: ReportParams): Post[] {
  const L = lookups(fx)
  const f = p.filters
  return fx.posts.filter((x) => {
    const lead = L.leads.get(x.leadId)
    return (
      inRange(Date.parse(x.postedAt), p.range) &&
      (includeTest(p) || !lead?.isTest) &&
      (!on(f.buyer) || x.buyerId === f.buyer) &&
      (!on(f.vertical) || L.campaignVertical(x.campaignId) === f.vertical)
    )
  })
}

export interface PublisherPerfRow {
  key: string
  publisherId: PublisherId
  channelId: ChannelId
  received: number
  sold: number
  revenue: number
  payout: number
}
export function selectPublisherPerformance(fx: Fixtures, p: ReportParams): PublisherPerfRow[] {
  return [...groupBy(leadsFor(fx, p), (l) => l.channelId).values()].map((ls) => {
    const first = ls[0] as Lead
    const sold = ls.filter((l) => l.status === 'Sold')
    return {
      key: first.channelId,
      publisherId: first.publisherId,
      channelId: first.channelId,
      received: ls.length,
      sold: sold.length,
      revenue: sum(sold, (l) => l.price ?? 0),
      payout: sum(sold, (l) => l.payout ?? 0),
    }
  })
}

export interface BuyerPerfRow {
  key: string
  buyerId: BuyerId
  campaignId: CampaignId
  posts: number
  accepted: number
  rejected: number
  errors: number
  revenue: number
}
export function selectBuyerPerformance(fx: Fixtures, p: ReportParams): BuyerPerfRow[] {
  return [...groupBy(postsFor(fx, p), (x) => x.campaignId).values()].map((ps) => {
    const first = ps[0] as Post
    const accepted = ps.filter((x) => x.outcome === 'Accepted')
    return {
      key: first.campaignId,
      buyerId: first.buyerId,
      campaignId: first.campaignId,
      posts: ps.length,
      accepted: accepted.length,
      rejected: ps.filter((x) => x.outcome === 'Rejected').length,
      errors: ps.filter((x) => x.outcome === 'Error').length,
      revenue: sum(accepted, (x) => x.price ?? 0),
    }
  })
}

/** Seeded rows carry an aggregate count and a last-seen time; the range filters on last seen. */
export type RejectReasonStat = RejectReasonRow & { share: number }
export function selectRejectReasons(fx: Fixtures, p: ReportParams): RejectReasonStat[] {
  const f = p.filters
  const rows = fx.rejectReasons.filter((r) => inRange(Date.parse(r.lastSeen), p.range) && (!on(f.buyer) || r.buyerId === f.buyer))
  const all = sum(rows, (r) => r.count)
  return rows.map((r) => ({ ...r, share: r.count / all }))
}

export interface ResponseTimeStat {
  key: string
  buyerId: BuyerId
  posts: number
  medianMs: number
  p95Ms: number
  timeouts: number
  all: number[]
}
/** Computed from posts so the date range applies (the seeded ResponseTimeRow fixture has no timestamps). */
export function selectResponseTimes(fx: Fixtures, p: ReportParams): ResponseTimeStat[] {
  return [...groupBy(postsFor(fx, p), (x) => x.buyerId).values()].map((ps) => {
    const first = ps[0] as Post
    const all = ps.map((x) => x.responseMs)
    return {
      key: first.buyerId,
      buyerId: first.buyerId,
      posts: ps.length,
      medianMs: percentile(all, 0.5),
      p95Ms: percentile(all, 0.95),
      timeouts: ps.filter((x) => x.errorCode === 'TIMEOUT').length,
      all,
    }
  })
}

export const selectLeadReport = (fx: Fixtures, p: ReportParams): Lead[] => leadsFor(fx, p)

export interface StateRow {
  state: string
  received: number
  sold: number
  revenue: number
}
export function selectStateReport(fx: Fixtures, p: ReportParams): StateRow[] {
  return [...groupBy(leadsFor(fx, p), (l) => l.state).entries()].map(([state, ls]) => {
    const sold = ls.filter((l) => l.status === 'Sold')
    return { state, received: ls.length, sold: sold.length, revenue: sum(sold, (l) => l.price ?? 0) }
  })
}

export function selectPostErrors(fx: Fixtures, p: ReportParams): PostErrorRow[] {
  const f = p.filters
  return fx.postErrors.filter(
    (r) => inRange(Date.parse(r.at), p.range) && (!on(f.buyer) || r.buyerId === f.buyer) && (!on(f.code) || r.code === f.code),
  )
}

export interface FilterReasonRow {
  key: string
  reason: string
  publisherId: PublisherId
  count: number
  share: number
}
export function selectFilterReasons(fx: Fixtures, p: ReportParams): FilterReasonRow[] {
  const filtered = leadsFor(fx, { ...p, filters: { ...p.filters, status: 'Filtered' } })
  return [...groupBy(filtered, (l) => `${l.filterReason ?? 'Unknown'}|${l.publisherId}`).entries()].map(([key, ls]) => ({
    key,
    reason: ls[0]?.filterReason ?? 'Unknown',
    publisherId: (ls[0] as Lead).publisherId,
    count: ls.length,
    share: ls.length / filtered.length,
  }))
}

/** Exit offer totals have no timestamps in the data, so the date range cannot apply. */
export function selectExitOffers(fx: Fixtures, p: ReportParams): ExitOffer[] {
  const f = p.filters
  return fx.exitOffers.filter((o) => (!on(f.buyer) || o.buyerId === f.buyer) && (!on(f.vertical) || o.vertical === f.vertical))
}
