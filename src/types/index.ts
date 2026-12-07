// Core domain types. Enums are string-literal unions; ids are branded strings.
export type Brand<T, B extends string> = T & { readonly __brand: B }

export type IsoUtc = Brand<string, 'IsoUtc'>
export type HttpsUrl = `https://${string}`
export type LeadId = Brand<string, 'LeadId'>
export type BuyerId = Brand<string, 'BuyerId'>
export type CampaignId = Brand<string, 'CampaignId'>
export type PublisherId = Brand<string, 'PublisherId'>
export type ChannelId = Brand<string, 'ChannelId'>
export type LabelId = Brand<string, 'LabelId'>
export type UserId = Brand<string, 'UserId'>
export type RoleId = Brand<string, 'RoleId'>

export const VERTICALS = ['Personal Loans', 'Debt Relief', 'Auto Insurance', 'Payday'] as const
export type Vertical = (typeof VERTICALS)[number]
export const VERTICAL_CODE: Record<Vertical, string> = {
  'Personal Loans': 'PL',
  'Debt Relief': 'DR',
  'Auto Insurance': 'AI',
  Payday: 'PD',
}

export type ActiveStatus = 'Active' | 'Paused'
export type CampaignStatus = 'Active' | 'Paused' | 'Capped'
/** Production stores marketing methods as free text (web, Email, email, SEO...). Not normalized. */
export type MarketingMethod = string

export interface Buyer {
  id: BuyerId
  name: string
  short: string
  vertical: Vertical[]
  status: ActiveStatus
  labelIds: LabelId[]
  tagIds: LabelId[]
  capUsagePct: number
  createdAt: IsoUtc
  contactEmail: string
}

export interface Campaign {
  id: CampaignId
  name: string
  buyerId: BuyerId
  vertical: Vertical
  status: CampaignStatus
  bid: number // cents
  tagIds: LabelId[]
  pingTreeId: number
  pausedUntil?: IsoUtc
}

export type CapScope = 'Daily' | 'Weekly' | 'Monthly'
export interface Cap {
  id: string
  campaignId: CampaignId
  scope: CapScope
  metric: 'Leads' | 'Revenue'
  limit: number
  used: number
  resetsAt: IsoUtc
}
export interface CapOutEvent {
  id: string
  capId: string
  hitAt: IsoUtc
  resumedAt?: IsoUtc
}

export interface Publisher {
  id: PublisherId
  name: string
  short: string
  status: ActiveStatus
  labelIds: LabelId[]
  tagIds: LabelId[]
  payoutModel: 'Fixed' | 'Rev share'
  payoutValue: number // cents for Fixed, percent for Rev share
  contactEmail: string
}

export interface Channel {
  id: ChannelId
  name: string
  publisherId: PublisherId
  marketingMethod: MarketingMethod
  /** Raw as stored: some production URLs have no scheme. */
  url: string
  labelIds: LabelId[]
  status: ActiveStatus
}

export interface ChannelMapping {
  id: string
  externalKey: string
  channelId: ChannelId
  status: 'Active' | 'Inactive'
  updatedAt: IsoUtc
}

export type PingMode = 'Redirect' | 'Silent' | 'Standard'
export interface PingNode {
  id: string
  campaignId: CampaignId
  tier: number
  kind: 'ping' | 'post' | 'redirect'
  parentId?: string
}
export interface PingTree {
  id: number
  name: string
  mode: PingMode
  vertical: Vertical
  nodes: PingNode[]
}

export type LeadStatus = 'Sold' | 'Filtered' | 'Rejected' | 'Error'
interface LeadBase {
  id: LeadId
  receivedAt: IsoUtc
  vertical: Vertical
  publisherId: PublisherId
  channelId: ChannelId
  isTest: boolean
  email: string
  phone: string
  state: string
  filterReason?: string
  rejectReason?: string
  redirect?: { sold: boolean; opened: boolean }
}
/**
 * Production data is not clean: Sold leads can lack campaign and buyer (the Leads page shows "—").
 * So campaign/buyer stay optional on every status.
 */
export interface Lead extends LeadBase {
  status: LeadStatus
  campaignId?: CampaignId
  buyerId?: BuyerId
  price?: number // cents
  payout?: number // cents
}

export interface Post {
  id: string
  leadId: LeadId
  buyerId: BuyerId
  campaignId: CampaignId
  postedAt: IsoUtc
  outcome: 'Accepted' | 'Rejected' | 'Error'
  responseMs: number
  errorCode?: string
  price?: number
}
export interface PixelEvent {
  id: string
  leadId: LeadId
  kind: 'Postback' | 'Pixel'
  firedAt: IsoUtc
  url: HttpsUrl
  httpStatus: number
}

