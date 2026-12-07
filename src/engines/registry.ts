import type { ComponentType } from 'react'

type Loader = () => Promise<{ default: ComponentType }>
const placeholder: Loader = () => import('../pages/account/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))

export const ENGINE_LOADERS: Record<string, Loader> = {}
export const ENGINE_SUB_LOADERS = { source: placeholder, strategy: placeholder }
