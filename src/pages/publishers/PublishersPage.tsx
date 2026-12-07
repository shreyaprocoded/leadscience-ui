import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Button, ColumnsMenu, countActive, DataTable, FiltersBar, FormModal, PageShell, StatusPill,
  type Column, type FilterField,type FormField, type FormValues, LinkButton,
} from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { useQueryFilters } from '../../hooks/useQueryFilters'
import { int, money, pctPoints } from '../../lib/format'
import type { LabelId, Publisher, PublisherId } from '../../types'

const payout = (p: Publisher) => (p.payoutModel === 'Fixed' ? money(p.payoutValue) : pctPoints(p.payoutValue))

export function PublishersPage() {
  const f = useFixtures()
  const toast = useToast()
  const [items, setItems] = useLocalList(f.publishers)
  const [filters, setFilters] = useQueryFilters(['label', 'tag'])
  const [hidden, setHidden] = useColumnVisibility()
  const [adding, setAdding] = useState(false)

  const labels = f.labels.filter((l) => l.kind === 'publisher-labels')
  const tags = f.labels.filter((l) => l.kind === 'publisher-tags')
  const names = (ids: LabelId[]) => (ids.length ? ids.map((id) => f.labels.find((l) => l.id === id)?.name ?? id).join(', ') : '-')
  const channelCount = (id: PublisherId) => f.channels.filter((c) => c.publisherId === id).length

  const rows = useMemo(
    () =>
      items.filter(
        (p) =>
          (!filters.status || p.status === filters.status) &&
          (!filters.label || p.labelIds.includes(filters.label as LabelId)) &&
          (!filters.tag || p.tagIds.includes(filters.tag as LabelId)),
      ),
    [items, filters],
  )

  const filterFields: FilterField[] = [
    { id: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused'] },
    { id: 'label', label: 'Label', type: 'select', options: labels.map((l) => ({ value: l.id, label: l.name })) },
    { id: 'tag', label: 'Tag', type: 'select', options: tags.map((l) => ({ value: l.id, label: l.name })) },
  ]

  const columns: Column<Publisher>[] = [
    { id: 'name', header: 'Name', cell: (p) => <span className="font-medium">{p.name}</span>, sortable: true, csv: (p) => p.name },
    { id: 'status', header: 'Status', cell: (p) => <StatusPill status={p.status} />, sortable: true, csv: (p) => p.status },
    { id: 'channels', header: 'Channels', align: 'right', cell: (p) => int(channelCount(p.id)), sortable: true, sortValue: (p) => channelCount(p.id), hideable: true },
    { id: 'model', header: 'Payout model', cell: (p) => p.payoutModel, sortable: true, csv: (p) => p.payoutModel, hideable: true },
    { id: 'payout', header: 'Payout', align: 'right', cell: payout, hideable: true },
    { id: 'labels', header: 'Labels', cell: (p) => names(p.labelIds), hideable: true },
    { id: 'tags', header: 'Tags', cell: (p) => names(p.tagIds), hideable: true },
  ]

  const formFields: FormField[] = [
    { id: 'name', label: 'Name', type: 'text', required: true },
    { id: 'email', label: 'Contact email', type: 'email', required: true, placeholder: 'name@example.com' },
    { id: 'model', label: 'Payout model', type: 'select', required: true, options: ['Fixed', 'Rev share'] },
    { id: 'value', label: 'Payout', type: 'number', required: true, hint: 'USD per sold lead for Fixed, percent of revenue for Rev share.' },
    { id: 'labels', label: 'Labels', type: 'multiselect', options: labels.map((l) => ({ value: l.id, label: l.name })) },
  ]

  const add = (v: FormValues) => {
    const name = String(v.name).trim()
    const model = v.model === 'Rev share' ? 'Rev share' : 'Fixed'
    const n = Math.max(0, Number(v.value) || 0)
    const pub: Publisher = {
      id: `pub-local-${Math.random().toString(36).slice(2, 8)}` as PublisherId,
      name,
      short: name.split(' ')[0] ?? name,
      status: 'Active',
      labelIds: (v.labels ?? []) as LabelId[],
      tagIds: [],
      payoutModel: model,
      payoutValue: model === 'Fixed' ? Math.round(n * 100) : Math.min(100, n),
      contactEmail: String(v.email).trim(),
    }
    setItems((l) => [pub, ...l])
    toast({ title: 'Publisher added (demo)', body: name })
  }

  return (
    <PageShell actions={<><LinkButton to="/engines/acquisition">Lead acquisition</LinkButton><Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add publisher</Button></>}>
      <div className="flex flex-wrap items-center gap-2">
        <FiltersBar fields={filterFields} value={filters} onApply={setFilters} onClear={() => setFilters({})} />
        <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
        <span className="num ml-auto text-xs text-muted">{int(rows.length)} publishers</span>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(p) => p.id}
        hiddenColumns={hidden}
        emptyText="No publishers yet."
        emptyAction={{ label: 'Add publisher', onClick: () => setAdding(true) }}
        filteredEmptyText="No publishers match these filters."
        filtered={countActive(filters) > 0}
      />
      <FormModal open={adding} title="Add publisher" fields={formFields} submitLabel="Add publisher" onSubmit={add} onClose={() => setAdding(false)} />
    </PageShell>
  )
}
