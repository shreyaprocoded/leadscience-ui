import type { ReactNode } from 'react'
import { CircleHelp, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/classnames'
import { Button } from './Button'

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={cn('rounded border border-border bg-surface-2 px-1 font-mono text-2xs text-muted', className)}>{children}</kbd>
}

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span role="tooltip" className="pointer-events-none absolute left-1/2 top-full z-40 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-fg px-2 py-1 text-2xs text-bg group-hover:block group-focus-within:block">{text}</span>
    </span>
  )
}

/** The "?" circle beside column headers and the Dashboard title. */
export function InfoTip({ text }: { text: string }) {
  return (
    <Tooltip text={text}>
      <span tabIndex={0} role="img" aria-label={text} className="inline-flex text-muted hover:text-fg">
        <CircleHelp className="h-3.5 w-3.5" aria-hidden />
      </span>
    </Tooltip>
  )
}

export function Skeleton({ rows = 5, variant = 'table', className }: { rows?: number; variant?: 'table' | 'cards' | 'text'; className?: string }) {
  const bar = 'animate-pulse rounded bg-surface-2'
  if (variant === 'cards')
    return (
      <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5', className)} aria-busy="true">
        {Array.from({ length: rows }, (_, i) => <div key={i} className={cn(bar, 'h-24 rounded-card')} />)}
      </div>
    )
  if (variant === 'text')
    return (
      <div className={cn('space-y-2', className)} aria-busy="true">
        {Array.from({ length: rows }, (_, i) => <div key={i} className={cn(bar, 'h-3', i % 2 ? 'w-2/3' : 'w-full')} />)}
      </div>
    )
  return (
    <div className={cn('divide-y divide-border', className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-12 items-center gap-4 px-4">
          <div className={cn(bar, 'h-3 w-1/6')} /><div className={cn(bar, 'h-3 w-1/4')} /><div className={cn(bar, 'h-3 w-1/6')} /><div className={cn(bar, 'h-3 flex-1')} />
        </div>
      ))}
    </div>
  )
}

/** value 0-100; tone auto: <70 success, 70-90 warn, >=90 danger. */
/** 0-100. Default tones warn as usage fills (cap usage). `neutral` keeps one colour (scores, progress). */
export function ProgressBar({ value, className, neutral, hideLabel, barClassName }: { value: number; className?: string; neutral?: boolean; hideLabel?: boolean; barClassName?: string }) {
  const v = Math.max(0, Math.min(100, value))
  const tone = neutral ? 'bg-primary' : v >= 90 ? 'bg-danger-fg' : v >= 70 ? 'bg-warn-fg' : 'bg-primary'
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} className={cn('h-1.5 w-20 overflow-hidden rounded-full bg-surface-2', barClassName)}>
        <div className={cn('h-full rounded-full', tone)} style={{ width: `${v}%` }} />
      </div>
      {!hideLabel && <span className="num w-9 text-right text-xs text-muted">{Math.round(v)}%</span>}
    </div>
  )
}

export function Pagination({ page, pageCount, total, pageSize, onChange }: { page: number; pageCount: number; total: number; pageSize: number; onChange: (p: number) => void }) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="flex items-center justify-between border-t border-border px-4 py-2 text-xs text-muted">
      <span className="num">{from}-{to} of {total}</span>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="ghost" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="h-3.5 w-3.5" /></Button>
        <span className="num px-1">Page {page} of {pageCount}</span>
        <Button size="sm" variant="ghost" aria-label="Next page" disabled={page >= pageCount} onClick={() => onChange(page + 1)}><ChevronRight className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  )
}
