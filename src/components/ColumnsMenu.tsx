import { Columns3 } from 'lucide-react'
import { Button } from './ui/Button'
import { Checkbox } from './ui/Form'
import type { Column } from './DataTable'
import { usePopover } from './usePopover'

/** Label is always "Columns" or "Columns (n hidden)". Render only when some columns are `hideable`. */
export function ColumnsMenu<T>({ columns, hidden, onChange }: { columns: Column<T>[]; hidden: Set<string>; onChange: (next: Set<string>) => void }) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const hideable = columns.filter((c) => c.hideable)
  if (hideable.length === 0) return null
  const n = hideable.filter((c) => hidden.has(c.id)).length
  return (
    <div ref={ref} className="relative">
      <Button icon={Columns3} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {n > 0 ? `Columns (${n} hidden)` : 'Columns'}
      </Button>
      {open && (
        <div role="menu" className="pop absolute right-0 z-30 mt-1 w-56 rounded-card border border-border bg-surface p-2 shadow-menu">
          {hideable.map((c) => (
            <div key={c.id} className="px-2 py-1">
              <Checkbox
                label={c.header}
                checked={!hidden.has(c.id)}
                onChange={(show) => {
                  const next = new Set(hidden)
                  if (show) next.delete(c.id)
                  else next.add(c.id)
                  onChange(next)
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
