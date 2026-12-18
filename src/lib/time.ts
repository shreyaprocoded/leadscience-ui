import type { IsoUtc } from '../types'

// Fixed demo anchor: 7 Dec 2026, 16:40 India time. Fixture output never depends on the real clock.
export const NOW_IST_ISO = '2026-12-07T11:10:00.000Z' as IsoUtc
export const NOW_MS = Date.parse(NOW_IST_ISO)
const IST_OFFSET_MS = 330 * 60_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const p2 = (n: number) => String(n).padStart(2, '0')

export const toIso = (ms: number): IsoUtc => new Date(ms).toISOString() as IsoUtc

/** IST formatter (most pages). Leads and Redirect log use `formatET`, Mass pause `formatLocal`, as production does. Output: `07 Dec 2026 16:42:57` (IST). */
export function formatIST(iso: string): string {
  const d = new Date(Date.parse(iso) + IST_OFFSET_MS)
  return `${p2(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`
}
export function formatISTTime(ms: number): string {
  const d = new Date(ms + IST_OFFSET_MS)
  return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`
}
/** `7 Dec` for a `YYYY-MM-DD` IST day. */
export function formatDay(day: string): string {
  const [, m, d] = day.split('-')
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`
}
/** IST calendar day (`YYYY-MM-DD`) of an instant. */
export function istDay(ms: number): string {
  const d = new Date(ms + IST_OFFSET_MS)
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`
}
export function istHour(ms: number): number {
  return new Date(ms + IST_OFFSET_MS).getUTCHours()
}
/** Start of an IST day as UTC ms. */
export function istDayStartMs(day: string): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1, d) - IST_OFFSET_MS
}
export function istDayEndMs(day: string): number {
  return istDayStartMs(day) + 86_400_000 - 1
}
export function addDays(day: string, n: number): string {
  return istDay(istDayStartMs(day) + n * 86_400_000 + 3_600_000)
}
export function daysBetween(from: string, to: string): number {
  return Math.round((istDayStartMs(to) - istDayStartMs(from)) / 86_400_000) + 1
}

export const TODAY = istDay(NOW_MS)

export type RangePreset = 'Today' | 'Last 7 Days' | 'Last 30 Days' | 'Custom'
export interface DateRange {
  preset: RangePreset
  from: string
  to: string
}
export function rangeForPreset(preset: RangePreset, custom?: { from: string; to: string }): DateRange {
  if (preset === 'Custom') return { preset, from: custom?.from ?? addDays(TODAY, -6), to: custom?.to ?? TODAY }
  const n = preset === 'Today' ? 1 : preset === 'Last 7 Days' ? 7 : 30
  return { preset, from: addDays(TODAY, -(n - 1)), to: TODAY }
}
export function rangeLabel(r: DateRange): string {
  if (!r.from && !r.to) return 'No limit'
  if (!r.from || !r.to) return r.from ? `From ${formatDay(r.from)}` : `Up to ${formatDay(r.to)}`
  if (r.from === r.to) return r.preset === 'Today' ? `Today · ${formatDay(r.from)}` : formatDay(r.from)
  return `${r.preset} · ${formatDay(r.from)} – ${formatDay(r.to)}`
}
export function inRange(ms: number, r: { from: string; to: string }): boolean {
  // An empty date means "no limit" on that side.
  return (!r.from || ms >= istDayStartMs(r.from)) && (!r.to || ms <= istDayEndMs(r.to))
}
/** Equal-length range immediately before `r`. */
export function previousRange(r: { from: string; to: string }): { from: string; to: string } {
  const n = daysBetween(r.from, r.to)
  return { from: addDays(r.from, -n), to: addDays(r.from, -1) }
}

// ---- Other zones, as production mixes them (Leads and Redirect log in ET, Mass pause in the browser's zone). ----
export type Zone = 'IST' | 'ET'
const ET_TZ = 'America/New_York'

function partsIn(ms: number, timeZone?: string) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  })
  const o: Record<string, number> = {}
  for (const p of f.formatToParts(new Date(ms))) if (p.type !== 'literal') o[p.type] = Number(p.value)
  return o as { year: number; month: number; day: number; hour: number; minute: number; second: number }
}
const fmtParts = (o: ReturnType<typeof partsIn>) =>
  `${p2(o.day)} ${MONTHS[o.month - 1]} ${o.year} ${p2(o.hour)}:${p2(o.minute)}:${p2(o.second)}`

/** `07 Dec 2026 06:12:57` in US Eastern. */
export const formatET = (iso: string): string => fmtParts(partsIn(Date.parse(iso), ET_TZ))
export function formatETTime(ms: number): string {
  const o = partsIn(ms, ET_TZ)
  return `${p2(o.hour)}:${p2(o.minute)}:${p2(o.second)}`
}
/** The browser's own zone, on purpose (Mass pause says "your local time"). */
export const formatLocal = (iso: string): string => fmtParts(partsIn(Date.parse(iso)))

/** Offset of `zone` from UTC at instant `ms`, in ms. */
function offsetMs(zone: Zone, ms: number): number {
  if (zone === 'IST') return IST_OFFSET_MS
  const o = partsIn(ms, ET_TZ)
  return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second) - Math.floor(ms / 1000) * 1000
}
export function zoneDay(ms: number, zone: Zone): string {
  const d = new Date(ms + offsetMs(zone, ms))
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`
}
export function zoneDayStartMs(day: string, zone: Zone): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  const guess = Date.UTC(y, m - 1, d)
  return guess - offsetMs(zone, guess - offsetMs(zone, guess))
}
export const zoneToday = (zone: Zone): string => zoneDay(NOW_MS, zone)
export function rangeForPresetIn(zone: Zone, preset: RangePreset): DateRange {
  if (zone === 'IST') return rangeForPreset(preset)
  const today = zoneToday(zone)
  const n = preset === 'Today' || preset === 'Custom' ? 1 : preset === 'Last 7 Days' ? 7 : 30
  return { preset, from: addDays(today, -(n - 1)), to: today }
}
export function inRangeIn(ms: number, r: { from: string; to: string }, zone: Zone): boolean {
  if (zone === 'IST') return inRange(ms, r)
  return (!r.from || ms >= zoneDayStartMs(r.from, zone)) && (!r.to || ms < zoneDayStartMs(addDays(r.to, 1), zone))
}

/** `YYYY-MM-DDTHH:mm` in the browser's zone (for `datetime-local`). */
export function toLocalInputValue(ms: number): string {
  const o = partsIn(ms)
  return `${o.year}-${p2(o.month)}-${p2(o.day)}T${p2(o.hour)}:${p2(o.minute)}`
}
/** Parse a `datetime-local` value as browser-local wall time. */
export function parseLocalInput(v: string): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return undefined
  const ms = new Date(v).getTime()
  return Number.isNaN(ms) ? undefined : ms
}
