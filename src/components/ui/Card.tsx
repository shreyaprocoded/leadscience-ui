import type { ReactNode } from 'react'
import { cn } from '../../lib/classnames'

export interface CardProps {
  title?: ReactNode
  actions?: ReactNode
  padded?: boolean
  className?: string
  children?: ReactNode
}

export function Card({ title, actions, padded = true, className, children }: CardProps) {
  return (
    <section className={cn('rounded-card border border-border bg-surface', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-base font-medium">{title}</h2>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(padded && 'p-4')}>{children}</div>
    </section>
  )
}
