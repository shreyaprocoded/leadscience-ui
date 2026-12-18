import type { Channel, ChannelId, ChannelMapping, LabelId, MarketingMethod, Publisher, PublisherId } from '../types'
import { NOW_MS, toIso } from '../lib/time'
import { mulberry32, range } from '../lib/prng'
import { lid } from './buyers'
import { nth } from './static'

// Observed in production: "Zappian website (PLACEHOLDER)" and "QA – Mock Buyer …" publishers. The rest are seeded guesses.
const PUBLISHER_NAMES = [
  'Zappian website (PLACEHOLDER)', 'QA – Mock Buyer Publisher 1', 'QA – Mock Buyer Publisher 2', 'QA – Mock Buyer Publisher 3', 'Clearview Media',
  'Orbit Leads', 'Pixel Harbor', 'Tandem Traffic', 'Mosaic Digital', 'Kestrel Affiliates', 'Lumen Network', 'Arrowhead Performance', 'Beacon Click',
  'Nimbus Media', 'Quartz Leads', 'Riverbend Digital', 'Saffron Traffic',
]
/** Raw marketing methods as stored in production (mixed case, not normalized). */
const RAW_METHODS: MarketingMethod[] = ['web', 'Email', 'email', 'SEO', 'web', 'Email']
/** Channels whose stored URL has no scheme (as observed). */
const NO_SCHEME = new Set([2, 7, 11, 16, 21, 25])
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function buildPublishers(): Publisher[] {
  const r = mulberry32(303)
  return PUBLISHER_NAMES.map((name, i) => {
    const fixed = i % 2 === 0
    return {
      id: `pub-${i + 1}` as PublisherId,
      name,
      short: name.startsWith('QA') ? `QA Pub ${i}` : name.startsWith('Zappian') ? 'Zappian' : (name.split(' ')[0] as string),
      status: i === 9 ? 'Paused' : 'Active',
      labelIds: [lid('publisher-labels', (i % 3) + 1)],
      tagIds: [lid('publisher-tags', (i % 3) + 1)],
      payoutModel: fixed ? 'Fixed' : 'Rev share',
      payoutValue: fixed ? range(r, 20, 45) * 100 : range(r, 55, 70),
      contactEmail: `partners@${slug(name)}.example.com`,
    }
  })
}

export function buildChannels(publishers: Publisher[]): Channel[] {
  const out: Channel[] = []
  publishers.forEach((p, i) => {
    const n = i < 10 ? 2 : 1
    for (let k = 0; k < n; k++) {
      const method: MarketingMethod = nth(RAW_METHODS, i + k * 2)
      const idx = out.length
      const host = `${slug(p.name)}.example.com/${method.toLowerCase()}-${k + 1}`
      out.push({
        id: `chn-${idx + 1}` as ChannelId,
        name: `${p.short} ${method} ${k + 1}`,
        publisherId: p.id,
        marketingMethod: method,
        url: NO_SCHEME.has(idx + 1) ? host : `https://${host}`,
        labelIds: [lid('channel-labels', (idx % 4) + 1)] as LabelId[],
        status: idx === 20 ? 'Paused' : 'Active',
      })
    }
  })
  return out
}

export function buildMappings(channels: Channel[]): ChannelMapping[] {
  const keys = ['src_8841_web', 'src_2210_mail', 'src_5507_seo']
  return keys.map((k, i) => ({
    id: `map-${i + 1}`,
    externalKey: k,
    channelId: nth(channels, i * 4).id,
    status: i === 2 ? 'Inactive' : 'Active',
    updatedAt: toIso(NOW_MS - (i + 2) * 86_400_000),
  }))
}
