import { useEffect, useState } from 'react'

/** True for `ms` on first mount (loading moment), then false. Skipped under test unless `runInTest`. */
export function useFakeLoad(ms = 300, opts: { runInTest?: boolean } = {}): boolean {
  const skip = import.meta.env.MODE === 'test' && !opts.runInTest
  const [loading, setLoading] = useState(!skip)
  useEffect(() => {
    if (skip) return
    const t = setTimeout(() => setLoading(false), ms)
    return () => clearTimeout(t)
  }, [ms, skip])
  return loading
}
