import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../src/app/App'
import { appRoutes } from '../src/app/routes'
import { coverage, ensemble, nextRmxCode, nextRun, predictYes, rankByScore, rankDeltas, thompsonProbs } from '../src/lib/engines'
import { empty, populated } from '../src/mocks'
import type { DemoMode } from '../src/types'

afterEach(() => { cleanup(); vi.useRealTimers() })

function mount(path: string, mode: DemoMode = 'populated') {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(<AppProviders initialMode={mode}><RouterProvider router={router} /></AppProviders>)
  return router
}

describe('engine pure functions', () => {
  it('ensemble = 0.55 xgb + 0.45 lgb, threshold flips match', () => {
    const cfg = populated.engines.ensemble
    expect(ensemble({ xgb: 0.6, lgb: 0.4 }, cfg)).toEqual({ score: 0.51, match: true })
    expect(ensemble({ xgb: 0.6, lgb: 0.4 }, { ...cfg, threshold: 0.6 }).match).toBe(false)
  })
  it('ranks and deltas', () => {
    expect(rankByScore({ b: 0.5, a: 0.5, c: 0.9 })).toEqual(['c', 'a', 'b'])
    expect(rankDeltas(['a', 'b', 'c'], ['c', 'a', 'b'])).toEqual({ c: 2, a: -1, b: -1 })
  })
  it('next RMX code', () => {
    expect(nextRmxCode([])).toBe('RMX1')
    expect(nextRmxCode(populated.engines.strategies)).toBe('RMX7')
  })
  it('predict and retrain are deterministic and bounded', () => {
    const i = { offer: 'x', vertical: 'Payday', buyer: 'b', state: 'TX', strategy: 'RMX2', homeowner: true, creditBand: 'Good' }
    expect(predictYes(i)).toBe(predictYes(i))
    expect(predictYes(i)).toBeGreaterThan(0)
    expect(predictYes(i)).toBeLessThan(1)
    const runs = populated.engines.trainingRuns
    const n = nextRun(runs, 141, populated.leads[0]!.receivedAt)
    expect(n.run).toBe(7)
    expect(Math.abs(n.accuracy - 0.742)).toBeLessThanOrEqual(0.0151)
  })
  it('thompson probabilities sum to 1 and exclude Paused/Draft', () => {
    const s = populated.engines.strategies
    const p = thompsonProbs(s.map((x) => ({ code: x.code, alpha: x.alpha, beta: x.beta, excluded: x.status === 'Paused' || x.status === 'Draft' })), 1)
    expect(Object.values(p).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5)
    expect(p.RMX5).toBe(0)
    expect(p.RMX6).toBe(0)
  })
})

describe('engine fixtures', () => {
  const e = populated.engines
  it('has the planned counts', () => {
    expect(e.sources).toHaveLength(12)
    expect(e.intelligenceLeads).toHaveLength(24)
    expect(e.feedback).toHaveLength(140)
    expect(e.trainingRuns).toHaveLength(6)
    expect(e.trainingRuns.filter((r) => r.status === 'Failed')).toHaveLength(1)
    expect(e.strategies.map((s) => `${s.code} ${s.status}`)).toEqual(['RMX1 Active', 'RMX2 Active', 'RMX3 Active', 'RMX4 Testing', 'RMX5 Paused', 'RMX6 Draft'])
    expect([...e.feedbackReasons.Yes, ...e.feedbackReasons.No]).toHaveLength(10)
  })
  it('every production lead has an intelligence record; the default covers 15 of 16', () => {
    populated.leads.forEach((l) => expect(e.intelligenceLeads.some((x) => x.id === l.id)).toBe(true))
    expect(coverage(e.intelligenceLeads[0]!.fields)).toEqual({ filled: 15, total: 16, pct: 94 })
  })
  it('is empty in empty mode except config', () => {
    expect(empty.engines.strategies).toHaveLength(0)
    expect(empty.engines.feedback).toHaveLength(0)
    expect(empty.engines.fieldSchema).toHaveLength(16)
  })
})

