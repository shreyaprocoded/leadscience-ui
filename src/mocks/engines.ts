import { mulberry32, pick, range, hex } from '../lib/prng'
import { TODAY, addDays, istDayStartMs, toIso, NOW_MS } from '../lib/time'
import type { Buyer, Lead, Vertical } from '../types'
import { VERTICALS } from '../types'
import { US_STATES } from './static'
import { int } from '../lib/format'
import type {
  AcquisitionSource, BanditContext, DailyBySource, EnginesFixtures, FeedbackRecord, FieldDef, FieldKey, FieldValue, IntelligenceLead,
  MatchPair, ProgressiveLead, RankingLead, SourceType, Strategy, TrainingRun,
} from '../types/engines'
import { SOURCE_TYPES } from '../types/engines'

/**
 * Engines fixtures. ALL OF THIS IS EXAMPLE DATA: source names, model metrics, RMX rules and feedback are invented
 * for the UI only (plan section 9). Buyers are the production buyers by id.
 */
export const FIELD_SCHEMA: FieldDef[] = [
  { key: 'name', label: 'Name', group: 'Identity' },
  { key: 'gender', label: 'Gender', group: 'Identity' },
  { key: 'age', label: 'Age', group: 'Identity' },
  { key: 'state', label: 'State', group: 'Identity' },
  { key: 'phoneValid', label: 'Phone valid', group: 'Contact' },
  { key: 'emailValid', label: 'Email valid', group: 'Contact' },
  { key: 'contactConsent', label: 'Contact consent', group: 'Contact' },
  { key: 'debtAmount', label: 'Debt amount', group: 'Financial' },
  { key: 'debtType', label: 'Debt type', group: 'Financial' },
  { key: 'homeowner', label: 'Homeowner', group: 'Financial' },
  { key: 'income', label: 'Monthly income', group: 'Financial' },
  { key: 'employment', label: 'Employment status', group: 'Financial' },
  { key: 'creditBand', label: 'Credit band', group: 'Financial' },
  { key: 'tcpa', label: 'TCPA consent', group: 'Compliance' },
  { key: 'source', label: 'Source', group: 'Source' },
  { key: 'vertical', label: 'Vertical', group: 'Source' },
]
export const FIELD_LABELS = Object.fromEntries(FIELD_SCHEMA.map((f) => [f.key, f.label])) as Record<FieldKey, string>
export const FEEDBACK_REASONS = {
  Yes: ['Good rate', 'Fits need', 'Fast approval', 'Trusted brand'],
  No: ['Rate too high', 'Not interested', 'Already has a loan', 'Wrong product', 'Too many questions', 'Bad timing'],
}
export const OFFERS = ['Personal loan $5k', 'Debt relief consult', 'Auto insurance quote', 'Payday advance $500', 'Debt consolidation $25k']
const CREDIT = ['Excellent', 'Good', 'Fair', 'Poor']
const EMPLOY = ['Employed', 'Self-employed', 'Retired', 'Unemployed']
const DEBT_TYPE = ['Credit card', 'Medical', 'Personal loan', 'Student loan']
const FIRST = ['Maria', 'James', 'Priya', 'Robert', 'Linda', 'Ahmed', 'Grace', 'Daniel', 'Sofia', 'Kevin', 'Aisha', 'Tom']

const SOURCE_NAMES: Record<SourceType, string[]> = {
  'Form fill': ['Zappian website form', 'Loan calculator form', 'Debt quiz form', 'Partner landing form'],
  'Media buying': ['Search ads · Loans', 'Social ads · Debt', 'Native ads · Auto', 'Display retargeting'],
  'Web scrapers': ['Public listings scraper', 'Forum intent scraper', 'Directory scraper', 'Review sites scraper'],
}

function buildSources(): { sources: AcquisitionSource[]; daily: DailyBySource[] } {
  const r = mulberry32(1201)
  const daily: DailyBySource[] = []
  for (let i = 29; i >= 0; i--) {
    daily.push({ day: addDays(TODAY, -i), 'Form fill': range(r, 18, 42), 'Media buying': range(r, 10, 30), 'Web scrapers': range(r, 4, 16) })
  }
  const totals = Object.fromEntries(SOURCE_TYPES.map((t) => [t, daily.reduce((s, d) => s + d[t], 0)])) as Record<SourceType, number>
  const sources: AcquisitionSource[] = []
  SOURCE_TYPES.forEach((type, ti) => {
    const shares = [0.4, 0.27, 0.2, 0.13]
    SOURCE_NAMES[type].forEach((name, i) => {
      const leads = Math.round(totals[type] * (shares[i] ?? 0.1))
      const sold = Math.round(leads * (0.22 + r() * 0.2))
      const quality = Math.round([82, 68, 54][ti]! + (r() - 0.5) * 16)
      sources.push({
        id: `src-${ti + 1}${i + 1}`,
        name, type, leads, sold, revenue: sold * range(r, 1800, 5200), quality, share: shares[i] ?? 0.1,
        qualityBreakdown: {
          validPhone: Math.min(99, quality + range(r, 0, 12)), validEmail: Math.min(99, quality + range(r, -5, 10)),
          tcpa: Math.min(99, quality + range(r, -10, 8)), duplicates: range(r, 2, 18), contactable: Math.min(99, quality + range(r, -8, 6)),
        },
      })
    })
  })
  return { sources, daily }
}

