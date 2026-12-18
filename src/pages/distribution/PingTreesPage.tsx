import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Badge, DataTable, EmptyState, PageShell, StatusPill, Tabs, type Column } from '../../components'
import { useFixtures } from '../../hooks/useFixtures'
import type { PingTree } from '../../types'
import { MODE_TONE, PingTreeCanvas } from './PingTreeCanvas'

type ModeFilter = 'All' | 'Redirect' | 'Silent'
type View = 'list' | 'canvas'

interface TreeRow {
  tree: PingTree
  campaigns: number
  status: 'Active' | 'Paused'
}

const EMPTY = 'No ping trees yet.'
const EMPTY_HINT = 'Ping trees decide the order buyers are offered a lead.'
const FILTERED_EMPTY = 'No ping trees match this filter.'

const columns: Column<TreeRow>[] = [
  { id: 'name', header: 'Name', sortable: true, cell: (r) => r.tree.name, csv: (r) => r.tree.name },
  { id: 'id', header: 'ID', sortable: true, cell: (r) => <span className="font-mono text-xs">#{r.tree.id}</span>, csv: (r) => `#${r.tree.id}`, sortValue: (r) => r.tree.id },
  { id: 'mode', header: 'Mode', sortable: true, cell: (r) => <Badge tone={MODE_TONE[r.tree.mode]}>{r.tree.mode}</Badge>, csv: (r) => r.tree.mode },
  { id: 'vertical', header: 'Vertical', sortable: true, cell: (r) => r.tree.vertical, csv: (r) => r.tree.vertical },
  { id: 'nodes', header: 'Nodes', align: 'right', sortable: true, cell: (r) => r.tree.nodes.length, sortValue: (r) => r.tree.nodes.length },
  { id: 'campaigns', header: 'Campaigns', align: 'right', sortable: true, cell: (r) => r.campaigns, sortValue: (r) => r.campaigns },
  { id: 'status', header: 'Status', sortable: true, cell: (r) => <StatusPill status={r.status} />, csv: (r) => r.status },
]

export function PingTreesPage() {
  const fx = useFixtures()
  const [params, setParams] = useSearchParams()
  const [mode, setMode] = useState<ModeFilter>('All')
  const view: View = params.get('tab') === 'canvas' ? 'canvas' : 'list'

  const rows = useMemo<TreeRow[]>(() => {
    const status = new Map(fx.campaigns.map((c) => [c.id as string, c.status] as const))
    return fx.pingTrees.map((tree): TreeRow => {
      const ids = new Set(tree.nodes.map((n) => n.campaignId as string))
      return { tree, campaigns: ids.size, status: [...ids].some((id) => status.get(id) === 'Active') ? 'Active' : 'Paused' }
    })
  }, [fx])

  const shown = mode === 'All' ? rows : rows.filter((r) => r.tree.mode === mode)
  const trees = shown.map((r) => r.tree)
  const selected = trees.find((t) => t.id === Number(params.get('tree'))) ?? trees[0]
  const countOf = (m: PingTree['mode']) => rows.filter((r) => r.tree.mode === m).length

  const go = (next: { view?: View; tree?: number }) => {
    const p = new URLSearchParams(params)
    if (next.view) {
      if (next.view === 'list') p.delete('tab')
      else p.set('tab', 'canvas')
    }
    if (next.tree !== undefined) p.set('tree', String(next.tree))
    setParams(p, { replace: true })
  }

  return (
    <PageShell description="Each tree sets the order campaigns are pinged and posted. Open a tree to see its diagram.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<View>
          label="View"
          tabs={[{ id: 'list', label: 'List' }, { id: 'canvas', label: 'Canvas' }]}
          value={view}
          onChange={(v) => go({ view: v })}
        />
        <Tabs<ModeFilter>
          label="Mode"
          size="sm"
          tabs={[
            { id: 'All', label: 'All', count: rows.length },
            { id: 'Redirect', label: 'Redirect', count: countOf('Redirect') },
            { id: 'Silent', label: 'Silent', count: countOf('Silent') },
          ]}
          value={mode}
          onChange={setMode}
        />
      </div>

      {view === 'list' ? (
        <DataTable
          columns={columns}
          rows={shown}
          rowKey={(r) => String(r.tree.id)}
          onRowClick={(r) => go({ view: 'canvas', tree: r.tree.id })}
          defaultSort={{ id: 'id', dir: 'asc' }}
          emptyText={EMPTY}
          emptyHint={EMPTY_HINT}
          filtered={rows.length > 0 && mode !== 'All'}
          filteredEmptyText={FILTERED_EMPTY}
        />
      ) : selected ? (
        <PingTreeCanvas trees={trees} selected={selected} onSelect={(id) => go({ tree: id })} />
      ) : (
        <div className="rounded-card border border-border bg-surface">
          {rows.length === 0 ? <EmptyState title={EMPTY} hint={EMPTY_HINT} /> : <EmptyState title={FILTERED_EMPTY} />}
        </div>
      )}
    </PageShell>
  )
}
