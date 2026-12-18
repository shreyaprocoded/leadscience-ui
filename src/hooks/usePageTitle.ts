import { useLayoutEffect } from 'react'

export const TITLE_SUFFIX = 'Lead Science'
export const formatTitle = (label: string) => `${label} · ${TITLE_SUFFIX}`

/** Sets `<label> · Lead Science` before first paint; `null` writes the bare `Lead Science` (Security log). */
export function usePageTitle(label: string | null): void {
  useLayoutEffect(() => {
    document.title = label === null ? TITLE_SUFFIX : formatTitle(label)
  }, [label])
}
