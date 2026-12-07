import { DataTable, type Column } from '../../components'
import { formatIST } from '../../lib/time'
import type { AccessChange, AccessUser } from '../../types'

export function AccessHistoryTab({ changes, users }: { changes: AccessChange[]; users: AccessUser[] }) {
  const name = (id: string) => users.find((u) => u.id === id)?.name ?? id
  const columns: Column<AccessChange>[] = [
    { id: 'at', header: 'When (IST)', sortable: true, sortValue: (c) => c.at, cell: (c) => <span className="num whitespace-nowrap">{formatIST(c.at)}</span> },
    { id: 'actor', header: 'Actor', cell: (c) => name(c.actorId) },
    {
      id: 'change', header: 'Change',
      cell: (c) => (
        <div>
          <div>{c.change}</div>
          {c.targetUserId !== c.actorId && <div className="text-xs text-muted">{name(c.targetUserId)}</div>}
        </div>
      ),
    },
    { id: 'before', header: 'Before', cell: (c) => c.before },
    { id: 'after', header: 'After', cell: (c) => c.after },
  ]
  return <DataTable columns={columns} rows={changes} rowKey={(c) => c.id} emptyText="No access changes yet." defaultSort={{ id: 'at', dir: 'desc' }} />
}
