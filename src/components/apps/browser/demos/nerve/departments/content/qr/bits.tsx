"use client";
/** Names, colours and small parts the QR pages share. */
import { useState, type ElementType, type ReactNode } from 'react'
import { Check, ClipboardList, Contact, Copy, FileText, Globe, User } from 'lucide-react'
import { publicUrl, stateOf, type QrCode, type QrDestinationType, type QrState } from '@/lib/demos/nerve-dept-content-qrrules'
import { renderStyledSvg, styleOf } from '@/lib/demos/nerve-dept-content-qrstyle'
import { copyText } from '../../../main/host'
import { useNow } from '../hooks'
import { svgSrc } from './artwork'

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
export const TYPE_META: Record<QrDestinationType, { label: string; short: string; icon: ElementType }> = {
  url: { label: 'Website link', short: 'Link', icon: Globe }, profile: { label: 'Profile', short: 'Profile', icon: User }, contact: { label: 'Contact card', short: 'Contact', icon: Contact },
  file: { label: 'File', short: 'File', icon: FileText }, form: { label: 'Form', short: 'Form', icon: ClipboardList },
}
const STATE_STYLE: Record<QrState, string> = {
  active: 'bg-emerald-100 text-emerald-700', paused: 'bg-amber-100 text-amber-800', expired: 'bg-rose-100 text-rose-700',
  archived: 'bg-(--c-muted) text-(--c-muted-foreground)', draft: 'bg-sky-100 text-sky-700', suspended: 'bg-rose-100 text-rose-700',
}
export const StateBadge = ({ state }: { state: QrState }) => <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${STATE_STYLE[state]}`}>{cap(state)}</span>
export const Chip = ({ children }: { children: ReactNode }) => <span className="text-[11px] px-2 py-0.5 rounded-full bg-(--c-muted) text-(--c-foreground) whitespace-nowrap">{children}</span>

export const solid = 'text-sm px-3.5 py-2 rounded-lg bg-indigo-600 text-white hover:opacity-90 disabled:opacity-40 inline-flex items-center justify-center gap-1.5 cursor-pointer'
export const plain = 'text-sm px-3.5 py-2 rounded-lg border border-(--c-border) text-(--c-foreground) hover:bg-(--c-accent) disabled:opacity-40 inline-flex items-center justify-center gap-1.5 cursor-pointer'
export const tiny = 'text-xs px-3 py-1.5 rounded-lg border border-(--c-border) text-(--c-foreground) hover:bg-(--c-accent) disabled:opacity-40 inline-flex items-center justify-center gap-1 cursor-pointer'

/** The real artwork: it scans to the code's own address. */
export const svgOf = (c: QrCode) => renderStyledSvg(publicUrl(c), styleOf(c.style), { title: c.title })
export const useCodeState = (c: QrCode) => stateOf(c, useNow().toISOString())
export function Artwork({ code, className }: { code: QrCode; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- the picture is made in this browser
  return <img src={svgSrc(svgOf(code))} alt={`QR code for ${code.title}`} className={className} />
}
export const CHECKS = 'bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]'

export function CopyLink({ text, className = plain, children }: { text: string; className?: string; children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  return (
    <button type="button" className={className} aria-label="Copy link" onBlur={() => setCopied(false)} onClick={() => { void copyText(text); setCopied(true) }}>
      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}{children && (copied ? 'Copied' : children)}
    </button>
  )
}

export function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: { id: T; label: string; icon?: ReactNode }[]; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map(o => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onPick(o.id)}
          className={`rounded-lg px-3 py-2 text-xs flex flex-col items-center gap-1 ${o.id === value ? 'bg-(--c-accent) text-(--c-foreground) font-medium ring-1 ring-(--c-border)' : 'text-(--c-muted-foreground) hover:bg-(--c-muted)'}`}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="inline-flex items-center justify-center !min-h-10 min-w-11">
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-indigo-600' : 'bg-(--c-muted-foreground)/40'}`}><span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} /></span>
    </button>
  )
}
