import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { Button, DataTable, EmptyState, FormModal, RowMenu, Select, StatusPill, type Column, type FormValues } from '../../components'
import { formatIST } from '../../lib/time'
import type { AccessUser, Role, RoleId, UserId } from '../../types'

export interface NewUser { name: string; email: string; roleId: RoleId }

export function UsersTab({ users, roles, meId, onAdd, onRoleChange, onStatusChange }: {
  users: AccessUser[]
  roles: Role[]
  meId: UserId
  onAdd: (u: NewUser) => void
  onRoleChange: (user: AccessUser, roleId: RoleId) => void
  onStatusChange: (user: AccessUser, status: AccessUser['status']) => void
}) {
  const [adding, setAdding] = useState(false)
  const roleOptions = roles.map((r) => ({ value: r.id, label: r.name }))
  const onlyMe = users.length === 1 && users[0]?.id === meId

  const columns: Column<AccessUser>[] = [
    {
      id: 'name', header: 'Name', sortable: true, sortValue: (u) => u.name,
      cell: (u) => <span className="font-medium">{u.name}{u.id === meId && <span className="ml-1.5 text-xs font-normal text-muted">(you)</span>}</span>,
    },
    { id: 'email', header: 'Email', cell: (u) => u.email },
    {
      id: 'role', header: 'Role',
      cell: (u) => (
        <Select
          size="sm"
          className="w-40"
          aria-label={`Role for ${u.name}`}
          options={roleOptions}
          value={u.roleId}
          disabled={u.id === meId}
          onChange={(v) => onRoleChange(u, v as RoleId)}
        />
      ),
    },
    { id: 'status', header: 'Status', cell: (u) => <StatusPill status={u.status} /> },
    {
      id: 'seen', header: 'Last seen (IST)', sortable: true, sortValue: (u) => u.lastSeenAt,
      cell: (u) => (u.status === 'Invited' ? <span className="text-muted">-</span> : <span className="num whitespace-nowrap">{formatIST(u.lastSeenAt)}</span>),
    },
    {
      id: 'actions', header: '', align: 'right',
      cell: (u) =>
        u.id === meId ? null : (
          <RowMenu
            label={`Actions for ${u.name}`}
            items={[u.status === 'Disabled' ? { label: 'Enable', onClick: () => onStatusChange(u, 'Active') } : { label: 'Disable', tone: 'danger', onClick: () => onStatusChange(u, 'Disabled') }]}
          />
        ),
    },
  ]

  const submit = (v: FormValues) => onAdd({ name: String(v.name).trim(), email: String(v.email).trim().toLowerCase(), roleId: String(v.roleId) as RoleId })

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="num text-sm text-muted">{users.length} {users.length === 1 ? 'user' : 'users'}</span>
        <Button variant="primary" icon={UserPlus} onClick={() => setAdding(true)}>Add user</Button>
      </div>
      <DataTable columns={columns} rows={users} rowKey={(u) => u.id} emptyText="No users yet." />
      {onlyMe && (
        <div className="rounded-card border border-border bg-surface">
          <EmptyState title="Only you have access yet." hint="Add a user to share access." action={{ label: 'Add user', onClick: () => setAdding(true) }} />
        </div>
      )}
      <FormModal
        open={adding}
        title="Add user"
        submitLabel="Add user"
        fields={[
          { id: 'name', label: 'Name', type: 'text', required: true },
          { id: 'email', label: 'Email', type: 'email', required: true, placeholder: 'name@example.com' },
          { id: 'roleId', label: 'Role', type: 'select', required: true, options: roleOptions },
        ]}
        initial={{ roleId: roles.find((r) => r.name === 'Analyst')?.id ?? '' }}
        onSubmit={submit}
        onClose={() => setAdding(false)}
      />
    </div>
  )
}
