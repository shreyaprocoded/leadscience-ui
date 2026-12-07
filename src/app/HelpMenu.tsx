import { CircleHelp, Keyboard, Route } from 'lucide-react'
import { Kbd } from '../components'
import { usePopover } from '../components/usePopover'
import { DemoDataControl } from './Controls'
import { useFixtures } from '../hooks/useFixtures'
import { useShellUi } from './providers/ShortcutsProvider'

export function HelpMenu() {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const { setToursOpen, setShortcutsOpen } = useShellUi()
  const { tours } = useFixtures()
  return (
    <div className="flex items-center gap-2">
      <div className="hidden md:block" title="Demo data"><DemoDataControl /></div>
      <div ref={ref} className="relative">
        <button
          type="button"
          aria-label="Help"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="rounded-ctl p-2 text-muted hover:bg-surface-2 hover:text-fg"
        >
          <CircleHelp className="h-4 w-4" />
        </button>
        {open && (
          <div role="menu" className="pop absolute right-0 z-40 mt-1 w-64 rounded-card border border-border bg-surface py-1 shadow-menu">
            <button role="menuitem" className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-surface-2" onClick={() => { setOpen(false); setToursOpen(true) }}>
              <Route className="h-4 w-4 text-muted" aria-hidden />
              <span className="flex-1">Take a tour</span>
              <span className="text-xs text-muted">{tours.length} short tours</span>
            </button>
            <button role="menuitem" className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-surface-2" onClick={() => { setOpen(false); setShortcutsOpen(true) }}>
              <Keyboard className="h-4 w-4 text-muted" aria-hidden />
              <span className="flex-1">Keyboard shortcuts</span>
              <Kbd>?</Kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
