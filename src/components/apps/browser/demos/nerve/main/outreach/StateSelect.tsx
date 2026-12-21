"use client"
import { OUTREACH_STATES, canonicalState } from '@/lib/demos/nerve-main-states'

const STATES = OUTREACH_STATES.filter(s => s.kind === 'state').map(s => s.name)
const UNION_TERRITORIES = OUTREACH_STATES.filter(s => s.kind === 'ut').map(s => s.name)
const NATIONAL = OUTREACH_STATES.filter(s => s.kind === 'national').map(s => s.name)

export interface StateSelectProps {
  value: string
  onChange: (state: string) => void
  allowEmpty?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  className?: string
  id?: string
  'aria-label'?: string
}

export default function StateSelect({
  value, onChange, allowEmpty, placeholder = 'Choose a state…', disabled, required, className = 'hub-input', id,
  'aria-label': ariaLabel,
}: StateSelectProps) {
  const canonical = canonicalState(value)
  const unrecognised = canonical === null
  const selected = unrecognised ? value : canonical

  return (
    <select
      id={id}
      aria-label={ariaLabel}
      className={`${className}${unrecognised ? ' border-amber-400 bg-amber-50 text-amber-900' : ''}`}
      value={selected}
      disabled={disabled}
      required={required}
      aria-invalid={unrecognised || undefined}
      onChange={e => onChange(e.target.value)}
    >
      {allowEmpty !== undefined
        ? <option value="">{allowEmpty}</option>
        : <option value="" disabled>{placeholder}</option>}
      {unrecognised && (
        <option value={value} disabled>⚠ {value.trim()} (unrecognised — pick a state)</option>
      )}
      <optgroup label="States">
        {STATES.map(s => <option key={s} value={s}>{s}</option>)}
      </optgroup>
      <optgroup label="Union territories">
        {UNION_TERRITORIES.map(s => <option key={s} value={s}>{s}</option>)}
      </optgroup>
      <optgroup label="Not one state">
        {NATIONAL.map(s => <option key={s} value={s}>{s}</option>)}
      </optgroup>
    </select>
  )
}
