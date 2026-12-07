import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChartNoAxesColumn, ChevronDown, PanelLeftClose, PanelLeftOpen, Search, Tag, type LucideIcon } from 'lucide-react'
import { Kbd } from '../components'
import { cn } from '../lib/classnames'
import { AccountMenu } from './AccountMenu'
import { useShellUi } from './providers/ShortcutsProvider'
import { NAV_SECTIONS, ROUTE_META, metaByPath, type NavFolder, type RouteMeta } from './routeMeta'

/** Sidebar widths. Plan decision 1: screenshots measure ~216px, so 224 expanded, 56 collapsed. */
export const SIDEBAR_EXPANDED = 224
export const SIDEBAR_COLLAPSED = 56

const KEY = 'ls-nav'
interface NavState { collapsed: boolean; open: Record<NavFolder, boolean> }
const DEFAULT: NavState = { collapsed: false, open: { 'All reports': false, 'Labels and tags': false } }

function read(): NavState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT
    const v = JSON.parse(raw) as Partial<NavState>
    return { collapsed: !!v.collapsed, open: { ...DEFAULT.open, ...v.open } }
  } catch {
    return DEFAULT
  }
}

const FOLDER_ICON: Record<NavFolder, LucideIcon> = { 'All reports': ChartNoAxesColumn, 'Labels and tags': Tag }

function Item({ meta, collapsed, nested }: { meta: RouteMeta; collapsed: boolean; nested?: boolean }) {
  const Icon = meta.icon
  return (
    <NavLink
      to={meta.path}
      end={meta.path === '/engines' || !meta.path.startsWith('/engines')}
      title={collapsed ? meta.label : undefined}
      className={({ isActive }) =>
        cn(
          'flex h-8 items-center gap-3 rounded-ctl px-3 text-sm text-fg hover:bg-nav-active/70',
          nested && !collapsed && 'ml-6 h-7 pl-3',
          collapsed && 'justify-center px-0',
          isActive && 'bg-nav-active font-medium shadow-[0_0_0_1px_rgb(var(--border))]',
        )
      }
    >
      {(!nested || collapsed) && <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden />}
      {!collapsed && <span className="truncate">{meta.label}</span>}
    </NavLink>
  )
}

export function Sidebar() {
  const [nav, setNav] = useState<NavState>(read)
  const { pathname } = useLocation()
  const { setPaletteOpen } = useShellUi()
  const activeFolder = ROUTE_META.find((m) => m.path === pathname)?.folder

  useEffect(() => {
    if (activeFolder && !nav.open[activeFolder]) setNav((s) => ({ ...s, open: { ...s.open, [activeFolder]: true } }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFolder])
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(nav)) } catch { /* storage unavailable */ }
  }, [nav])

  const { collapsed } = nav
  const toggleFolder = (f: NavFolder) => setNav((s) => (s.collapsed ? { collapsed: false, open: { ...s.open, [f]: true } } : { ...s, open: { ...s.open, [f]: !s.open[f] } }))

  return (
    <aside
      aria-label="Primary"
      style={{ width: collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED }}
      className="flex h-full shrink-0 flex-col border-r border-border bg-bg p-2 transition-[width] duration-100"
    >
      <div className={cn('mb-2 flex items-center gap-1', collapsed && 'flex-col')}>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          aria-label="Search pages"
          className={cn('ctl flex flex-1 items-center gap-2 text-muted', collapsed && 'w-full justify-center px-0')}
        >
          <Search className="h-3.5 w-3.5" aria-hidden />
          {!collapsed && <span className="ml-auto flex gap-1"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>}
        </button>
        <button
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => setNav((s) => ({ ...s, collapsed: !s.collapsed }))}
          className="rounded-ctl p-2 text-muted hover:bg-surface-2 hover:text-fg"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto">
        {NAV_SECTIONS.filter((s) => s !== 'Bottom').map((section) => {
          const items = ROUTE_META.filter((m) => m.section === section && m.showInNav)
          const folders = Array.from(new Set(items.map((i) => i.folder).filter((f): f is NavFolder => !!f)))
          const plain = items.filter((i) => !i.folder)
          if (!items.length) return null
          return (
            <div key={section} className="space-y-0.5">
              {section !== 'Top' && !collapsed && <div className="px-3 pb-1 text-xs font-medium text-muted">{section}</div>}
              {section !== 'Top' && collapsed && <div className="mx-2 border-t border-border" />}
              {section === 'Setup' ? null : plain.map((m) => <Item key={m.path} meta={m} collapsed={collapsed} />)}
              {folders.map((f) => {
                const kids = items.filter((i) => i.folder === f)
                const Icon = FOLDER_ICON[f]
                const isOpen = nav.open[f]
                return (
                  <div key={f}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      title={collapsed ? f : undefined}
                      onClick={() => toggleFolder(f)}
                      className={cn('flex h-8 w-full items-center gap-3 rounded-ctl px-3 text-sm hover:bg-nav-active/70', collapsed && 'justify-center px-0')}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate text-left">{f}</span>
                          <span className="num text-muted">{kids.length}</span>
                          <ChevronDown className={cn('h-4 w-4 text-muted transition-transform', isOpen && 'rotate-180')} aria-hidden />
                        </>
                      )}
                    </button>
                    {isOpen && !collapsed && <div className="space-y-0.5">{kids.map((m) => <Item key={m.path} meta={m} collapsed={false} nested />)}</div>}
                  </div>
                )
              })}
              {section === 'Setup' && plain.map((m) => <Item key={m.path} meta={m} collapsed={collapsed} />)}
            </div>
          )
        })}
      </nav>

      <div className="mt-2 space-y-0.5 border-t border-border pt-2">
        {(() => {
          const m = metaByPath('/portal-access')
          return m ? <Item meta={m} collapsed={collapsed} /> : null
        })()}
        <AccountMenu collapsed={collapsed} />
      </div>
    </aside>
  )
}
