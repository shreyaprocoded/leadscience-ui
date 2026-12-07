import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { HelpMenu } from './HelpMenu'
import { LeadSearch } from './LeadSearch'
import { ThemeToggle } from './Controls'

export function Header() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
      <Link to="/dashboard" aria-label="Lead Science home"><Logo /></Link>
      <div className="flex items-center gap-2">
        <LeadSearch />
        <HelpMenu />
        <ThemeToggle />
      </div>
    </header>
  )
}
