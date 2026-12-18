import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppProviders } from '../src/app/App'
import { usePauses } from '../src/app/providers/PausesProvider'
import { appRoutes } from '../src/app/routes'
import { selectDashboard } from '../src/lib/aggregate'
import { TODAY, inRange } from '../src/lib/time'
import { populated } from '../src/mocks'
import { MassPausePage } from '../src/pages/buyers/MassPausePage'
import type { IsoUtc, MassPause } from '../src/types'

afterEach(() => cleanup())

describe('dashboard chart data', () => {
  it('Today has no data (production: no leads today), Last 30 Days has the 11 leads', () => {
    const d = selectDashboard(populated, { from: TODAY, to: TODAY, vertical: '', includeTest: false })
    expect(d.series).toHaveLength(24)
    expect(d.series.reduce((s, p) => s + p.received, 0)).toBe(0)
    const m = selectDashboard(populated, { from: '2026-11-08', to: TODAY, vertical: '', includeTest: true })
    expect(m.current.received).toBe(11)
    expect(m.current.sold).toBe(10)
  })
})

describe('security log date range', () => {
  it('treats empty dates as no limit', () => {
    const ms = Date.parse('2020-01-01T00:00:00Z')
    expect(inRange(ms, { from: '', to: '' })).toBe(true)
    expect(inRange(ms, { from: '', to: TODAY })).toBe(true)
    expect(inRange(ms, { from: TODAY, to: '' })).toBe(false)
  })
})

describe('label usage links', () => {
  it('/buyers?label=<id> shows only buyers carrying that label', async () => {
    const label = populated.buyers[0]!.labelIds[0]!
    const expected = populated.buyers.filter((b) => b.labelIds.includes(label)).length
    expect(expected).toBeGreaterThan(0)
    expect(expected).toBeLessThan(populated.buyers.length)
    const router = createMemoryRouter(appRoutes, { initialEntries: [`/buyers?label=${label}`] })
    render(<AppProviders initialMode="populated"><RouterProvider router={router} /></AppProviders>)
    await screen.findByRole('heading', { level: 1 })
    await screen.findByText('Buyers', { selector: 'h1' })
    const rows = await screen.findAllByRole('row')
    // header row + data rows
    expect(rows.length - 1).toBe(expected)
  })
})

describe('shared mass pause state', () => {
  it('a pause added elsewhere shows on the Mass pause page', () => {
    function Adder() {
      const [, setPauses] = usePauses()
      const p: MassPause = {
        id: 'mp-test', scope: 'Campaign', targetIds: [], startsAt: '2026-12-07T10:00:00.000Z' as IsoUtc, endsAt: '2026-12-07T20:00:00.000Z' as IsoUtc,
        reason: 'Reason from campaigns', state: 'Active', createdBy: 'Test',
      }
      return <button onClick={() => setPauses((l) => [p, ...l])}>add</button>
    }
    render(
      <AppProviders initialMode="empty">
        <MemoryRouter>
          <Adder />
          <MassPausePage />
        </MemoryRouter>
      </AppProviders>,
    )
    expect(screen.queryByText('Reason from campaigns')).toBeNull()
    act(() => { fireEvent.click(within(document.body).getByText('add')) })
    expect(screen.getByText('Reason from campaigns')).toBeInTheDocument()
  })
})
