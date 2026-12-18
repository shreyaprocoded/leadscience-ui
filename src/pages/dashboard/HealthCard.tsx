import { Card } from '../../components'
import type { Health } from '../../lib/aggregate'
import { int, pct } from '../../lib/format'
import { cn } from '../../lib/classnames'
import { NOW_MS, formatISTTime } from '../../lib/time'

export function HealthCard({ health }: { health: Health }) {
  const healthy = health.status === 'Healthy'
  return (
    <Card
      title="Last hour health"
      actions={
        health.received > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs">
            <span aria-hidden className={cn('h-2 w-2 rounded-full', healthy ? 'bg-success-fg' : 'bg-warn-fg')} />
            {health.status}
          </span>
        )
      }
    >
      {health.received === 0 ? (
        <p className="text-sm">No leads in the last hour.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <Item label="Leads received" value={int(health.received)} />
          <Item label="Accept rate" value={pct(health.acceptRate)} />
          <Item label="Avg response" value={`${int(health.avgResponseMs)} ms`} />
          <Item label="Post errors" value={int(health.postErrors)} />
        </dl>
      )}
      <p className="mt-3 text-xs text-muted">Last 60 minutes up to {formatISTTime(NOW_MS).slice(0, 5)} IST.</p>
    </Card>
  )
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="num text-base font-medium">{value}</dd>
    </div>
  )
}
