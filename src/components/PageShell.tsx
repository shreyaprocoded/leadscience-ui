import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { metaForPathname, metaH1, metaTab } from '../app/routeMeta'
import { usePageTitle } from '../hooks/usePageTitle'
import { cn } from '../lib/classnames'
import { InfoTip } from './ui/misc'

/**
 * Every page renders inside this. The H1 (`title ?? label`) and the tab title (`tabTitle`) come from the
 * route registry. `heading`/`tabTitle` props exist only for dynamic pages (lead detail, engine sub-routes).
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
  const meta = metaForPathname(pathname)
  const label = metaH1(meta)
  usePageTitle(tabTitle ?? heading ?? metaTab(meta))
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
