import type { ReactNode } from 'react'
import { cn } from '../../lib/classnames'

export type Tone = 'success' | 'warn' | 'danger' | 'ok' | 'info'

const toneCls: Record<Tone, string> = {
  success: 'bg-success-bg text-success-fg',
  warn: 'bg-warn-bg text-warn-fg',
  danger: 'bg-danger-bg text-danger-fg',
  ok: 'bg-ok-bg text-ok-fg',
  info: 'bg-primary text-primary-fg',
}

export function Badge({ tone = 'ok', children, className, outlined }: { tone?: Tone; children: ReactNode; className?: string; outlined?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-pill px-1.5 py-0.5 text-xs font-medium',
        toneCls[tone],
        outlined && 'border border-current bg-transparent',
        className,
      )}
    >
      {children}
    </span>
  )
}
export const Pill = Badge

/** Single status to tone table. */
const STATUS_TONE: Record<string, Tone> = {
  Sold: 'success', Filtered: 'warn', Rejected: 'danger', Error: 'danger',
  ok: 'ok', denied: 'danger',
  Live: 'success', Active: 'success', Scheduled: 'warn', Paused: 'ok', Expired: 'ok', Ended: 'ok', Inactive: 'ok',
  Capped: 'danger', Accepted: 'success', Processing: 'warn', Invited: 'warn', Disabled: 'ok',
  STUB: 'warn', OFF: 'ok', LIVE: 'success',
  PL: 'success', DNPL: 'danger',
  Redirected: 'success', Repeat: 'warn', Suspect: 'danger', 'No lead': 'ok',
}

export function StatusPill({ status }: { status: string }) {
  return (
    <Badge tone={STATUS_TONE[status] ?? 'ok'} outlined={status === 'Error'}>
      {status}
    </Badge>
  )
}
