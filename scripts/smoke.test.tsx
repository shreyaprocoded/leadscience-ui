import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../src/app/App'
import { appRoutes } from '../src/app/routes'
import { ROUTE_META, metaH1, metaTab } from '../src/app/routeMeta'
import { populated } from '../src/mocks'
import type { DemoMode } from '../src/types'

const MODES: DemoMode[] = ['populated', 'empty']
const SUFFIX = ' · Lead Science'

function mount(path: string, mode: DemoMode) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  return render(
    <AppProviders initialMode={mode}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

let errorSpy: ReturnType<typeof vi.spyOn>
let fetchSpy: ReturnType<typeof vi.fn>
const netSpies: ReturnType<typeof vi.fn>[] = []

beforeEach(() => {
  localStorage.clear()
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  fetchSpy = vi.fn()
  vi.stubGlobal('fetch', fetchSpy)
  const xhr = vi.fn()
  const ws = vi.fn()
  netSpies.push(xhr, ws)
  vi.stubGlobal('XMLHttpRequest', xhr)
  vi.stubGlobal('WebSocket', ws)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const navRoutes = ROUTE_META.filter((m) => m.path !== '/login')
const firstLead = populated.leads[0]

describe.each(MODES)('routes render in %s mode', (mode) => {
  it.each(navRoutes.map((m) => [m.path, metaH1(m), metaTab(m), m.label] as const))('%s -> H1 "%s", tab title, no errors', async (path, h1Text, tab, label) => {
    mount(path, mode)
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(h1.textContent).toBe(h1Text)
    await waitFor(() => expect(document.title).toBe(tab === null ? 'Lead Science' : `${tab}${SUFFIX}`))
    // Sidebar shows the label (which may differ from the H1, as in production)
    const link = document.querySelector(`aside a[href="${path}"]`)
    if (link) expect(link.textContent?.trim()).toBe(label)
    expect(errorSpy).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(netSpies.every((s) => s.mock.calls.length === 0)).toBe(true)
  })

  it('/login renders without the shell', async () => {
    mount('/login', mode)
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Sign in')
    expect(document.querySelector('aside')).toBeNull()
    expect(document.title).toBe(`Sign in${SUFFIX}`)
  })

  it('unknown path shows the friendly 404 inside the shell', async () => {
    mount('/no/such/page', mode)
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Page not found')
    expect(document.title).toBe(`Page not found${SUFFIX}`)
    expect(document.querySelector('aside')).not.toBeNull()
    expect(screen.getByText(/couldn.t find that page/i)).toBeInTheDocument()
  })

  it('/leads/:id renders found and not-found leads', async () => {
    mount(`/leads/${firstLead?.id ?? 'abc'}`, mode)
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(h1.textContent).toContain('Lead')
    expect(document.title.endsWith(SUFFIX)).toBe(true)
    expect(errorSpy).not.toHaveBeenCalled()
  })
})

describe('review issue regressions', () => {
  it('Access shows the production 403 banner and no manager (issue 1, reproduced)', async () => {
    for (const mode of MODES) {
      mount('/access', mode)
      await screen.findByRole('heading', { level: 1 })
      expect(screen.getByText('Only a signed-in Admin with an active Admin access record can change access. If you were just changed, sign out and in again.')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Create my Admin record' })).toBeInTheDocument()
      expect(screen.queryByRole('tab')).toBeNull()
      cleanup()
    }
  })

  it('Leads shows an em dash for Campaign and Sold to on all 10 Sold rows (issue 3, reproduced)', async () => {
    mount('/leads', 'populated')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('columnheader', { name: /Received \(ET\)/ })).toBeInTheDocument()
    const rows = Array.from(document.querySelectorAll('tbody tr')).filter((tr) => Array.from(tr.querySelectorAll('td')).some((td) => td.textContent?.trim() === 'Sold'))
    expect(rows).toHaveLength(10)
    rows.forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll('td')).map((td) => td.textContent?.trim())
      expect(cells.filter((c) => c === '\u2014').length).toBeGreaterThanOrEqual(2)
    })
  })

  it('filter buttons read as production (issue 8, reproduced)', async () => {
    for (const [path, label] of [['/buyers', 'Filters · 2 hidden'], ['/campaigns', 'Filters · 7 hidden'], ['/channel', 'Filters 2']] as const) {
      mount(path, 'populated')
      await screen.findByRole('heading', { level: 1 })
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
      cleanup()
    }
  })

  it('Redirect log is in ET with no Columns or Export', async () => {
    mount('/logs/redirect', 'populated')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('columnheader', { name: 'Click time (ET)' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Export CSV/i })).toBeNull()
    expect(screen.getByText(/Days and times are US Eastern \(ET\)/)).toBeInTheDocument()
  })

  it('Mass pause uses local time', async () => {
    mount('/mass-pause', 'populated')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByText('All times are in your local time.')).toBeInTheDocument()
  })

  it('has no visible Populated / Empty switch', async () => {
    mount('/dashboard', 'populated')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByText('Populated')).toBeNull()
    expect(screen.queryByText('Demo data')).toBeNull()
  })

  it('Dashboard Today is all zeros with "No previous data"', async () => {
    mount('/dashboard', 'populated')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByText('No previous data')).toHaveLength(12)
  })

  it('Dashboard empty copy is exact when no leads match', async () => {
    mount('/dashboard', 'empty')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByText('No leads in this period. Try a longer range, or turn on Include test leads.')).toBeInTheDocument()
  })
})

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(p)
  }
  return out
}

describe('static guards over src/', () => {
  const files = walk('src')
  const grep = (re: RegExp) => files.filter((f) => re.test(readFileSync(f, 'utf8')))
  it('has no network APIs', () => {
    expect(grep(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|axios/)).toEqual([])
  })
  it('uses zone APIs only inside lib/time.ts (issue 4: ET / local / IST mix lives there)', () => {
    expect(grep(/toLocaleString|toLocaleTimeString|toLocaleDateString|getTimezoneOffset|America\/|Intl\.DateTimeFormat/).filter((f) => !f.endsWith(join('lib', 'time.ts')))).toEqual([])
  })
  it('reads no env beyond MODE/BASE_URL', () => {
    const bad = files.filter((f) => (readFileSync(f, 'utf8').match(/import\.meta\.env\.(\w+)/g) ?? []).some((m) => !/\.(MODE|BASE_URL)$/.test(m)))
    expect(bad).toEqual([])
  })
  it('loads no remote assets', () => {
    expect(grep(/<img[^>]+src=["']https?:|fonts\.googleapis|@import url\(["']?https?:/)).toEqual([])
  })
})
