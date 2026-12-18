import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Button, ColumnsMenu, countActive, DataTable, FiltersBar, FormModal, LinkButton, PageShell, StatusPill,
  type Column, type FilterField,type FormField, type FormValues,
} from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { useQueryFilters } from '../../hooks/useQueryFilters'
import { DASH, int } from '../../lib/format'
import { type Channel, type ChannelId, type LabelId, type MarketingMethod, type PublisherId } from '../../types'

export function ChannelsPage() {
  const f = useFixtures()
  const toast = useToast()
  const [items, setItems] = useLocalList(f.channels)
  const [filters, setFilters] = useQueryFilters(['label'])
  const [hidden, setHidden] = useColumnVisibility()
  const [adding, setAdding] = useState(false)

  const labels = f.labels.filter((l) => l.kind === 'channel-labels')
  const publisherName = (id: PublisherId) => f.publishers.find((p) => p.id === id)?.name ?? DASH
  const names = (ids: LabelId[]) => (ids.length ? ids.map((id) => f.labels.find((l) => l.id === id)?.name ?? id).join(', ') : DASH)

  const rows = useMemo(
    () =>
      items.filter(
        (c) =>
          (!filters.publisher || c.publisherId === filters.publisher) &&
          (!filters.method || c.marketingMethod === filters.method) &&
          (!filters.status || c.status === filters.status) &&
          (!filters.label || c.labelIds.includes(filters.label as LabelId)),
      ),
    [items, filters],
  )

  // Production lists the raw distinct stored values, so `Email` and `email` are separate options.
  const methods = [...new Set(items.map((c) => c.marketingMethod))]

  const filterFields: FilterField[] = [
    { id: 'publisher', label: 'Publisher', type: 'select', options: f.publishers.map((p) => ({ value: p.id, label: p.name })) },
    { id: 'method', label: 'Method', type: 'select', options: methods },
    { id: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused'] },
    { id: 'label', label: 'Label', type: 'select', options: labels.map((l) => ({ value: l.id, label: l.name })) },
  ]

  const columns: Column<Channel>[] = [
    { id: 'name', header: 'Name', cell: (c) => <span className="font-medium">{c.name}</span>, sortable: true, csv: (c) => c.name },
    { id: 'publisher', header: 'Publisher', cell: (c) => publisherName(c.publisherId), sortable: true, sortValue: (c) => publisherName(c.publisherId), hideable: true },
    { id: 'method', header: 'Marketing method', cell: (c) => c.marketingMethod, sortable: true, csv: (c) => c.marketingMethod, hideable: true },
    { id: 'url', header: 'URL', cell: (c) => <span className="break-all font-mono text-xs">{c.url}</span>, hideable: true },
    { id: 'labels', header: 'Labels', cell: (c) => names(c.labelIds), hideable: true },
    { id: 'status', header: 'Status', cell: (c) => <StatusPill status={c.status} />, sortable: true, csv: (c) => c.status },
  ]

  const formFields: FormField[] = [
    { id: 'name', label: 'Name', type: 'text', required: true },
    { id: 'publisher', label: 'Publisher', type: 'select', required: true, options: f.publishers.map((p) => ({ value: p.id, label: p.name })) },
    { id: 'method', label: 'Marketing method', type: 'select', required: true, options: methods },
    { id: 'url', label: 'URL', type: 'text', required: true, placeholder: 'https://offers.example.com/loans' },
    { id: 'labels', label: 'Labels', type: 'multiselect', options: labels.map((l) => ({ value: l.id, label: l.name })) },
  ]

  const add = (v: FormValues) => {
    const ch: Channel = {
      id: `ch-local-${Math.random().toString(36).slice(2, 8)}` as ChannelId,
      name: String(v.name).trim(),
      publisherId: String(v.publisher) as PublisherId,
      marketingMethod: String(v.method) as MarketingMethod,
      url: String(v.url).trim(),
      labelIds: (v.labels ?? []) as LabelId[],
      status: 'Active',
    }
    setItems((l) => [ch, ...l])
    toast({ title: 'Channel added (demo)', body: ch.name })
  }

  return (
    <PageShell
      actions={
        <>
          <LinkButton to="/engines/acquisition">Lead acquisition</LinkButton>
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add channel</Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <FiltersBar fields={filterFields} value={filters} onApply={setFilters} onClear={() => setFilters({})} buttonLabel="Filters 2" />
        <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
        <span className="num ml-auto text-xs text-muted">{int(rows.length)} channels</span>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(c) => c.id}
        hiddenColumns={hidden}
        emptyText="No channels yet."
        emptyAction={{ label: 'Add channel', onClick: () => setAdding(true) }}
        filteredEmptyText="No channels match these filters."
        filtered={countActive(filters) > 0}
      />
      <FormModal open={adding} title="Add channel" fields={formFields} submitLabel="Add channel" onSubmit={add} onClose={() => setAdding(false)} />
    </PageShell>
  )
}
