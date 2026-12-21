"use client";
import { Plus, Trash2 } from 'lucide-react'
import type { QrConfig, QrDestination, QrDestinationType, QrFormField, QrLink } from '@/lib/demos/nerve-dept-content-qrrules'
import { uid } from '../../../../session'
import { tiny } from './bits'

const TYPES: { value: QrDestinationType; label: string; hint: string }[] = [
  { value: 'url', label: 'Website / link', hint: 'Redirect to any web address' },
  { value: 'profile', label: 'Profile / link hub', hint: 'A phone-first page with link buttons' },
  { value: 'contact', label: 'Contact card', hint: 'Details and a contact file to save' },
  { value: 'file', label: 'File', hint: 'A document or download' },
  { value: 'form', label: 'Form', hint: 'Collect responses' },
]

const EMPTY: Record<QrDestinationType, QrDestination> = {
  url: { type: 'url', url: 'https://', config: {} }, profile: { type: 'profile', url: '', config: { displayName: '', links: [] } }, contact: { type: 'contact', url: '', config: { contact: {} } },
  file: { type: 'file', url: '', config: { file: { url: 'https://' } } }, form: { type: 'form', url: '', config: { form: { fields: [] } } },
}
export const emptyDestination = (type: QrDestinationType) => EMPTY[type]

