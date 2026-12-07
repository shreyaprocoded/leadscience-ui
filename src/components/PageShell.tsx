import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { NOT_FOUND_LABEL, metaForPathname } from '../app/routeMeta'
import { usePageTitle } from '../hooks/usePageTitle'
import { cn } from '../lib/classnames'
import { InfoTip } from './ui/misc'

/**
 * Every page renders inside this. The H1 and the tab title come from the route registry
 * (same `label` as the sidebar). `heading`/`tabTitle` exist only for dynamic pages (lead detail).
 */
export function PageShell({ description, actions, width = 'full', info, heading, tabTitle, children }: {
  description?: ReactNode
  actions?: ReactNode
  width?: 'full' | 'contained'
  info?: string
  heading?: string
  tabTitle?: string
  children?: ReactNode
}) {
  const { pathname } = useLocation()
  const label = metaForPathname(pathname)?.label ?? NOT_FOUND_LABEL
  usePageTitle(tabTitle ?? heading ?? label)
  const inner = cn(width === 'contained' ? 'mx-auto w-full max-w-[1408px]' : 'w-full')
  return (
    <div className="min-h-full">
      <div className="border-b border-border bg-surface">
        <div className={cn(inner, 'flex min-h-12 flex-wrap items-center justify-between gap-3 px-4 py-1.5')}>
          <div className="flex items-center gap-1.5">
            <h1 className="text-lg font-semibold">{heading ?? label}</h1>
            {info && <InfoTip text={info} />}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>
      <div className={cn(inner, 'space-y-4 p-4')}>
        {description && <p className="text-sm text-muted">{description}</p>}
        {children}
      </div>
    </div>
  )
}
