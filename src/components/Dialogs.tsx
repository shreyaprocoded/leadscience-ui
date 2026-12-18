import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'
import { Field, Input, Select, type Option } from './ui/Form'
import { Checkbox } from './ui/Form'

export function ConfirmModal({ open, title, body, confirmLabel = 'Confirm', tone = 'primary', onConfirm, onClose }: {
  open: boolean; title: string; body: ReactNode; confirmLabel?: string; tone?: 'primary' | 'danger'; onConfirm: () => void; onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="text-sm">{body}</div>
    </Modal>
  )
}

export type FormValue = string | string[]
export type FormValues = Record<string, FormValue>

export interface FormField {
  id: string
  label: string
  type: 'text' | 'email' | 'number' | 'select' | 'multiselect' | 'textarea' | 'datetime-local' | 'file'
  options?: Option[]
  required?: boolean
  placeholder?: string
  hint?: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Schema-driven modal form. Validates on submit, never touches the network.
 * `file` fields store the file name under `id` and the line count under `${id}:lines`.
 */
export function FormModal({ open, title, fields, initial, submitLabel, onSubmit, onClose }: {
  open: boolean; title: string; fields: FormField[]; initial?: FormValues; submitLabel: string; onSubmit: (v: FormValues) => void; onClose: () => void
}) {
  const [values, setValues] = useState<FormValues>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    const base: FormValues = {}
    fields.forEach((f) => { base[f.id] = f.type === 'multiselect' ? [] : f.type === 'select' ? '' : '' })
    setValues({ ...base, ...initial })
    setErrors({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const set = (id: string, v: FormValue) => setValues((s) => ({ ...s, [id]: v }))
  const str = (id: string) => (typeof values[id] === 'string' ? (values[id] as string) : '')
  const arr = (id: string) => (Array.isArray(values[id]) ? (values[id] as string[]) : [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    for (const f of fields) {
      const empty = f.type === 'multiselect' ? arr(f.id).length === 0 : str(f.id).trim() === ''
      if (f.required && empty) errs[f.id] = `${f.label} is required.`
      else if (f.type === 'email' && str(f.id) && !EMAIL.test(str(f.id))) errs[f.id] = 'Enter a valid email address.'
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    onSubmit(values)
    onClose()
  }

  const readFile = (id: string, file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : ''
      setValues((s) => ({ ...s, [id]: file.name, [`${id}:lines`]: String(text.split(/\r?\n/).filter(Boolean).length) }))
    }
    reader.readAsText(file)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="form-modal">{submitLabel}</Button>
        </>
      }
    >
      <form id="form-modal" onSubmit={submit} noValidate className="space-y-3">
        {fields.map((f) => {
          const err = errors[f.id]
          const label = f.required ? `${f.label} *` : f.label
          if (f.type === 'select')
            return <Select key={f.id} label={label} value={str(f.id)} options={f.options ?? []} placeholder="Select..." onChange={(v) => set(f.id, v)} />
          if (f.type === 'multiselect')
            return (
              <Field key={f.id} label={label} hint={f.hint} error={err}>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-ctl border border-border p-2">
                  {(f.options ?? []).map((o) => {
                    const v = typeof o === 'string' ? o : o.value
                    const l = typeof o === 'string' ? o : o.label
                    return (
                      <Checkbox key={v} label={l} checked={arr(f.id).includes(v)} onChange={(on) => set(f.id, on ? [...arr(f.id), v] : arr(f.id).filter((x) => x !== v))} className="block" />
                    )
                  })}
                </div>
              </Field>
            )
          if (f.type === 'textarea')
            return (
              <Field key={f.id} label={label} hint={f.hint} error={err} htmlFor={`f-${f.id}`}>
                <textarea id={`f-${f.id}`} rows={3} className="ctl h-auto w-full py-1.5" placeholder={f.placeholder} value={str(f.id)} onChange={(e) => set(f.id, e.target.value)} />
              </Field>
            )
          if (f.type === 'file')
            return (
              <Field key={f.id} label={label} hint={str(f.id) ? `${str(f.id)} · ${str(`${f.id}:lines`)} lines (read locally, nothing is uploaded)` : f.hint} error={err} htmlFor={`f-${f.id}`}>
                <input id={`f-${f.id}`} type="file" className="text-sm" onChange={(e) => readFile(f.id, e.target.files?.[0])} />
              </Field>
            )
          return <Input key={f.id} type={f.type} label={label} hint={f.hint} error={err} placeholder={f.placeholder} value={str(f.id)} onChange={(e) => set(f.id, e.target.value)} />
        })}
      </form>
    </Modal>
  )
}
