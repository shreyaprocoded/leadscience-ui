import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Sparkles } from 'lucide-react'
import { Badge, Skeleton, Tooltip } from '..'
import { useFakeLoad } from '../../hooks/useFakeLoad'

/** Marks invented numbers and rules. Shown on every engine card that holds them. */
export function ExampleData({ what = 'Example data' }: { what?: string }) {
  return (
    <Tooltip text="Illustrative mock values for the UI. Not real model output or real strategies.">
      <Badge tone="warn">{what}</Badge>
    </Tooltip>
  )
}

/** Exactly "Powered by Qwen 38B", with the note that Qwen's closest real size is 32B. */
export function QwenBadge() {
  return (
    <Tooltip text="Label as requested. The closest real model is Qwen 32B. No model is called.">
      <span tabIndex={0} className="inline-flex">
        <Badge tone="ok" className="gap-1"><Sparkles className="h-3 w-3" aria-hidden />Powered by Qwen 38B</Badge>
      </span>
    </Tooltip>
  )
}

/** 350 ms skeleton on first mount of an engine page (skipped in tests). */
export function EngineBody({ children }: { children: ReactNode }) {
  const loading = useFakeLoad(350)
  if (loading) return <div className="space-y-4"><Skeleton variant="cards" rows={4} /><Skeleton rows={6} /></div>
  return <>{children}</>
}

export function BackTo({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
      <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
      {label}
    </Link>
  )
}
