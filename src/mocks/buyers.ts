import type {
  Buyer, BuyerId, Campaign, CampaignId, Cap, CapOutEvent, ColorToken, Label, LabelId, LabelKind, Vertical,
} from '../types'
import { VERTICAL_CODE } from '../types'
import { NOW_MS, toIso } from '../lib/time'
import { mulberry32, pick, range } from '../lib/prng'
import { nth } from './static'
import { PING_TREE_IDS } from './pingTrees'

const DAY = 86_400_000

// [name, short, verticals]
const BUYER_DEFS: [string, string, Vertical[]][] = [
  // Production is mostly test / PLACEHOLDER buyers (observed 7 Dec 2026). Exact names beyond the pattern are seeded guesses.
  ['QA – Mock Buyer 1', 'QA Mock 1', ['Personal Loans']],
  ['QA – Mock Buyer 2', 'QA Mock 2', ['Personal Loans']],
  ['QA – Mock Buyer 3', 'QA Mock 3', ['Debt Relief']],
  ['QA – Mock Buyer 4', 'QA Mock 4', ['Debt Relief']],
  ['QA – Mock Buyer 5', 'QA Mock 5', ['Auto Insurance']],
  ['QA – Mock Buyer 6', 'QA Mock 6', ['Auto Insurance']],
  ['QA – Mock Buyer 7', 'QA Mock 7', ['Payday']],
  ['QA – Mock Buyer 8', 'QA Mock 8', ['Personal Loans', 'Payday']],
  ['Test Buyer A (PLACEHOLDER)', 'Test A', ['Personal Loans']],
  ['Test Buyer B (PLACEHOLDER)', 'Test B', ['Personal Loans']],
  ['Test Buyer C (PLACEHOLDER)', 'Test C', ['Debt Relief']],
  ['Test Buyer D (PLACEHOLDER)', 'Test D', ['Auto Insurance']],
  ['Test Buyer E (PLACEHOLDER)', 'Test E', ['Payday']],
  ['Debt Buyer (PLACEHOLDER)', 'Debt PH', ['Debt Relief']],
  ['Loan Buyer (PLACEHOLDER)', 'Loan PH', ['Personal Loans']],
  ['Auto Buyer (PLACEHOLDER)', 'Auto PH', ['Auto Insurance']],
  ['Northwind Lending', 'Northwind', ['Personal Loans']],
  ['Bluebird Debt Solutions', 'Bluebird', ['Debt Relief']],
  ['Stonegate Cash', 'Stonegate', ['Payday']],
]

const LABEL_DEFS: Record<LabelKind, [string, ColorToken][]> = {
  'buyer-labels': [['Tier 1', 'green'], ['Tier 2', 'blue'], ['New', 'orange']],
  'buyer-tags': [['Direct post', 'teal'], ['Ping and post', 'purple'], ['Weekend capped', 'yellow'], ['Priority', 'red']],
  'campaign-tags': [['Prime', 'green'], ['Standard', 'grey'], ['Test traffic', 'orange']],
  'channel-labels': [['Owned', 'green'], ['Partner', 'blue'], ['Network', 'purple'], ['Seasonal', 'yellow']],
  'publisher-labels': [['Direct', 'green'], ['Network', 'blue'], ['Affiliate', 'orange']],
  'publisher-tags': [['High volume', 'teal'], ['Quality focus', 'purple'], ['Trial', 'grey']],
}
const KIND_PREFIX: Record<LabelKind, string> = {
  'buyer-labels': 'bl', 'buyer-tags': 'bt', 'campaign-tags': 'ct', 'channel-labels': 'cl', 'publisher-labels': 'pl', 'publisher-tags': 'pt',
}
export const lid = (kind: LabelKind, n: number) => `lbl-${KIND_PREFIX[kind]}-${n}` as LabelId

export function buildLabels(): Label[] {
  const out: Label[] = []
  ;(Object.keys(LABEL_DEFS) as LabelKind[]).forEach((kind) => {
    LABEL_DEFS[kind].forEach(([name, color], i) => {
      out.push({ id: lid(kind, i + 1), kind, name, color, usageCount: 0 })
    })
  })
  return out
}

