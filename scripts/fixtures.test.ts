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

describe('populated fixtures = production as observed (plan 5.1)', () => {
  const f = populated
  it('has the observed counts', () => {
    expect(f.buyers).toHaveLength(19)
    expect(f.campaigns).toHaveLength(38)
    expect(f.caps).toHaveLength(24)
    expect(f.capOuts).toHaveLength(0)
    expect(f.publishers).toHaveLength(17)
    expect(f.channels).toHaveLength(27)
    expect(f.channelMappings).toHaveLength(3)
    expect(f.pingTrees).toHaveLength(22)
    expect(f.leads).toHaveLength(11)
    expect(f.liveReserve).toHaveLength(0)
    expect(f.posts).toHaveLength(0)
    expect(f.pixelEvents).toHaveLength(0)
    expect(f.securityEvents).toHaveLength(701)
    expect(f.plDnplLists).toHaveLength(0)
    expect(f.exitOffers).toHaveLength(0)
    expect(f.massPauses).toHaveLength(0)
    expect(f.redirectOpens).toHaveLength(0)
    expect(f.integrationCalls).toHaveLength(2)
  })
  it('has label counts 3/4/3/4/3/3', () => {
    const n = (k: LabelKind) => f.labels.filter((l) => l.kind === k).length
    expect([n('buyer-labels'), n('buyer-tags'), n('campaign-tags'), n('channel-labels'), n('publisher-labels'), n('publisher-tags')]).toEqual([3, 4, 3, 4, 3, 3])
  })
  it('keeps the production ping tree id gaps', () => {
    expect(f.pingTrees.map((t) => t.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20, 21, 24, 26, 27, 28])
    f.pingTrees.forEach((t) => expect(t.nodes.length).toBeGreaterThanOrEqual(3))
    expect(f.pingTrees.filter((t) => t.mode === 'Silent')).toHaveLength(6)
    const ids = new Set(f.pingTrees.map((t) => t.id))
    f.campaigns.forEach((c) => expect(ids.has(c.pingTreeId)).toBe(true))
  })
  it('has 0 leads today, 4 in 7 days (3 Sold + 1 Filtered), 11 in 30 days (10 Sold)', () => {
    const inP = (p: 'Today' | 'Last 7 Days' | 'Last 30 Days') => f.leads.filter((l) => inRange(Date.parse(l.receivedAt), rangeForPreset(p)))
    expect([inP('Today').length, inP('Last 7 Days').length, inP('Last 30 Days').length]).toEqual([0, 4, 11])
    expect(inP('Last 7 Days').filter((l) => l.status === 'Sold')).toHaveLength(3)
    expect(f.leads.filter((l) => l.status === 'Sold')).toHaveLength(10)
    expect(TODAY).toBe('2026-12-07')
  })
  it('Sold leads have no campaign or buyer (review issue 3, reproduced)', () => {
    f.leads.forEach((l) => {
      expect(l.campaignId).toBeUndefined()
      expect(l.buyerId).toBeUndefined()
    })
  })
  it('keeps raw channel data (review issue 6, reproduced)', () => {
    expect(new Set(f.channels.map((c) => c.marketingMethod))).toEqual(new Set(['web', 'Email', 'email', 'SEO']))
    expect(f.channels.filter((c) => !c.url.startsWith('https://'))).toHaveLength(6)
  })
  it('has the QA / PLACEHOLDER names (review issue 7, reproduced)', () => {
    expect(f.publishers.map((p) => p.name)).toContain('Zappian website (PLACEHOLDER)')
    expect(f.publishers.some((p) => p.name.startsWith('QA – Mock Buyer'))).toBe(true)
    expect(f.buyers.some((b) => b.name.startsWith('QA – Mock Buyer'))).toBe(true)
  })
  it('has no full caps', () => {
    f.caps.forEach((c) => expect(c.used).toBeLessThan(c.limit))
  })
  it('security events: 1-7 Dec IST, actor 17/9, role-admin, observed codes', () => {
    f.securityEvents.forEach((e) => {
      expect(inRange(Date.parse(e.at), rangeForPreset('Last 7 Days'))).toBe(true)
      expect(e.roleId).toBe('role-admin')
      expect(['DENIED_ROUTE', 'LEAD_REPORT_VIEWED', 'STAFF_CHANGE']).toContain(e.actionCode)
    })
    expect(f.securityEvents[0]?.actorId).toBe('17')
  })
  it('uses only example.com addresses', () => {
    const emails = JSON.stringify(f).match(/[\w.+-]+@[\w.-]+\.[a-z]+/g) ?? []
    emails.forEach((e) => expect(e.endsWith('example.com')).toBe(true))
  })
})

describe('empty fixtures', () => {
  const KEEP: (keyof Fixtures)[] = ['roles', 'modules', 'tours', 'shortcuts', 'me', 'integrations', 'accessUsers', 'engines' as keyof Fixtures]
  it('has every data entity empty', () => {
    for (const [k, v] of Object.entries(empty)) {
      if (KEEP.includes(k as keyof Fixtures)) continue
      expect(Array.isArray(v) ? v.length : -1, k).toBe(0)
    }
    expect(empty.accessUsers).toHaveLength(1)
    expect(empty.integrations).toHaveLength(2)
  })
})
