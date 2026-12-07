import type { Buyer, BuyerId, Campaign, CampaignId, Channel, ChannelId, Fixtures, Lead, Post, Publisher, PublisherId, Vertical } from '../types'
import { safeDiv } from './format'
import { NOW_MS, addDays, daysBetween, formatDay, inRange, istDay, istHour, previousRange } from './time'

/** Pure selectors over fixtures. No React, no clock except the fixed anchor. */

export interface DayRange { from: string; to: string }
export interface DashboardParams extends DayRange {
  vertical: Vertical | ''
  includeTest: boolean
}

export interface Lookups {
  buyers: Map<BuyerId, Buyer>
  campaigns: Map<CampaignId, Campaign>
  publishers: Map<PublisherId, Publisher>
  channels: Map<ChannelId, Channel>
}
export function buildLookups(f: Fixtures): Lookups {
  return {
    buyers: new Map(f.buyers.map((b) => [b.id, b])),
    campaigns: new Map(f.campaigns.map((c) => [c.id, c])),
    publishers: new Map(f.publishers.map((p) => [p.id, p])),
    channels: new Map(f.channels.map((c) => [c.id, c])),
  }
}

const leadMs = (l: Lead) => Date.parse(l.receivedAt)

/** Leads in an IST day range, for a vertical, with or without test leads. */
export function leadsInScope(leads: Lead[], p: DashboardParams, range: DayRange = p): Lead[] {
  return leads.filter((l) => inRange(leadMs(l), range) && (!p.vertical || l.vertical === p.vertical) && (p.includeTest || !l.isTest))
}

/** Posts for the given leads. Test leads never count toward posts. */
function postsFor(posts: Post[], leads: Lead[]): Post[] {
  const ids = new Set(leads.filter((l) => !l.isTest).map((l) => l.id))
  return posts.filter((p) => ids.has(p.leadId))
}

export interface Totals {
  received: number
  sold: number
  sellThrough: number
  posts: number
  accepted: number
  acceptRate: number
  redirectSales: number
  redirectOpened: number
  /** null when there were no redirect sales (rendered "-"). */
  redirectPct: number | null
  revenue: number
  avgSoldPrice: number
  epl: number
  payout: number
  margin: number
}

export function totals(leads: Lead[], posts: Post[]): Totals {
  let sold = 0, revenue = 0, payout = 0, redirectSales = 0, redirectOpened = 0
  for (const l of leads) {
    if (l.status === 'Sold') { sold++; revenue += l.price ?? 0; payout += l.payout ?? 0 }
    if (l.redirect?.sold) { redirectSales++; if (l.redirect.opened) redirectOpened++ }
  }
  const ps = postsFor(posts, leads)
  const accepted = ps.filter((p) => p.outcome === 'Accepted').length
  const received = leads.length
  return {
    received, sold, sellThrough: safeDiv(sold, received),
    posts: ps.length, accepted, acceptRate: safeDiv(accepted, ps.length),
    redirectSales, redirectOpened, redirectPct: redirectSales === 0 ? null : safeDiv(redirectOpened, redirectSales),
    revenue, avgSoldPrice: safeDiv(revenue, sold), epl: safeDiv(revenue, received),
    payout, margin: revenue - payout,
  }
}

export interface SeriesPoint { label: string; received: number; revenue: number }

/** Hourly buckets for a single day, daily buckets otherwise. Revenue in dollars for the chart axis. */
export function series(leads: Lead[], range: DayRange): SeriesPoint[] {
  const hourly = range.from === range.to
  const n = hourly ? 24 : daysBetween(range.from, range.to)
  const pts: SeriesPoint[] = Array.from({ length: Math.max(0, n) }, (_, i) => ({
    label: hourly ? `${String(i).padStart(2, '0')}:00` : formatDay(addDays(range.from, i)),
    received: 0,
    revenue: 0,
  }))
  for (const l of leads) {
    const ms = leadMs(l)
    const i = hourly ? istHour(ms) : daysBetween(range.from, istDay(ms)) - 1
    const pt = pts[i]
    if (!pt) continue
    pt.received++
    if (l.status === 'Sold') pt.revenue += (l.price ?? 0) / 100
  }
  return pts
}

export interface CampaignRow { id: CampaignId; campaign: string; buyer: string; received: number; sold: number; sellThrough: number; revenue: number; epl: number; payout: number; margin: number }
export interface BuyerRow { id: BuyerId; buyer: string; posts: number; accepted: number; rejected: number; errors: number; acceptRate: number; revenue: number; payout: number; margin: number; capUsage: number }
export interface PublisherRow { id: PublisherId; publisher: string; received: number; sold: number; sellThrough: number; revenue: number; payout: number; margin: number }

const TOP = 5
const top = <T extends { revenue: number }>(rows: T[]) => rows.sort((a, b) => b.revenue - a.revenue).slice(0, TOP)

