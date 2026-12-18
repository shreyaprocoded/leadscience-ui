import { Link } from 'react-router-dom'
import { cn } from '../lib/classnames'
import { InfoTip } from './ui/misc'

export function StatCard({ label, value, previous, previousLabel = 'Previous day', href, help, className }: {
  label: string; value: string; previous?: string; previousLabel?: string; href?: string; help?: string; className?: string
}) {
  const body = (
    <>
      <div className="flex items-center gap-1 text-sm text-muted">{label}{help && <InfoTip text={help} />}</div>
      <div className="num mt-1 text-stat font-semibold">{value}</div>
      <div className="num mt-1 text-xs text-muted">{previous === undefined ? 'No previous data' : `${previousLabel}: ${previous}`}</div>
    </>
  )
  const cls = cn('block rounded-card border border-border bg-surface p-4', href && 'hover:border-primary', className)
  return href ? <Link to={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>
}

/** Compact variant for summary strips (Redirect Log, reports). */
export function MiniStat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn('rounded-card border border-border bg-surface p-4', className)}>
      <div className="text-xs text-muted">{label}</div>
      <div className="num mt-1 text-base font-semibold">{value}</div>
    </div>
  )
}
