import { useMemo, useState } from 'react'
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { Badge, Button, Drawer, StatusPill, type Tone } from '../../components'
import { useFixtures } from '../../hooks/useFixtures'
import { cn } from '../../lib/classnames'
import { DASH, money } from '../../lib/format'
import type { PingMode, PingNode, PingTree } from '../../types'

export const MODE_TONE: Record<PingMode, Tone> = { Redirect: 'success', Silent: 'warn', Standard: 'ok' }

const NODE_W = 208
const NODE_H = 76
const COL_GAP = 72
const ROW_GAP = 20
const PAD = 24
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const SOURCE_ID = '__source'

interface Box { id: string; x: number; y: number }

/** Column 0 is the incoming lead; each tier gets its own column, nodes stacked and centred vertically. */
function layout(nodes: PingNode[]) {
  const tiers = [...new Set(nodes.map((n) => n.tier))].sort((a, b) => a - b)
  const columns: string[][] = [[SOURCE_ID], ...tiers.map((t) => nodes.filter((n) => n.tier === t).map((n) => n.id))]
  const maxRows = Math.max(...columns.map((c) => c.length))
  const height = PAD * 2 + maxRows * NODE_H + (maxRows - 1) * ROW_GAP
  const width = PAD * 2 + columns.length * NODE_W + (columns.length - 1) * COL_GAP
  const boxes = new Map<string, Box>()
  columns.forEach((ids, c) => {
    const colH = ids.length * NODE_H + (ids.length - 1) * ROW_GAP
    const top = (height - colH) / 2
    ids.forEach((id, i) => boxes.set(id, { id, x: PAD + c * (NODE_W + COL_GAP), y: top + i * (NODE_H + ROW_GAP) }))
  })
  const edges = nodes.flatMap((n) => {
    const from = boxes.get(n.parentId ?? SOURCE_ID) ?? boxes.get(SOURCE_ID)
    const to = boxes.get(n.id)
    if (!from || !to) return []
    const x1 = from.x + NODE_W
    const y1 = from.y + NODE_H / 2
    const x2 = to.x
    const y2 = to.y + NODE_H / 2
    const mid = (x1 + x2) / 2
    return [{ id: n.id, d: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}` }]
  })
  return { width, height, boxes, edges }
}

/** Left rail of trees, right diagram of the selected tree. */
export function PingTreeCanvas({ trees, selected, onSelect }: { trees: PingTree[]; selected: PingTree; onSelect: (id: number) => void }) {
  const fx = useFixtures()
  const [zoom, setZoom] = useState(1)
  const [openNode, setOpenNode] = useState<PingNode | undefined>()
  const campaigns = useMemo(() => new Map(fx.campaigns.map((c) => [c.id as string, c] as const)), [fx])
  const buyers = useMemo(() => new Map(fx.buyers.map((b) => [b.id as string, b] as const)), [fx])
  const { width, height, boxes, edges } = useMemo(() => layout(selected.nodes), [selected])
  const zi = ZOOMS.indexOf(zoom)

  const describe = (n: PingNode) => {
    const camp = campaigns.get(n.campaignId)
    const buyer = camp ? buyers.get(camp.buyerId) : undefined
    return { camp, buyer, name: camp?.name ?? 'Unknown campaign', buyerName: buyer?.name ?? DASH, bid: camp ? money(camp.bid) : DASH }
  }
  const open = openNode ? describe(openNode) : undefined
  const parent = openNode?.parentId ? selected.nodes.find((n) => n.id === openNode.parentId) : undefined

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <nav aria-label="Ping trees" className="shrink-0 overflow-hidden rounded-card border border-border bg-surface lg:w-60">
        <ul className="max-h-[560px] overflow-y-auto py-1">
          {trees.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                aria-current={t.id === selected.id}
                onClick={() => onSelect(t.id)}
                className={cn('flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-surface-2', t.id === selected.id && 'bg-surface-2 font-medium')}
              >
                <span className="num w-8 shrink-0 font-mono text-xs text-muted">#{t.id}</span>
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-label={`Ping tree #${selected.id}`} className="min-w-0 flex-1 rounded-card border border-border bg-surface">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-mono text-xs text-muted">#{selected.id}</span>
            <span className="font-medium">{selected.name}</span>
            <Badge tone={MODE_TONE[selected.mode]}>{selected.mode}</Badge>
            <span className="text-muted">{selected.nodes.length} nodes</span>
          </div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" aria-label="Zoom out" disabled={zi <= 0} onClick={() => setZoom(ZOOMS[zi - 1] ?? zoom)}><ZoomOut className="h-4 w-4" /></Button>
            <span className="num w-12 text-center text-xs text-muted" aria-live="polite">{Math.round(zoom * 100)}%</span>
            <Button size="sm" variant="ghost" aria-label="Zoom in" disabled={zi >= ZOOMS.length - 1} onClick={() => setZoom(ZOOMS[zi + 1] ?? zoom)}><ZoomIn className="h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" icon={RotateCcw} disabled={zoom === 1} onClick={() => setZoom(1)}>Reset</Button>
          </div>
        </header>
        <div className="overflow-auto bg-bg/60">
          <div style={{ width: width * zoom, height: height * zoom }}>
            <div className="relative origin-top-left" style={{ width, height, transform: `scale(${zoom})` }}>
              <svg className="absolute inset-0" width={width} height={height} aria-hidden>
                {edges.map((e) => <path key={e.id} d={e.d} fill="none" stroke="rgb(var(--muted))" strokeOpacity={0.5} strokeWidth={1.5} />)}
              </svg>
              {[...boxes.values()].map((b) => {
                const style = { left: b.x, top: b.y, width: NODE_W, height: NODE_H }
                if (b.id === SOURCE_ID)
                  return (
                    <div key={b.id} className="absolute flex flex-col justify-center rounded-card border border-dashed border-border bg-surface px-3 text-sm" style={style}>
                      <div className="font-medium">Lead received</div>
                      <div className="text-xs text-muted">{selected.vertical}</div>
                    </div>
                  )
                const node = selected.nodes.find((n) => n.id === b.id)
                if (!node) return null
                const d = describe(node)
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setOpenNode(node)}
                    aria-label={`Tier ${node.tier} ${node.kind}: ${d.name}`}
                    className="absolute flex flex-col justify-center gap-0.5 rounded-card border border-border bg-surface px-3 text-left text-sm shadow-sm hover:border-primary"
                    style={style}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{d.name}</span>
                      <Badge tone={node.kind === 'redirect' ? 'success' : 'ok'}>{node.kind}</Badge>
                    </div>
                    <div className="truncate text-xs text-muted">{d.buyerName}</div>
                    <div className="num text-xs">Bid {d.bid}</div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <Drawer open={!!openNode} onClose={() => setOpenNode(undefined)} title={open?.name ?? 'Node'}>
        {openNode && open && (
          <dl className="grid grid-cols-[120px_1fr] gap-x-3 gap-y-2 text-sm">
            <dt className="text-muted">Tree</dt><dd>#{selected.id} {selected.name}</dd>
            <dt className="text-muted">Node</dt><dd className="font-mono text-xs">{openNode.id}</dd>
            <dt className="text-muted">Tier</dt><dd className="num">{openNode.tier}</dd>
            <dt className="text-muted">Step</dt><dd>{openNode.kind}</dd>
            <dt className="text-muted">After</dt><dd>{parent ? describe(parent).name : 'Lead received'}</dd>
            <dt className="text-muted">Campaign</dt><dd>{open.name}</dd>
            <dt className="text-muted">Buyer</dt><dd>{open.buyerName}</dd>
            <dt className="text-muted">Vertical</dt><dd>{open.camp?.vertical ?? DASH}</dd>
            <dt className="text-muted">Bid</dt><dd className="num">{open.bid}</dd>
            <dt className="text-muted">Status</dt><dd>{open.camp ? <StatusPill status={open.camp.status} /> : DASH}</dd>
          </dl>
        )}
      </Drawer>
    </div>
  )
}
