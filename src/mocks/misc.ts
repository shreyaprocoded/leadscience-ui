import type {
  AccessUser, Buyer, BuyerId, Campaign, Channel, ExitOffer, HttpsUrl, Integration, IntegrationCall, Lead, LeadId, MassPause,
  PlDnplList, PostErrorRow, Publisher, RedirectOpen, RedirectResult, RejectReasonRow, ResponseTimeRow, RoleId, SecurityActionCode, SecurityEvent, UserId,
} from '../types'
import { NOW_MS, TODAY, istDayStartMs, toIso } from '../lib/time'
import { mulberry32, pick, range, weighted } from '../lib/prng'
import { nth } from './static'

const DAY = 86_400_000
const HOUR = 3_600_000

export const ME_ID = 'usr-1' as UserId

export function buildAccessUsers(): AccessUser[] {
  const d = (n: number) => toIso(NOW_MS - n * HOUR)
  return [
    { id: ME_ID, name: 'Shreya Sharma', email: 'shreya@example.com', roleId: 'role-admin' as RoleId, status: 'Active', lastSeenAt: d(0.1) },
    { id: 'usr-2' as UserId, name: 'Arjun Mehta', email: 'arjun@example.com', roleId: 'role-ops' as RoleId, status: 'Active', lastSeenAt: d(3) },
    { id: 'usr-3' as UserId, name: 'Priya Nair', email: 'priya@example.com', roleId: 'role-analyst' as RoleId, status: 'Active', lastSeenAt: d(26) },
    { id: 'usr-4' as UserId, name: 'Daniel Okafor', email: 'daniel@example.com', roleId: 'role-support' as RoleId, status: 'Active', lastSeenAt: d(50) },
    { id: 'usr-5' as UserId, name: 'Meera Iyer', email: 'meera@example.com', roleId: 'role-analyst' as RoleId, status: 'Disabled', lastSeenAt: d(400) },
    { id: 'usr-6' as UserId, name: 'Tom Becker', email: 'tom@example.com', roleId: 'role-ops' as RoleId, status: 'Invited', lastSeenAt: d(600) },
  ]
}

export function buildPlDnpl(): PlDnplList[] {
  const rows: [string, 'PL' | 'DNPL', number, string, 'Active' | 'Processing', number][] = [
    ['Suppression Nov 2026', 'DNPL', 18420, 'Arjun Mehta', 'Active', 12],
    ['Priority zip codes', 'PL', 3120, 'Shreya Sharma', 'Active', 30],
    ['Complaint list Q4', 'DNPL', 940, 'Shreya Sharma', 'Active', 41],
    ['Partner allow list', 'PL', 260, 'Arjun Mehta', 'Processing', 0.2],
  ]
  return rows.map(([name, kind, entries, by, status, days], i) => ({
    id: `list-${i + 1}`, name, kind, entries, uploadedBy: by, status, uploadedAt: toIso(NOW_MS - days * DAY),
  }))
}

export function buildExitOffers(buyers: Buyer[]): ExitOffer[] {
  const rows: [string, number, 'Personal Loans' | 'Debt Relief' | 'Auto Insurance' | 'Payday', number, number, number][] = [
    ['Second-chance loan offer', 0, 'Personal Loans', 1840, 212, 1590000],
    ['Debt consult callback', 3, 'Debt Relief', 960, 74, 1332000],
    ['Auto quote comparison', 5, 'Auto Insurance', 2210, 305, 1220000],
    ['Small-dollar cash advance', 7, 'Payday', 1330, 188, 376000],
    ['Refinance reminder', 9, 'Personal Loans', 410, 21, 94500],
  ]
  return rows.map(([name, bi, vertical, shown, converted, revenue], i) => ({
    id: `exo-${i + 1}`, name, buyerId: nth(buyers, bi).id, vertical, status: i === 4 ? 'Paused' : 'Active', shown, converted, revenue,
  }))
}

