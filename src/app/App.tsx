import { useMemo, type ReactNode } from 'react'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import type { DemoMode } from '../types'
import { DemoDataProvider } from './providers/DemoDataProvider'
import { PausesProvider } from './providers/PausesProvider'
import { ThemeProvider } from './providers/ThemeProvider'
import { ToastProvider } from './providers/ToastProvider'
import { appRoutes } from './routes'
import { EnginesStateProvider } from '../engines/EnginesState'

/** Provider stack shared by the app and the smoke test. */
export function AppProviders({ children, initialMode }: { children: ReactNode; initialMode?: DemoMode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <DemoDataProvider initialMode={initialMode}>
          <PausesProvider>
            <EnginesStateProvider>{children}</EnginesStateProvider>
          </PausesProvider>
        </DemoDataProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}

export function App() {
  const router = useMemo(() => createBrowserRouter(appRoutes), [])
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