/** A campaign "received" a lead when the lead was posted to it (any outcome). */
export function topCampaigns(leads: Lead[], posts: Post[], lk: Lookups): CampaignRow[] {
  const leadIds = new Set(leads.map((l) => l.id))
  const acc = new Map<CampaignId, { received: Set<string>; sold: number; revenue: number; payout: number }>()
  const get = (id: CampaignId) => acc.get(id) ?? acc.set(id, { received: new Set(), sold: 0, revenue: 0, payout: 0 }).get(id)!
  for (const p of posts) if (leadIds.has(p.leadId)) get(p.campaignId).received.add(p.leadId)
  for (const l of leads) {
    // Production Sold leads can carry no campaign; they then appear in no campaign row.
    if (l.status !== 'Sold' || !l.campaignId) continue
    const a = get(l.campaignId)
    a.received.add(l.id)
    a.sold++; a.revenue += l.price ?? 0; a.payout += l.payout ?? 0
  }
  return top(
    [...acc].map(([id, a]) => {
      const c = lk.campaigns.get(id)
      const received = a.received.size
      return {
        id, campaign: c?.name ?? id, buyer: (c && lk.buyers.get(c.buyerId)?.name) ?? '-',
        received, sold: a.sold, sellThrough: safeDiv(a.sold, received), revenue: a.revenue,
        epl: safeDiv(a.revenue, received), payout: a.payout, margin: a.revenue - a.payout,
      }
    }),
  )
}

/** Posts exclude test leads. */
export function topBuyers(leads: Lead[], posts: Post[], lk: Lookups): BuyerRow[] {
  const acc = new Map<BuyerId, { posts: number; accepted: number; rejected: number; errors: number; revenue: number; payout: number }>()
  const get = (id: BuyerId) => acc.get(id) ?? acc.set(id, { posts: 0, accepted: 0, rejected: 0, errors: 0, revenue: 0, payout: 0 }).get(id)!
  for (const p of postsFor(posts, leads)) {
    const a = get(p.buyerId)
    a.posts++
    if (p.outcome === 'Accepted') a.accepted++
    else if (p.outcome === 'Rejected') a.rejected++
    else a.errors++
  }
  for (const l of leads) {
    if (l.status !== 'Sold' || l.isTest || !l.buyerId) continue
    const a = get(l.buyerId)
    a.revenue += l.price ?? 0; a.payout += l.payout ?? 0
  }
  return top(
    [...acc].map(([id, a]) => {
      const b = lk.buyers.get(id)
      return { id, buyer: b?.name ?? id, ...a, acceptRate: safeDiv(a.accepted, a.posts), margin: a.revenue - a.payout, capUsage: b?.capUsagePct ?? 0 }
    }),
  )
}

export function topPublishers(leads: Lead[], lk: Lookups): PublisherRow[] {
  const acc = new Map<PublisherId, { received: number; sold: number; revenue: number; payout: number }>()
  for (const l of leads) {
    const a = acc.get(l.publisherId) ?? acc.set(l.publisherId, { received: 0, sold: 0, revenue: 0, payout: 0 }).get(l.publisherId)!
    a.received++
    if (l.status === 'Sold') { a.sold++; a.revenue += l.price ?? 0; a.payout += l.payout ?? 0 }
  }
  return top(
    [...acc].map(([id, a]) => ({
      id, publisher: lk.publishers.get(id)?.name ?? id, ...a, sellThrough: safeDiv(a.sold, a.received), margin: a.revenue - a.payout,
    })),
  )
}

export interface Health { received: number; posts: number; acceptRate: number; avgResponseMs: number; postErrors: number; status: 'Healthy' | 'Degraded' }

/** Last 60 minutes before the fixed anchor. Degraded when any post errored or responses average over 2s. */
export function lastHourHealth(f: Fixtures, p: Pick<DashboardParams, 'vertical' | 'includeTest'>): Health {
  const since = NOW_MS - 3_600_000
  const leads = f.leads.filter((l) => {
    const ms = leadMs(l)
    return ms > since && ms <= NOW_MS && (!p.vertical || l.vertical === p.vertical) && (p.includeTest || !l.isTest)
  })
  const ps = postsFor(f.posts, leads)
  const accepted = ps.filter((x) => x.outcome === 'Accepted').length
  const postErrors = ps.filter((x) => x.outcome === 'Error').length
  const avgResponseMs = Math.round(safeDiv(ps.reduce((s, x) => s + x.responseMs, 0), ps.length))
  return {
    received: leads.length, posts: ps.length, acceptRate: safeDiv(accepted, ps.length), avgResponseMs, postErrors,
    status: postErrors > 0 || avgResponseMs > 2000 ? 'Degraded' : 'Healthy',
  }
}

export interface Dashboard {
  current: Totals
  previous: Totals
  series: SeriesPoint[]
  campaigns: CampaignRow[]
  buyers: BuyerRow[]
  publishers: PublisherRow[]
  health: Health
}

export function selectDashboard(f: Fixtures, p: DashboardParams): Dashboard {
  const lk = buildLookups(f)
  const cur = leadsInScope(f.leads, p)
  const prev = leadsInScope(f.leads, p, previousRange(p))
  return {
    current: totals(cur, f.posts),
    previous: totals(prev, f.posts),
    series: series(cur, p),
    campaigns: topCampaigns(cur, f.posts, lk),
    buyers: topBuyers(cur, f.posts, lk),
    publishers: topPublishers(cur, lk),
    health: lastHourHealth(f, p),
  }
}
