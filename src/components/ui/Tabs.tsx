import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { cn } from '../../lib/classnames'

export interface TabDef<T extends string = string> { id: T; label: string; count?: number }

/** Segmented tab strip. Controlled. */
export function Tabs<T extends string>({ tabs, value, onChange, className, size = 'md', label }: {
  tabs: TabDef<T>[]; value: T; onChange: (id: T) => void; className?: string; size?: 'sm' | 'md'; label?: string
}) {
  return (
    <div role="tablist" aria-label={label} className={cn('inline-flex rounded-ctl bg-surface-2 p-0.5', className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={t.id === value}
          onClick={() => onChange(t.id)}
          className={cn(
            'rounded-[5px] px-2.5 font-medium transition-colors',
            size === 'sm' ? 'h-6 text-xs' : 'h-7 text-sm',
            t.id === value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Syncs the active tab to `?tab=`. */
export function useUrlTab<T extends string>(ids: readonly T[], fallback: T, key = 'tab'): [T, (id: T) => void] {
  const [params, setParams] = useSearchParams()
  const raw = params.get(key)
  const tab = (ids as readonly string[]).includes(raw ?? '') ? (raw as T) : fallback
  const set = useCallback(
    (id: T) => {
      const next = new URLSearchParams(params)
      if (id === fallback) next.delete(key)
      else next.set(key, id)
      setParams(next, { replace: true })
    },
    [params, setParams, fallback, key],
  )
  return [tab, set]
}