export function buildMassPauses(buyers: Buyer[], campaigns: Campaign[], publishers: Publisher[]): MassPause[] {
  const todayStart = istDayStartMs(TODAY)
  return [
    {
      id: 'mp-1', scope: 'Buyer', targetIds: [nth(buyers, 5).id], startsAt: toIso(todayStart + 3 * HOUR), endsAt: toIso(todayStart + DAY + 6 * HOUR),
      reason: 'Buyer billing review', state: 'Active', createdBy: 'Shreya Sharma',
    },
    {
      id: 'mp-2', scope: 'Campaign', targetIds: [nth(campaigns, 10).id, nth(campaigns, 11).id], startsAt: toIso(todayStart + 2 * DAY + 4 * HOUR),
      endsAt: toIso(todayStart + 2 * DAY + 16 * HOUR), reason: 'Planned platform maintenance', state: 'Scheduled', createdBy: 'Arjun Mehta',
    },
    {
      id: 'mp-3', scope: 'Publisher', targetIds: [nth(publishers, 9).id], startsAt: toIso(todayStart - 6 * DAY),
      endsAt: toIso(todayStart - 5 * DAY), reason: 'Traffic quality check', state: 'Ended', createdBy: 'Shreya Sharma',
    },
  ]
}

export function buildIntegrations(): { integrations: Integration[]; integrationCalls: IntegrationCall[] } {
  const at = Date.UTC(2026, 10, 27, 7, 15, 0)
  return {
    integrations: [
      { id: 'int-crs', name: 'CRS', status: 'STUB', enabled: true, description: 'Credit report screening. Runs in stub mode, so no request leaves the system.' },
      { id: 'int-rrdb', name: 'RRDB Live', status: 'OFF', enabled: false, description: 'Real-time reject database lookup. Off until a live key is configured.' },
    ],
    integrationCalls: [
      { id: 'call-1', integrationId: 'int-crs', at: toIso(at), request: 'screen lead 4f2a9c1d', result: 'stub', ms: 12 },
      { id: 'call-2', integrationId: 'int-rrdb', at: toIso(at + 4 * 60_000), request: 'lookup phone 555-0142', result: 'stub', ms: 9 },
    ],
  }
}

const ACTIONS: Record<SecurityActionCode, { label: string; module: string; entityType: string }> = {
  DENIED_ROUTE: { label: "A staff route refused the caller's role", module: 'mod-access-admin', entityType: 'staffRoute' },
  STAFF_CHANGE: { label: 'A staff change completed', module: 'mod-campaigns', entityType: 'staffRoute' },
  LEAD_REPORT_VIEWED: { label: 'A lead report was viewed', module: 'mod-lead-reports', entityType: 'leadReport' },
  LOGIN: { label: 'A staff member signed in', module: 'mod-auth', entityType: 'session' },
  EXPORT_CSV: { label: 'A report was exported', module: 'mod-reports', entityType: 'report' },
}
export const SECURITY_ACTION_CODES = Object.keys(ACTIONS) as SecurityActionCode[]
export const SECURITY_ACTIONS = ACTIONS

const SEC_IPS = ['84.17.44.227', '79.127.217.66', '84.17.44.225', '152.233.76.9', '84.17.44.226', '152.233.76.10', '84.17.44.229', '152.233.76.11']

/**
 * 701 events in Last 7 Days (1-7 Dec IST), as production shows. Mostly LEAD_REPORT_VIEWED and STAFF_CHANGE (ok),
 * plus a block of DENIED_ROUTE on mod-access-admin (the Access 403 story). Actors "17" and "9", role-admin.
 * The newest rows reproduce the order seen in the screenshot.
 */
