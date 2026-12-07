import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ColumnsMenu, DataTable, DateRangePicker, ExportCsvButton, FiltersBar, MiniStat, PageShell, StatusPill, countActive,
  type Column, type FilterField, type FilterValues,
} from '../../components'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures } from '../../hooks/useFixtures'
import { DASH, int, pct, safeDiv } from '../../lib/format'
import { formatIST, inRange, rangeForPreset, type DateRange } from '../../lib/time'
import type { RedirectOpen, RedirectResult } from '../../types'

const DESCRIPTION =
  "Every open of a redirect sale's short link, newest first: when, for which lead, and what LDS made of it. Days and times are India time (IST), both dates included, at most 93 days."
const RATIO_NOTE =
  'Redirect sales sold in these dates (IST, by sale time, test leads excluded) with the same publisher, channel, buyer, campaign and lead filters, and how many of them were opened. The Result filter does not apply, so these figures are not a ratio of the rows below. "-" means no redirect sales.'
const RESULTS: RedirectResult[] = ['Redirected', 'Repeat', 'Suspect', 'Expired', 'Inactive', 'No lead']
const MAX_DAYS = 93

const defaultRange = () => rangeForPreset('Today')
const leadIdsOf = (s: string | undefined) => (s ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)

export function RedirectLogPage() {
  const fx = useFixtures()
  const [hidden, setHidden] = useColumnVisibility()
  const [filters, setFilters] = useState<FilterValues>({})
  const [range, setRange] = useState<DateRange>(defaultRange)
  const [draftRange, setDraftRange] = useState<DateRange>(defaultRange)

  const names = useMemo(() => {
    const map = (xs: { id: string; name: string }[]) => new Map(xs.map((x) => [x.id, x.name]))
    return { pub: map(fx.publishers), chn: map(fx.channels), buyer: map(fx.buyers), camp: map(fx.campaigns), leads: new Set<string>(fx.leads.map((l) => l.id)) }
  }, [fx])
  const name = (m: Map<string, string>, id: string) => m.get(id) ?? id

  const fields: FilterField[] = useMemo(() => {
    const opts = (xs: { id: string; name: string }[]) => xs.map((x) => ({ value: x.id, label: x.name }))
    return [
      { id: 'publisherId', label: 'Publisher', type: 'select', options: opts(fx.publishers) },
      { id: 'channelId', label: 'Channel', type: 'select', options: opts(fx.channels) },
      { id: 'buyerId', label: 'Buyer', type: 'select', options: opts(fx.buyers) },
      { id: 'campaignId', label: 'Campaign', type: 'select', options: opts(fx.campaigns) },
      { id: 'leadIds', label: 'Lead ID', type: 'text', placeholder: 'one or more, comma separated' },
      { id: 'result', label: 'Result', type: 'select', options: RESULTS },
    ]
  }, [fx])

  const rows = useMemo(() => {
    const ids = leadIdsOf(filters.leadIds)
    return fx.redirectOpens.filter(
      (o) =>
        inRange(Date.parse(o.at), range) &&
        (!filters.publisherId || o.publisherId === filters.publisherId) &&
        (!filters.channelId || o.channelId === filters.channelId) &&
        (!filters.buyerId || o.buyerId === filters.buyerId) &&
        (!filters.campaignId || o.campaignId === filters.campaignId) &&
        (!ids.length || (o.leadId !== undefined && ids.includes(o.leadId.toLowerCase()))) &&
        (!filters.result || o.result === filters.result),
    )
  }, [fx.redirectOpens, filters, range])

  // Sales side ignores the Result filter on purpose (see RATIO_NOTE).
  const sales = useMemo(() => {
    const ids = leadIdsOf(filters.leadIds)
    const sold = fx.leads.filter(
      (l) =>
        l.status === 'Sold' &&
        !l.isTest &&
        !!l.redirect?.sold &&
        inRange(Date.parse(l.receivedAt), range) &&
        (!filters.publisherId || l.publisherId === filters.publisherId) &&
        (!filters.channelId || l.channelId === filters.channelId) &&
        (!filters.buyerId || l.buyerId === filters.buyerId) &&
        (!filters.campaignId || l.campaignId === filters.campaignId) &&
        (!ids.length || ids.includes(l.id.toLowerCase())),
    )
    const opened = sold.filter((l) => l.redirect?.opened).length
    return { sold: sold.length, opened, ratio: sold.length ? pct(safeDiv(opened, sold.length)) : DASH }
  }, [fx.leads, filters, range])

  const countOf = (r: RedirectResult) => rows.filter((o) => o.result === r).length

  const columns: Column<RedirectOpen>[] = [
    { id: 'at', header: 'Click time (IST)', cell: (o) => <span className="num whitespace-nowrap">{formatIST(o.at)}</span>, csv: (o) => formatIST(o.at) },
    {
      id: 'lead', header: 'Lead', csv: (o) => o.leadId ?? '',
      cell: (o) =>
        o.leadId && names.leads.has(o.leadId) ? (
          <Link to={`/leads/${o.leadId}`} className="font-mono text-xs text-primary hover:underline" title={o.leadId}>{o.leadId.slice(0, 8)}…</Link>
        ) : (
          <span className="text-muted">{DASH}</span>
        ),
    },
    { id: 'publisher', header: 'Publisher', hideable: true, cell: (o) => name(names.pub, o.publisherId), csv: (o) => name(names.pub, o.publisherId) },
    { id: 'channel', header: 'Channel', hideable: true, cell: (o) => name(names.chn, o.channelId), csv: (o) => name(names.chn, o.channelId) },
    { id: 'buyer', header: 'Buyer', hideable: true, cell: (o) => name(names.buyer, o.buyerId), csv: (o) => name(names.buyer, o.buyerId) },
    { id: 'campaign', header: 'Campaign', hideable: true, cell: (o) => name(names.camp, o.campaignId), csv: (o) => name(names.camp, o.campaignId) },
    { id: 'result', header: 'Result', cell: (o) => <StatusPill status={o.result} />, csv: (o) => o.result },
    {
      id: 'secs', header: 'Seconds from sale', align: 'right', hideable: true, sortable: true, sortValue: (o) => o.secondsFromSale ?? -1,
      cell: (o) => <span className="num">{o.secondsFromSale === undefined ? DASH : int(o.secondsFromSale)}</span>, csv: (o) => o.secondsFromSale ?? '',
    },
    { id: 'ip', header: 'IP', hideable: true, cell: (o) => <span className="font-mono text-xs">{o.ip}</span>, csv: (o) => o.ip },
    {
      id: 'ua', header: 'User agent', hideable: true, csv: (o) => o.userAgent,
      cell: (o) => <span className="block max-w-[14rem] truncate text-xs" title={o.userAgent}>{o.userAgent}</span>,
    },
    { id: 'ref', header: 'Referrer', hideable: true, cell: (o) => <span className="text-xs">{o.referrer}</span>, csv: (o) => o.referrer },
    {
      id: 'url', header: 'Buyer URL', hideable: true, csv: (o) => o.buyerUrl,
      cell: (o) => <span className="block max-w-[16rem] truncate font-mono text-xs" title={o.buyerUrl}>{o.buyerUrl}</span>,
    },
  ]

  return (
    <PageShell description={DESCRIPTION}>
      <FiltersBar
        inline
        fields={fields}
        value={filters}
        extra={<DateRangePicker key={`${draftRange.from}_${draftRange.to}`} value={draftRange} onChange={setDraftRange} maxDays={MAX_DAYS} />}
        activeCount={countActive(filters)}
        onApply={(v) => { setFilters(v); setRange(draftRange) }}
        onClear={() => { setFilters({}); setRange(defaultRange()); setDraftRange(defaultRange()) }}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <MiniStat label="Opens" value={int(rows.length)} />
        {RESULTS.map((r) => <MiniStat key={r} label={r} value={int(countOf(r))} />)}
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-medium">Redirect % of sales in the range</h2>
        <p className="text-xs text-muted">{RATIO_NOTE}</p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <MiniStat label="Redirect sales" value={int(sales.sold)} />
          <MiniStat label="Redirect opened" value={int(sales.opened)} />
          <MiniStat label="Redirect %" value={sales.ratio} />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="num text-sm">{int(rows.length)} {rows.length === 1 ? 'open' : 'opens'}</span>
        <div className="flex items-center gap-2">
          <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
          <ExportCsvButton filename={`redirect-log-${range.from}-to-${range.to}`} rows={rows} columns={columns} />
        </div>
      </div>
      <DataTable
        key={JSON.stringify([filters, range])}
        columns={columns}
        rows={rows}
        rowKey={(o) => o.id}
        hiddenColumns={hidden}
        emptyText="No opens match these filters."
      />
    </PageShell>
  )
}
