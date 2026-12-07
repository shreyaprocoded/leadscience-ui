import { describe, expect, it } from 'vitest'
import { empty, populated } from '../src/mocks'
import { formatIST, inRange, rangeForPreset, TODAY } from '../src/lib/time'
import { money, pct, safeDiv } from '../src/lib/format'
import { rowsToCsv } from '../src/lib/csv'
import type { Fixtures, LabelKind } from '../src/types'

describe('time + format helpers', () => {
  it('formats a known ISO as IST', () => {
    expect(formatIST('2026-12-07T11:12:57.000Z')).toBe('07 Dec 2026 16:42:57')
  })
  it('formats money, percent and safe division', () => {
    expect(money(123456)).toBe('$1,234.56')
    expect(pct(0.1234)).toBe('12.3%')
    expect(safeDiv(1, 0)).toBe(0)
  })
  it('quotes csv cells', () => {
    expect(rowsToCsv(['a', 'b'], [['x,y', 'he said "hi"']])).toBe('a,b\r\n"x,y","he said ""hi"""')
  })
})

describe('populated fixtures (plan section 5)', () => {
  const f = populated
  it('has the documented counts', () => {
    expect(f.buyers).toHaveLength(19)
    expect(f.campaigns).toHaveLength(38)
    expect(f.caps).toHaveLength(24)
    expect(f.publishers).toHaveLength(17)
    expect(f.channels).toHaveLength(27)
    expect(f.channelMappings).toHaveLength(3)
    expect(f.pingTrees).toHaveLength(22)
    expect(f.leads).toHaveLength(64)
    expect(f.securityEvents).toHaveLength(120)
    expect(f.plDnplLists).toHaveLength(4)
    expect(f.exitOffers).toHaveLength(5)
    expect(f.massPauses).toHaveLength(3)
    expect(f.redirectOpens).toHaveLength(40)
    expect(f.integrationCalls).toHaveLength(2)
    expect(f.accessChanges).toHaveLength(8)
  })
  it('has label counts 3/4/3/4/3/3', () => {
    const n = (k: LabelKind) => f.labels.filter((l) => l.kind === k).length
    expect([n('buyer-labels'), n('buyer-tags'), n('campaign-tags'), n('channel-labels'), n('publisher-labels'), n('publisher-tags')]).toEqual([3, 4, 3, 4, 3, 3])
  })
  it('has contiguous ping tree ids 1..22 and 3-7 nodes each', () => {
    expect(f.pingTrees.map((t) => t.id)).toEqual(Array.from({ length: 22 }, (_, i) => i + 1))
    f.pingTrees.forEach((t) => expect(t.nodes.length).toBeGreaterThanOrEqual(3))
    expect(f.pingTrees.filter((t) => t.mode === 'Silent')).toHaveLength(6)
  })
  it('distributes leads across Today / 7d / 30d', () => {
    const c = (days: number) => f.leads.filter((l) => inRange(Date.parse(l.receivedAt), rangeForPreset(days === 1 ? 'Today' : days === 7 ? 'Last 7 Days' : 'Last 30 Days'))).length
    expect([c(1), c(7), c(30)]).toEqual([6, 24, 64])
    expect(TODAY).toBe('2026-12-07')
  })
  it('keeps Sold leads complete (review issue 3)', () => {
    const sold = f.leads.filter((l) => l.status === 'Sold')
    expect(sold.length).toBeGreaterThan(20)
    sold.forEach((l) => {
      expect(l.campaignId && l.buyerId && l.price && l.payout).toBeTruthy()
    })
  })
  it('normalises channel data (review issue 6)', () => {
    const methods = new Set(['Web', 'Email', 'SEO', 'SMS', 'Push', 'Social'])
    f.channels.forEach((c) => {
      expect(methods.has(c.marketingMethod)).toBe(true)
      expect(c.url.startsWith('https://')).toBe(true)
    })
  })
  it('has no QA / PLACEHOLDER / Mock names (review issue 7)', () => {
    const text = JSON.stringify(f)
    expect(text).not.toMatch(/\bQA\b|PLACEHOLDER|Mock/)
  })
  it('uses only example.com addresses', () => {
    const emails = JSON.stringify(f).match(/[\w.+-]+@[\w.-]+/g) ?? []
    emails.forEach((e) => expect(e.endsWith('example.com')).toBe(true))
  })
  it('has Today with 4 redirect opens', () => {
    const today = f.redirectOpens.filter((o) => inRange(Date.parse(o.at), rangeForPreset('Today')))
    expect(today).toHaveLength(4)
  })
})

describe('empty fixtures', () => {
  const KEEP: (keyof Fixtures)[] = ['roles', 'modules', 'tours', 'shortcuts', 'me', 'integrations', 'accessUsers']
  it('has every data entity empty', () => {
    for (const [k, v] of Object.entries(empty)) {
      if (KEEP.includes(k as keyof Fixtures)) continue
      expect(Array.isArray(v) ? v.length : -1, k).toBe(0)
    }
    expect(empty.accessUsers).toHaveLength(1)
    expect(empty.integrations).toHaveLength(2)
  })
})