function fieldsFor(r: () => number, vertical: Vertical, source: SourceType, missing: FieldKey[], seedName: string): Record<FieldKey, FieldValue> {
  const f = (v: string): FieldValue => ({ state: 'filled', value: v })
  const all: Record<FieldKey, FieldValue> = {
    name: f(seedName), gender: f(r() < 0.55 ? 'Female' : 'Male'), age: f(String(range(r, 22, 64))), state: f(pick(r, US_STATES)),
    phoneValid: f(r() < 0.85 ? 'Yes' : 'No'), emailValid: f(r() < 0.9 ? 'Yes' : 'No'), contactConsent: f('Yes'),
    debtAmount: f(`$${int(range(r, 3, 60) * 1000)}`), debtType: f(pick(r, DEBT_TYPE)), homeowner: f(r() < 0.45 ? 'Yes' : 'No'),
    income: f(`$${int(range(r, 18, 90) * 100)}`), employment: f(pick(r, EMPLOY)), creditBand: f(pick(r, CREDIT)),
    tcpa: f(r() < 0.8 ? 'Yes' : 'No'), source: f(source), vertical: f(vertical),
  }
  for (const k of missing) all[k] = { state: 'missing' }
  return all
}

function buildIntelligence(leads: Lead[]): IntelligenceLead[] {
  const r = mulberry32(1301)
  const out: IntelligenceLead[] = []
  const missPlan: FieldKey[][] = [['income'], [], ['employment', 'income'], ['creditBand'], [], ['debtType'], ['income', 'tcpa'], [], ['age'], ['homeowner'], ['income']]
  leads.forEach((l, i) => {
    out.push({ id: l.id, receivedAt: l.receivedAt, vertical: l.vertical, status: l.status, fields: fieldsFor(r, l.vertical, pick(r, SOURCE_TYPES), missPlan[i % missPlan.length]!, FIRST[i % FIRST.length]!) })
  })
  for (let i = 0; i < 13; i++) {
    const back = range(r, 0, 29)
    const ms = istDayStartMs(addDays(TODAY, -back)) + range(r, 1, 15) * 3_600_000
    const vertical = pick(r, VERTICALS)
    const miss = (['income', 'employment', 'creditBand', 'homeowner', 'debtType'] as FieldKey[]).filter(() => r() < 0.2)
    out.push({ id: `eng-${hex(r, 20)}`, receivedAt: toIso(Math.min(ms, NOW_MS)), vertical, status: r() < 0.6 ? 'Sold' : 'Filtered', fields: fieldsFor(r, vertical, pick(r, SOURCE_TYPES), miss, FIRST[(i + 5) % FIRST.length]!) })
  }
  return out
}

const r3 = (x: number) => Math.round(x * 1000) / 1000

