import { mulberry32 } from './prng'
import type { EnsembleConfig, FieldKey, FieldValue, IntelligenceLead, MatchPair, StrategyCode, TrainingRun } from '../types/engines'
import type { IsoUtc } from '../types'

export interface Coverage { filled: number; total: number; pct: number }
export function coverage(fields: Record<FieldKey, FieldValue>): Coverage {
  const vals = Object.values(fields)
  const filled = vals.filter((v) => v.state === 'filled').length
  return { filled, total: vals.length, pct: vals.length ? Math.round((filled / vals.length) * 100) : 0 }
}

export function ensemble(p: Pick<MatchPair, 'xgb' | 'lgb'>, cfg: EnsembleConfig): { score: number; match: boolean } {
  const score = Math.round((cfg.wXgb * p.xgb + cfg.wLgb * p.lgb) * 1000) / 1000
  return { score, match: score >= cfg.threshold }
}

/** Descending by score; ties broken by id (stable). */
export function rankByScore(scores: Record<string, number>): string[] {
  return Object.keys(scores).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0) || a.localeCompare(b))
}
/** Positive = moved up. */
export function rankDeltas(prev: string[], next: string[]): Record<string, number> {
  const out: Record<string, number> = {}
  next.forEach((id, i) => {
    const j = prev.indexOf(id)
    out[id] = j === -1 ? 0 : j - i
  })
  return out
}

export function nextRmxCode(strategies: { code: StrategyCode }[]): StrategyCode {
  const max = strategies.reduce((m, s) => Math.max(m, Number(s.code.slice(3)) || 0), 0)
  return `RMX${max + 1}`
}

