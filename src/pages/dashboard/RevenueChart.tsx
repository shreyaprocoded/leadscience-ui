import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '../../components'
import { useTheme } from '../../app/providers/ThemeProvider'
import type { SeriesPoint } from '../../lib/aggregate'
import { compact, int, money } from '../../lib/format'

/** Hex values mirror the tokens in index.css; SVG attributes cannot read CSS variables reliably. */
const PALETTE = {
  light: { bar: '#14532d', line: '#2b86d9', axis: '#6b6a63', grid: '#e6e4dd', surface: '#ffffff', fg: '#1c1c1a' },
  dark: { bar: '#1f7a45', line: '#4a9be8', axis: '#9d9c93', grid: '#2f2e2a', surface: '#1b1b19', fg: '#ecebe6' },
}

export function RevenueChart({ points, hasData }: { points: SeriesPoint[]; hasData: boolean }) {
  const c = PALETTE[useTheme().resolved]
  return (
    <Card title="Revenue and received over time">
      {hasData ? (
        <div className="h-72" role="img" aria-label="Bars show leads received, the line shows revenue in US dollars">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={c.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.grid }} minTickGap={12} />
              <YAxis yAxisId="received" allowDecimals={false} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
              <YAxis yAxisId="revenue" orientation="right" tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => `$${compact(v)}`} />
              <Tooltip
                cursor={{ fill: c.grid, opacity: 0.4 }}
                contentStyle={{ background: c.surface, border: `1px solid ${c.grid}`, borderRadius: 6, fontSize: 12, color: c.fg }}
                labelStyle={{ color: c.fg }}
                formatter={(v, name) => (name === 'Revenue' ? money(Number(v) * 100) : int(Number(v)))}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: c.axis }} />
              <Bar yAxisId="received" dataKey="received" name="Received" fill={c.bar} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
              <Line yAxisId="revenue" dataKey="revenue" name="Revenue" stroke={c.line} strokeWidth={2} dot={{ r: 3, fill: c.line }} type="monotone" isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm">No data for this period</p>
      )}
      <p className="mt-2 text-xs text-muted">Received and revenue each have their own scale.</p>
    </Card>
  )
}
