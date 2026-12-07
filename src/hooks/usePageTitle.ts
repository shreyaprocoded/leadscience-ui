import { useLayoutEffect } from 'react'

export const TITLE_SUFFIX = 'Lead Science'
export const formatTitle = (label: string) => `${label} · ${TITLE_SUFFIX}`

/** Sets `<label> · Lead Science` before first paint. */
export function usePageTitle(label: string): void {
  useLayoutEffect(() => {
    document.title = formatTitle(label)
  }, [label])
}
