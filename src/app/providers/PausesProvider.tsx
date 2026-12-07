import { createContext, useContext, type ReactNode } from 'react'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import type { MassPause } from '../../types'

type Pauses = readonly [MassPause[], (u: MassPause[] | ((prev: MassPause[]) => MassPause[])) => void]
const Ctx = createContext<Pauses | null>(null)

/** Mass pauses shared by Campaigns' modal and the Mass pause page. Local only; resets with the demo mode. */
export function PausesProvider({ children }: { children: ReactNode }) {
  const pauses = useLocalList(useFixtures().massPauses)
  return <Ctx.Provider value={pauses}>{children}</Ctx.Provider>
}

export function usePauses(): Pauses {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePauses outside PausesProvider')
  return v
}
