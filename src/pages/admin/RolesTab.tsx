import { useEffect, useState } from 'react'
import { Lock, Save } from 'lucide-react'
import { Button, Card } from '../../components'
import { cn } from '../../lib/classnames'
import type { AccessModule, AccessUser, ModuleId, Right, Role, RoleId } from '../../types'
import { RightsMatrix } from './RightsMatrix'

export const ADMIN_ROLE_NAME = 'Admin'

export function RolesTab({ roles, modules, users, onSave }: {
  roles: Role[]
  modules: AccessModule[]
  users: AccessUser[]
  onSave: (roleId: RoleId, rights: Record<ModuleId, Right[]>) => void
}) {
  const [selectedId, setSelectedId] = useState<RoleId | undefined>(roles[0]?.id)
  const role = roles.find((r) => r.id === selectedId) ?? roles[0]
  const [draft, setDraft] = useState(role?.rights)
  useEffect(() => setDraft(role?.rights), [role])

  if (!role || !draft) return null
  const locked = role.name === ADMIN_ROLE_NAME
  const dirty = modules.some((m) => (draft[m.id] ?? []).join() !== (role.rights[m.id] ?? []).join())

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr]">
      <Card title="Roles" padded={false}>
        <ul role="listbox" aria-label="Roles" className="py-1">
          {roles.map((r) => {
            const members = users.filter((u) => u.roleId === r.id).length
            return (
              <li key={r.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={r.id === role.id}
                  onClick={() => setSelectedId(r.id)}
                  className={cn('flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-surface-2', r.id === role.id && 'bg-surface-2 font-medium')}
                >
                  <span>{r.name}</span>
                  <span className="num text-xs text-muted">{members} {members === 1 ? 'member' : 'members'}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
      <Card
        title={`${role.name} rights`}
        padded={false}
        actions={
          locked ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted"><Lock className="h-3.5 w-3.5" aria-hidden /> Admin always has every right</span>
          ) : (
            <>
              {dirty && <Button variant="ghost" onClick={() => setDraft(role.rights)}>Discard</Button>}
              <Button variant="primary" icon={Save} disabled={!dirty} onClick={() => onSave(role.id, draft)}>Save rights</Button>
            </>
          )
        }
      >
        <RightsMatrix modules={modules} rights={draft} locked={locked} onChange={setDraft} />
      </Card>
    </div>
  )
}
