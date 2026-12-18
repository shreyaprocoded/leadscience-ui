import { useMemo, useState, type ReactNode } from 'react'
import { CirclePause, Plus } from 'lucide-react'
import {
  Button, ColumnsMenu, countActive, DataTable, Drawer, FiltersBar, FormModal, PageShell, ProgressBar, StatusPill,
  type Column, type FilterField,type FormField, type FormValues
} from '../../components'
import { usePauses } from '../../app/providers/PausesProvider'
import { useToast } from '../../app/providers/ToastProvider'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { useQueryFilters } from '../../hooks/useQueryFilters'
import { DASH, int, money } from '../../lib/format'
import { formatIST } from '../../lib/time'
import { VERTICALS, type BuyerId, type Campaign, type CampaignId, type CampaignStatus, type LabelId, type Vertical } from '../../types'
import { CreatePauseModal } from './CreatePauseModal'

const STATUSES: CampaignStatus[] = ['Active', 'Paused', 'Capped']

export function CampaignsPage() {
  const f = useFixtures()
  const toast = useToast()
  const [, setPauses] = usePauses()
  const [items, setItems] = useLocalList(f.campaigns)
  const [filters, setFilters] = useQueryFilters(['tag'])
  const [hidden, setHidden] = useColumnVisibility()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [openId, setOpenId] = useState<CampaignId | null>(null)
  const [editing, setEditing] = useState<Campaign | 'new' | null>(null)
  const [pausing, setPausing] = useState(false)

  const tags = f.labels.filter((l) => l.kind === 'campaign-tags')
  const buyerName = (id: BuyerId) => f.buyers.find((b) => b.id === id)?.name ?? DASH
  const tagNames = (ids: LabelId[]) => (ids.length ? ids.map((id) => f.labels.find((l) => l.id === id)?.name ?? id).join(', ') : DASH)
  const capPct = (id: CampaignId): number | undefined => {
    const caps = f.caps.filter((c) => c.campaignId === id)
    return caps.length ? Math.max(...caps.map((c) => (c.limit ? (c.used / c.limit) * 100 : 0))) : undefined
  }
  const open = items.find((c) => c.id === openId)

  const rows = useMemo(
    () =>
      items.filter(
        (c) =>
          (!filters.buyer || c.buyerId === filters.buyer) &&
          (!filters.vertical || c.vertical === filters.vertical) &&
          (!filters.status || c.status === filters.status) &&
          (!filters.tag || c.tagIds.includes(filters.tag as LabelId)),
      ),
    [items, filters],
  )

  const filterFields: FilterField[] = [
    { id: 'buyer', label: 'Buyer', type: 'select', options: f.buyers.map((b) => ({ value: b.id, label: b.name })) },
    { id: 'vertical', label: 'Vertical', type: 'select', options: [...VERTICALS] },
    { id: 'status', label: 'Status', type: 'select', options: STATUSES },
    { id: 'tag', label: 'Tag', type: 'select', options: tags.map((t) => ({ value: t.id, label: t.name })) },
  ]

  const setStatus = (ids: Set<string>, status: CampaignStatus) => setItems((l) => l.map((c) => (ids.has(c.id) ? { ...c, status } : c)))

  const columns: Column<Campaign>[] = [
    { id: 'name', header: 'Name', cell: (c) => <span className="font-medium">{c.name}</span>, sortable: true, csv: (c) => c.name },
    { id: 'buyer', header: 'Buyer', cell: (c) => buyerName(c.buyerId), sortable: true, sortValue: (c) => buyerName(c.buyerId), hideable: true },
    { id: 'vertical', header: 'Vertical', cell: (c) => c.vertical, sortable: true, csv: (c) => c.vertical, hideable: true },
    { id: 'status', header: 'Status', cell: (c) => <StatusPill status={c.status} />, sortable: true, csv: (c) => c.status },
    { id: 'bid', header: 'Bid', align: 'right', cell: (c) => money(c.bid), sortable: true, sortValue: (c) => c.bid, hideable: true },
    { id: 'tree', header: 'Ping tree', cell: (c) => (c.pingTreeId ? `#${c.pingTreeId}` : DASH), sortable: true, sortValue: (c) => c.pingTreeId, hideable: true },
    { id: 'tags', header: 'Tags', cell: (c) => tagNames(c.tagIds), hideable: true },
    {
      id: 'cap', header: 'Cap', hideable: true, sortable: true, sortValue: (c) => capPct(c.id) ?? -1,
      cell: (c) => { const p = capPct(c.id); return p === undefined ? DASH : <ProgressBar value={p} /> },
    },
  ]

  const formFields: FormField[] = [
    { id: 'name', label: 'Name', type: 'text', required: true, placeholder: 'for example Northwind PL Prime' },
    { id: 'buyer', label: 'Buyer', type: 'select', required: true, options: f.buyers.map((b) => ({ value: b.id, label: b.name })) },
    { id: 'vertical', label: 'Vertical', type: 'select', required: true, options: [...VERTICALS] },
    { id: 'bid', label: 'Bid (USD)', type: 'number', required: true, placeholder: '25.00' },
    { id: 'tree', label: 'Ping tree', type: 'select', options: f.pingTrees.map((t) => ({ value: String(t.id), label: `#${t.id} ${t.name}` })) },
    { id: 'tags', label: 'Tags', type: 'multiselect', options: tags.map((t) => ({ value: t.id, label: t.name })) },
  ]

  const save = (v: FormValues) => {
    const dollars = Number(v.bid)
    const patch = {
      name: String(v.name).trim(),
      buyerId: String(v.buyer) as BuyerId,
      vertical: String(v.vertical) as Vertical,
      bid: Number.isFinite(dollars) && dollars > 0 ? Math.round(dollars * 100) : 0,
      pingTreeId: Number(v.tree) || 0,
      tagIds: (v.tags ?? []) as LabelId[],
    }
    if (editing && editing !== 'new') {
      setItems((l) => l.map((c) => (c.id === editing.id ? { ...c, ...patch } : c)))
      toast({ title: 'Campaign saved (demo)', body: patch.name })
    } else {
      const id = `camp-local-${Math.random().toString(36).slice(2, 8)}` as CampaignId
      setItems((l) => [{ id, status: 'Active', ...patch }, ...l])
      toast({ title: 'Campaign added (demo)', body: patch.name })
    }
  }

  const initial: FormValues | undefined =
    editing && editing !== 'new'
      ? { name: editing.name, buyer: editing.buyerId, vertical: editing.vertical, bid: (editing.bid / 100).toFixed(2), tree: editing.pingTreeId ? String(editing.pingTreeId) : '', tags: editing.tagIds }
      : undefined

  const detail: [string, ReactNode][] = open
    ? [
        ['Buyer', buyerName(open.buyerId)],
        ['Vertical', open.vertical],
        ['Status', <StatusPill key="s" status={open.status} />],
        ['Bid', money(open.bid)],
        ['Ping tree', open.pingTreeId ? `#${open.pingTreeId}` : DASH],
        ['Tags', tagNames(open.tagIds)],
        ['Paused until (IST)', open.pausedUntil ? formatIST(open.pausedUntil) : DASH],
        ...f.caps
          .filter((c) => c.campaignId === open.id)
          .map((c): [string, ReactNode] => [
            `${c.scope} cap (${c.metric.toLowerCase()})`,
            c.metric === 'Revenue' ? `${money(c.used)} / ${money(c.limit)}` : `${int(c.used)} / ${int(c.limit)}`,
          ]),
      ]
    : []

  return (
    <PageShell
      actions={
        <>
          <Button icon={CirclePause} onClick={() => setPausing(true)}>Mass pause</Button>
          <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Add campaign</Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <FiltersBar fields={filterFields} value={filters} onApply={setFilters} onClear={() => setFilters({})} buttonLabel="Filters · 7 hidden" />
        <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
        {selected.size > 0 && (
          <>
            <span className="num text-xs text-muted">{int(selected.size)} selected</span>
            <Button
              variant="danger"
              onClick={() => {
                setStatus(selected, 'Paused')
                toast({ title: `${selected.size} campaign${selected.size === 1 ? '' : 's'} paused (demo)` })
                setSelected(new Set())
              }}
            >
              Pause selected
            </Button>
          </>
        )}
        <span className="num ml-auto text-xs text-muted">{int(rows.length)} campaigns</span>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(c) => c.id}
        hiddenColumns={hidden}
        onRowClick={(c) => setOpenId(c.id)}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        emptyText="No campaigns yet."
        emptyAction={{ label: 'Add campaign', onClick: () => setEditing('new') }}
        filteredEmptyText="No campaigns match these filters."
        filtered={countActive(filters) > 0}
      />
      <Drawer
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open?.name ?? ''}
        footer={
          open && (
            <>
              <Button
                onClick={() => {
                  const next = open.status === 'Paused' ? 'Active' : 'Paused'
                  setStatus(new Set([open.id]), next)
                  toast({ title: `${open.name} ${next === 'Paused' ? 'paused' : 'resumed'} (demo)` })
                }}
              >
                {open.status === 'Paused' ? 'Resume' : 'Pause'}
              </Button>
              <Button variant="primary" onClick={() => { setEditing(open); setOpenId(null) }}>Edit</Button>
            </>
          )
        }
      >
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {detail.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="num">{v}</dd>
            </div>
          ))}
        </dl>
      </Drawer>
      <FormModal
        open={editing !== null}
        title={editing === 'new' ? 'Add campaign' : 'Edit campaign'}
        fields={formFields}
        initial={initial}
        submitLabel={editing === 'new' ? 'Add campaign' : 'Save'}
        onSubmit={save}
        onClose={() => setEditing(null)}
      />
      <CreatePauseModal
        open={pausing}
        onClose={() => setPausing(false)}
        defaultScope="Campaign"
        defaultTargets={[...selected]}
        onCreate={(p) => {
          setPauses((l) => [p, ...l])
          if (p.scope === 'Campaign' && p.state === 'Active') setStatus(new Set(p.targetIds), 'Paused')
          toast({ title: 'Pause created (demo)', body: `${p.state}: ${p.targetIds.length} ${p.scope.toLowerCase()}${p.targetIds.length === 1 ? '' : 's'}.` })
        }}
      />
    </PageShell>
  )
}
