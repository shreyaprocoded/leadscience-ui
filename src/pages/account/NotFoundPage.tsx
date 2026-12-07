import { Link } from 'react-router-dom'
import { PageShell } from '../../components'

export function NotFoundPage() {
  return (
    <PageShell width="contained">
      <p className="text-sm">We couldn&apos;t find that page.</p>
      <Link to="/dashboard" className="text-sm font-medium text-primary underline">Go to Dashboard</Link>
    </PageShell>
  )
}
