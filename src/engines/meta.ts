import { Brain, Database, ListOrdered, Magnet, Shuffle, Workflow } from 'lucide-react'
import type { RouteMeta } from '../app/routeMeta'

/**
 * Engines sidebar entries, in order. The section sits between Distribution and Reports.
 * To add an engine: one entry here, one loader in registry.ts, one page under src/pages/engines.
 */
export const ENGINE_META: RouteMeta[] = [
  { path: '/engines', label: 'Overview', section: 'Engines', icon: Workflow, showInNav: true },
  { path: '/engines/acquisition', label: 'Lead Acquisition', section: 'Engines', icon: Magnet, showInNav: true },
  { path: '/engines/intelligence', label: 'Lead Intelligence', section: 'Engines', icon: Brain, showInNav: true },
  { path: '/engines/buyer-matching', label: 'Matching & Ranking', section: 'Engines', icon: ListOrdered, showInNav: true },
  { path: '/engines/redirectmax', label: 'RedirectMax', section: 'Engines', icon: Shuffle, showInNav: true },
  { path: '/engines/offer-feedback', label: 'Offer Feedback', section: 'Engines', icon: Database, showInNav: true },
]
