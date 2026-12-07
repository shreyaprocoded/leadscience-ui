import { useState } from 'react'

/** Hidden-column state for DataTable + ColumnsMenu. */
export function useColumnVisibility(initiallyHidden: string[] = []) {
  return useState<Set<string>>(() => new Set(initiallyHidden))
}
