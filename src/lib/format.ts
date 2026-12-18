export const safeDiv = (a: number, b: number): number => (b === 0 || !Number.isFinite(a / b) ? 0 : a / b)

const group = (s: string): string => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

/** Integer with thousands separators. */
export const int = (n: number): string => (n < 0 ? '-' : '') + group(String(Math.abs(Math.round(n))))

/** Cents to `$1,234.50`. */
export function money(cents: number): string {
  const abs = Math.abs(Math.round(cents))
  const whole = Math.floor(abs / 100)
  const frac = String(abs % 100).padStart(2, '0')
  return `${cents < 0 ? '-' : ''}$${group(String(whole))}.${frac}`
}
/** Ratio 0..1 to `12.3%`. */
export const pct = (ratio: number, digits = 1): string => `${(ratio * 100).toFixed(digits)}%`
export const pctPoints = (p: number): string => `${p.toFixed(0)}%`
export function compact(n: number): string {
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(1)}M`
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(1)}k`
  return String(Math.round(n))
}
export const DASH = '-'
/** Production's Leads table shows an em dash (U+2014) for missing Campaign / Sold to / Price. */
export const EM_DASH = '\u2014'
