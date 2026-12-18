import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Button } from './ui/Button'

export function EmptyState({ title, hint, action, icon: Icon }: { title: ReactNode; hint?: ReactNode; action?: { label: string; onClick: () => void }; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-start gap-1 px-4 py-4 text-sm" role="status">
      {Icon && <Icon className="mb-1 h-5 w-5 text-muted" aria-hidden />}
      <div>{title}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
      {action && <Button variant="primary" size="sm" className="mt-2" onClick={action.onClick}>{action.label}</Button>}
    </div>
  )
}