describe('engine pages', () => {
  it('sidebar has the Engines section between Distribution and Reports', async () => {
    mount('/engines')
    await screen.findByRole('heading', { level: 1, name: 'Overview' })
    const captions = Array.from(document.querySelectorAll('aside nav > div > div:first-child')).map((d) => d.textContent)
    expect(captions.indexOf('Engines')).toBe(captions.indexOf('Distribution') + 1)
    expect(captions.indexOf('Reports')).toBe(captions.indexOf('Engines') + 1)
    for (const l of ['Overview', 'Lead Acquisition', 'Lead Intelligence', 'Matching & Ranking', 'RedirectMax', 'Offer Feedback']) expect(within(document.querySelector('aside')!).getByText(l)).toBeInTheDocument()
  })
  it('Intelligence shows Qwen 38B, 94% coverage, and honours ?lead=', async () => {
    const id = populated.leads[0]!.id
    mount(`/engines/intelligence?lead=${id}`)
    await screen.findByRole('heading', { level: 1, name: 'Lead Intelligence' })
    expect(screen.getAllByText('Powered by Qwen 38B').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/closest real model is Qwen 32B/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Coverage 94% · 15 of 16 fields/)).toBeInTheDocument()
  })
  it('Intelligence Regenerate cycles after 1.5 s', async () => {
    mount('/engines/intelligence')
    await screen.findByRole('heading', { level: 1 })
    vi.useFakeTimers()
    const before = screen.getByText(/lead \(|Summary for a|a .* lead/i, { selector: 'p' }).textContent
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }))
    act(() => { vi.advanceTimersByTime(1500) })
    const after = screen.getByText(/lead \(|Summary for a|a .* lead/i, { selector: 'p' }).textContent
    expect(after).not.toBe(before)
  })
  it('Ranking: progressive re-ranking steps, plays and resets', async () => {
    mount('/engines/buyer-matching?tab=ranking')
    await screen.findByRole('heading', { level: 1, name: 'Matching & Ranking' })
    expect(screen.getByText('Step 0 of 8')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Step' }))
    expect(screen.getByText('Step 1 of 8')).toBeInTheDocument()
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    act(() => { vi.advanceTimersByTime(900 * 10) })
    expect(screen.getByText('Step 8 of 8')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByText('Step 0 of 8')).toBeInTheDocument()
  })
  it('RedirectMax lists RMX1-RMX6 marked as example, and the strategy route works', async () => {
    mount('/engines/redirectmax#strategy-library')
    await screen.findByRole('heading', { level: 1, name: 'RedirectMax' })
    for (let i = 1; i <= 6; i++) expect(screen.getAllByText(`RMX${i}`).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Example/).length).toBeGreaterThan(0)
    expect(document.getElementById('strategy-library')).not.toBeNull()
    cleanup()
    mount('/engines/redirectmax/strategies/RMX2')
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('RMX2 Best acceptance first')
    expect(document.title).toBe('RMX2 Best acceptance first · Lead Science')
  })
  it('Acquisition source detail renders, unknown source shows not found', async () => {
    mount(`/engines/acquisition/${populated.engines.sources[0]!.id}`)
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(populated.engines.sources[0]!.name)
    cleanup()
    mount('/engines/acquisition/nope')
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Source not found')
  })
  it('Offer Feedback: 140 rows, dataset and model tabs', async () => {
    mount('/engines/offer-feedback?tab=dataset')
    await screen.findByRole('heading', { level: 1, name: 'Offer Feedback' })
    expect(screen.getByText('140')).toBeInTheDocument()
    cleanup()
    mount('/engines/offer-feedback?tab=model')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('button', { name: 'Retrain' })).toBeEnabled()
    expect(screen.getByText('Run 6')).toBeInTheDocument()
  })
  it('cross-links from existing pages', async () => {
    const cases: [string, string, string][] = [
      ['/logs/redirect', 'Strategy library', '/engines/redirectmax#strategy-library'],
      ['/exit-offers', 'Offer feedback', '/engines/offer-feedback'],
      ['/buyers', 'Matching & ranking', '/engines/buyer-matching'],
      ['/publisher', 'Lead acquisition', '/engines/acquisition'],
      ['/channel', 'Lead acquisition', '/engines/acquisition'],
      [`/leads/${populated.leads[0]!.id}`, 'Lead Intelligence summary', `/engines/intelligence?lead=${populated.leads[0]!.id}`],
    ]
    for (const [path, label, href] of cases) {
      mount(path)
      await screen.findByRole('heading', { level: 1 })
      expect(screen.getByRole('link', { name: label }).getAttribute('href')).toBe(href)
      cleanup()
    }
  })
})

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p, out); else out.push(p) }
  return out
}
describe('design reuse guard over engine pages and compositions', () => {
  it('no gradients, hex literals, new shadows or fetch', () => {
    const files = [...walk('src/pages/engines'), ...walk('src/components/engines')]
    const bad = files.filter((f) => /gradient|#[0-9a-fA-F]{3,6}\b|shadow-(?!menu)|fetch\(/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })
})
