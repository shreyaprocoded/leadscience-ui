import { useEffect, useState, type FormEvent } from 'react'
import { Button, Checkbox, Field, Input, Modal, Select } from '../../components'
import { useFixtures } from '../../hooks/useFixtures'
import { formatISTTime, istDay, istDayStartMs, NOW_MS, toIso } from '../../lib/time'
import type { MassPause, MassPauseScope } from '../../types'

export const PAUSE_SCOPES: MassPauseScope[] = ['Buyer', 'Campaign', 'Publisher']
export const IST_NOTE = 'All times are in India time (IST).'

/** Target id to display name, for every scope. */
export function useTargetNames(): (scope: MassPauseScope, id: string) => string {
  const f = useFixtures()
  return (scope, id) => {
    const list = scope === 'Buyer' ? f.buyers : scope === 'Campaign' ? f.campaigns : f.publishers
    return list.find((x) => x.id === id)?.name ?? id
  }
}

/** `YYYY-MM-DDTHH:mm` in IST for an instant. */
const toLocalInput = (ms: number) => `${istDay(ms)}T${formatISTTime(ms).slice(0, 5)}`
/** Parse a `datetime-local` value as IST wall time. */
function parseIstInput(v: string): number | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(v)
  if (!m) return undefined
  return istDayStartMs(m[1]!) + Number(m[2]) * 3_600_000 + Number(m[3]) * 60_000
}

export function pauseState(startMs: number, endMs: number): MassPause['state'] {
  if (endMs <= NOW_MS) return 'Ended'
  return startMs > NOW_MS ? 'Scheduled' : 'Active'
}

interface Draft { scope: MassPauseScope | ''; targets: string[]; start: string; end: string; reason: string }

/** Shared by the Campaigns "Mass pause" button and the Mass pause page. Local state only. */
export function CreatePauseModal({ open, onClose, onCreate, defaultScope = '', defaultTargets = [] }: {
  open: boolean
  onClose: () => void
  onCreate: (p: MassPause) => void
  defaultScope?: MassPauseScope | ''
  defaultTargets?: string[]
}) {
  const f = useFixtures()
  const [d, setD] = useState<Draft>({ scope: '', targets: [], start: '', end: '', reason: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})

  useEffect(() => {
    if (!open) return
    setD({ scope: defaultScope, targets: defaultTargets, start: toLocalInput(NOW_MS), end: toLocalInput(NOW_MS + 2 * 3_600_000), reason: '' })
    setErrors({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const options =
    d.scope === 'Buyer' ? f.buyers : d.scope === 'Campaign' ? f.campaigns : d.scope === 'Publisher' ? f.publishers : []

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const startMs = parseIstInput(d.start)
    const endMs = parseIstInput(d.end)
    const errs: typeof errors = {}
    if (!d.scope) errs.scope = 'Scope is required.'
    if (d.targets.length === 0) errs.targets = 'Pick at least one target.'
    if (startMs === undefined) errs.start = 'Start is required.'
    if (endMs === undefined) errs.end = 'End is required.'
    else if (startMs !== undefined && endMs <= startMs) errs.end = 'End must be after start.'
    if (!d.reason.trim()) errs.reason = 'Reason is required.'
    setErrors(errs)
    if (Object.keys(errs).length || !d.scope || startMs === undefined || endMs === undefined) return
    onCreate({
      id: `mp-local-${Math.random().toString(36).slice(2, 8)}`,
      scope: d.scope,
      targetIds: d.targets,
      startsAt: toIso(startMs),
      endsAt: toIso(endMs),
      reason: d.reason.trim(),
      state: pauseState(startMs, endMs),
      createdBy: f.me.name,
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create pause"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="create-pause">Create pause</Button>
        </>
      }
    >
      <form id="create-pause" onSubmit={submit} noValidate className="space-y-3">
        <p className="text-xs text-muted">{IST_NOTE}</p>
        <Field error={errors.scope}>
          <Select
            label="Scope *"
            value={d.scope}
            placeholder="Select..."
            options={PAUSE_SCOPES}
            onChange={(v) => setD({ ...d, scope: v as MassPauseScope | '', targets: [] })}
          />
        </Field>
        <Field label="Targets *" error={errors.targets} hint={d.scope ? `${d.targets.length} selected` : 'Pick a scope first.'}>
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-ctl border border-border p-2">
            {options.length === 0 && <div className="text-xs text-muted">{d.scope ? `No ${d.scope.toLowerCase()}s to pause.` : 'No scope selected.'}</div>}
            {options.map((o) => (
              <Checkbox
                key={o.id}
                className="block"
                label={o.name}
                checked={d.targets.includes(o.id)}
                onChange={(on) => setD({ ...d, targets: on ? [...d.targets, o.id] : d.targets.filter((x) => x !== o.id) })}
              />
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Input type="datetime-local" label="Starts (IST) *" value={d.start} error={errors.start} onChange={(e) => setD({ ...d, start: e.target.value })} />
          <Input type="datetime-local" label="Ends (IST) *" value={d.end} error={errors.end} onChange={(e) => setD({ ...d, end: e.target.value })} />
        </div>
        <Input label="Reason *" value={d.reason} error={errors.reason} placeholder="for example Buyer billing review" onChange={(e) => setD({ ...d, reason: e.target.value })} />
      </form>
    </Modal>
  )
}
