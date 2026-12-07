import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ListFilter } from 'lucide-react'
import { Button } from './ui/Button'
import { Input, Select, Toggle, type Option } from './ui/Form'
import { usePopover } from './usePopover'

export type FilterValues = Record<string, string>
export interface FilterField {
  id: string
  label: string
  type: 'text' | 'select' | 'toggle'
  options?: Option[]
  placeholder?: string
  /** select: label of the empty option, default "All". */
  allLabel?: string
}

/** Number of active (non-empty) filters. Toggle fields count when 'true'. */
export const countActive = (v: FilterValues) => Object.values(v).filter((x) => x !== '' && x !== undefined).length

interface Props {
  fields: FilterField[]
  value: FilterValues
  onApply: (v: FilterValues) => void
  onClear: () => void
  /** Always-visible panel (Security log, Redirect Log) instead of a popover button. */
  inline?: boolean
  /** Extra controls rendered first inside the panel (e.g. a DateRangePicker). */
  extra?: ReactNode
  /** Override the computed active count (e.g. when extra holds applied filters). */
  activeCount?: number
  /** Literal button label for pages that must match production (e.g. `Filters · 2 hidden`). */
  buttonLabel?: string
}

function Fields({ fields, draft, setDraft }: { fields: FilterField[]; draft: FilterValues; setDraft: (v: FilterValues) => void }) {
  return (
    <>
      {fields.map((f) =>
        f.type === 'select' ? (
          <Select key={f.id} label={f.label} value={draft[f.id] ?? ''} placeholder={f.allLabel ?? 'All'} options={f.options ?? []} onChange={(v) => setDraft({ ...draft, [f.id]: v })} />
        ) : f.type === 'toggle' ? (
          <div key={f.id} className="flex items-end pb-1.5">
            <Toggle label={f.label} checked={draft[f.id] === 'true'} onChange={(v) => setDraft({ ...draft, [f.id]: v ? 'true' : '' })} />
          </div>
        ) : (
          <Input key={f.id} label={f.label} placeholder={f.placeholder} value={draft[f.id] ?? ''} onChange={(e) => setDraft({ ...draft, [f.id]: e.target.value })} />
        ),
      )}
    </>
  )
}

/** One implementation for every page: "Filters" button + count badge (badge only when > 0). */
export function FiltersBar({ fields, value, onApply, onClear, inline, extra, activeCount, buttonLabel }: Props) {
  const [draft, setDraft] = useState<FilterValues>(value)
  useEffect(() => setDraft(value), [value])
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const count = activeCount ?? countActive(value)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onApply(draft)
    setOpen(false)
  }
  const clear = () => {
    setDraft({})
    onClear()
    setOpen(false)
  }
  const form = (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      {extra}
      <Fields fields={fields} draft={draft} setDraft={setDraft} />
      <div className="flex items-center gap-2 pb-0.5">
        <Button type="submit" variant="primary">Search</Button>
        <Button type="button" variant="ghost" onClick={clear}>Clear</Button>
      </div>
    </form>
  )

  if (inline) return <div className="rounded-card border border-border bg-surface p-4">{form}</div>

  return (
    <div ref={ref} className="relative">
      <Button icon={ListFilter} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        {buttonLabel ?? 'Filters'}
        {!buttonLabel && count > 0 && <span className="num ml-0.5 rounded-full bg-primary px-1.5 text-2xs text-primary-fg" aria-label={`${count} active`}>{count}</span>}
      </Button>
      {open && <div role="dialog" aria-label="Filters" className="pop absolute left-0 z-30 mt-1 w-[min(640px,90vw)] rounded-card border border-border bg-surface p-4 shadow-menu">{form}</div>}
    </div>
  )
}
