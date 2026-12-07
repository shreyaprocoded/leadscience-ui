import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ColumnsMenu, DataTable, DateRangePicker, ExportCsvButton, FiltersBar, PageShell, StatusPill,
  type Column, type FilterField, type FilterValues,
} from '../../components'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures } from '../../hooks/useFixtures'
import { buildLookups, type Lookups } from '../../lib/aggregate'
import { EM_DASH as DASH, int, money } from '../../lib/format'
import { formatET, inRangeIn, rangeForPresetIn, type DateRange } from '../../lib/time'
import { VERTICALS, type Lead, type LeadStatus } from '../../types'

const STATUSES: LeadStatus[] = ['Sold', 'Filtered', 'Rejected', 'Error']

function leadColumns(lk: Lookups): Column<Lead>[] {
  const campaign = (l: Lead) => (l.campaignId ? lk.campaigns.get(l.campaignId)?.name ?? l.campaignId : DASH)
  const buyer = (l: Lead) => (l.buyerId ? lk.buyers.get(l.buyerId)?.name ?? l.buyerId : DASH)
  return [
    {
      id: 'id', header: 'Lead ID', csv: (l) => l.id,
      cell: (l) => <Link to={`/leads/${l.id}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-primary hover:underline">{l.id}</Link>,
    },
    { id: 'received', header: 'Received (ET)', sortable: true, cell: (l) => formatET(l.receivedAt), csv: (l) => formatET(l.receivedAt), sortValue: (l) => Date.parse(l.receivedAt) },
    { id: 'vertical', header: 'Vertical', hideable: true, cell: (l) => l.vertical, csv: (l) => l.vertical },
    { id: 'publisher', header: 'Publisher', hideable: true, cell: (l) => lk.publishers.get(l.publisherId)?.name ?? l.publisherId, csv: (l) => lk.publishers.get(l.publisherId)?.name ?? l.publisherId },
    { id: 'channel', header: 'Channel', hideable: true, cell: (l) => lk.channels.get(l.channelId)?.name ?? l.channelId, csv: (l) => lk.channels.get(l.channelId)?.name ?? l.channelId },
    { id: 'status', header: 'Status', cell: (l) => <StatusPill status={l.status} />, csv: (l) => l.status },
    { id: 'campaign', header: 'Campaign', hideable: true, cell: campaign, csv: campaign },
    { id: 'buyer', header: 'Sold to', hideable: true, cell: buyer, csv: buyer },
    { id: 'price', header: 'Price', align: 'right', sortable: true, hideable: true, cell: (l) => (l.price === undefined ? DASH : money(l.price)), csv: (l) => (l.price === undefined ? '' : (l.price / 100).toFixed(2)), sortValue: (l) => l.price ?? -1 },
    { id: 'payout', header: 'Payout', align: 'right', hideable: true, cell: (l) => (l.payout === undefined ? DASH : money(l.payout)), csv: (l) => (l.payout === undefined ? '' : (l.payout / 100).toFixed(2)) },
  ]
}

export function LeadsPage() {
  const fixtures = useFixtures()
  const navigate = useNavigate()
  const lk = useMemo(() => buildLookups(fixtures), [fixtures])
  const columns = useMemo(() => leadColumns(lk), [lk])
  const [range, setRange] = useState<DateRange>(() => rangeForPresetIn('ET', 'Last 30 Days'))
  const [filters, setFilters] = useState<FilterValues>({})
  const [hidden, setHidden] = useColumnVisibility()

  const fields: FilterField[] = useMemo(() => [
    { id: 'vertical', label: 'Vertical', type: 'select', options: [...VERTICALS] },
    { id: 'publisher', label: 'Publisher', type: 'select', options: fixtures.publishers.map((p) => ({ value: p.id, label: p.name })) },
    { id: 'channel', label: 'Channel', type: 'select', options: fixtures.channels.map((c) => ({ value: c.id, label: c.name })) },
    { id: 'status', label: 'Status', type: 'select', options: STATUSES },
    { id: 'campaign', label: 'Campaign', type: 'select', options: fixtures.campaigns.map((c) => ({ value: c.id, label: c.name })) },
    { id: 'buyer', label: 'Buyer', type: 'select', options: fixtures.buyers.map((b) => ({ value: b.id, label: b.name })) },
    { id: 'includeTest', label: 'Include test leads', type: 'toggle' },
  ], [fixtures])

  const rows = useMemo(() => {
    const f = filters
    return fixtures.leads.filter((l) =>
      inRangeIn(Date.parse(l.receivedAt), range, 'ET') &&
      (f.includeTest === 'true' || !l.isTest) &&
      (!f.vertical || l.vertical === f.vertical) &&
      (!f.publisher || l.publisherId === f.publisher) &&
      (!f.channel || l.channelId === f.channel) &&
      (!f.status || l.status === f.status) &&
      (!f.campaign || l.campaignId === f.campaign) &&
      (!f.buyer || l.buyerId === f.buyer),
    )
  }, [fixtures.leads, filters, range])

  return (
    <PageShell description="Days and times are US Eastern (ET), both dates included, at most 93 days.">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <DateRangePicker zone="ET" value={range} onChange={setRange} />
          <FiltersBar fields={fields} value={filters} onApply={setFilters} onClear={() => setFilters({})} />
          <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
        </div>
        <ExportCsvButton filename="leads" rows={rows} columns={columns.filter((c) => !hidden.has(c.id))} />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(l) => l.id}
        hiddenColumns={hidden}
        onRowClick={(l) => navigate(`/leads/${l.id}`)}
        defaultSort={{ id: 'received', dir: 'desc' }}
        emptyText="No leads yet."
        emptyHint="Leads appear here as publishers send them."
        filteredEmptyText="No leads match these filters."
        filtered={fixtures.leads.length > 0}
      />
      <p className="num text-xs text-muted">{int(rows.length)} {rows.length === 1 ? 'lead' : 'leads'}</p>
    </PageShell>
  )
}