export function buildSecurityEvents(_users: AccessUser[], _leads: Lead[]): SecurityEvent[] {
  const r = mulberry32(707)
  const windowStart = istDayStartMs('2026-12-01')
  const anchor = Date.UTC(2026, 11, 7, 11, 12, 57) // 07 Dec 2026 16:42:57 IST
  const TOTAL = 701
  const head: [number, SecurityActionCode, string, string][] = [
    [0, 'DENIED_ROUTE', '17', '84.17.44.227'],
    [0, 'DENIED_ROUTE', '17', '79.127.217.66'],
    [76, 'LEAD_REPORT_VIEWED', '17', '84.17.44.225'],
    [137, 'LEAD_REPORT_VIEWED', '17', '152.233.76.9'],
    [28083, 'DENIED_ROUTE', '9', '152.233.76.9'],
    [28107, 'STAFF_CHANGE', '9', '84.17.44.226'],
    [28108, 'STAFF_CHANGE', '9', '152.233.76.10'],
    [28118, 'STAFF_CHANGE', '9', '84.17.44.225'],
    [28120, 'STAFF_CHANGE', '9', '84.17.44.229'],
    [28123, 'STAFF_CHANGE', '9', '152.233.76.11'],
    [28127, 'STAFF_CHANGE', '9', '152.233.76.9'],
  ]
  const events: SecurityEvent[] = []
  const make = (ms: number, code: SecurityActionCode, actor: string, ip: string): SecurityEvent => {
    const a = ACTIONS[code]
    return {
      id: `sec-${events.length + 1}`,
      at: toIso(ms),
      actorId: actor,
      actorType: 'user',
      roleId: 'role-admin',
      actionLabel: a.label,
      actionCode: code,
      module: a.module,
      entityType: a.entityType,
      entityId: code === 'STAFF_CHANGE' ? '6b168c7325a8d054cc3b795c' : undefined,
      result: code === 'DENIED_ROUTE' ? 'denied' : 'ok',
      ip,
      details: code === 'DENIED_ROUTE' ? 'After: {"reason":"admin-only"}' : undefined,
    }
  }
  head.forEach(([secsBack, code, actor, ip]) => events.push(make(anchor - secsBack * 1000, code, actor, ip)))
  const oldest = anchor - 28200 * 1000
  const rest = TOTAL - head.length
  for (let i = 0; i < rest; i++) {
    const ms = oldest - Math.floor(((i + r() * 0.9) / rest) * (oldest - windowStart))
    const code = weighted<SecurityActionCode>(r, [['LEAD_REPORT_VIEWED', 55], ['STAFF_CHANGE', 30], ['DENIED_ROUTE', 15]])
    events.push(make(ms, code, pick(r, ['17', '9', '17']), pick(r, SEC_IPS)))
  }
  return events.sort((x, y) => Date.parse(y.at) - Date.parse(x.at))
}

