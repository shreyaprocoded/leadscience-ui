import type {
  Buyer, Campaign, Channel, HttpsUrl, Lead, LeadId, LeadStatus, PixelEvent, Post, Publisher, Vertical,
} from '../types'
import { NOW_MS, TODAY, addDays, istDayStartMs, toIso } from '../lib/time'
import { hex, mulberry32, pick, range, weighted, type Rng } from '../lib/prng'
import { US_STATES, nth } from './static'

const HOUR = 3_600_000

const PRICE_RANGE: Record<Vertical, [number, number]> = {
  Payday: [8, 25], 'Auto Insurance': [15, 45], 'Debt Relief': [30, 80], 'Personal Loans': [40, 95],
}
const FILTER_REASONS = ['Duplicate lead', 'State not served', 'Invalid phone number', 'On DNPL list', 'Disposable email']
const REJECT_REASONS = ['No buyer match', 'Credit score below minimum', 'Income below minimum', 'Daily cap reached']
const ERROR_CODES = ['TIMEOUT', 'HTTP_502', 'BAD_RESPONSE']

interface Ctx {
  r: Rng
  buyers: Buyer[]
  campaigns: Campaign[]
  publishers: Publisher[]
  channels: Channel[]
}

function makeLead(c: Ctx, ms: number, status: LeadStatus, isTest: boolean, n: number): Lead {
  const { r } = c
  const vertical = nth(['Personal Loans', 'Debt Relief', 'Auto Insurance', 'Payday', 'Personal Loans', 'Auto Insurance'] as Vertical[], range(r, 0, 5))
  const publisher = pick(r, c.publishers.filter((p) => p.status === 'Active'))
  const channel = pick(r, c.channels.filter((ch) => ch.publisherId === publisher.id))
  const base = {
    id: hex(r, 24) as LeadId,
    receivedAt: toIso(ms),
    vertical,
    publisherId: publisher.id,
    channelId: channel.id,
    isTest,
    email: `lead${1000 + n}@example.com`,
    phone: `555-01${String(n % 100).padStart(2, '0')}`,
    state: pick(r, US_STATES),
  }
  if (status === 'Sold') {
    const pool = c.campaigns.filter((cp) => cp.vertical === vertical && cp.status !== 'Paused')
    const camp = pick(r, pool)
    const [lo, hi] = PRICE_RANGE[vertical]
    const price = range(r, lo * 100, hi * 100)
    const payout = Math.round(price * (0.55 + r() * 0.15))
    return { ...base, status, campaignId: camp.id, buyerId: camp.buyerId, price, payout }
  }
  if (status === 'Filtered') return { ...base, status, filterReason: pick(r, FILTER_REASONS) }
  if (status === 'Rejected') return { ...base, status, rejectReason: pick(r, REJECT_REASONS) }
  return { ...base, status }
}

