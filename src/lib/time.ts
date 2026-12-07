import type { IsoUtc } from '../types'

// Fixed demo anchor: 7 Dec 2026, 16:40 India time. Fixture output never depends on the real clock.
export const NOW_IST_ISO = '2026-12-07T11:10:00.000Z' as IsoUtc
export const NOW_MS = Date.parse(NOW_IST_ISO)
const IST_OFFSET_MS = 330 * 60_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const p2 = (n: number) => String(n).padStart(2, '0')

export const toIso = (ms: number): IsoUtc => new Date(ms).toISOString() as IsoUtc

/** The only date-time formatter in the app. Output: `07 Dec 2026 16:42:57` (IST). */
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
