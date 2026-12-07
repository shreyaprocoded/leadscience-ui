import { Moon, Sun } from 'lucide-react'
import { Tabs } from '../components'
import type { DemoMode } from '../types'
import { useDemoData } from './providers/DemoDataProvider'
import { useTheme, type ThemeSetting } from './providers/ThemeProvider'

export function ThemeControl() {
  const { theme, setTheme } = useTheme()
  return (
    <Tabs<ThemeSetting>
      label="Theme"
      size="sm"
      value={theme}
      onChange={setTheme}
      tabs={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }, { id: 'system', label: 'System' }]}
    />
  )
}

export function DemoDataControl() {
  const { mode, setMode } = useDemoData()
  return (
    <Tabs<DemoMode>
      label="Demo data"
      size="sm"
      value={mode}
      onChange={setMode}
      tabs={[{ id: 'populated', label: 'Populated' }, { id: 'empty', label: 'Empty' }]}
    />
  )
}

/** Header sun/moon button: cycles light, dark. */
export function ThemeToggle() {
  const { resolved, setTheme } = useTheme()
  const Icon = resolved === 'dark' ? Moon : Sun
  return (
    <button
      type="button"
      aria-label={`Switch to ${resolved === 'dark' ? 'light' : 'dark'} theme`}
      onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
      className="rounded-ctl p-2 text-muted hover:bg-surface-2 hover:text-fg"
    >
      <Icon className="h-4 w-4" />
    </button>
  )
}