function buildMatching(intel: IntelligenceLead[], buyers: Buyer[]) {
  const r = mulberry32(1401)
  const bs = buyers.slice(0, 12)
  const pairs: MatchPair[] = []
  intel.slice(0, 10).forEach((l) => bs.forEach((b) => {
    const base = r()
    pairs.push({ leadId: l.id, buyerId: b.id, xgb: r3(Math.min(0.99, Math.max(0.01, base + (r() - 0.5) * 0.12))), lgb: r3(Math.min(0.99, Math.max(0.01, base + (r() - 0.5) * 0.14))) })
  }))
  const feats = ['debt_amount', 'credit_band', 'state', 'homeowner', 'age', 'income', 'employment', 'vertical', 'source', 'tcpa', 'gender', 'debt_type']
  const featureImportance = feats.map((feature, i) => ({ feature, xgb: r3(0.2 / (i + 1) + r() * 0.02), lgb: r3(0.19 / (i + 1.2) + r() * 0.025) }))
  const rankingLeads: RankingLead[] = intel.slice(0, 10).map((l) => {
    const xgb: Record<string, number> = {}
    const lambdamart: Record<string, number> = {}
    bs.slice(0, 8).forEach((b) => { const s = r(); xgb[b.id] = r3(s); lambdamart[b.id] = r3(Math.min(0.99, s + (r() - 0.5) * 0.2)) })
    return { leadId: l.id, scores: { xgb, lambdamart } }
  })
  const stepFields = [
    ['Female', '35 yrs', '$25,000 debt', 'Owns a house', 'Employed', 'Credit Good', 'TX', 'TCPA yes'],
    ['Male', '52 yrs', '$8,000 debt', 'Rents', 'Self-employed', 'Credit Fair', 'FL', 'TCPA no'],
    ['Female', '28 yrs', '$41,000 debt', 'Owns a house', 'Employed', 'Credit Excellent', 'CA', 'TCPA yes'],
  ]
  const progressiveLeads: ProgressiveLead[] = stepFields.map((fields, li) => {
    const lead = intel[li]!
    let cur: Record<string, number> = Object.fromEntries(bs.slice(0, 8).map((b) => [b.id, r3(0.4 + r() * 0.2)]))
    const steps = [{ field: 'Baseline', scores: cur }]
    for (const field of fields) {
      cur = Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, r3(Math.min(0.99, Math.max(0.01, v + (r() - 0.5) * 0.16)))]))
      steps.push({ field, scores: cur })
    }
    return { leadId: lead.id, label: `${lead.id.slice(0, 8)} · ${fields.slice(0, 2).join(', ')}`, steps }
  })
  return {
    matchModels: [
      { name: 'XGBoost', version: 'xgb-match v0.4 (example)', trainedAt: toIso(NOW_MS - 2 * 86_400_000), rows: 18_420, auc: 0.861, precision: 0.742, recall: 0.698 },
      { name: 'LightGBM', version: 'lgbm-match v0.3 (example)', trainedAt: toIso(NOW_MS - 2 * 86_400_000), rows: 18_420, auc: 0.854, precision: 0.731, recall: 0.712 },
    ],
    matchPairs: pairs,
    featureImportance,
    rankerMetrics: [
      { model: 'XGBoost ranker', ndcg5: 0.712, ndcg10: 0.758, map: 0.634, version: 'xgb-rank v0.2' },
      { model: 'LambdaMART', ndcg5: 0.734, ndcg10: 0.771, map: 0.651, version: 'lambdamart v0.2' },
      { model: 'Rule-based baseline', ndcg5: 0.581, ndcg10: 0.633, map: 0.502, version: 'rules v1' },
    ],
    rankingLeads,
    progressiveLeads,
  }
}

const STRATS: [Strategy['code'], string, Strategy['status'], string, string[], string, number, number][] = [
  ['RMX1', 'Highest bid first', 'Active', 'Offer the highest-paying matched buyer first.', ['Sort matched buyers by bid', 'Offer the top buyer', 'If declined, offer the next highest bid', 'Stop after 3 offers'], 'When bids differ a lot and acceptance is similar.', 31, 19],
  ['RMX2', 'Best acceptance first', 'Active', 'Offer the buyer with the highest predicted acceptance first.', ['Score buyers with the ranking model', 'Offer the buyer with the best acceptance', 'Fall back to RMX1 order', 'Log the outcome'], 'When acceptance is the bottleneck.', 38, 18],
  ['RMX3', 'Fallback ladder', 'Active', 'Offer in rank order with a short timeout before moving to the next buyer.', ['Offer rank 1 with a 20 s timeout', 'Move to rank 2 on timeout or decline', 'Repeat down the ladder', 'Redirect to an exit offer at the end'], 'When buyers respond slowly.', 22, 17],
  ['RMX4', 'Delayed retry', 'Testing', 'Hold the lead briefly, then re-offer to buyers that were capped.', ['Detect capped buyers', 'Hold the lead for 10 minutes', 'Re-offer to buyers whose caps reset', 'Release if nobody accepts'], 'Near cap resets.', 9, 9],
  ['RMX5', 'Exclusive hold', 'Paused', 'Offer one buyer exclusively for a fixed window.', ['Pick the top buyer', 'Hold exclusively for 30 minutes', 'Release to RMX3 after the window'], 'For premium buyers paying for exclusivity.', 4, 6],
  ['RMX6', 'Cross-vertical offer', 'Draft', 'Offer a related vertical when the match score is low.', ['Check the best match score', 'If below 0.3, look up related verticals', 'Offer the best related buyer'], 'When no buyer in the lead vertical matches.', 1, 2],
]

