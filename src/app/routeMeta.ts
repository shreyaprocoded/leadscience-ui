import {
  Building2, ChartNoAxesColumn, CirclePause, Gauge, GitFork, Inbox, LayoutDashboard, Link2, ListChecks, LogOut, Megaphone, MousePointerClick,
  Network, Plug, Radio, ShieldAlert, ShieldCheck, Tag, UserRound, Users, type LucideIcon,
} from 'lucide-react'
import { matchPath } from 'react-router-dom'
import { ENGINE_META } from '../engines/meta'

/**
 * SINGLE registry of page identity. `label` = sidebar and command palette only. `title` = the H1
 * (defaults to label). `tabTitle` = text before ` · Lead Science` (defaults to title); `null` = bare
 * `Lead Science`. Production's mismatches (PL / DNPL, Pingtree, ...) are data here, not special cases.
 * Components are attached in routes.tsx.
 */
export type NavSection = 'Top' | 'Buyers' | 'Publishers' | 'Distribution' | 'Engines' | 'Reports' | 'Setup' | 'Admin' | 'Bottom' | 'Account'
export type NavFolder = 'All reports' | 'Labels and tags'

export interface RouteMeta {
  path: string
  label: string
  section: NavSection
  folder?: NavFolder
  icon: LucideIcon
  showInNav: boolean
  title?: string
  tabTitle?: string | null
}

const r = (path: string, label: string, section: NavSection, icon: LucideIcon, folder?: NavFolder, extra?: Pick<RouteMeta, 'title' | 'tabTitle'>): RouteMeta => ({ path, label, section, icon, folder, showInNav: true, ...extra })
const T = (title: string, tabTitle?: string | null) => ({ title, ...(tabTitle !== undefined ? { tabTitle } : {}) })

export const ROUTE_META: RouteMeta[] = [
  r('/dashboard', 'Dashboard', 'Top', LayoutDashboard),
  r('/leads', 'Leads', 'Top', Inbox),
  r('/live-leads', 'Live Leads', 'Top', Radio),
  r('/buyers', 'Buyers', 'Buyers', Building2),
  r('/campaigns', 'Campaigns', 'Buyers', Megaphone),
  r('/pldnpl', 'PL/DNPL', 'Buyers', ListChecks, undefined, T('PL / DNPL')),
  r('/cap-outs', 'Cap-outs', 'Buyers', Gauge),
  r('/exit-offers', 'Exit Offers', 'Buyers', LogOut),
  r('/mass-pause', 'Mass pause', 'Buyers', CirclePause),
  r('/publisher', 'Publishers', 'Publishers', Users),
  r('/channel', 'Channels', 'Publishers', Network),
  r('/channel-mapping', 'Channel Mapping', 'Publishers', Link2),
  r('/ping-tree', 'Ping Trees', 'Distribution', GitFork, undefined, T('Pingtree')),
  ...ENGINE_META,
  r('/pub-report', 'Publisher Performance', 'Reports', ChartNoAxesColumn, 'All reports', T('Publisher analytics', 'Pub-Reports')),
  r('/buyer-report', 'Buyer Performance', 'Reports', ChartNoAxesColumn, 'All reports', T('Client analytics')),
  r('/buyer-report/reject-reasons', 'Reject Reasons', 'Reports', ChartNoAxesColumn, 'All reports'),
  r('/buyer-report/response-times', 'Response Times', 'Reports', ChartNoAxesColumn, 'All reports'),
  r('/lead-reports', 'Lead Reports', 'Reports', ChartNoAxesColumn, 'All reports', T('Lead details')),
  r('/state-report', 'State Report', 'Reports', ChartNoAxesColumn, 'All reports'),
  r('/post-errors', 'Post Errors', 'Reports', ChartNoAxesColumn, 'All reports'),
  r('/filter-reasons', 'Filter Reasons', 'Reports', ChartNoAxesColumn, 'All reports'),
  r('/exit-offers/report', 'Exit Offer Report', 'Reports', ChartNoAxesColumn, 'All reports'),
  r('/labels/buyer-labels', 'Buyer Labels', 'Setup', Tag, 'Labels and tags'),
  r('/labels/buyer-tags', 'Buyer Tags', 'Setup', Tag, 'Labels and tags'),
  r('/labels/campaign-tags', 'Campaign Tags', 'Setup', Tag, 'Labels and tags'),
  r('/labels/channel-labels', 'Channel Labels', 'Setup', Tag, 'Labels and tags', T('Channel Label')),
  r('/labels/publisher-labels', 'Publisher Labels', 'Setup', Tag, 'Labels and tags'),
  r('/labels/publisher-tags', 'Publisher Tags', 'Setup', Tag, 'Labels and tags'),
  r('/integrations', 'Integrations', 'Setup', Plug),
  r('/access', 'Access', 'Admin', ShieldCheck),
  r('/security-log', 'Security log', 'Admin', ShieldAlert, undefined, T('Security log', null)),
  r('/logs/redirect', 'Redirect Log', 'Admin', MousePointerClick, undefined, T('Redirect log')),
  r('/portal-access', 'Portal access', 'Bottom', ShieldCheck),
  { path: '/account', label: 'My account', section: 'Account', icon: UserRound, showInNav: false },
  { path: '/login', label: 'Sign in', section: 'Account', icon: UserRound, showInNav: false },
]

/** Hidden routes with dynamic or fixed titles. */
export const LEAD_DETAIL_PATH = '/leads/:id'
export const NOT_FOUND_LABEL = 'Page not found'

export const metaByPath = (path: string): RouteMeta | undefined => ROUTE_META.find((m) => m.path === path)

/** Resolve the registry entry for a pathname (exact match). */
export function metaForPathname(pathname: string): RouteMeta | undefined {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return ROUTE_META.find((m) => matchPath({ path: m.path, end: true }, clean))
}
export const isLeadDetail = (pathname: string) => !!matchPath({ path: LEAD_DETAIL_PATH, end: true }, pathname)

export const NAV_SECTIONS: NavSection[] = ['Top', 'Buyers', 'Publishers', 'Distribution', 'Engines', 'Reports', 'Setup', 'Admin', 'Bottom']

export const metaH1 = (m: RouteMeta | undefined): string => m?.title ?? m?.label ?? NOT_FOUND_LABEL
/** Tab text before the suffix; `null` = bare `Lead Science`. */
export const metaTab = (m: RouteMeta | undefined): string | null => (m?.tabTitle !== undefined ? m.tabTitle : metaH1(m))

/** Hidden sub-routes inside the Engines section (dynamic titles, parent stays highlighted). */
export const ENGINE_SOURCE_PATH = '/engines/acquisition/:sourceId'
export const ENGINE_STRATEGY_PATH = '/engines/redirectmax/strategies/:code'
