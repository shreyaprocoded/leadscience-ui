import { CircleAlert } from 'lucide-react'
import { Button, Card, PageShell } from '../../components'
import { useToast } from '../../app/providers/ToastProvider'

const DESCRIPTION = 'Roles decide which modules and rights a person has. Only the Admin role manages access. Every change is written to the access history.'

/**
 * Production as observed (docs/reference/access.png): an Admin account gets 403s on access/roles/list and
 * access/users/list, so the page only shows this banner. Reproduced on purpose; the buttons take no action.
 */
export function AccessPage() {
  const toast = useToast()
  const noop = () => toast({ tone: 'info', title: 'Demo: no action taken' })
  return (
    <PageShell description={DESCRIPTION}>
      <Card>
        <div role="alert" className="flex items-start gap-2 rounded-ctl bg-alert-bg px-4 py-3 text-sm text-alert-fg">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>Only a signed-in Admin with an active Admin access record can change access. If you were just changed, sign out and in again.</span>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Button onClick={noop}>Try again</Button>
          <Button variant="primary" onClick={noop}>Create my Admin record</Button>
        </div>
        <p className="mt-4 text-xs text-muted">The button works only while no Admin exists yet. Otherwise an existing Admin has to add your email under Users.</p>
      </Card>
    </PageShell>
  )
}
