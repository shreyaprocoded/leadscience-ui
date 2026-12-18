import { useMemo, useState } from 'react'
import {
  ColumnsMenu, DataTable, DateRangePicker, FiltersBar, PageShell, StatusPill, countActive, type Column, type FilterField, type FilterValues,
} from '../../components'
import { useFakeLoad } from '../../hooks/useFakeLoad'
import { useColumnVisibility } from '../../hooks/useColumnVisibility'
import { useFixtures } from '../../hooks/useFixtures'
import { int } from '../../lib/format'
import { formatIST, inRange, rangeForPreset, type DateRange } from '../../lib/time'
import { SECURITY_ACTIONS, SECURITY_ACTION_CODES } from '../../mocks/misc'
import type { SecurityEvent } from '../../types'

const DESCRIPTION =
  'Every sensitive staff action and refusal, newest first: who did what, when, from which IP. Events are append only and hold no emails. Whole days in IST, both dates included; leave a date empty for no limit.'

const FIELDS: FilterField[] = [
  { id: 'actor', label: 'Actor user ID', type: 'text' },
  { id: 'actorType', label: 'Actor type', type: 'select', options: ['user', 'system', 'api'] },
  { id: 'result', label: 'Result', type: 'select', options: ['ok', 'denied'] },
  { id: 'action', label: 'Action', type: 'select', options: SECURITY_ACTION_CODES.map((c) => ({ value: c, label: `${SECURITY_ACTIONS[c].label} (${c})` })) },
  { id: 'module', label: 'Module', type: 'text', placeholder: 'for example mod-leads' },
  { id: 'entityType', label: 'Entity type', type: 'text' },
  { id: 'entityId', label: 'Entity ID', type: 'text' },
  { id: 'ip', label: 'IP address', type: 'text' },
  { id: 'q', label: 'Search', type: 'text', placeholder: 'any field' },
]

const defaultRange = () => rangeForPreset('Last 7 Days')
const has = (hay: string | undefined, needle: string) => (hay ?? '').toLowerCase().includes(needle.trim().toLowerCase())

function matches(e: SecurityEvent, f: FilterValues, range: DateRange): boolean {
  if (!inRange(Date.parse(e.at), range)) return false
  if (f.actor && !has(e.actorId, f.actor)) return false
  if (f.actorType && e.actorType !== f.actorType) return false
  if (f.result && e.result !== f.result) return false
  if (f.action && e.actionCode !== f.action) return false
  if (f.module && !has(e.module, f.module)) return false
  if (f.entityType && !has(e.entityType, f.entityType)) return false
  if (f.entityId && !has(e.entityId, f.entityId)) return false
  if (f.ip && !has(e.ip, f.ip)) return false
  if (f.q) {
    const all = [e.actorId, e.actorType, e.roleId, e.actionLabel, e.actionCode, e.module, e.entityType, e.entityId, e.ip, e.details].join(' ')
    if (!has(all, f.q)) return false
  }
  return true
}

const columns: Column<SecurityEvent>[] = [
  { id: 'at', header: 'When (IST)', cell: (e) => <span className="num whitespace-nowrap">{formatIST(e.at)}</span>, csv: (e) => formatIST(e.at) },
  {
    id: 'actor', header: 'Actor', hideable: true, csv: (e) => e.actorId,
    cell: (e) => (
      <div className="leading-tight">
        <div className="font-mono text-xs">{e.actorId}</div>
        <div className="text-xs text-muted">{e.actorType} · {e.roleId}</div>
      </div>
    ),
  },
  {
    id: 'action', header: 'Action', csv: (e) => e.actionCode,
    cell: (e) => (
      <div className="leading-tight">
        <div>{e.actionLabel}</div>
        <div className="font-mono text-xs text-muted">{e.actionCode}</div>
      </div>
    ),
  },
  { id: 'module', header: 'Module', hideable: true, cell: (e) => <span className="font-mono text-xs">{e.module}</span>, csv: (e) => e.module },
  {
    id: 'entity', header: 'Entity', hideable: true, csv: (e) => e.entityId ?? e.entityType,
    cell: (e) => (
      <div className="leading-tight">
        <div>{e.entityType}</div>
        {e.entityId && <div className="max-w-[16rem] truncate font-mono text-xs text-muted" title={e.entityId}>{e.entityId}</div>}
      </div>
    ),
  },
  { id: 'result', header: 'Result', cell: (e) => <StatusPill status={e.result} />, csv: (e) => e.result },
  { id: 'ip', header: 'IP', hideable: true, cell: (e) => <span className="font-mono text-xs">{e.ip}</span>, csv: (e) => e.ip },
  {
    id: 'details', header: 'Details', hideable: true, csv: (e) => e.details ?? '',
    cell: (e) => (e.details ? <span className="font-mono text-xs">{e.details}</span> : <span className="text-muted">-</span>),
  },
]

export function SecurityLogPage() {
  const fixtures = useFixtures()
  // Production is slow here (observed 12+ s); 3 s stand-in. Tests opt in with fake timers via window flag.
  const loading = useFakeLoad(3000, { runInTest: (globalThis as { __LS_SLOW_LOG__?: boolean }).__LS_SLOW_LOG__ === true })
  const [hidden, setHidden] = useColumnVisibility()
  const [filters, setFilters] = useState<FilterValues>({})
  const [range, setRange] = useState<DateRange>(defaultRange)
  const [draftRange, setDraftRange] = useState<DateRange>(defaultRange)

  // Fixture events are already newest first.
  const rows = useMemo(() => fixtures.securityEvents.filter((e) => matches(e, filters, range)), [fixtures.securityEvents, filters, range])
  const nothing = fixtures.securityEvents.length === 0

  return (
    <PageShell description={DESCRIPTION}>
      <FiltersBar
        inline
        fields={FIELDS}
        value={filters}
        extra={<DateRangePicker allowOpen key={`${draftRange.from}_${draftRange.to}`} value={draftRange} onChange={setDraftRange} />}
        activeCount={countActive(filters)}
        onApply={(v) => { setFilters(v); setRange(draftRange) }}
        onClear={() => { setFilters({}); setRange(defaultRange()); setDraftRange(defaultRange()) }}
      />
      {loading ? (
        <p className="text-sm">Loading security log…</p>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="num text-sm">{`${int(rows.length)} ${rows.length === 1 ? 'event' : 'events'}`}</span>
            <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
          </div>
          <DataTable
            key={JSON.stringify([filters, range])}
            columns={columns}
            rows={rows}
            rowKey={(e) => e.id}
            hiddenColumns={hidden}
            pageSize={50}
            emptyText={nothing ? 'No security events yet.' : 'No events match these filters.'}
          />
        </>
      )}
    </PageShell>
  )
}
