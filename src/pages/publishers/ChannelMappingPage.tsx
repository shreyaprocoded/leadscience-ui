import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Button, ConfirmModal, DataTable, FormModal, PageShell, RowMenu, StatusPill, type Column, type FormField, type FormValues,
} from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { DASH } from '../../lib/format'
import { formatIST, NOW_IST_ISO } from '../../lib/time'
import type { ChannelId, ChannelMapping } from '../../types'

export function ChannelMappingPage() {
  const f = useFixtures()
  const toast = useToast()
  const [items, setItems] = useLocalList(f.channelMappings)
  const [editing, setEditing] = useState<ChannelMapping | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ChannelMapping | null>(null)
  const channelName = (id: ChannelId) => f.channels.find((c) => c.id === id)?.name ?? DASH

  const columns: Column<ChannelMapping>[] = [
    { id: 'key', header: 'External key', cell: (m) => <span className="font-mono text-xs">{m.externalKey}</span>, sortable: true, csv: (m) => m.externalKey },
    { id: 'channel', header: 'Channel', cell: (m) => channelName(m.channelId), sortable: true, sortValue: (m) => channelName(m.channelId) },
    { id: 'status', header: 'Status', cell: (m) => <StatusPill status={m.status} /> },
    { id: 'updated', header: 'Updated (IST)', cell: (m) => formatIST(m.updatedAt), sortable: true, sortValue: (m) => m.updatedAt },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (m) => (
        <RowMenu
          label={`Actions for ${m.externalKey}`}
          items={[
            { label: 'Edit', onClick: () => setEditing(m) },
            { label: 'Delete', tone: 'danger', onClick: () => setDeleting(m) },
          ]}
        />
      ),
    },
  ]

  const fields: FormField[] = [
    { id: 'key', label: 'External key', type: 'text', required: true, placeholder: 'for example src-1042' },
    { id: 'channel', label: 'Channel', type: 'select', required: true, options: f.channels.map((c) => ({ value: c.id, label: c.name })) },
    { id: 'status', label: 'Status', type: 'select', required: true, options: ['Active', 'Inactive'] },
  ]

  const save = (v: FormValues) => {
    const patch = {
      externalKey: String(v.key).trim(),
      channelId: String(v.channel) as ChannelId,
      status: v.status === 'Inactive' ? ('Inactive' as const) : ('Active' as const),
      updatedAt: NOW_IST_ISO,
    }
    if (editing && editing !== 'new') {
      setItems((l) => l.map((m) => (m.id === editing.id ? { ...m, ...patch } : m)))
      toast({ title: 'Mapping saved (demo)', body: patch.externalKey })
    } else {
      setItems((l) => [{ id: `map-local-${Math.random().toString(36).slice(2, 8)}`, ...patch }, ...l])
      toast({ title: 'Mapping added (demo)', body: patch.externalKey })
    }
  }

  const initial: FormValues =
    editing && editing !== 'new' ? { key: editing.externalKey, channel: editing.channelId, status: editing.status } : { status: 'Active' }

  return (
    <PageShell actions={<Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Add mapping</Button>}>
      <DataTable
        columns={columns}
        rows={items}
        rowKey={(m) => m.id}
        emptyText="No mappings yet."
        emptyHint="Map an external source ID to a channel."
      />
      <FormModal
        open={editing !== null}
        title={editing === 'new' ? 'Add mapping' : 'Edit mapping'}
        fields={fields}
        initial={initial}
        submitLabel={editing === 'new' ? 'Add mapping' : 'Save'}
        onSubmit={save}
        onClose={() => setEditing(null)}
      />
      <ConfirmModal
        open={deleting !== null}
        title="Delete mapping?"
        body={deleting ? `Leads tagged ${deleting.externalKey} will no longer be assigned to ${channelName(deleting.channelId)}.` : ''}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => {
          if (!deleting) return
          setItems((l) => l.filter((m) => m.id !== deleting.id))
          toast({ title: 'Mapping deleted (demo)', body: deleting.externalKey })
        }}
        onClose={() => setDeleting(null)}
      />
    </PageShell>
  )
}
