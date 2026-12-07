import type { Campaign, PingMode, PingNode, PingTree } from '../types'
import { VERTICALS } from '../types'
import { mulberry32, range } from '../lib/prng'
import { nth } from './static'

const SILENT = new Set([1, 2, 11, 12, 13, 28])
const REDIRECT = new Set([3, 4, 6, 7, 9, 15, 20, 24])

/** Production ids: 22 trees with gaps (#17-19, #22, #23, #25 do not exist). */
export const PING_TREE_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20, 21, 24, 26, 27, 28]

/** 22 trees. Modes: 8 Redirect, 6 Silent, 8 Standard. */
export function buildPingTrees(campaigns: Campaign[]): PingTree[] {
  const r = mulberry32(404)
  const trees: PingTree[] = []
  PING_TREE_IDS.forEach((id, idx) => {
    const vertical = nth(VERTICALS, idx)
    const mode: PingMode = SILENT.has(id) ? 'Silent' : REDIRECT.has(id) ? 'Redirect' : 'Standard'
    const pool = campaigns.filter((c) => c.vertical === vertical)
    const count = Math.min(pool.length, range(r, 3, 7))
    const start = range(r, 0, pool.length - 1)
    const nodes: PingNode[] = []
    for (let i = 0; i < count; i++) {
      const camp = nth(pool, start + i)
      const tier = Math.floor(i / 2) + 1
      const prevTierFirst = nodes.find((n) => n.tier === tier - 1)
      const last = i === count - 1
      nodes.push({
        id: `pt${id}-n${i + 1}`,
        campaignId: camp.id,
        tier,
        kind: last && mode === 'Redirect' ? 'redirect' : tier === 1 ? 'ping' : 'post',
        parentId: prevTierFirst?.id,
      })
    }
    trees.push({ id, name: `${vertical} ${mode} ${id}`, mode, vertical, nodes })
  })
  return trees
}