export interface PredictInput { offer: string; vertical: string; buyer: string; state: string; strategy: string; homeowner: boolean; creditBand: string }
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
/** Deterministic logistic on fixed coefficients. Mock estimate, no model is called. */
export function predictYes(i: PredictInput): number {
  const credit: Record<string, number> = { Excellent: 0.6, Good: 0.35, Fair: 0, Poor: -0.5 }
  const strat: Record<string, number> = { RMX1: 0.1, RMX2: 0.35, RMX3: 0.2, RMX4: -0.05, RMX5: -0.15, RMX6: -0.25 }
  const z = -0.3 + (i.homeowner ? 0.45 : 0) + (credit[i.creditBand] ?? 0) + (strat[i.strategy] ?? 0) + ((hash(i.offer + i.buyer + i.state + i.vertical) % 100) / 100 - 0.5) * 0.6
  return 1 / (1 + Math.exp(-z))
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const r3 = (x: number) => Math.round(x * 1000) / 1000
export function nextRun(runs: TrainingRun[], datasetRows: number, startedAt: IsoUtc): TrainingRun {
  const last = runs.find((r) => r.status === 'Completed')
  const r = mulberry32(911 + runs.length)
  const d = (r() - 0.4) * 0.03 // |delta| <= 0.015 around a slight improvement
  const accuracy = r3(clamp((last?.accuracy ?? 0.7) + clamp(d, -0.015, 0.015), 0.6, 0.95))
  return {
    run: (runs.reduce((m, x) => Math.max(m, x.run), 0) || 0) + 1,
    startedAt,
    rows: datasetRows,
    accuracy,
    auc: r3(clamp(accuracy + 0.06 + (r() - 0.5) * 0.01, 0.6, 0.97)),
    f1: r3(clamp(accuracy - 0.05 + (r() - 0.5) * 0.01, 0.55, 0.93)),
    status: 'Completed',
  }
}

export interface InputStats { leads: number; avgCoverage: number; mostMissing: string; soldShare: number; topState: string; topVertical: string }
export function summarizeInputs(leads: IntelligenceLead[], labels: Record<FieldKey, string>): InputStats {
  const n = leads.length
  const missing = new Map<FieldKey, number>()
  const states = new Map<string, number>()
  const verts = new Map<string, number>()
  let cov = 0
  for (const l of leads) {
    cov += coverage(l.fields).pct
    for (const [k, v] of Object.entries(l.fields) as [FieldKey, FieldValue][]) if (v.state === 'missing') missing.set(k, (missing.get(k) ?? 0) + 1)
    const st = l.fields.state
    if (st.state === 'filled') states.set(st.value, (states.get(st.value) ?? 0) + 1)
    verts.set(l.vertical, (verts.get(l.vertical) ?? 0) + 1)
  }
  const top = <K,>(m: Map<K, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  const mm = top(missing)
  return {
    leads: n,
    avgCoverage: n ? Math.round(cov / n) : 0,
    mostMissing: mm ? labels[mm] : '-',
    soldShare: n ? leads.filter((l) => l.status === 'Sold').length / n : 0,
    topState: top(states) ?? '-',
    topVertical: top(verts) ?? '-',
  }
}

/** Three canned templates; `variant % 3` picks one. Mock text, no model is called. */
export function buildSummary(s: InputStats, variant: number): { paragraph: string; insights: string[] } {
  const pctS = `${Math.round(s.soldShare * 100)}%`
  const v = ((variant % 3) + 3) % 3
  if (v === 0)
    return {
      paragraph: `${s.leads} leads in this selection, with ${s.avgCoverage}% average field coverage. ${s.topVertical} leads the mix and ${s.topState} is the most common state. The field most often missing is ${s.mostMissing}.`,
      insights: [`${pctS} of these leads were sold.`, `Ask for ${s.mostMissing} earlier in the form to lift coverage.`, `${s.topState} buyers should see these leads first.`],
    }
  if (v === 1)
    return {
      paragraph: `Coverage averages ${s.avgCoverage}% across ${s.leads} leads. ${s.mostMissing} is the main gap; everything else is mostly filled. Sold share is ${pctS}.`,
      insights: [`Top vertical: ${s.topVertical}.`, `Top state: ${s.topState}.`],
    }
  return {
    paragraph: `Most of the ${s.leads} leads are complete enough to match (${s.avgCoverage}% coverage). ${s.topVertical} from ${s.topState} is the largest group. Watch ${s.mostMissing}, which is often blank.`,
    insights: [`${pctS} sold.`, `${s.mostMissing} missing most often.`, `Re-rank buyers once ${s.mostMissing} is known.`],
  }
}

export function leadSummary(l: IntelligenceLead, labels: Record<FieldKey, string>, variant: number): { paragraph: string; insights: string[] } {
  const f = l.fields
  const val = (k: FieldKey) => (f[k].state === 'filled' ? (f[k] as { value: string }).value : undefined)
  const miss = (Object.keys(f) as FieldKey[]).filter((k) => f[k].state === 'missing').map((k) => labels[k])
  const who = [val('gender'), val('age') && `${val('age')} yrs`, val('state')].filter(Boolean).join(', ')
  const money = [val('debtAmount') && `${val('debtAmount')} ${val('debtType') ?? ''} debt`.trim(), val('homeowner') === 'Yes' ? 'owns a house' : val('homeowner') === 'No' ? 'rents' : undefined].filter(Boolean).join(', ')
  const missing = miss.length ? `Missing: ${miss.join(', ')}.` : 'No field is missing.'
  const v = ((variant % 3) + 3) % 3
  const paragraphs = [
    `${l.vertical} lead (${who}). ${money ? `${money[0]?.toUpperCase()}${money.slice(1)}. ` : ''}${missing}`,
    `${who ? `${who}: ` : ''}a ${l.vertical.toLowerCase()} lead${money ? ` with ${money}` : ''}. ${missing}`,
    `Summary for a ${l.vertical} lead. ${money ? `Financials: ${money}. ` : ''}${missing} Ready for matching.`,
  ]
  return {
    paragraph: paragraphs[v] as string,
    insights: [
      `Credit band ${val('creditBand') ?? 'unknown'}, ${val('employment') ?? 'employment unknown'}.`,
      val('tcpa') === 'Yes' ? 'TCPA consent on file, so the lead can be called.' : 'No TCPA consent: email offers only.',
      ...(miss.length ? [`Ask for ${miss[0]} before the next offer.`] : []),
    ],
  }
}

/**
 * Thompson sampling selection probabilities: P(strategy wins) when one value is drawn per strategy from its
 * Beta(a, b) posterior (normal approximation, fixed seed, 4000 draws). Paused / Draft strategies are excluded (0).
 */
export function thompsonProbs(arms: { code: string; alpha: number; beta: number; excluded: boolean }[], seed: number): Record<string, number> {
  const live = arms.filter((a) => !a.excluded)
  const out: Record<string, number> = Object.fromEntries(arms.map((a) => [a.code, 0]))
  if (!live.length) return out
  const r = mulberry32(seed)
  const normal = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r())
  const N = 4000
  for (let i = 0; i < N; i++) {
    let best = ''
    let bv = -Infinity
    for (const a of live) {
      const m = a.alpha / (a.alpha + a.beta)
      const sd = Math.sqrt((a.alpha * a.beta) / ((a.alpha + a.beta) ** 2 * (a.alpha + a.beta + 1)))
      const v = m + sd * normal()
      if (v > bv) { bv = v; best = a.code }
    }
    out[best] = (out[best] ?? 0) + 1 / N
  }
  return out
}