export default function DestinationEditor({ value, onChange }: {
  value: QrDestination; onChange: (v: QrDestination) => void
}) {
  const cfg = value.config
  const setCfg = (patch: QrConfig) =>
    onChange({ ...value, config: { ...cfg, ...patch } })

  return (
    <div className="space-y-3">
      <div>
        <span className="hub-label">Destination type</span>
        <select aria-label="Destination type" className="hub-input" value={value.type}
          onChange={e => onChange(emptyDestination(e.target.value as QrDestinationType))}>
          {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <p className="text-[11px] text-(--c-muted-foreground) mt-1">{TYPES.find(t => t.value === value.type)?.hint}</p>
      </div>

      {value.type === 'url' && (
        <div>
          <span className="hub-label">Destination URL *</span>
          <input aria-label="Destination URL" className="hub-input" value={value.url}
            onChange={e => onChange({ ...value, url: e.target.value })} placeholder="https://riverside.demo/..." />
        </div>
      )}

      {value.type === 'profile' && (
        <div className="space-y-3">
          <div className="grid @2xl:grid-cols-2 gap-3">
            <div><span className="hub-label">Display name *</span>
              <input aria-label="Display name" className="hub-input" value={cfg.displayName ?? ''} onChange={e => setCfg({ displayName: e.target.value })} /></div>
            <div><span className="hub-label">Headline</span>
              <input aria-label="Headline" className="hub-input" value={cfg.headline ?? ''} onChange={e => setCfg({ headline: e.target.value })} placeholder="Dept. of Computer Science" /></div>
            <div className="@2xl:col-span-2"><span className="hub-label">Bio</span>
              <textarea aria-label="Bio" className="hub-input" rows={2} value={cfg.bio ?? ''} onChange={e => setCfg({ bio: e.target.value })} /></div>
            <div className="@2xl:col-span-2"><span className="hub-label">Avatar image URL</span>
              <input aria-label="Avatar image URL" className="hub-input" value={cfg.avatarUrl ?? ''} onChange={e => setCfg({ avatarUrl: e.target.value })} placeholder="https://..." /></div>
          </div>
          <LinkRows links={cfg.links ?? []} onChange={links => setCfg({ links })} />
        </div>
      )}

      {value.type === 'contact' && (
        <div className="grid @2xl:grid-cols-2 gap-3">
          {([['name', 'Name *'], ['title', 'Title'], ['org', 'Organisation'], ['email', 'Email'], ['phone', 'Phone'], ['website', 'Website'], ['address', 'Address']] as const).map(([k, label]) => (
            <div key={k} className={k === 'address' ? '@2xl:col-span-2' : ''}>
              <span className="hub-label">{label}</span>
              <input aria-label={label} className="hub-input" value={cfg.contact?.[k] ?? ''}
                onChange={e => setCfg({ contact: { ...cfg.contact, [k]: e.target.value } })} />
            </div>
          ))}
        </div>
      )}

      {value.type === 'file' && (
        <div className="grid @2xl:grid-cols-2 gap-3">
          <div className="@2xl:col-span-2"><span className="hub-label">File link (URL) *</span>
            <input aria-label="File link (URL)" className="hub-input" value={cfg.file?.url ?? ''} onChange={e => setCfg({ file: { ...cfg.file, url: e.target.value } })} placeholder="https://.../brochure.pdf" /></div>
          <div><span className="hub-label">Title</span>
            <input aria-label="Title" className="hub-input" value={cfg.file?.title ?? ''} onChange={e => setCfg({ file: { ...cfg.file, title: e.target.value } })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><span className="hub-label">Format</span>
              <input aria-label="Format" className="hub-input" value={cfg.file?.format ?? ''} onChange={e => setCfg({ file: { ...cfg.file, format: e.target.value } })} placeholder="PDF" /></div>
            <div><span className="hub-label">Size</span>
              <input aria-label="Size" className="hub-input" value={cfg.file?.sizeLabel ?? ''} onChange={e => setCfg({ file: { ...cfg.file, sizeLabel: e.target.value } })} placeholder="2.4 MB" /></div>
          </div>
        </div>
      )}

      {value.type === 'form' && (
        <div className="space-y-3">
          <div className="grid @2xl:grid-cols-2 gap-3">
            <div><span className="hub-label">Intro</span>
              <input aria-label="Intro" className="hub-input" value={cfg.form?.intro ?? ''} onChange={e => setCfg({ form: { ...cfg.form, intro: e.target.value } })} /></div>
            <div><span className="hub-label">Success message</span>
              <input aria-label="Success message" className="hub-input" value={cfg.form?.successMessage ?? ''} onChange={e => setCfg({ form: { ...cfg.form, successMessage: e.target.value } })} placeholder="Thank you. We will be in touch." /></div>
          </div>
          <FieldRows fields={cfg.form?.fields ?? []} onChange={fields => setCfg({ form: { ...cfg.form, fields } })} />
        </div>
      )}
    </div>
  )
}

function LinkRows({ links, onChange }: { links: QrLink[]; onChange: (l: QrLink[]) => void }) {
  const set = (i: number, patch: Partial<QrLink>) => onChange(links.map((l, j) => j === i ? { ...l, ...patch } : l))
  return (
    <div className="space-y-2">
      <span className="hub-label">Links</span>
      {links.map((l, i) => (
        <div key={i} className="flex gap-2 flex-wrap">
          <input className="hub-input !w-auto flex-1 basis-28 min-w-0" aria-label={`Link ${i + 1} label`} placeholder="Label" value={l.label} onChange={e => set(i, { label: e.target.value })} />
          <input className="hub-input !w-auto flex-[2] basis-40 min-w-0" aria-label={`Link ${i + 1} address`} placeholder="https://..." value={l.url} onChange={e => set(i, { url: e.target.value })} />
          <button type="button" onClick={() => onChange(links.filter((_, j) => j !== i))} aria-label="Remove" className="p-2 min-w-10 inline-flex items-center justify-center rounded-lg border border-(--c-border) hover:bg-(--c-accent)"><Trash2 className="w-4 h-4 text-(--c-muted-foreground)" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...links, { label: '', url: 'https://' }])}
        className={tiny}><Plus className="w-3.5 h-3.5" /> Add link</button>
    </div>
  )
}

function FieldRows({ fields, onChange }: { fields: QrFormField[]; onChange: (f: QrFormField[]) => void }) {
  const set = (i: number, patch: Partial<QrFormField>) => onChange(fields.map((f, j) => j === i ? { ...f, ...patch } : f))
  return (
    <div className="space-y-2">
      <span className="hub-label">Fields</span>
      {fields.map((f, i) => (
        <div key={f.key} className="flex gap-2 items-center flex-wrap">
          <input className="hub-input !w-auto flex-1 basis-40 min-w-0" aria-label={`Field ${i + 1} label`} placeholder="Field label" value={f.label} onChange={e => set(i, { label: e.target.value })} />
          <select className="hub-input !w-28" aria-label={`Field ${i + 1} type`} value={f.type} onChange={e => set(i, { type: e.target.value as QrFormField['type'] })}>
            <option value="text">Text</option><option value="email">Email</option><option value="tel">Phone</option><option value="textarea">Long text</option>
          </select>
          <label className="text-xs text-(--c-muted-foreground) inline-flex items-center gap-1">
            <input type="checkbox" checked={f.required} onChange={e => set(i, { required: e.target.checked })} /> Required
          </label>
          <button type="button" onClick={() => onChange(fields.filter((_, j) => j !== i))} aria-label="Remove" className="p-2 min-w-10 inline-flex items-center justify-center rounded-lg border border-(--c-border) hover:bg-(--c-accent)"><Trash2 className="w-4 h-4 text-(--c-muted-foreground)" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...fields, { key: uid(), label: '', type: 'text', required: false }])}
        className={tiny}><Plus className="w-3.5 h-3.5" /> Add field</button>
    </div>
  )
}
