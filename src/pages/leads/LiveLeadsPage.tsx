import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Pause, Play } from 'lucide-react'
import { Button, DataTable, PageShell, StatusPill, type Column } from '../../components'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { buildLookups } from '../../lib/aggregate'
import { DASH, money } from '../../lib/format'
import { formatIST } from '../../lib/time'
import { cn } from '../../lib/classnames'
import type { Lead } from '../../types'

const PERIOD = 30
/** Stable seed so useLocalList resets the added rows only when the demo mode flips. */
const NONE: Lead[] = []

export function LiveLeadsPage() {
  const f = useFixtures()
  const navigate = useNavigate()
  const lk = useMemo(() => buildLookups(f), [f])
  const [added, setAdded] = useLocalList<Lead>(NONE)
  const [left, setLeft] = useState(PERIOD - 1)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setLeft((s) => (s <= 0 ? PERIOD - 1 : s - 1)), 1000)
    return () => clearInterval(t)
  }, [paused])

  useEffect(() => {
    if (left !== 0) return
    setAdded((prev) => {
      const next = f.liveReserve[prev.length]
      return next ? [next, ...prev] : prev
    })
  }, [left, f.liveReserve, setAdded])

  const rows = useMemo(() => [...added, ...f.leads], [added, f.leads])

  const columns: Column<Lead>[] = [
    { id: 'id', header: 'Lead ID', cell: (l) => <Link to={`/leads/${l.id}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-primary hover:underline">{l.id}</Link> },
    { id: 'received', header: 'Received (IST)', cell: (l) => formatIST(l.receivedAt) },
    { id: 'vertical', header: 'Vertical', cell: (l) => l.vertical },
    { id: 'publisher', header: 'Publisher', cell: (l) => lk.publishers.get(l.publisherId)?.name ?? l.publisherId },
    { id: 'status', header: 'Status', cell: (l) => <StatusPill status={l.status} /> },
    { id: 'price', header: 'Price', align: 'right', cell: (l) => (l.price === undefined ? DASH : money(l.price)) },
  ]

  return (
    <PageShell
      actions={
        <Button icon={paused ? Play : Pause} onClick={() => setPaused((p) => !p)}>
          {paused ? 'Resume' : 'Pause'}
        </Button>
      }
    >
      <div className="flex items-center gap-2 text-sm">
        <span aria-hidden className={cn('h-2 w-2 rounded-full', paused ? 'bg-muted' : 'animate-pulse bg-success-fg')} />
        <span>Refreshes every 30s</span>
        <span className="num text-muted">{paused ? '· Paused' : `· Next refresh in ${left}s`}</span>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(l) => l.id}
        onRowClick={(l) => navigate(`/leads/${l.id}`)}
        emptyText="No leads yet."
        emptyHint="New leads appear here within 30 seconds."
      />
    </PageShell>
  )
}