function buildStrategies(): Strategy[] {
  const r = mulberry32(1501)
  return STRATS.map(([code, name, status, description, steps, whenToUse, a, b], i) => {
    const uses = status === 'Draft' ? 0 : range(r, 120, 900) / (i + 1) | 0
    return {
      code, name, status, description, steps, whenToUse,
      uses, redirectPct: status === 'Draft' ? 0 : r3(0.2 + r() * 0.35), epc: status === 'Draft' ? 0 : range(r, 90, 420), revenue: uses * range(r, 900, 3200),
      alpha: a, beta: b, daily: Array.from({ length: 14 }, () => (status === 'Draft' ? 0 : range(r, 0, Math.max(2, (uses / 10) | 0)))),
    }
  })
}

function buildFeedback(intel: IntelligenceLead[], buyers: Buyer[]): FeedbackRecord[] {
  const r = mulberry32(1601)
  const out: FeedbackRecord[] = []
  const codes = ['RMX1', 'RMX2', 'RMX3', 'RMX4'] as const
  for (let i = 0; i < 140; i++) {
    const l = pick(r, intel)
    const yes = r() < 0.41
    const val = (k: FieldKey) => (l.fields[k].state === 'filled' ? (l.fields[k] as { value: string }).value : '')
    const ms = NOW_MS - Math.floor(((i + r()) / 140) * 29 * 86_400_000)
    out.push({
      id: `fb-${i + 1}`,
      at: toIso(ms),
      leadId: l.id,
      offer: pick(r, OFFERS),
      buyerId: pick(r, buyers.slice(0, 12)).id,
      strategy: pick(r, codes),
      selectionProb: r3(0.15 + r() * 0.7),
      response: yes ? 'Yes' : 'No',
      reason: pick(r, yes ? FEEDBACK_REASONS.Yes : FEEDBACK_REASONS.No),
      features: {
        gender: val('gender') || 'Unknown', age: Number(val('age')) || 0, state: val('state') || '-', debt: Number(val('debtAmount').replace(/[$,]/g, '')) || 0,
        homeowner: val('homeowner') === 'Yes', creditBand: val('creditBand') || 'Unknown', employment: val('employment') || 'Unknown', source: (val('source') || 'Form fill') as SourceType,
      },
      notes: r() < 0.15 ? 'Asked for a call back' : undefined,
    })
  }
  return out
}

function buildRuns(): TrainingRun[] {
  const base = [
    [6, 1, 140, 0.742, 0.811, 0.701, 'Completed'], [5, 4, 126, 0.731, 0.802, 0.689, 'Completed'], [4, 8, 118, 0, 0, 0, 'Failed'],
    [3, 12, 104, 0.722, 0.79, 0.676, 'Completed'], [2, 18, 86, 0.709, 0.774, 0.661, 'Completed'], [1, 25, 60, 0.688, 0.751, 0.64, 'Completed'],
  ] as const
  return base.map(([run, back, rows, accuracy, auc, f1, status]) => ({ run, startedAt: toIso(NOW_MS - back * 86_400_000 - 3_600_000), rows, accuracy, auc, f1, status }))
}

function buildContexts(intel: IntelligenceLead[], buyers: Buyer[]): BanditContext[] {
  const r = mulberry32(1701)
  return intel.slice(0, 12).map((l, i) => {
    const b = buyers[i % buyers.length]!
    return {
      id: `ctx-${i + 1}`,
      label: i === 0 ? 'Current lead (most recent)' : `${l.id.slice(0, 8)} · ${b.name}`,
      leadId: l.id,
      buyerId: b.id,
      lift: Object.fromEntries(STRATS.map(([c]) => [c, r3((r() - 0.5) * 0.3)])),
    }
  })
}

export function buildEngines(leads: Lead[], buyers: Buyer[]): EnginesFixtures {
  const { sources, daily } = buildSources()
  const intelligenceLeads = buildIntelligence(leads)
  return {
    sources,
    dailyBySource: daily,
    intelligenceLeads,
    ...buildMatching(intelligenceLeads, buyers),
    strategies: buildStrategies(),
    banditContexts: buildContexts(intelligenceLeads, buyers),
    feedback: buildFeedback(intelligenceLeads, buyers),
    trainingRuns: buildRuns(),
    ...ENGINE_CONFIG,
  }
}

export const ENGINE_CONFIG = {
  fieldSchema: FIELD_SCHEMA,
  feedbackReasons: FEEDBACK_REASONS,
  offers: OFFERS,
  ensemble: { wXgb: 0.55, wLgb: 0.45, threshold: 0.5 },
}

export const EMPTY_ENGINES: EnginesFixtures = {
  sources: [], dailyBySource: [], intelligenceLeads: [], matchModels: [], matchPairs: [], featureImportance: [], rankerMetrics: [], rankingLeads: [],
  progressiveLeads: [], strategies: [], banditContexts: [], feedback: [], trainingRuns: [],
  ...ENGINE_CONFIG,
}