export function buildRedirectOpens(leads: Lead[], buyers: Buyer[], campaigns: Campaign[], channels: Channel[]): RedirectOpen[] {
  const r = mulberry32(808)
  const todayStart = istDayStartMs(TODAY)
  const redirectLeads = leads.filter((l) => l.redirect?.sold)
  const todayLeads = redirectLeads.filter((l) => Date.parse(l.receivedAt) >= todayStart)
  const olderLeads = redirectLeads.filter((l) => Date.parse(l.receivedAt) < todayStart)
  const uas = ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0', 'Mozilla/5.0 (Linux; Android 14) Chrome/123.0 Mobile', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) Safari/605.1.15']
  const refs = ['https://mail.example.com/', 'https://m.example.com/', '(none)', 'https://search.example.com/']
  const out: RedirectOpen[] = []

  const add = (lead: Lead | undefined, at: number, result: RedirectResult, secs?: number) => {
    const campaign = lead?.campaignId ? campaigns.find((c) => c.id === lead.campaignId) : pick(r, campaigns)
    const buyer = buyers.find((b) => b.id === campaign?.buyerId) ?? nth(buyers, 0)
    const channel = lead ? channels.find((c) => c.id === lead.channelId) : pick(r, channels)
    const chn = channel ?? nth(channels, 0)
    out.push({
      id: `open-${out.length + 1}`,
      at: toIso(at),
      leadId: lead?.id as LeadId | undefined,
      publisherId: chn.publisherId,
      channelId: chn.id,
      buyerId: buyer.id as BuyerId,
      campaignId: (campaign ?? nth(campaigns, 0)).id,
      result,
      secondsFromSale: lead && secs !== undefined ? secs : undefined,
      ip: `198.51.100.${range(r, 5, 250)}`,
      userAgent: pick(r, uas),
      referrer: pick(r, refs),
      buyerUrl: `https://${buyer.short.toLowerCase().replace(/\s+/g, '')}.example.com/offer?ref=${lead ? lead.id.slice(0, 8) : 'unknown'}` as HttpsUrl,
    })
  }

  // 4 today (two opened sales, each opened twice)
  todayLeads.slice(0, 2).forEach((l, i) => {
    const t = Date.parse(l.receivedAt)
    add(l, t + 95_000, 'Redirected', 95)
    add(l, t + (i === 0 ? 3_700_000 : 1_900_000), i === 0 ? 'Repeat' : 'Suspect', i === 0 ? 3700 : 1900)
  })
  // 36 across the earlier 29 days
  const pool = olderLeads.length ? olderLeads : redirectLeads
  for (let i = 0; i < 36; i++) {
    const kind = i % 6
    const at = todayStart - range(r, 1, 29) * DAY + range(r, 0, 23) * HOUR + range(r, 0, 59) * 60_000
    if (kind === 5) add(undefined, at, 'No lead')
    else {
      const lead = nth(pool, i)
      const secs = range(r, 20, 7200)
      const result = nth<RedirectResult>(['Redirected', 'Redirected', 'Repeat', 'Suspect', 'Expired', 'Inactive'], i)
      add(lead, Math.max(Date.parse(lead.receivedAt) + secs * 1000, at), result, secs)
    }
  }
  return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).filter((o) => Date.parse(o.at) <= NOW_MS)
}

export function buildReports(buyers: Buyer[], campaigns: Campaign[], leads: Lead[]) {
  const r = mulberry32(909)
  const reasons = ['No buyer match', 'Credit score below minimum', 'Income below minimum', 'State not served', 'Duplicate within 30 days', 'Employment status', 'Bank account required', 'Age below minimum']
  const rejectReasons: RejectReasonRow[] = reasons.map((reason, i) => ({
    id: `rr-${i + 1}`, reason, buyerId: nth(buyers, i * 2).id, count: range(r, 6, 140),
    lastSeen: toIso(NOW_MS - range(r, 0, 25) * DAY - range(r, 0, 20) * HOUR),
  }))
  const responseTimes: ResponseTimeRow[] = buyers.map((b, i) => {
    const median = range(r, 180, 900)
    return { id: `rt-${i + 1}`, buyerId: b.id, posts: range(r, 40, 900), medianMs: median, p95Ms: median * range(r, 2, 5), timeouts: range(r, 0, 12) }
  })
  const msgs: [string, string][] = [
    ['TIMEOUT', 'Buyer did not respond within 5000 ms'], ['HTTP_502', 'Bad gateway from buyer endpoint'], ['BAD_RESPONSE', 'Response was not valid JSON'],
  ]
  const postErrors: PostErrorRow[] = Array.from({ length: 15 }, (_, i) => {
    const [code, message] = nth(msgs, i)
    const camp = nth(campaigns, i * 2 + 1)
    return {
      id: `pe-${i + 1}`, at: toIso(NOW_MS - (i * 41 + range(r, 1, 30)) * 3_600_000), buyerId: camp.buyerId, campaignId: camp.id,
      code, message, leadId: nth(leads, i * 3).id,
    }
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  return { rejectReasons, responseTimes, postErrors }
}
