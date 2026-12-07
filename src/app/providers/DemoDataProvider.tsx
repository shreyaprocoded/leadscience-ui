import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { DemoMode, Fixtures } from '../../types'
import { getFixtures } from '../../mocks'

/** Old builds stored the mode here; cleared on boot so nobody stays stuck in empty mode. */
const LEGACY_KEY = 'ls-demo-data'

interface DemoCtx { mode: DemoMode; fixtures: Fixtures }
const Ctx = createContext<DemoCtx | null>(null)

/** `?demo=empty` at load = empty mode (README only). Anything else = production as observed. No visible switch. */
function readQuery(): DemoMode {
  try { localStorage.removeItem(LEGACY_KEY) } catch { /* storage unavailable */ }
  try {
    return new URLSearchParams(window.location.search).get('demo') === 'empty' ? 'empty' : 'populated'
  } catch {
    return 'populated'
  }
}

export function DemoDataProvider({ children, initialMode }: { children: ReactNode; initialMode?: DemoMode }) {
  const [mode] = useState<DemoMode>(() => initialMode ?? readQuery())
  const value = useMemo<DemoCtx>(() => ({ mode, fixtures: getFixtures(mode) }), [mode])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDemoData(): DemoCtx {
  const v = useContext(Ctx)
  if (!v) throw new Error('useDemoData outside DemoDataProvider')
  return v
}