export function buildLeads(buyers: Buyer[], campaigns: Campaign[], publishers: Publisher[], channels: Channel[]) {
  const r = mulberry32(505)
  const ctx: Ctx = { r, buyers, campaigns, publishers, channels }
  const todayStart = istDayStartMs(TODAY)
  const yestStart = istDayStartMs(addDays(TODAY, -1))
  const at = (dayStart: number, h: number, m: number) => dayStart + h * HOUR + m * 60_000

  const specs: { ms: number; status: LeadStatus; test: boolean }[] = []
  const todayStatuses: LeadStatus[] = ['Sold', 'Sold', 'Filtered', 'Sold', 'Sold', 'Rejected']
  ;[[2, 15], [6, 40], [9, 5], [11, 30], [14, 20], [16, 5]].forEach(([h, m], i) =>
    specs.push({ ms: at(todayStart, h as number, m as number), status: nth(todayStatuses, i), test: false }),
  )
  const yestStatuses: LeadStatus[] = ['Sold', 'Sold', 'Error', 'Sold']
  ;[[1, 10], [8, 45], [13, 5], [19, 30]].forEach(([h, m], i) =>
    specs.push({ ms: at(yestStart, h as number, m as number), status: nth(yestStatuses, i), test: false }),
  )
  const mix: [LeadStatus, number][] = [['Sold', 62], ['Filtered', 14], ['Rejected', 14], ['Error', 10]]
  // 14 more in 1-5 Dec (days 2-6 back), 40 in 8-30 Nov (7..29 days back from 6 Dec start window)
  for (let i = 0; i < 14; i++) {
    const back = 2 + (i % 5)
    specs.push({ ms: at(istDayStartMs(addDays(TODAY, -back)), range(r, 1, 22), range(r, 0, 59)), status: weighted(r, mix), test: i % 7 === 3 })
  }
  for (let i = 0; i < 40; i++) {
    const back = 7 + (i % 23)
    specs.push({ ms: at(istDayStartMs(addDays(TODAY, -back)), range(r, 1, 22), range(r, 0, 59)), status: weighted(r, mix), test: i % 8 === 5 })
  }

  const leads = specs.map((s, i) => makeLead(ctx, s.ms, s.status, s.test, i)).sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt))

  // Redirect sales: both of today's first sold leads, then every 5th earlier sold lead.
  let k = 0
  let todayN = 0
  for (const l of [...leads].reverse()) {
    if (l.status !== 'Sold' || l.isTest) continue
    const isToday = Date.parse(l.receivedAt) >= todayStart
    if (isToday) {
      if (todayN++ < 2) l.redirect = { sold: true, opened: true }
      continue
    }
    k++
    if (k % 5 === 0) l.redirect = { sold: true, opened: k % 10 === 0 }
  }

  // Reserve leads for Live Leads ticks (dated after the anchor).
  const reserveStatuses: LeadStatus[] = ['Sold', 'Filtered', 'Sold', 'Sold', 'Rejected', 'Sold', 'Error', 'Sold']
  const liveReserve = reserveStatuses.map((st, i) => makeLead(ctx, NOW_MS + (i + 1) * 2 * 60_000, st, false, 200 + i))

  return { leads, liveReserve }
}

export function buildPosts(leads: Lead[], campaigns: Campaign[]): Post[] {
  const r = mulberry32(606)
  const posts: Post[] = []
  const push = (lead: Lead, camp: Campaign, outcome: Post['outcome'], order: number, price?: number) => {
    posts.push({
      id: `post-${posts.length + 1}`,
      leadId: lead.id,
      buyerId: camp.buyerId,
      campaignId: camp.id,
      postedAt: toIso(Date.parse(lead.receivedAt) + 800 + order * 1400),
      outcome,
      responseMs: outcome === 'Error' ? range(r, 2500, 5000) : range(r, 140, 2100),
      errorCode: outcome === 'Error' ? pick(r, ERROR_CODES) : undefined,
      price,
    })
  }
  for (const lead of leads) {
    if (lead.status === 'Filtered') continue
    const pool = campaigns.filter((c) => c.vertical === lead.vertical && c.status !== 'Paused')
    if (lead.status === 'Sold') {
      const prior = range(r, 0, 3)
      for (let i = 0; i < prior; i++) {
        const c = pick(r, pool.filter((p) => p.id !== lead.campaignId))
        push(lead, c, 'Rejected', i)
      }
      const winner = campaigns.find((c) => c.id === lead.campaignId)
      if (winner) push(lead, winner, 'Accepted', prior, lead.price)
    } else {
      const n = lead.status === 'Rejected' ? range(r, 1, 3) : 1
      for (let i = 0; i < n; i++) push(lead, pick(r, pool), lead.status === 'Rejected' ? 'Rejected' : 'Error', i)
    }
  }
  return posts
}

export function buildPixels(leads: Lead[]): PixelEvent[] {
  const out: PixelEvent[] = []
  leads.forEach((l, i) => {
    if (l.status !== 'Sold') return
    const t = Date.parse(l.receivedAt)
    out.push({
      id: `px-${out.length + 1}`, leadId: l.id, kind: 'Postback', firedAt: toIso(t + 9000),
      url: `https://track.example.com/postback?lead=${l.id.slice(0, 8)}` as HttpsUrl, httpStatus: 200,
    })
    if (i % 2 === 0) {
      out.push({
        id: `px-${out.length + 1}`, leadId: l.id, kind: 'Pixel', firedAt: toIso(t + 14000),
        url: `https://pixel.example.com/fire?lead=${l.id.slice(0, 8)}` as HttpsUrl, httpStatus: i % 10 === 0 ? 204 : 200,
      })
    }
  })
  return out
}
