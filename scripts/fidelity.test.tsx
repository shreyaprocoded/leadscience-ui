import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../src/app/App'
import { SecurityLogPage } from '../src/pages/admin/SecurityLogPage'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  delete (globalThis as { __LS_SLOW_LOG__?: boolean }).__LS_SLOW_LOG__
})

describe('Security log (review issue 2, reproduced)', () => {
  it('shows only "Loading security log…" for 3 s, then 701 events, with the bare tab title', () => {
    vi.useFakeTimers()
    ;(globalThis as { __LS_SLOW_LOG__?: boolean }).__LS_SLOW_LOG__ = true
    render(
      <AppProviders initialMode="populated">
        <MemoryRouter initialEntries={['/security-log']}>
          <SecurityLogPage />
        </MemoryRouter>
      </AppProviders>,
    )
    expect(screen.getByText('Loading security log…')).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
    expect(document.title).toBe('Lead Science')
    act(() => { vi.advanceTimersByTime(2999) })
    expect(screen.getByText('Loading security log…')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(1) })
    expect(screen.getByText('701 events')).toBeInTheDocument()
    expect(screen.getByText('1-50 of 701')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 15')).toBeInTheDocument()
  })
})
