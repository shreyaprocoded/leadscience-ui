import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { DemoMode, Fixtures } from '../../types'
import { getFixtures } from '../../mocks'
import { useToast } from './ToastProvider'

const KEY = 'ls-demo-data'

interface DemoCtx { mode: DemoMode; setMode: (m: DemoMode) => void; fixtures: Fixtures }
const Ctx = createContext<DemoCtx | null>(null)

function readStored(): DemoMode {
  try {
    return localStorage.getItem(KEY) === 'empty' ? 'empty' : 'populated'
  } catch {
    return 'populated'
  }
}

export function DemoDataProvider({ children, initialMode }: { children: ReactNode; initialMode?: DemoMode }) {
  const toast = useToast()
  const [mode, setModeState] = useState<DemoMode>(initialMode ?? readStored)
  const value = useMemo<DemoCtx>(
    () => ({
      mode,
      fixtures: getFixtures(mode),
      setMode: (m) => {
        if (m === mode) return
        setModeState(m)
        try { localStorage.setItem(KEY, m) } catch { /* storage unavailable */ }
        toast({ title: `Demo data: ${m === 'empty' ? 'Empty' : 'Populated'}`, tone: 'info' })
      },
    }),
    [mode, toast],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDemoData(): DemoCtx {
  const v = useContext(Ctx)
  if (!v) throw new Error('useDemoData outside DemoDataProvider')
  return v
}