export function buildBuyers(): Buyer[] {
  const r = mulberry32(101)
  return BUYER_DEFS.map(([name, short, vertical], i) => ({
    id: `buy-${i + 1}` as BuyerId,
    name,
    short,
    vertical,
    status: i === 5 || i === 15 ? 'Paused' : 'Active',
    labelIds: [lid('buyer-labels', (i % 3) + 1)],
    tagIds: i % 2 === 0 ? [lid('buyer-tags', (i % 4) + 1)] : [lid('buyer-tags', (i % 4) + 1), lid('buyer-tags', ((i + 1) % 4) + 1)],
    capUsagePct: 0,
    createdAt: toIso(NOW_MS - range(r, 60, 700) * DAY),
    contactEmail: `ops@${short.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`,
  }))
}

export function buildCampaigns(buyers: Buyer[]): Campaign[] {
  const out: Campaign[] = []
  const counters: Record<string, number> = {}
  buyers.forEach((b, i) => {
    const v = nth(b.vertical, 0)
    ;(['Prime', 'Standard'] as const).forEach((tier, t) => {
      const idx = out.length
      // ping tree ids per vertical: round-robin over trees whose id % 4 matches the vertical slot
      const slot = ['Personal Loans', 'Debt Relief', 'Auto Insurance', 'Payday'].indexOf(v)
      counters[v] = (counters[v] ?? 0) + 1
      const pingTreeId = slot + 1 + 4 * ((counters[v] - 1) % 5)
      out.push({
        id: `cmp-${idx + 1}` as CampaignId,
        name: `${b.short} ${VERTICAL_CODE[v]} ${tier}`,
        buyerId: b.id,
        vertical: v,
        status: b.status === 'Paused' ? 'Paused' : 'Active',
        bid: (t === 0 ? 55 : 38) * 100 + i * 100,
        tagIds: [lid('campaign-tags', t === 0 ? 1 : 2)],
        pingTreeId: PING_TREE_IDS[Math.min(pingTreeId, 22) - 1] ?? 1,
      })
    })
  })
  return out
}

export function buildCaps(campaigns: Campaign[]): { caps: Cap[]; capOuts: CapOutEvent[] } {
  const r = mulberry32(202)
  const scopes = ['Daily', 'Weekly', 'Monthly'] as const
  const FULL = new Set<number>() // production: 24 caps, none full
  const caps: Cap[] = []
  for (let i = 0; i < 24; i++) {
    const c = nth(campaigns, i)
    const scope = nth(scopes, i)
    const metric = i % 3 === 2 ? 'Revenue' : 'Leads'
    const limit = metric === 'Leads' ? nth([50, 200, 800], i) : nth([500000, 2000000, 8000000], i) // revenue in cents
    const used = FULL.has(i) ? limit : Math.floor(limit * (0.08 + r() * 0.82))
    const resetMs = scope === 'Daily' ? NOW_MS + 7.3 * 3_600_000 : scope === 'Weekly' ? NOW_MS + 4 * DAY : NOW_MS + 24 * DAY
    caps.push({ id: `cap-${i + 1}`, campaignId: c.id, scope, metric, limit, used, resetsAt: toIso(resetMs) })
  }
  const capOuts: CapOutEvent[] = [] // History tab is empty in production
  return { caps, capOuts }
}

/** Derives dependent fields: capped campaigns, buyer cap usage, label usage counts. */
export function finalizeBuyerData(buyers: Buyer[], campaigns: Campaign[], caps: Cap[], labels: Label[], extra: { channelLabelIds: LabelId[][]; publisherLabelIds: LabelId[][]; publisherTagIds: LabelId[][] }) {
  const pctOf = (c: Cap) => (c.used / c.limit) * 100
  const campaignById = new Map(campaigns.map((c) => [c.id, c]))
  for (const cap of caps) {
    const c = campaignById.get(cap.campaignId)
    if (c && pctOf(cap) >= 100 && c.status === 'Active') c.status = 'Capped'
  }
  for (const b of buyers) {
    const ids = campaigns.filter((c) => c.buyerId === b.id).map((c) => c.id)
    const mine = caps.filter((cap) => ids.includes(cap.campaignId))
    b.capUsagePct = mine.length ? Math.round(Math.max(...mine.map(pctOf))) : 0
  }
  const count = new Map<string, number>()
  const bump = (id: string) => count.set(id, (count.get(id) ?? 0) + 1)
  buyers.forEach((b) => [...b.labelIds, ...b.tagIds].forEach(bump))
  campaigns.forEach((c) => c.tagIds.forEach(bump))
  extra.channelLabelIds.concat(extra.publisherLabelIds, extra.publisherTagIds).forEach((ids) => ids.forEach(bump))
  labels.forEach((l) => {
    l.usageCount = count.get(l.id) ?? 0
  })
}

export { pick }
