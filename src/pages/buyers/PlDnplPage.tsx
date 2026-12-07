import { useState } from 'react'
import { Upload } from 'lucide-react'
import { Button, DataTable, FormModal, PageShell, StatusPill, type Column, type FormField, type FormValues } from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { int } from '../../lib/format'
import { formatIST, NOW_IST_ISO } from '../../lib/time'
import type { PlDnplList } from '../../types'

const FIELDS: FormField[] = [
  { id: 'name', label: 'Name', type: 'text', required: true },
  { id: 'kind', label: 'Type', type: 'select', required: true, options: [{ value: 'PL', label: 'PL (allow)' }, { value: 'DNPL', label: 'DNPL (block)' }] },
  { id: 'file', label: 'File', type: 'file', required: true, hint: 'One phone number or email per line. Read in your browser, nothing is uploaded.' },
]

export function PlDnplPage() {
  const f = useFixtures()
  const toast = useToast()
  const [items, setItems] = useLocalList(f.plDnplLists)
  const [uploading, setUploading] = useState(false)

  const columns: Column<PlDnplList>[] = [
    { id: 'name', header: 'Name', cell: (l) => <span className="font-medium">{l.name}</span>, sortable: true, csv: (l) => l.name },
    { id: 'kind', header: 'Type', cell: (l) => <StatusPill status={l.kind} />, sortable: true, csv: (l) => l.kind },
    { id: 'entries', header: 'Entries', align: 'right', cell: (l) => int(l.entries), sortable: true, sortValue: (l) => l.entries },
    { id: 'status', header: 'Status', cell: (l) => <StatusPill status={l.status} /> },
    { id: 'uploaded', header: 'Uploaded (IST)', cell: (l) => formatIST(l.uploadedAt), sortable: true, sortValue: (l) => l.uploadedAt },
    { id: 'by', header: 'Uploaded by', cell: (l) => l.uploadedBy },
  ]

  const add = (v: FormValues) => {
    const entries = Number(v['file:lines'] ?? 0) || 0
    const row: PlDnplList = {
      id: `list-local-${Math.random().toString(36).slice(2, 8)}`,
      name: String(v.name).trim(),
      kind: v.kind === 'DNPL' ? 'DNPL' : 'PL',
      entries,
      uploadedAt: NOW_IST_ISO,
      uploadedBy: f.me.name,
      status: 'Active',
    }
    setItems((l) => [row, ...l])
    toast({ title: 'List added (demo)', body: `${row.name}: ${int(entries)} entries from ${String(v.file)}.` })
  }

  return (
    <PageShell actions={<Button variant="primary" icon={Upload} onClick={() => setUploading(true)}>Upload list</Button>}>
      <DataTable
        columns={columns}
        rows={items}
        rowKey={(l) => l.id}
        defaultSort={{ id: 'uploaded', dir: 'desc' }}
        emptyText="No lists yet."
        emptyHint="Upload a PL or DNPL list to block or allow leads."
      />
      <FormModal open={uploading} title="Upload list" fields={FIELDS} submitLabel="Upload list" onSubmit={add} onClose={() => setUploading(false)} />
    </PageShell>
  )
}
