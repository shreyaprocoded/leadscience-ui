import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, MoreHorizontal } from 'lucide-react'
import { cn } from '../lib/classnames'
import { Button } from './ui/Button'
import { Checkbox } from './ui/Form'
import { InfoTip, Pagination, Skeleton } from './ui/misc'
import { EmptyState } from './EmptyState'
import { usePopover } from './usePopover'

export interface Column<T> {
  id: string
  header: string
  cell: (row: T) => ReactNode
  align?: 'left' | 'right'
  sortable?: boolean
  hideable?: boolean
  helper?: string
  /** Value used for sorting. Defaults to `csv`. */
  sortValue?: (row: T) => string | number
  /** Plain-text value for CSV export. Columns without it are skipped. */
  csv?: (row: T) => string | number | null | undefined
}

export interface SortState { id: string; dir: 'asc' | 'desc' }

export interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  hiddenColumns?: Set<string>
  onRowClick?: (row: T) => void
  pageSize?: number
  /** Nothing exists at all. */
  emptyText: string
  emptyHint?: string
  emptyAction?: { label: string; onClick: () => void }
  /** Filters hide everything. Used when `filtered` is true. */
  filteredEmptyText?: string
  filtered?: boolean
  loading?: boolean
  defaultSort?: SortState
  selectable?: boolean
  selected?: Set<string>
  onSelectedChange?: (s: Set<string>) => void
  className?: string
}

function cmp(a: string | number, b: string | number) {
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
}

export function DataTable<T>({
  columns, rows, rowKey, hiddenColumns, onRowClick, pageSize = 25, emptyText, emptyHint, emptyAction, filteredEmptyText, filtered, loading,
  defaultSort, selectable, selected, onSelectedChange, className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | undefined>(defaultSort)
  const [page, setPage] = useState(1)
  const cols = columns.filter((c) => !hiddenColumns?.has(c.id))

  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.id === sort.id)
    const val = col?.sortValue ?? (col?.csv ? (r: T) => col.csv!(r) ?? '' : undefined)
    if (!val) return rows
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => dir * cmp(val(a), val(b)))
  }, [rows, sort, columns])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  useEffect(() => { if (page > pageCount) setPage(pageCount) }, [page, pageCount])
  const visible = sorted.length > pageSize ? sorted.slice((page - 1) * pageSize, page * pageSize) : sorted

  const toggleSort = (id: string) =>
    setSort((s) => (s?.id === id ? (s.dir === 'desc' ? { id, dir: 'asc' } : undefined) : { id, dir: 'desc' }))

  const allKeys = visible.map(rowKey)
  const allSelected = selectable && allKeys.length > 0 && allKeys.every((k) => selected?.has(k))

  return (
    <div className={cn('overflow-hidden rounded-card border border-border bg-surface', className)}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="h-10 border-b border-border text-left text-xs font-medium text-muted">
              {selectable && (
                <th className="w-10 px-4">
                  <Checkbox
                    label="Select all rows"
                    checked={!!allSelected}
                    onChange={(v) => {
                      const next = new Set(selected)
                      allKeys.forEach((k) => (v ? next.add(k) : next.delete(k)))
                      onSelectedChange?.(next)
                    }}
                  />
                </th>
              )}
              {cols.map((c) => (
                <th key={c.id} scope="col" aria-sort={sort?.id === c.id ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={cn('whitespace-nowrap px-4 font-medium', c.align === 'right' && 'text-right')}>
                  <span className={cn('inline-flex items-center gap-1', c.align === 'right' && 'flex-row-reverse')}>
                    {c.sortable ? (
                      <button type="button" onClick={() => toggleSort(c.id)} className={cn('inline-flex items-center gap-1 hover:text-fg', sort?.id === c.id && 'text-fg')}>
                        {c.header}
                        {sort?.id === c.id && (sort.dir === 'desc' ? <ArrowDown className="h-3 w-3" aria-hidden /> : <ArrowUp className="h-3 w-3" aria-hidden />)}
                      </button>
                    ) : (
                      c.header
                    )}
                    {c.helper && <InfoTip text={c.helper} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          {!loading && visible.length > 0 && (
            <tbody>
              {visible.map((row) => {
                const key = rowKey(row)
                return (
                  <tr
                    key={key}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={onRowClick ? (e) => e.key === 'Enter' && e.target === e.currentTarget && onRowClick(row) : undefined}
                    className={cn('h-12 border-b border-border last:border-0', onRowClick && 'cursor-pointer hover:bg-surface-2/60')}
                  >
                    {selectable && (
                      <td className="px-4" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          label={`Select row ${key}`}
                          checked={!!selected?.has(key)}
                          onChange={(v) => {
                            const next = new Set(selected)
                            if (v) next.add(key)
                            else next.delete(key)
                            onSelectedChange?.(next)
                          }}
                        />
                      </td>
                    )}
                    {cols.map((c) => (
                      <td key={c.id} className={cn('px-4 align-middle num', c.align === 'right' && 'text-right')}>{c.cell(row)}</td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          )}
        </table>
      </div>
      {loading && <Skeleton rows={10} />}
      {!loading && visible.length === 0 && (
        <EmptyState
          title={filtered && filteredEmptyText ? filteredEmptyText : emptyText}
          hint={filtered ? undefined : emptyHint}
          action={filtered ? undefined : emptyAction}
        />
      )}
      {!loading && sorted.length > pageSize && <Pagination page={page} pageCount={pageCount} total={sorted.length} pageSize={pageSize} onChange={setPage} />}
    </div>
  )
}

/** Small "..." actions menu for a table row. */
export function RowMenu({ items, label = 'Row actions' }: { items: { label: string; onClick: () => void; tone?: 'danger' }[]; label?: string }) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  return (
    <div ref={ref} className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
      <Button size="sm" variant="ghost" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open && (
        <div role="menu" className="pop absolute right-0 z-30 mt-1 w-40 rounded-card border border-border bg-surface py-1 shadow-menu">
          {items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              className={cn('block w-full px-3 py-1.5 text-left text-sm hover:bg-surface-2', it.tone === 'danger' && 'text-danger-fg')}
              onClick={() => { setOpen(false); it.onClick() }}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
