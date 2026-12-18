import { useState } from 'react'
import { Calendar, ChevronDown } from 'lucide-react'
import { addDays, daysBetween, rangeForPresetIn, rangeLabel, zoneToday, type DateRange, type RangePreset, type Zone } from '../lib/time'
import { Button } from './ui/Button'
import { Input } from './ui/Form'
import { usePopover } from './usePopover'

/** Presets + custom range. Days are calendar days in `zone` (IST by default; Leads and Redirect log pass ET). */
export function DateRangePicker({ value, onChange, presets = ['Today', 'Last 7 Days', 'Last 30 Days', 'Custom'], maxDays, label = 'Date range', allowOpen, zone = 'IST' }: {
  zone?: Zone
  value: DateRange
  onChange: (r: DateRange) => void
  presets?: RangePreset[]
  maxDays?: number
  label?: string
  /** Either date may be left empty, meaning no limit on that side. */
  allowOpen?: boolean
}) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const [from, setFrom] = useState(value.from)
  const [to, setTo] = useState(value.to)
  const [custom, setCustom] = useState(value.preset === 'Custom')
  const n = from && to ? daysBetween(from, to) : 0
  const error = !allowOpen && (!from || !to) ? 'Pick both dates.' : from && to && n < 1 ? 'End date is before start date.' : maxDays && n > maxDays ? `At most ${maxDays} days.` : ''

  return (
    <div ref={ref} className="relative">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium">{label}</span>
        <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)} className="ctl inline-flex items-center gap-2 text-left">
          <Calendar className="h-3.5 w-3.5 text-muted" aria-hidden />
          <span className="whitespace-nowrap">{rangeLabel(value)}</span>
          <ChevronDown className="ml-auto h-3.5 w-3.5 text-muted" aria-hidden />
        </button>
      </div>
      {open && (
        <div role="dialog" aria-label="Choose date range" className="pop absolute left-0 z-30 mt-1 w-64 rounded-card border border-border bg-surface p-2 shadow-menu">
          {presets.filter((p) => p !== 'Custom').map((p) => (
            <button
              key={p}
              type="button"
              className="block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-surface-2 aria-[current=true]:font-medium"
              aria-current={value.preset === p}
              onClick={() => { setCustom(false); onChange(rangeForPresetIn(zone, p)); setOpen(false) }}
            >
              {p}
            </button>
          ))}
          {presets.includes('Custom') && (
            <>
              <button type="button" className="block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-surface-2" aria-current={value.preset === 'Custom'} onClick={() => setCustom(true)}>Custom</button>
              {custom && (
                <div className="space-y-2 border-t border-border p-2">
                  <Input type="date" label="From" value={from} max={zoneToday(zone)} onChange={(e) => setFrom(e.target.value)} />
                  <Input type="date" label="To" value={to} max={addDays(zoneToday(zone), 0)} onChange={(e) => setTo(e.target.value)} error={error} />
                  <Button variant="primary" size="sm" disabled={!!error} onClick={() => { onChange({ preset: 'Custom', from, to }); setOpen(false) }}>Apply</Button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
