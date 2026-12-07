import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../src/app/App'
import { appRoutes } from '../src/app/routes'
import { ROUTE_META } from '../src/app/routeMeta'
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
  it.each(navRoutes.map((m) => [m.path, m.label] as const))('%s -> H1 "%s", tab title, no errors', async (path, label) => {
    mount(path, mode)
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(h1.textContent).toBe(label)
    await waitFor(() => expect(document.title).toBe(`${label}${SUFFIX}`))
    // H1 equals the sidebar label for the same path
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
  it('Access has no 403 banner by default (issue 1)', async () => {
    for (const mode of MODES) {
      mount('/access', mode)
      await screen.findByRole('heading', { level: 1 })
      expect(screen.queryByText(/Only a signed-in Admin with an active Admin access record/i)).toBeNull()
      cleanup()
    }
  })

  it('Leads shows no "-" for Sold rows (issue 3)', async () => {
    mount('/leads', 'populated')
    await screen.findByRole('heading', { level: 1 })
    const rows = Array.from(document.querySelectorAll('tbody tr')).filter((tr) => Array.from(tr.querySelectorAll('td')).some((td) => td.textContent?.trim() === 'Sold'))
    expect(rows.length).toBeGreaterThan(0)
    rows.forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll('td')).map((td) => td.textContent?.trim())
      expect(cells).not.toContain('-')
    })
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
  it('has no ambient-timezone APIs (one timezone, issue 4)', () => {
    expect(grep(/toLocaleString|toLocaleTimeString|toLocaleDateString|getTimezoneOffset|America\/|Intl\.DateTimeFormat/)).toEqual([])
  })
  it('reads no env beyond MODE/BASE_URL', () => {
    const bad = files.filter((f) => (readFileSync(f, 'utf8').match(/import\.meta\.env\.(\w+)/g) ?? []).some((m) => !/\.(MODE|BASE_URL)$/.test(m)))
    expect(bad).toEqual([])
  })
  it('loads no remote assets', () => {
    expect(grep(/<img[^>]+src=["']https?:|fonts\.googleapis|@import url\(["']?https?:/)).toEqual([])
  })
})
