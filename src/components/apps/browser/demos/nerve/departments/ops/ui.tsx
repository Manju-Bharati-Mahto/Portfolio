"use client"
/** Shared furniture for the Branding Operations pages: page frame, tables, buttons, dialogs and fields. */
import { Children, useState, type ElementType, type ReactNode } from 'react'
import { AlertCircle, Search, X } from 'lucide-react'
import type { Style } from '@/lib/demos/nerve-dept-ops'
import { OpsError, type Change } from '@/lib/demos/nerve-dept-ops-rules'
import { Overlay, useSearchParams } from '../../main/host'
import { run } from './store'

/** Runs a change and keeps the reason when it is refused. */
export function useAct() {
  const [error, setError] = useState<string | null>(null)
  const act = (change: Change) => {
    try {
      run(change)
      setError(null)
      return true
    } catch (err) {
      if (!(err instanceof OpsError)) throw err
      setError(err.message)
      return false
    }
  }
  return { error, setError, act }
}

/** The search text lives in the address, so a link can open a page already searched. */
export function useSearchText(): [string, (v: string) => void] {
  const [params, setParams] = useSearchParams()
  return [params.get('q') ?? '', v => setParams(v ? { q: v } : {}, { replace: true })]
}

export const HEADING = 'text-[11px] uppercase tracking-widest text-(--c-muted-foreground) mb-2'
export const NOTE_BLUE = 'hub-card !bg-blue-50 !border-blue-200 text-xs text-blue-900'
export const NOTE_AMBER = 'hub-card !bg-amber-50 !border-amber-200 text-xs text-amber-900'
export const MUTED = 'text-xs text-(--c-muted-foreground)'

export function BoPage({ title, subtitle, icon: Icon, actions, children }: { title: string; subtitle?: string; icon: ElementType; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0"><Icon className="w-5 h-5 text-(--bp-700)" /></div>
          <div className="min-w-0">
            <h1 className="text-2xl text-(--c-foreground)">{title}</h1>
            {subtitle && <p className="text-sm text-(--c-muted-foreground)">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function BoError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="hub-card !bg-rose-50 !border-rose-200 flex items-start gap-2 text-sm text-rose-900">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <span>{message}</span>
    </div>
  )
}

export const BoEmpty = ({ children }: { children: ReactNode }) => <div className="hub-card text-center !py-12 text-sm text-(--c-muted-foreground)">{children}</div>

export const BoKpi = ({ label, value, accent }: { label: string; value: ReactNode; accent?: boolean }) => (
  <div className={`hub-card !py-3 ${accent ? '!border-amber-300 !bg-amber-50/50' : ''}`}>
    <div className="text-2xl text-(--c-foreground) leading-none tabular-nums">{value}</div>
    <div className="text-[11px] text-(--c-muted-foreground) mt-1.5">{label}</div>
  </div>
)

export const BoBadge = ({ style }: { style: Style }) => <span className={`hub-badge whitespace-nowrap ${style.cls}`}>{style.label}</span>
export const ActiveBadge = ({ active }: { active: boolean }) => <BoBadge style={active ? { label: 'Active', cls: 'bg-emerald-100 text-emerald-700' } : { label: 'Inactive', cls: 'bg-slate-100 text-slate-600' }} />

export function BoSearch({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative flex-1 min-w-[200px]">
      <Search className="w-4 h-4 text-(--c-muted-foreground) absolute left-3 top-1/2 -translate-y-1/2" />
      <input className="hub-input !pl-9" aria-label="Search" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
    </div>
  )
}

/** A filter. The empty choice is named after everything it would show. */
export function BoSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select aria-label={label} className="hub-input !py-1.5 text-xs !w-auto max-w-full @max-3xl:min-h-10" value={value} onChange={e => onChange(e.target.value)}>
      <option value="">{label}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}

