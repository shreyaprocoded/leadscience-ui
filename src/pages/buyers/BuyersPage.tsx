import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Button, ColumnsMenu, ConfirmModal, countActive, DataTable, FiltersBar, FormModal, PageShell, ProgressBar, RowMenu, StatusPill,
  type Column, type FilterField,type FormField, type FormValues, LinkButton,
} from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { useQueryFilters } from '../../hooks/useQueryFilters'
import { int } from '../../lib/format'
import { formatIST, NOW_IST_ISO } from '../../lib/time'
import { VERTICALS, type Buyer, type BuyerId, type LabelId, type Vertical } from '../../types'

export function BuyersPage() {
  const f = useFixtures()
  const toast = useToast()
  const [items, setItems] = useLocalList(f.buyers)
  const [filters, setFilters] = useQueryFilters(['label', 'tag'])
  const [hidden, setHidden] = useColumnVisibility()
  const [editing, setEditing] = useState<Buyer | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Buyer | null>(null)

  const labels = f.labels.filter((l) => l.kind === 'buyer-labels')
  const tags = f.labels.filter((l) => l.kind === 'buyer-tags')
  const labelName = (id: LabelId) => f.labels.find((l) => l.id === id)?.name ?? id
  const names = (ids: LabelId[]) => (ids.length ? ids.map(labelName).join(', ') : '-')
  const campaignCount = (id: BuyerId) => f.campaigns.filter((c) => c.buyerId === id).length

  const rows = useMemo(
    () =>
      items.filter(
        (b) =>
          (!filters.status || b.status === filters.status) &&
          (!filters.vertical || b.vertical.includes(filters.vertical as Vertical)) &&
          (!filters.label || b.labelIds.includes(filters.label as LabelId)) &&
          (!filters.tag || b.tagIds.includes(filters.tag as LabelId)),
      ),
    [items, filters],
  )

  const filterFields: FilterField[] = [
    { id: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused'] },
    { id: 'vertical', label: 'Vertical', type: 'select', options: [...VERTICALS] },
    { id: 'label', label: 'Label', type: 'select', options: labels.map((l) => ({ value: l.id, label: l.name })) },
    { id: 'tag', label: 'Tag', type: 'select', options: tags.map((l) => ({ value: l.id, label: l.name })) },
  ]

  const toggle = (b: Buyer) => {
    const status = b.status === 'Active' ? 'Paused' : 'Active'
    setItems((l) => l.map((x) => (x.id === b.id ? { ...x, status } : x)))
    toast({ title: `${b.name} ${status === 'Paused' ? 'paused' : 'resumed'} (demo)` })
  }

  const columns: Column<Buyer>[] = [
    { id: 'name', header: 'Name', cell: (b) => <span className="font-medium">{b.name}</span>, sortable: true, csv: (b) => b.name },
    { id: 'status', header: 'Status', cell: (b) => <StatusPill status={b.status} />, sortable: true, csv: (b) => b.status },
    { id: 'verticals', header: 'Verticals', cell: (b) => b.vertical.join(', '), hideable: true },
    { id: 'campaigns', header: 'Campaigns', align: 'right', cell: (b) => int(campaignCount(b.id)), sortable: true, sortValue: (b) => campaignCount(b.id), hideable: true },
    { id: 'labels', header: 'Labels', cell: (b) => names(b.labelIds), hideable: true },
    { id: 'tags', header: 'Tags', cell: (b) => names(b.tagIds), hideable: true },
    { id: 'cap', header: 'Cap usage', cell: (b) => <ProgressBar value={b.capUsagePct} />, sortable: true, sortValue: (b) => b.capUsagePct, hideable: true },
    { id: 'created', header: 'Created (IST)', cell: (b) => formatIST(b.createdAt), sortable: true, sortValue: (b) => b.createdAt, hideable: true },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (b) => (
        <RowMenu
          label={`Actions for ${b.name}`}
          items={[
            { label: 'Edit', onClick: () => setEditing(b) },
            { label: b.status === 'Active' ? 'Pause' : 'Resume', onClick: () => toggle(b) },
            { label: 'Delete', tone: 'danger', onClick: () => setDeleting(b) },
          ]}
        />
      ),
    },
  ]

  const formFields: FormField[] = [
    { id: 'name', label: 'Name', type: 'text', required: true },
    { id: 'verticals', label: 'Verticals', type: 'multiselect', options: [...VERTICALS], required: true },
    { id: 'email', label: 'Contact email', type: 'email', required: true, placeholder: 'name@example.com' },
    { id: 'labels', label: 'Labels', type: 'multiselect', options: labels.map((l) => ({ value: l.id, label: l.name })) },
  ]

  const save = (v: FormValues) => {
    const name = String(v.name).trim()
    const patch = {
      name,
      vertical: (v.verticals ?? []) as Vertical[],
      contactEmail: String(v.email).trim(),
      labelIds: (v.labels ?? []) as LabelId[],
    }
    if (editing && editing !== 'new') {
      setItems((l) => l.map((x) => (x.id === editing.id ? { ...x, ...patch } : x)))
      toast({ title: 'Buyer saved (demo)', body: name })
    } else {
      const id = `buyer-local-${Math.random().toString(36).slice(2, 8)}` as BuyerId
      setItems((l) => [{ id, short: name.split(' ')[0] ?? name, status: 'Active', tagIds: [], capUsagePct: 0, createdAt: NOW_IST_ISO, ...patch }, ...l])
      toast({ title: 'Buyer added (demo)', body: name })
    }
  }

  const initial: FormValues | undefined =
    editing && editing !== 'new' ? { name: editing.name, verticals: editing.vertical, email: editing.contactEmail, labels: editing.labelIds } : undefined

  return (
    <PageShell actions={<><LinkButton to="/engines/offer-feedback">Offer feedback</LinkButton><LinkButton to="/engines/buyer-matching">Matching & ranking</LinkButton><Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Add buyer</Button></>}>
      <div className="flex flex-wrap items-center gap-2">
        <FiltersBar fields={filterFields} value={filters} onApply={setFilters} onClear={() => setFilters({})} buttonLabel="Filters · 2 hidden" />
        <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
        <span className="num ml-auto text-xs text-muted">{int(rows.length)} buyers</span>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(b) => b.id}
        hiddenColumns={hidden}
        emptyText="No buyers yet."
        emptyAction={{ label: 'Add buyer', onClick: () => setEditing('new') }}
        filteredEmptyText="No buyers match these filters."
        filtered={countActive(filters) > 0}
      />
      <FormModal
        open={editing !== null}
        title={editing === 'new' ? 'Add buyer' : 'Edit buyer'}
        fields={formFields}
        initial={initial}
        submitLabel={editing === 'new' ? 'Add buyer' : 'Save'}
        onSubmit={save}
        onClose={() => setEditing(null)}
      />
      <ConfirmModal
        open={deleting !== null}
        title="Delete buyer?"
        body={deleting ? `${deleting.name} and its settings are removed from this demo list.` : ''}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => {
          if (!deleting) return
          setItems((l) => l.filter((x) => x.id !== deleting.id))
          toast({ title: 'Buyer deleted (demo)', body: deleting.name })
        }}
        onClose={() => setDeleting(null)}
      />
    </PageShell>
  )
}
