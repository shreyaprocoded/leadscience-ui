import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button, Card, ConfirmModal, DataTable, EmptyState, PageShell, StatusPill, type Column } from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { usePauses } from '../../app/providers/PausesProvider'
import { formatLocal, NOW_IST_ISO } from '../../lib/time'
import type { MassPause } from '../../types'
import { CreatePauseModal, IST_NOTE, useTargetNames } from './CreatePauseModal'

export function MassPausePage() {
  const toast = useToast()
  const targetName = useTargetNames()
  const [items, setItems] = usePauses()
  const [creating, setCreating] = useState(false)
  const [confirm, setConfirm] = useState<MassPause | null>(null)

  const current = items.filter((p) => p.state !== 'Ended')
  const ended = items.filter((p) => p.state === 'Ended')

  const finish = (p: MassPause) => {
    if (p.state === 'Active') {
      setItems((l) => l.map((x) => (x.id === p.id ? { ...x, state: 'Ended', endsAt: NOW_IST_ISO } : x)))
      toast({ title: 'Pause ended (demo)' })
    } else {
      setItems((l) => l.filter((x) => x.id !== p.id))
      toast({ title: 'Pause cancelled (demo)' })
    }
  }

  const base: Column<MassPause>[] = [
    { id: 'state', header: 'State', cell: (p) => <StatusPill status={p.state} /> },
    { id: 'scope', header: 'Scope', cell: (p) => p.scope },
    { id: 'targets', header: 'Targets', cell: (p) => p.targetIds.map((id) => targetName(p.scope, id)).join(', ') },
    { id: 'starts', header: 'Starts (local time)', cell: (p) => formatLocal(p.startsAt), sortable: true, sortValue: (p) => p.startsAt },
    { id: 'ends', header: 'Ends (local time)', cell: (p) => formatLocal(p.endsAt), sortable: true, sortValue: (p) => p.endsAt },
    { id: 'reason', header: 'Reason', cell: (p) => p.reason },
    { id: 'by', header: 'Created by', cell: (p) => p.createdBy },
  ]
  const withActions: Column<MassPause>[] = [
    ...base,
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (p) => (
        <Button size="sm" variant={p.state === 'Active' ? 'danger' : 'secondary'} onClick={() => setConfirm(p)}>
          {p.state === 'Active' ? 'End now' : 'Cancel'}
        </Button>
      ),
    },
  ]

  return (
    <PageShell description={IST_NOTE} actions={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Create pause</Button>}>
      {items.length === 0 ? (
        <Card padded={false}>
          <EmptyState
            title="No pauses."
            hint="Create a pause to stop traffic to buyers, campaigns or publishers for a set time."
            action={{ label: 'Create pause', onClick: () => setCreating(true) }}
          />
        </Card>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-base font-medium">Active and scheduled</h2>
            <DataTable columns={withActions} rows={current} rowKey={(p) => p.id} emptyText="No active or scheduled pauses." defaultSort={{ id: 'starts', dir: 'asc' }} />
          </section>
          <section className="space-y-2">
            <h2 className="text-base font-medium">Ended</h2>
            <DataTable columns={base} rows={ended} rowKey={(p) => p.id} emptyText="No ended pauses." defaultSort={{ id: 'ends', dir: 'desc' }} />
          </section>
        </>
      )}
      <CreatePauseModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(p) => {
          setItems((l) => [p, ...l])
          toast({ title: 'Pause created (demo)', body: `${p.state}: ${p.targetIds.length} ${p.scope.toLowerCase()}${p.targetIds.length === 1 ? '' : 's'}.` })
        }}
      />
      <ConfirmModal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.state === 'Active' ? 'End this pause now?' : 'Cancel this pause?'}
        body={confirm ? `${confirm.scope}: ${confirm.targetIds.map((id) => targetName(confirm.scope, id)).join(', ')}. Traffic resumes ${confirm.state === 'Active' ? 'right away' : 'as normal'}.` : ''}
        confirmLabel={confirm?.state === 'Active' ? 'End now' : 'Cancel pause'}
        tone="danger"
        onConfirm={() => confirm && finish(confirm)}
      />
    </PageShell>
  )
}
