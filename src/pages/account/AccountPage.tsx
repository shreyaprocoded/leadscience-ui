import { useNavigate } from 'react-router-dom'
import { Button, Card, PageShell } from '../../components'
import { DemoDataControl, ThemeControl } from '../../app/Controls'
import { useFixtures } from '../../hooks/useFixtures'

export function AccountPage() {
  const { me, roles } = useFixtures()
  const navigate = useNavigate()
  const role = roles.find((r) => r.id === me.roleId)?.name ?? 'Admin'
  const row = (k: string, v: string) => (
    <div className="flex items-center gap-4 py-2">
      <dt className="w-32 text-muted">{k}</dt>
      <dd>{v}</dd>
    </div>
  )
  return (
    <PageShell width="contained">
      <Card title="Profile">
        <dl className="divide-y divide-border">
          {row('Name', me.name)}
          {row('Email', me.email)}
          {row('Role', `${role} (read only)`)}
        </dl>
      </Card>
      <Card title="Preferences">
        <div className="space-y-4">
          <div className="flex items-center gap-4"><span className="w-32 text-muted">Theme</span><ThemeControl /></div>
          <div className="flex items-center gap-4"><span className="w-32 text-muted">Demo data</span><DemoDataControl /></div>
        </div>
      </Card>
      <div><Button onClick={() => navigate('/login')}>Sign out</Button></div>
    </PageShell>
  )
}
