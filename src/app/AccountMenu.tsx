import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { usePopover } from '../components/usePopover'
import { cn } from '../lib/classnames'
import { useFixtures } from '../hooks/useFixtures'
import { DemoDataControl, ThemeControl } from './Controls'

export function AccountMenu({ collapsed }: { collapsed: boolean }) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const { me, roles } = useFixtures()
  const navigate = useNavigate()
  const first = me.name.split(' ')[0] ?? me.name
  const role = roles.find((r) => r.id === me.roleId)?.name ?? 'Admin'

  return (
    <div ref={ref} className="relative">
      {open && (
        <div role="menu" aria-label="Account" className="pop absolute bottom-full left-0 z-40 mb-1 w-64 rounded-card border border-border bg-surface p-1 shadow-menu">
          <div className="px-3 py-2">
            <div className="font-medium">{me.email}</div>
            <div className="text-xs text-muted">{role} · Zappian Media</div>
          </div>
          <div className="border-t border-border" />
          <button role="menuitem" className="flex w-full items-center gap-2 rounded px-3 py-2 text-left hover:bg-surface-2" onClick={() => { setOpen(false); navigate('/account') }}>
            <UserRound className="h-4 w-4 text-muted" aria-hidden /> My account
          </button>
          <div className="space-y-2 px-3 py-2">
            <div className="text-xs text-muted">Theme</div>
            <ThemeControl />
            <div className="pt-1 text-xs text-muted">Demo data</div>
            <DemoDataControl />
          </div>
          <div className="border-t border-border" />
          <button role="menuitem" className="flex w-full items-center gap-2 rounded px-3 py-2 text-left hover:bg-surface-2" onClick={() => { setOpen(false); navigate('/login') }}>
            <LogOut className="h-4 w-4 text-muted" aria-hidden /> Sign out
          </button>
        </div>
      )}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        title={collapsed ? `${first} · Zappian Media` : undefined}
        onClick={() => setOpen(!open)}
        className={cn('flex h-8 w-full items-center gap-3 rounded-ctl px-3 text-sm hover:bg-nav-active/70', collapsed && 'justify-center px-0')}
      >
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-2xs font-medium" aria-hidden>{first.charAt(0)}</span>
        {!collapsed && (
          <>
            <span className="flex-1 truncate text-left font-medium">{first} · Zappian Media</span>
            <ChevronDown className="h-4 w-4 text-muted" aria-hidden />
          </>
        )}
      </button>
    </div>
  )
}