export interface PlDnplList {
  id: string
  name: string
  kind: 'PL' | 'DNPL'
  entries: number
  uploadedAt: IsoUtc
  uploadedBy: string
  status: 'Active' | 'Processing'
}
export interface ExitOffer {
  id: string
  name: string
  buyerId: BuyerId
  vertical: Vertical
  status: 'Active' | 'Paused'
  shown: number
  converted: number
  revenue: number // cents
}
export type MassPauseScope = 'Buyer' | 'Campaign' | 'Publisher'
export interface MassPause {
  id: string
  scope: MassPauseScope
  targetIds: string[]
  startsAt: IsoUtc
  endsAt: IsoUtc
  reason: string
  state: 'Active' | 'Scheduled' | 'Ended'
  createdBy: string
}

export type LabelKind = 'buyer-labels' | 'buyer-tags' | 'campaign-tags' | 'channel-labels' | 'publisher-labels' | 'publisher-tags'
export const COLOR_TOKENS = ['green', 'blue', 'orange', 'red', 'purple', 'teal', 'grey', 'yellow'] as const
export type ColorToken = (typeof COLOR_TOKENS)[number]
export interface Label {
  id: LabelId
  kind: LabelKind
  name: string
  color: ColorToken
  usageCount: number
}

export interface Integration {
  id: string
  name: string
  status: 'OFF' | 'STUB' | 'LIVE'
  enabled: boolean
  description: string
}
export interface IntegrationCall {
  id: string
  integrationId: string
  at: IsoUtc
  request: string
  result: 'stub'
  ms: number
}

export type Right = 'view' | 'edit' | 'export' | 'admin'
export const RIGHTS: Right[] = ['view', 'edit', 'export', 'admin']
export type ModuleId =
  | 'mod-leads' | 'mod-campaigns' | 'mod-buyers' | 'mod-publishers' | 'mod-reports' | 'mod-lead-reports'
  | 'mod-ping-trees' | 'mod-labels' | 'mod-integrations' | 'mod-access-admin' | 'mod-security-log' | 'mod-redirect-log'
export interface AccessModule {
  id: ModuleId
  name: string
}
export interface Role {
  id: RoleId
  name: string
  rights: Record<ModuleId, Right[]>
}
export interface AccessUser {
  id: UserId
  name: string
  email: string
  roleId: RoleId
  status: 'Active' | 'Invited' | 'Disabled'
  lastSeenAt: IsoUtc
}
export interface AccessChange {
  id: string
  at: IsoUtc
  actorId: UserId
  targetUserId: UserId
  change: string
  before: string
  after: string
}

export type SecurityActionCode = 'DENIED_ROUTE' | 'STAFF_CHANGE' | 'LEAD_REPORT_VIEWED' | 'LOGIN' | 'EXPORT_CSV'
export interface SecurityEvent {
  id: string
  at: IsoUtc
  actorId: string
  actorType: 'user' | 'system' | 'api'
  roleId: string
  actionLabel: string
  actionCode: SecurityActionCode
  module: string
  entityType: string
  entityId?: string
  result: 'ok' | 'denied'
  ip: string
  details?: string
}

export type RedirectResult = 'Redirected' | 'Repeat' | 'Suspect' | 'Expired' | 'Inactive' | 'No lead'
export interface RedirectOpen {
  id: string
  at: IsoUtc
  leadId?: LeadId
  publisherId: PublisherId
  channelId: ChannelId
  buyerId: BuyerId
  campaignId: CampaignId
  result: RedirectResult
  secondsFromSale?: number
  ip: string
  userAgent: string
  referrer: string
  buyerUrl: HttpsUrl
}

export interface RejectReasonRow { id: string; reason: string; buyerId: BuyerId; count: number; lastSeen: IsoUtc }
export interface ResponseTimeRow { id: string; buyerId: BuyerId; posts: number; medianMs: number; p95Ms: number; timeouts: number }
export interface PostErrorRow { id: string; at: IsoUtc; buyerId: BuyerId; campaignId: CampaignId; code: string; message: string; leadId: LeadId }

export interface Tour { id: string; name: string; summary: string }
export interface Shortcut { keys: string; description: string }

import type { EnginesFixtures } from './engines'

export interface Fixtures {
  buyers: Buyer[]
  campaigns: Campaign[]
  caps: Cap[]
  capOuts: CapOutEvent[]
  publishers: Publisher[]
  channels: Channel[]
  channelMappings: ChannelMapping[]
  pingTrees: PingTree[]
  leads: Lead[]
  liveReserve: Lead[]
  posts: Post[]
  pixelEvents: PixelEvent[]
  plDnplLists: PlDnplList[]
  exitOffers: ExitOffer[]
  massPauses: MassPause[]
  labels: Label[]
  integrations: Integration[]
  integrationCalls: IntegrationCall[]
  accessUsers: AccessUser[]
  securityEvents: SecurityEvent[]
  redirectOpens: RedirectOpen[]
  rejectReasons: RejectReasonRow[]
  responseTimes: ResponseTimeRow[]
  postErrors: PostErrorRow[]
  /** Engines section (example data). */
  engines: EnginesFixtures
  // static config (kept in empty mode)
  roles: Role[]
  modules: AccessModule[]
  tours: Tour[]
  shortcuts: Shortcut[]
  me: AccessUser
}

export type DemoMode = 'populated' | 'empty'
