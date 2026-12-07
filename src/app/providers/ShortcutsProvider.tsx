import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

interface UiCtx {
  shortcutsOpen: boolean
  setShortcutsOpen: (v: boolean) => void
  toursOpen: boolean
  setToursOpen: (v: boolean) => void
  paletteOpen: boolean
  setPaletteOpen: (v: boolean) => void
}
const Ctx = createContext<UiCtx | null>(null)
export function useShellUi(): UiCtx {
  const v = useContext(Ctx)
  if (!v) throw new Error('useShellUi outside ShortcutsProvider')
  return v
}

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  if (!el) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable
}

export const LEAD_SEARCH_ID = 'lead-search-input'

/** Owns the shell's overlay state and the global keyboard shortcuts. */
export function ShortcutsProvider({ children }: { children: ReactNode }) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [toursOpen, setToursOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const navigate = useNavigate()
  const pendingG = useRef<number | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen(true)
      } else if (e.key === '/') {
        const el = document.getElementById(LEAD_SEARCH_ID)
        if (el) {
          e.preventDefault()
          el.focus()
        }
      } else if (e.key === 'g') {
        pendingG.current = window.setTimeout(() => { pendingG.current = null }, 1000)
      } else if (pendingG.current !== null) {
        window.clearTimeout(pendingG.current)
        pendingG.current = null
        const to = { d: '/dashboard', l: '/leads', b: '/buyers' }[e.key as 'd' | 'l' | 'b']
        if (to) navigate(to)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [navigate])

  const value = useMemo(() => ({ shortcutsOpen, setShortcutsOpen, toursOpen, setToursOpen, paletteOpen, setPaletteOpen }), [shortcutsOpen, toursOpen, paletteOpen])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
