import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  countActive, DataTable, DateRangePicker, ExportCsvButton, FiltersBar, MiniStat, PageShell, Skeleton, type FilterValues,
} from '../../components'
import { useFixtures } from '../../hooks/useFixtures'
import { useFakeLoad } from '../../hooks/useFakeLoad'
import { int } from '../../lib/format'
import { rangeForPreset, type DateRange } from '../../lib/time'
import type { ReportConfig } from './configs'

export type { ReportConfig } from './configs'

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const EMPTY_TEXT = 'No data for this period. Try a longer range.'

/** `?from=YYYY-MM-DD&to=YYYY-MM-DD` (Dashboard links) opens as a Custom range; anything else is Today. */
function rangeFromQuery(from: string | null, to: string | null): DateRange {
  if (from && to && DAY_RE.test(from) && DAY_RE.test(to) && from <= to) return { preset: 'Custom', from, to }
  return rangeForPreset('Today')
}

/** Keyed on the config so moving between report routes never carries range or filters across. */
export function ReportPage({ cfg }: { cfg: ReportConfig }) {
  return <ReportView key={cfg.csvName} cfg={cfg} />
}

function ReportView({ cfg }: { cfg: ReportConfig }) {
  const fx = useFixtures()
  const [params, setParams] = useSearchParams()
  const [range, setRange] = useState(() => rangeFromQuery(params.get('from'), params.get('to')))
  const [filters, setFilters] = useState<FilterValues>({})
  const loading = useFakeLoad(300)

  const columns = useMemo(() => cfg.columns(fx), [cfg, fx])
  const fields = useMemo(() => cfg.filters(fx), [cfg, fx])
  const rows = useMemo(() => cfg.select(fx, { range, filters }), [cfg, fx, range, filters])
  const summary = cfg.summary(rows)
  const filtered = countActive(filters) > 0

  const changeRange = (r: DateRange) => {
    setRange(r)
    const next = new URLSearchParams(params)
    if (r.preset === 'Custom') {
      next.set('from', r.from)
      next.set('to', r.to)
    } else {
      next.delete('from')
      next.delete('to')
    }
    setParams(next, { replace: true })
  }

  return (
    <PageShell description="Days are counted in India time (IST).">
      <div className="flex flex-wrap items-end gap-3">
        <DateRangePicker value={range} onChange={changeRange} />
        <FiltersBar fields={fields} value={filters} onApply={setFilters} onClear={() => setFilters({})} />
        <div className="ml-auto">
          <ExportCsvButton filename={cfg.csvName} rows={loading ? [] : rows} columns={columns} />
        </div>
      </div>
      {cfg.note && <p className="text-xs text-muted">{cfg.note}</p>}
      {loading ? (
        <Skeleton variant="cards" rows={summary.length} />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {summary.map((s) => <MiniStat key={s.label} label={s.label} value={s.value} />)}
        </div>
      )}
      <div className="num text-sm text-muted">{loading ? ' ' : `${int(rows.length)} ${rows.length === 1 ? 'row' : 'rows'}`}</div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={cfg.rowKey}
        loading={loading}
        defaultSort={cfg.defaultSort}
        emptyText={EMPTY_TEXT}
        filtered={filtered}
        filteredEmptyText="No rows match these filters."
      />
    </PageShell>
  )
}
