import { Outlet } from 'react-router-dom'
import { CommandPalette } from './CommandPalette'
import { Header } from './Header'
import { ShortcutsModal, ToursModal } from './HelpDialogs'
import { Sidebar } from './Sidebar'
import { ShortcutsProvider } from './providers/ShortcutsProvider'

export function Shell() {
  return (
    <ShortcutsProvider>
      <div className="flex h-screen flex-col bg-bg">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-1">Skip to content</a>
        <Header />
        <div className="flex min-h-0 flex-1">
          <Sidebar />
          <main id="main" className="min-w-0 flex-1 overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
      <CommandPalette />
      <ToursModal />
      <ShortcutsModal />
    </ShortcutsProvider>
  )
}
