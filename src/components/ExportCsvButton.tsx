import { Download } from 'lucide-react'
import { downloadCsv, rowsToCsv } from '../lib/csv'
import { Button } from './ui/Button'
import { useToast } from '../app/providers/ToastProvider'
import type { Column } from './DataTable'

/** Client-side CSV of the given rows (pass the visible/filtered set). Disabled when there are none. */
export function ExportCsvButton<T>({ filename, rows, columns }: { filename: string; rows: T[]; columns: Column<T>[] }) {
  const toast = useToast()
  const cols = columns.filter((c) => c.csv)
  const empty = rows.length === 0
  return (
    <Button
      icon={Download}
      disabled={empty}
      title={empty ? 'Nothing to export' : undefined}
      onClick={() => {
        downloadCsv(filename, rowsToCsv(cols.map((c) => c.header), rows.map((r) => cols.map((c) => c.csv!(r)))))
        toast({ title: 'Export started (demo)', body: `${rows.length} rows to ${filename}.csv`, tone: 'info' })
      }}
    >
      Export CSV
    </Button>
  )
}
