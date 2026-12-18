import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useFixtures } from '../hooks/useFixtures'
import type { FeedbackRecord, Strategy, TrainingRun } from '../types/engines'

/** Local engine state (added strategies, auto mode, recorded feedback, new runs). Never persisted. */
interface Ctx {
  strategies: Strategy[]; addStrategy: (s: Strategy) => void
  autoMode: boolean; setAutoMode: (v: boolean) => void
  feedback: FeedbackRecord[]; addFeedback: (f: FeedbackRecord) => void
  runs: TrainingRun[]; addRun: (r: TrainingRun) => void
}
const C = createContext<Ctx | null>(null)

export function EnginesStateProvider({ children }: { children: ReactNode }) {
  const e = useFixtures().engines
  const [added, setAdded] = useState<{ seed: unknown; s: Strategy[]; f: FeedbackRecord[]; r: TrainingRun[] }>({ seed: e, s: [], f: [], r: [] })
  const [autoMode, setAutoMode] = useState(true)
  const cur = added.seed === e ? added : { seed: e, s: [], f: [], r: [] }
  const value = useMemo<Ctx>(() => ({
    strategies: [...e.strategies, ...cur.s],
    addStrategy: (s) => setAdded((p) => ({ ...(p.seed === e ? p : { seed: e, s: [], f: [], r: [] }), s: [...(p.seed === e ? p.s : []), s] })),
    autoMode, setAutoMode,
    feedback: [...cur.f, ...e.feedback],
    addFeedback: (f) => setAdded((p) => ({ ...(p.seed === e ? p : { seed: e, s: [], f: [], r: [] }), f: [f, ...(p.seed === e ? p.f : [])] })),
    runs: [...cur.r, ...e.trainingRuns],
    addRun: (r) => setAdded((p) => ({ ...(p.seed === e ? p : { seed: e, s: [], f: [], r: [] }), r: [r, ...(p.seed === e ? p.r : [])] })),
  }), [e, cur, autoMode])
  return <C.Provider value={value}>{children}</C.Provider>
}

export function useEnginesState(): Ctx {
  const v = useContext(C)
  if (!v) throw new Error('useEnginesState outside EnginesStateProvider')
  return v
}
