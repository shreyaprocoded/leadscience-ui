import type { ComponentType } from 'react'

type Loader = () => Promise<{ default: ComponentType }>
const named = <K extends string>(key: K, imp: Promise<Record<K, ComponentType>>) => imp.then((m) => ({ default: m[key] }))

/** Path -> lazy page for each Engines route (identity lives in meta.ts). */
export const ENGINE_LOADERS: Record<string, Loader> = {
  '/engines': () => named('OverviewPage', import('../pages/engines/OverviewPage')),
  '/engines/acquisition': () => named('AcquisitionPage', import('../pages/engines/AcquisitionPage')),
  '/engines/intelligence': () => named('IntelligencePage', import('../pages/engines/IntelligencePage')),
  '/engines/buyer-matching': () => named('BuyerMatchingPage', import('../pages/engines/BuyerMatchingPage')),
  '/engines/redirectmax': () => named('RedirectMaxPage', import('../pages/engines/RedirectMaxPage')),
  '/engines/offer-feedback': () => named('OfferFeedbackPage', import('../pages/engines/OfferFeedbackPage')),
}
export const ENGINE_SUB_LOADERS = {
  source: () => named('SourceDetailPage', import('../pages/engines/AcquisitionPage')),
  strategy: () => named('StrategyDetailPage', import('../pages/engines/RedirectMaxPage')),
}
