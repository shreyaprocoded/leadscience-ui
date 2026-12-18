import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { Shell } from './Shell'
import { ROUTE_META, LEAD_DETAIL_PATH, ENGINE_SOURCE_PATH, ENGINE_STRATEGY_PATH, metaByPath, metaTab } from './routeMeta'
import { ENGINE_LOADERS, ENGINE_SUB_LOADERS } from '../engines/registry'
import { Skeleton } from '../components'
import { usePageTitle } from '../hooks/usePageTitle'
import type { ReportId } from '../pages/reports/configs'
import type { LabelKind } from '../types'

/** Shown while a page chunk loads. Sets the tab title at once; has no H1 so the real page owns it. */
function PageFallback({ label }: { label?: string | null }) {
  usePageTitle(label === undefined ? 'Loading' : label)
  return (
    <div className="p-4" aria-busy="true" aria-label="Loading page">
      <Skeleton rows={6} />
    </div>
  )
}

type Loader = () => Promise<{ default: ComponentType }>

/** One lazy chunk per route, each behind its own Suspense. */
function page(label: string | null | undefined, load: Loader): JSX.Element {
  const C = lazy(load)
  return (
    <Suspense fallback={<PageFallback label={label} />}>
      <C />
    </Suspense>
  )
}

const named = <K extends string>(key: K, imp: Promise<Record<K, ComponentType>>) => imp.then((m) => ({ default: m[key] }))

const report = (id: ReportId): Loader => () =>
  Promise.all([import('../pages/reports/ReportPage'), import('../pages/reports/configs')]).then(([p, c]) => ({
    default: () => <p.ReportPage cfg={c.REPORT_CONFIGS[id]} />,
  }))

const labels = (kind: LabelKind): Loader => () =>
  import('../pages/setup/LabelsPage').then((m) => ({ default: () => <m.LabelsPage kind={kind} /> }))

/** Path -> element. Identity (label, group, icon) lives in routeMeta.ts; this only attaches components. */
const LOADERS: Record<string, Loader> = {
  '/dashboard': () => named('DashboardPage', import('../pages/dashboard/DashboardPage')),
  '/leads': () => named('LeadsPage', import('../pages/leads/LeadsPage')),
  '/live-leads': () => named('LiveLeadsPage', import('../pages/leads/LiveLeadsPage')),
  '/buyers': () => named('BuyersPage', import('../pages/buyers/BuyersPage')),
  '/campaigns': () => named('CampaignsPage', import('../pages/buyers/CampaignsPage')),
  '/pldnpl': () => named('PlDnplPage', import('../pages/buyers/PlDnplPage')),
  '/cap-outs': () => named('CapOutsPage', import('../pages/buyers/CapOutsPage')),
  '/exit-offers': () => named('ExitOffersPage', import('../pages/buyers/ExitOffersPage')),
  '/mass-pause': () => named('MassPausePage', import('../pages/buyers/MassPausePage')),
  '/publisher': () => named('PublishersPage', import('../pages/publishers/PublishersPage')),
  '/channel': () => named('ChannelsPage', import('../pages/publishers/ChannelsPage')),
  '/channel-mapping': () => named('ChannelMappingPage', import('../pages/publishers/ChannelMappingPage')),
  '/ping-tree': () => named('PingTreesPage', import('../pages/distribution/PingTreesPage')),
  '/pub-report': report('publisherPerformance'),
  '/buyer-report': report('buyerPerformance'),
  '/buyer-report/reject-reasons': report('rejectReasons'),
  '/buyer-report/response-times': report('responseTimes'),
  '/lead-reports': report('leadReports'),
  '/state-report': report('stateReport'),
  '/post-errors': report('postErrors'),
  '/filter-reasons': report('filterReasons'),
  '/exit-offers/report': report('exitOfferReport'),
  '/labels/buyer-labels': labels('buyer-labels'),
  '/labels/buyer-tags': labels('buyer-tags'),
  '/labels/campaign-tags': labels('campaign-tags'),
  '/labels/channel-labels': labels('channel-labels'),
  '/labels/publisher-labels': labels('publisher-labels'),
  '/labels/publisher-tags': labels('publisher-tags'),
  '/integrations': () => named('IntegrationsPage', import('../pages/setup/IntegrationsPage')),
  '/access': () => named('AccessPage', import('../pages/admin/AccessPage')),
  '/security-log': () => named('SecurityLogPage', import('../pages/admin/SecurityLogPage')),
  '/logs/redirect': () => named('RedirectLogPage', import('../pages/admin/RedirectLogPage')),
  ...ENGINE_LOADERS,
  '/portal-access': () => named('PortalAccessPage', import('../pages/admin/PortalAccessPage')),
  '/account': () => named('AccountPage', import('../pages/account/AccountPage')),
}

const pageRoutes: RouteObject[] = ROUTE_META.filter((m) => m.path !== '/login').map((m) => {
  const load = LOADERS[m.path]
  if (!load) throw new Error(`No component registered for ${m.path}`)
  return { path: m.path, element: page(metaTab(m), load) }
})

export const appRoutes: RouteObject[] = [
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '/login', element: page(metaByPath('/login')?.label, () => named('LoginPage', import('../pages/account/LoginPage'))) },
  {
    element: <Shell />,
    children: [
      ...pageRoutes,
      { path: ENGINE_SOURCE_PATH, element: page(undefined, ENGINE_SUB_LOADERS.source) },
      { path: ENGINE_STRATEGY_PATH, element: page(undefined, ENGINE_SUB_LOADERS.strategy) },
      { path: LEAD_DETAIL_PATH, element: page(undefined, () => named('LeadDetailPage', import('../pages/leads/LeadDetailPage'))) },
      { path: '*', element: page('Page not found', () => named('NotFoundPage', import('../pages/account/NotFoundPage'))) },
    ],
  },
]
