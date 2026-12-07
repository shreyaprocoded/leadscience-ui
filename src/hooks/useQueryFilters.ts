import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { FilterValues } from '../components'

/**
 * Filter state seeded from URL query params (for example `/buyers?label=lbl-1`) and
 * re-seeded when those params change. Only `keys` are read; everything else is ignored.
 */
export function useQueryFilters(keys: readonly string[]) {
  const [params] = useSearchParams()
  const fromUrl = (): FilterValues => Object.fromEntries(keys.flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])))
  const [filters, setFilters] = useState<FilterValues>(fromUrl)
  const sig = keys.map((k) => params.get(k) ?? '').join('|')
  useEffect(() => {
    setFilters(fromUrl())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  return [filters, setFilters] as const
}
