import type { BuyerId, IsoUtc, Vertical } from './index'

export type SourceType = 'Form fill' | 'Media buying' | 'Web scrapers'
export const SOURCE_TYPES: SourceType[] = ['Form fill', 'Media buying', 'Web scrapers']

export interface AcquisitionSource {
  id: string
  name: string
  type: SourceType
  leads: number
  sold: number
  revenue: number // cents
  quality: number // 0-100
  /** Share of its type's daily volume. */
  share: number
  qualityBreakdown: { validPhone: number; validEmail: number; tcpa: number; duplicates: number; contactable: number }
}
export interface DailyBySource { day: string; 'Form fill': number; 'Media buying': number; 'Web scrapers': number }

export type FieldKey =
  | 'name' | 'gender' | 'age' | 'state' | 'debtAmount' | 'debtType' | 'homeowner' | 'income'
  | 'employment' | 'creditBand' | 'contactConsent' | 'tcpa' | 'phoneValid' | 'emailValid' | 'source' | 'vertical'
export type FieldValue = { state: 'filled'; value: string } | { state: 'missing' }
export interface FieldDef { key: FieldKey; label: string; group: 'Identity' | 'Contact' | 'Financial' | 'Compliance' | 'Source' }
export interface IntelligenceLead {
  id: string
  receivedAt: IsoUtc
  vertical: Vertical
  status: string
  fields: Record<FieldKey, FieldValue>
}

export interface ModelCardData { name: string; version: string; trainedAt: IsoUtc; rows: number; auc: number; precision: number; recall: number }
export interface MatchPair { leadId: string; buyerId: BuyerId; xgb: number; lgb: number }
export interface EnsembleConfig { wXgb: number; wLgb: number; threshold: number }
export interface FeatureImportance { feature: string; xgb: number; lgb: number }
export interface RankerMetrics { model: string; ndcg5: number; ndcg10: number; map: number; version: string }
export interface RankingLead { leadId: string; scores: { xgb: Record<string, number>; lambdamart: Record<string, number> } }
export interface ProgressiveLead { leadId: string; label: string; steps: { field: string; scores: Record<string, number> }[] }

export type StrategyCode = `RMX${number}`
export type StrategyStatus = 'Active' | 'Testing' | 'Paused' | 'Draft'
export interface Strategy {
  code: StrategyCode
  name: string
  status: StrategyStatus
  description: string
  steps: string[]
  whenToUse: string
  uses: number
  redirectPct: number
  epc: number // cents
  revenue: number // cents
  alpha: number
  beta: number
  daily: number[] // 14 days of uses
  local?: boolean
}
export interface BanditContext { id: string; label: string; leadId: string; buyerId: BuyerId; lift: Record<string, number> }

export type FeedbackResponse = 'Yes' | 'No'
export interface FeedbackRecord {
  id: string
  at: IsoUtc
  leadId: string
  offer: string
  buyerId: BuyerId
  strategy: StrategyCode
  selectionProb: number
  response: FeedbackResponse
  reason: string
  features: { gender: string; age: number; state: string; debt: number; homeowner: boolean; creditBand: string; employment: string; source: SourceType }
  notes?: string
}
export interface TrainingRun { run: number; startedAt: IsoUtc; rows: number; accuracy: number; auc: number; f1: number; status: 'Completed' | 'Failed' }

export interface EnginesFixtures {
  sources: AcquisitionSource[]
  dailyBySource: DailyBySource[]
  intelligenceLeads: IntelligenceLead[]
  matchModels: ModelCardData[]
  matchPairs: MatchPair[]
  featureImportance: FeatureImportance[]
  rankerMetrics: RankerMetrics[]
  rankingLeads: RankingLead[]
  progressiveLeads: ProgressiveLead[]
  strategies: Strategy[]
  banditContexts: BanditContext[]
  feedback: FeedbackRecord[]
  trainingRuns: TrainingRun[]
  // static config (kept in empty mode)
  fieldSchema: FieldDef[]
  feedbackReasons: { Yes: string[]; No: string[] }
  offers: string[]
  ensemble: EnsembleConfig
}
