import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import { Button, Card, ConfirmModal, PageShell, Tabs, useUrlTab } from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { NOW_MS, toIso } from '../../lib/time'
import { RIGHTS, type AccessChange, type AccessUser, type ModuleId, type Right, type Role, type RoleId, type UserId } from '../../types'
import { AccessHistoryTab } from './AccessHistoryTab'
import { RolesTab } from './RolesTab'
import { UsersTab, type NewUser } from './UsersTab'

const DESCRIPTION = 'Roles decide which modules and rights a person has. Only the Admin role manages access. Every change is written to the access history.'
const TAB_IDS = ['users', 'roles', 'history'] as const
type TabId = (typeof TAB_IDS)[number]

const rightsText = (r: Right[] | undefined) => (r && r.length ? RIGHTS.filter((x) => r.includes(x)).join(', ') : 'none')

export function AccessPage() {
  const [params] = useSearchParams()
  if (params.get('denied') === '1') return <DeniedView />
  return <AccessManager />
}

function AccessManager() {
  const fixtures = useFixtures()
  const toast = useToast()
  const me = fixtures.me
  const [users, setUsers] = useLocalList<AccessUser>(fixtures.accessUsers)
  const [roles, setRoles] = useLocalList<Role>(fixtures.roles)
  const [changes, setChanges] = useLocalList<AccessChange>(fixtures.accessChanges)
  const [tab, setTab] = useUrlTab<TabId>(TAB_IDS, 'users')
  const seq = useRef(0)

  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id
  const log = (rows: Omit<AccessChange, 'id' | 'at' | 'actorId'>[]) => {
    const stamped = rows.map((row) => {
      seq.current += 1
      // Anchored to the demo clock so history stays deterministic; each new row sorts after the last.
      return { ...row, id: `chg-local-${seq.current}`, at: toIso(NOW_MS + seq.current * 1000), actorId: me.id }
    })
    setChanges((l) => [...stamped.reverse(), ...l])
  }

  const addUser = (u: NewUser) => {
    if (users.some((x) => x.email === u.email)) {
      toast({ tone: 'danger', title: 'User not added', body: `${u.email} already has access.` })
      return
    }
    seq.current += 1
    const id = `usr-local-${seq.current}` as UserId
    setUsers((l) => [...l, { id, name: u.name, email: u.email, roleId: u.roleId, status: 'Invited', lastSeenAt: toIso(NOW_MS) }])
    log([{ targetUserId: id, change: 'User invited', before: '-', after: roleName(u.roleId) }])
    toast({ title: 'User invited (demo)', body: `${u.name} · ${roleName(u.roleId)}` })
  }

  const changeRole = (u: AccessUser, roleId: RoleId) => {
    if (roleId === u.roleId || !roleId) return
    setUsers((l) => l.map((x) => (x.id === u.id ? { ...x, roleId } : x)))
    log([{ targetUserId: u.id, change: 'Role changed', before: roleName(u.roleId), after: roleName(roleId) }])
    toast({ title: 'Role updated (demo)', body: `${u.name} is now ${roleName(roleId)}.` })
  }

  const changeStatus = (u: AccessUser, status: AccessUser['status']) => {
    setUsers((l) => l.map((x) => (x.id === u.id ? { ...x, status } : x)))
    log([{ targetUserId: u.id, change: status === 'Disabled' ? 'User disabled' : 'User enabled', before: u.status, after: status }])
    toast({ title: status === 'Disabled' ? 'User disabled (demo)' : 'User enabled (demo)', body: u.name })
  }

  const saveRights = (roleId: RoleId, rights: Record<ModuleId, Right[]>) => {
    const role = roles.find((r) => r.id === roleId)
    if (!role) return
    const diffs = fixtures.modules.filter((m) => rightsText(role.rights[m.id]) !== rightsText(rights[m.id]))
    if (!diffs.length) return
    setRoles((l) => l.map((r) => (r.id === roleId ? { ...r, rights } : r)))
    log(diffs.map((m) => ({ targetUserId: me.id, change: `Rights changed: ${m.name} (${role.name})`, before: rightsText(role.rights[m.id]), after: rightsText(rights[m.id]) })))
    toast({ title: 'Rights saved (demo)', body: `${role.name}: ${diffs.length} ${diffs.length === 1 ? 'module' : 'modules'} changed.` })
  }

  return (
    <PageShell description={DESCRIPTION}>
      <Tabs
        label="Access sections"
        tabs={[
          { id: 'users', label: 'Users', count: users.length },
          { id: 'roles', label: 'Roles', count: roles.length },
          { id: 'history', label: 'Access history', count: changes.length },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'users' && <UsersTab users={users} roles={roles} meId={me.id} onAdd={addUser} onRoleChange={changeRole} onStatusChange={changeStatus} />}
      {tab === 'roles' && <RolesTab roles={roles} modules={fixtures.modules} users={users} onSave={saveRights} />}
      {tab === 'history' && <AccessHistoryTab changes={changes} users={users} />}
    </PageShell>
  )
}

/** Hidden edge-case demo (`?denied=1`): the original production 403 state, kept reviewable. Not linked anywhere. */
function DeniedView() {
  const toast = useToast()
  const [, setParams] = useSearchParams()
  const [attempts, setAttempts] = useState(0)
  const [confirming, setConfirming] = useState(false)
  return (
    <PageShell description={DESCRIPTION}>
      <Card>
        <div role="alert" className="flex items-start gap-2 rounded-ctl bg-alert-bg px-4 py-3 text-sm text-alert-fg">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>Only a signed-in Admin with an active Admin access record can change access. If you were just changed, sign out and in again.</span>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Button onClick={() => { setAttempts((n) => n + 1); toast({ tone: 'warn', title: 'Still no access (demo)' }) }}>Try again</Button>
          <Button variant="primary" onClick={() => setConfirming(true)}>Create my Admin record</Button>
          {attempts > 0 && <span className="num text-xs text-muted">Tried {attempts} {attempts === 1 ? 'time' : 'times'}</span>}
        </div>
        <p className="mt-4 text-xs text-muted">The button works only while no Admin exists yet. Otherwise an existing Admin has to add your email under Users.</p>
      </Card>
      <ConfirmModal
        open={confirming}
        title="Create my Admin record"
        body="This demo creates an Admin record for the signed-in user and opens the access manager. Nothing is saved."
        confirmLabel="Create record"
        onConfirm={() => {
          setParams(new URLSearchParams(), { replace: true })
          toast({ title: 'Admin record created (demo)' })
        }}
        onClose={() => setConfirming(false)}
      />
    </PageShell>
  )
}
