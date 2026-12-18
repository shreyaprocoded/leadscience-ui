import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/classnames'

export function Field({ label, hint, error, htmlFor, className, children }: { label?: ReactNode; hint?: ReactNode; error?: string; htmlFor?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label && <label htmlFor={htmlFor} className="text-xs font-medium text-fg">{label}</label>}
      {children}
      {hint && !error && <div className="text-2xs text-muted">{hint}</div>}
      {error && <div className="text-2xs text-danger-fg" role="alert">{error}</div>}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; hint?: ReactNode; error?: string; inputSize?: 'sm' | 'md' }>(
  function Input({ label, hint, error, inputSize = 'md', className, id, ...rest }, ref) {
    const auto = useId()
    const iid = id ?? auto
    return (
      <Field label={label} hint={hint} error={error} htmlFor={iid} className={className}>
        <input ref={ref} id={iid} aria-invalid={!!error} className={cn('ctl w-full', inputSize === 'sm' && 'ctl-sm', error && 'border-danger-fg')} {...rest} />
      </Field>
    )
  },
)

export type Option = string | { value: string; label: string }
const optVal = (o: Option) => (typeof o === 'string' ? o : o.value)
const optLabel = (o: Option) => (typeof o === 'string' ? o : o.label)

export interface SelectProps {
  options: Option[]
  value: string
  onChange: (v: string) => void
  label?: ReactNode
  placeholder?: string
  size?: 'sm' | 'md'
  className?: string
  id?: string
  disabled?: boolean
  'aria-label'?: string
}

/** Native select, styled. */
export function Select({ options, value, onChange, label, placeholder, size = 'md', className, id, disabled, ...aria }: SelectProps) {
  const auto = useId()
  const sid = id ?? auto
  return (
    <Field label={label} htmlFor={sid} className={className}>
      <div className="relative">
        <select
          id={sid}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={cn('ctl w-full appearance-none pr-7', size === 'sm' && 'ctl-sm')}
          aria-label={aria['aria-label']}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={optVal(o)} value={optVal(o)}>{optLabel(o)}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden />
      </div>
    </Field>
  )
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 text-sm', disabled && 'cursor-not-allowed opacity-50')}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative h-5 w-9 rounded-full border border-border transition-colors', checked ? 'bg-primary' : 'bg-surface-2')}
      >
        <span className={cn('absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-4')} />
      </button>
      <span aria-hidden>{label}</span>
    </label>
  )
}

export function Checkbox({ checked, onChange, label, disabled, className }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean; className?: string }) {
  return (
    <label className={cn('inline-flex items-center gap-2 text-sm', disabled ? 'opacity-60' : 'cursor-pointer', className)}>
      <input type="checkbox" checked={checked} disabled={disabled} aria-label={label} onChange={(e) => onChange(e.target.checked)} className="h-3.5 w-3.5 accent-[rgb(var(--primary))]" />
      {label && <span>{label}</span>}
    </label>
  )
}
