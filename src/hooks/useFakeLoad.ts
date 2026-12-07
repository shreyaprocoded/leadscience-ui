import { useEffect, useState } from 'react'

/** True for `ms` on first mount (skeleton moment), then false. Skipped under test. */
export function useFakeLoad(ms = 300): boolean {
  const skip = import.meta.env.MODE === 'test'
  const [loading, setLoading] = useState(!skip)
  useEffect(() => {
    if (skip) return
    const t = setTimeout(() => setLoading(false), ms)
    return () => clearTimeout(t)
  }, [ms, skip])
  return loading
}