/** These tables are wide by nature. They scroll in their own box, and on a narrow window the first column stays in view. */
export function BoTable({ head, children, empty }: { head: string[]; children: ReactNode; empty?: string }) {
  const rows = Children.toArray(children)
  return (
    <div className="hub-card overflow-x-auto">
      <table className="w-full text-xs @max-5xl:[&_tr>:first-child:not([colspan])]:sticky @max-5xl:[&_tr>:first-child:not([colspan])]:left-0 @max-5xl:[&_tr>:first-child:not([colspan])]:z-[1] @max-5xl:[&_tr>:first-child:not([colspan])]:bg-(--c-card)">
        <thead>
          <tr className="text-left text-(--c-muted-foreground) border-b border-(--c-border)">
            {head.map(h => <th key={h} scope="col" className="py-2 pr-3 font-medium whitespace-nowrap">{h || <span className="sr-only">Actions</span>}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows : <tr><td colSpan={head.length} className="py-10 text-center text-(--c-muted-foreground)">{empty ?? 'Nothing here yet.'}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
export const BoRow = ({ children, faded }: { children: ReactNode; faded?: boolean }) => <tr className={`border-b border-(--c-border)/60 last:border-0 align-top ${faded ? 'opacity-50' : ''}`}>{children}</tr>
export const BoCell = ({ children, strong, nowrap }: { children?: ReactNode; strong?: boolean; nowrap?: boolean }) => (
  <td className={`py-2.5 pr-3 ${strong ? 'text-(--c-foreground) font-medium' : 'text-(--c-muted-foreground)'} ${nowrap ? 'whitespace-nowrap' : ''}`}>{children}</td>
)

export function BoButton({ onClick, children, variant = 'primary', disabled, title, label }: {
  onClick: () => void; children: ReactNode; variant?: 'primary' | 'ghost' | 'danger' | 'success'; disabled?: boolean
  /** Hover text: usually why an action is unavailable */
  title?: string
  /** For a button that shows only an icon */
  label?: string
}) {
  const styles = {
    primary: 'bg-(--bp-600) text-(--c-primary-foreground) hover:opacity-90',
    ghost: 'border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent)',
    danger: 'border !border-rose-200 text-rose-600 hover:bg-rose-50',
    success: 'bg-emerald-600 text-white hover:opacity-90',
  }[variant]
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={title} aria-label={label}
      className={`text-xs px-3 py-1.5 rounded-lg font-medium whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 @max-3xl:min-h-10 @max-3xl:min-w-10 ${styles}`}>
      {children}
    </button>
  )
}

export function BoDialog({ title, onClose, children, footer, wide, error }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean; error?: string | null }) {
  return (
    <Overlay onClose={onClose} className="absolute inset-0 !m-0 z-50 bg-black/50 flex items-center justify-center p-4 nerve-overlay-in" onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`bg-(--c-card) rounded-xl border border-(--c-border) w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-full flex flex-col animate-scale-in`}>
        <div className="flex items-start justify-between p-4 border-b border-(--c-border) shrink-0">
          <h2 className="text-base text-(--c-foreground)">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 -m-1 @max-3xl:p-3 rounded-lg hover:bg-(--c-accent) text-(--c-muted-foreground)"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-3 overflow-y-auto min-h-0">{error && <BoError message={error} />}{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 flex-wrap p-4 border-t border-(--c-border) shrink-0">{footer}</div>}
      </div>
    </Overlay>
  )
}

export function BoField({ label, children, hint, group }: { label: string; children: ReactNode; hint?: string; /** Holds more than one control */ group?: boolean }) {
  const Tag = group ? 'div' : 'label'
  return (
    <div className="min-w-0">
      <Tag className="block"><span className="hub-label">{label}</span>{children}</Tag>
      {hint && <p className="text-[11px] text-(--c-muted-foreground) mt-1">{hint}</p>}
    </div>
  )
}

export const BoInput = ({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void; type?: string; placeholder?: string; min?: number; step?: string; list?: string }) => (
  <input className="hub-input" value={value} onChange={e => onChange(e.target.value)} {...rest} />
)
export const BoText = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) => (
  <textarea className="hub-input min-h-16" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
)
export const BoPick = ({ value, onChange, empty, options }: { value: string; onChange: (v: string) => void; empty?: string; options: [string, string][] }) => (
  <select className="hub-input" value={value} onChange={e => onChange(e.target.value)}>
    {empty && <option value="">{empty}</option>}
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
)
/** A whole number of at least one. The box may be emptied while typing a new one. */
export function BoCount({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value))
  return <input type="number" min={1} className="hub-input" value={text} onChange={e => { setText(e.target.value); onChange(Math.max(1, Math.round(Number(e.target.value)) || 1)) }} onBlur={() => setText(String(value))} />
}
