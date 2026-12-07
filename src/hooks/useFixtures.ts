import { useCallback, useState } from 'react'
import { useDemoData } from '../app/providers/DemoDataProvider'
import type { DemoMode, Fixtures } from '../types'

/** Pages read fixtures only through this hook. */
export function useFixtures(): Fixtures {
  return useDemoData().fixtures
}
export function useDemoMode(): DemoMode {
  return useDemoData().mode
}

/**
 * Mutable page state seeded from fixtures. Resets to the seed when the demo mode flips.
 * Never writes back to fixtures and never persists.
 */
export function useLocalList<T>(seed: T[]) {
  const mode = useDemoMode()
  const [state, setState] = useState<{ mode: DemoMode; seed: T[]; items: T[] }>({ mode, seed, items: seed })
  const fresh = state.mode === mode && state.seed === seed
  const items = fresh ? state.items : seed
  const set = useCallback(
    (u: T[] | ((prev: T[]) => T[])) =>
      setState((s) => {
        const base = s.mode === mode && s.seed === seed ? s.items : seed
        return { mode, seed, items: typeof u === 'function' ? (u as (p: T[]) => T[])(base) : u }
      }),
    [mode, seed],
  )
  return [items, set] as const
}
