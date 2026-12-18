import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { cn } from '../lib/classnames'
import { useShellUi } from './providers/ShortcutsProvider'
import { ROUTE_META } from './routeMeta'

/** Subsequence match; lower score is better. -1 means no match. */
function score(q: string, text: string): number {
  const t = text.toLowerCase()
  const idx = t.indexOf(q)
  if (idx >= 0) return idx
  let i = 0
  for (const ch of t) if (ch === q[i]) i++
  return i === q.length ? 100 : -1
}

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useShellUi()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const all = ROUTE_META.map((m) => ({ m, group: m.folder ?? (m.section === 'Top' ? 'Pages' : m.section) }))
    if (!needle) return all
    return all
      .map((r) => ({ r, s: Math.min(...[score(needle, r.m.label), score(needle, r.group)].filter((x) => x >= 0), Infinity) }))
      .filter((x) => Number.isFinite(x.s))
      .sort((a, b) => a.s - b.s)
      .map((x) => x.r)
  }, [q])

  useEffect(() => { setActive(0) }, [q])
  useEffect(() => {
    if (paletteOpen) {
      setQ('')
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [paletteOpen])

  if (!paletteOpen) return null
  const close = () => setPaletteOpen(false)
  const go = (path: string) => { close(); navigate(path) }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" className="pop w-full max-w-lg overflow-hidden rounded-card border border-border bg-surface shadow-menu">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 text-muted" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to a page"
            aria-label="Jump to a page"
            className="h-11 flex-1 bg-transparent outline-none"
            onKeyDown={(e) => {
              if (e.key === 'Escape') close()
              else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
              else if (e.key === 'Enter') { const r = results[active]; if (r) go(r.m.path) }
            }}
          />
        </div>
        <ul role="listbox" className="max-h-80 overflow-y-auto py-1">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-muted">No pages match.</li>}
          {results.map(({ m, group }, i) => {
            const Icon = m.icon
            return (
              <li key={m.path} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(m.path)}
                  className={cn('flex w-full items-center gap-3 px-3 py-2 text-left', i === active && 'bg-surface-2')}
                >
                  <Icon className="h-4 w-4 text-muted" aria-hidden />
                  <span className="flex-1">{m.label}</span>
                  <span className="text-xs text-muted">{group}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
