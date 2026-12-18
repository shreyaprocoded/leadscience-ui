import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button, DataTable, FormModal, PageShell, StatusPill, type Column, type FormField, type FormValues, LinkButton,
} from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { DASH, int, money } from '../../lib/format'
import { VERTICALS, type BuyerId, type ExitOffer, type Vertical } from '../../types'

export function ExitOffersPage() {
  const f = useFixtures()
  const toast = useToast()
  const [items, setItems] = useLocalList(f.exitOffers)
  const [adding, setAdding] = useState(false)
  const buyerName = (id: BuyerId) => f.buyers.find((b) => b.id === id)?.name ?? DASH

  const columns: Column<ExitOffer>[] = [
    { id: 'name', header: 'Name', cell: (o) => <span className="font-medium">{o.name}</span>, sortable: true, csv: (o) => o.name },
    { id: 'buyer', header: 'Buyer', cell: (o) => buyerName(o.buyerId), sortable: true, sortValue: (o) => buyerName(o.buyerId) },
    { id: 'vertical', header: 'Vertical', cell: (o) => o.vertical },
    { id: 'status', header: 'Status', cell: (o) => <StatusPill status={o.status} /> },
    { id: 'shown', header: 'Shown', align: 'right', cell: (o) => int(o.shown), sortable: true, sortValue: (o) => o.shown },
    { id: 'converted', header: 'Converted', align: 'right', cell: (o) => int(o.converted), sortable: true, sortValue: (o) => o.converted },
    { id: 'revenue', header: 'Revenue', align: 'right', cell: (o) => money(o.revenue), sortable: true, sortValue: (o) => o.revenue },
  ]

  const fields: FormField[] = [
    { id: 'name', label: 'Name', type: 'text', required: true },
    { id: 'buyer', label: 'Buyer', type: 'select', required: true, options: f.buyers.map((b) => ({ value: b.id, label: b.name })) },
    { id: 'vertical', label: 'Vertical', type: 'select', required: true, options: [...VERTICALS] },
  ]

  const add = (v: FormValues) => {
    const offer: ExitOffer = {
      id: `exit-local-${Math.random().toString(36).slice(2, 8)}`,
      name: String(v.name).trim(),
      buyerId: String(v.buyer) as BuyerId,
      vertical: String(v.vertical) as Vertical,
      status: 'Active',
      shown: 0,
      converted: 0,
      revenue: 0,
    }
    setItems((l) => [offer, ...l])
    toast({ title: 'Exit offer added (demo)', body: offer.name })
  }

  return (
    <PageShell actions={<><LinkButton to="/engines/offer-feedback">Offer feedback</LinkButton><Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add exit offer</Button></>}>
      <DataTable
        columns={columns}
        rows={items}
        rowKey={(o) => o.id}
        emptyText="No exit offers yet."
        emptyAction={{ label: 'Add exit offer', onClick: () => setAdding(true) }}
      />
      <FormModal open={adding} title="Add exit offer" fields={fields} submitLabel="Add exit offer" onSubmit={add} onClose={() => setAdding(false)} />
    </PageShell>
  )
}
