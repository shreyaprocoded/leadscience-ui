import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import {
  Button, ConfirmModal, DataTable, FormModal, PageShell, RowMenu, type Column, type FormField, type FormValues,
} from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { int } from '../../lib/format'
import { COLOR_TOKENS, type ColorToken, type Label, type LabelId, type LabelKind } from '../../types'

interface KindConfig {
  noun: 'label' | 'tag'
  /** Plural entity that carries the label, used in usage copy. */
  entity: string
  /** List page that accepts `?label=` or `?tag=`. */
  listPath: string
}

const KINDS: Record<LabelKind, KindConfig> = {
  'buyer-labels': { noun: 'label', entity: 'buyers', listPath: '/buyers' },
  'buyer-tags': { noun: 'tag', entity: 'buyers', listPath: '/buyers' },
  'campaign-tags': { noun: 'tag', entity: 'campaigns', listPath: '/campaigns' },
  'channel-labels': { noun: 'label', entity: 'channels', listPath: '/channel' },
  'publisher-labels': { noun: 'label', entity: 'publishers', listPath: '/publisher' },
  'publisher-tags': { noun: 'tag', entity: 'publishers', listPath: '/publisher' },
}

const SWATCH: Record<ColorToken, string> = {
  green: '#16a34a', blue: '#2b86d9', orange: '#f28c28', red: '#dc2626', purple: '#7c3aed', teal: '#0d9488', grey: '#8a8a82', yellow: '#eab308',
}

let seq = 0

export function LabelsPage({ kind }: { kind: LabelKind }) {
  const fixtures = useFixtures()
  const toast = useToast()
  const cfg = KINDS[kind]
  const seed = useMemo(() => fixtures.labels.filter((l) => l.kind === kind), [fixtures.labels, kind])
  const [items, setItems] = useLocalList<Label>(seed)
  const [editing, setEditing] = useState<Label | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Label | null>(null)

  const Noun = cfg.noun === 'label' ? 'Label' : 'Tag'
  const fields: FormField[] = [
    { id: 'name', label: 'Name', type: 'text', required: true },
    { id: 'color', label: 'Color', type: 'select', required: true, options: [...COLOR_TOKENS] },
  ]

  const submit = (v: FormValues) => {
    const name = String(v.name).trim()
    const color = (COLOR_TOKENS as readonly string[]).includes(String(v.color)) ? (v.color as ColorToken) : 'grey'
    if (editing === 'new') {
      setItems((l) => [...l, { id: `lbl-new-${++seq}` as LabelId, kind, name, color, usageCount: 0 }])
      toast({ title: `${Noun} added (demo)`, body: name })
    } else if (editing) {
      const id = editing.id
      setItems((l) => l.map((x) => (x.id === id ? { ...x, name, color } : x)))
      toast({ title: `${Noun} updated (demo)`, body: name })
    }
  }

  const columns: Column<Label>[] = [
    { id: 'name', header: 'Name', cell: (l) => <span className="font-medium">{l.name}</span>, sortable: true, csv: (l) => l.name },
    {
      id: 'color', header: 'Color', csv: (l) => l.color,
      cell: (l) => (
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full border border-border" style={{ backgroundColor: SWATCH[l.color] }} aria-hidden />
          <span className="font-mono text-xs text-muted">{l.color}</span>
        </span>
      ),
    },
    {
      id: 'usage', header: 'Usage', align: 'right', sortable: true, sortValue: (l) => l.usageCount,
      cell: (l) =>
        l.usageCount > 0 ? (
          <Link to={`${cfg.listPath}?${cfg.noun}=${encodeURIComponent(l.id)}`} className="text-primary hover:underline" onClick={(e) => e.stopPropagation()}>
            {int(l.usageCount)} {cfg.entity}
          </Link>
        ) : (
          <span className="text-muted">0 {cfg.entity}</span>
        ),
    },
    {
      id: 'actions', header: 'Actions', align: 'right',
      cell: (l) => (
        <RowMenu
          label={`Actions for ${l.name}`}
          items={[
            { label: 'Edit', onClick: () => setEditing(l) },
            { label: 'Delete', tone: 'danger', onClick: () => setDeleting(l) },
          ]}
        />
      ),
    },
  ]

  const addLabel = `Add ${cfg.noun}`
  return (
    <PageShell actions={<Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>{addLabel}</Button>}>
      <DataTable
        columns={columns}
        rows={items}
        rowKey={(l) => l.id}
        emptyText={cfg.noun === 'label' ? 'No labels yet.' : 'No tags yet.'}
        emptyAction={{ label: addLabel, onClick: () => setEditing('new') }}
      />
      <div className="text-xs text-muted num">{items.length} {cfg.noun}{items.length === 1 ? '' : 's'}</div>

      <FormModal
        open={editing !== null}
        title={editing === 'new' ? addLabel : `Edit ${cfg.noun}`}
        fields={fields}
        initial={editing && editing !== 'new' ? { name: editing.name, color: editing.color } : { color: 'green' }}
        submitLabel={editing === 'new' ? addLabel : 'Save'}
        onSubmit={submit}
        onClose={() => setEditing(null)}
      />
      <ConfirmModal
        open={deleting !== null}
        title={`Delete ${cfg.noun}`}
        tone="danger"
        confirmLabel={`Delete ${cfg.noun}`}
        body={
          deleting && (
            <>
              <p>Delete <span className="font-medium">{deleting.name}</span>?</p>
              {deleting.usageCount > 0 ? (
                <p className="mt-2 text-muted">
                  Used by {int(deleting.usageCount)} {deleting.usageCount === 1 ? cfg.entity.replace(/s$/, '') : cfg.entity}. They will lose this {cfg.noun}.
                </p>
              ) : (
                <p className="mt-2 text-muted">Not used anywhere yet.</p>
              )}
            </>
          )
        }
        onConfirm={() => {
          if (!deleting) return
          const { id, name } = deleting
          setItems((l) => l.filter((x) => x.id !== id))
          toast({ title: `${Noun} deleted (demo)`, body: name })
        }}
        onClose={() => setDeleting(null)}
      />
    </PageShell>
  )
}
