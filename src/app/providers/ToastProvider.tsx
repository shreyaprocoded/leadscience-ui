import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { cn } from '../../lib/classnames'

export type ToastTone = 'success' | 'warn' | 'danger' | 'info'
interface ToastItem { id: number; tone: ToastTone; title: string; body?: string }
type ToastInput = { tone?: ToastTone; title: string; body?: string }

const ToastCtx = createContext<(t: ToastInput) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

const toneCls: Record<ToastTone, string> = {
  success: 'text-success-fg',
  warn: 'text-warn-fg',
  danger: 'text-danger-fg',
  info: 'text-muted',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), [])
  const toast = useCallback(
    (t: ToastInput) => {
      const id = ++seq.current
      setItems((l) => [...l, { id, tone: t.tone ?? 'success', title: t.title, body: t.body }])
      setTimeout(() => dismiss(id), 4000)
    },
    [dismiss],
  )
  const value = useMemo(() => toast, [toast])
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-80 flex-col gap-2">
        {items.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'info' ? Info : TriangleAlert
          return (
            <div key={t.id} role="status" className="pop pointer-events-auto flex items-start gap-2 rounded-card border border-border bg-surface p-3 shadow-menu">
              <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', toneCls[t.tone])} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="font-medium">{t.title}</div>
                {t.body && <div className="text-xs text-muted">{t.body}</div>}
              </div>
              <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="text-muted hover:text-fg">
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastCtx.Provider>
  )
}
