"use client";
import { useState } from 'react'
import { ClipboardPaste, Layers } from 'lucide-react'
import { DOMAINS, SOURCE_LABEL, fromLocalInput, parseWhatsAppLead, toLocalInput, type Lead, type LeadInput, type LeadSource, type Priority } from '@/lib/demos/nerve-dept-content'
import { createLead, createSeries, updateLead } from '@/lib/demos/nerve-dept-content-work'
import { useData, useMe, useStep } from '../hooks'
import { useContent } from '../store'
import { ErrorLine, Modal, btn } from './Frame'

const BLANK: LeadInput = {
  title: '', details: '', domain: 'Session / lecture', venue: '', starts_at: '', ends_at: null,
  source: 'watcher_group', source_note: '', contact_name: '', contact_phone: '', contact_email: '', priority: 2, series_id: null,
}

/** A new lead, or changes to one. A forwarded message can fill it in. */
export function LeadForm({ initial, onClose, onSaved }: { initial?: Lead; onClose: () => void; onSaved: (id: string) => void }) {
  const series = useData().series
  const manager = useMe().can.assign
  const [f, setF] = useState<LeadInput>(() => initial ? Object.fromEntries(Object.keys(BLANK).map(k => [k, initial[k as keyof LeadInput]])) as unknown as LeadInput : BLANK)
  const [paste, setPaste] = useState('')
  const [pasted, setPasted] = useState(false)
  const { run, error, setError } = useStep()
  const [newSeries, setNewSeries] = useState('')
  const set = <K extends keyof LeadInput>(k: K, v: LeadInput[K]) => setF(cur => ({ ...cur, [k]: v }))

  function fill() {
    const p = parseWhatsAppLead(paste, new Date())
    setF(cur => ({ ...cur, title: p.title || cur.title, details: p.details, domain: p.domain, venue: p.venue || cur.venue,
      starts_at: p.starts_at ?? cur.starts_at, ends_at: p.ends_at ?? cur.ends_at, source: 'watcher_group' }))
    setPasted(true)
  }

  function addSeries() {
    if (run((d, s) => createSeries(d, s, newSeries, f.domain))) { set('series_id', useContent.getState().data.series[0].id); setNewSeries('') }
  }

  function save() {
    if (!f.title.trim()) return setError('Give the lead a title.')
    if (!f.starts_at) return setError('When is it? Add the date and start time.')
    if (run((d, s) => initial ? updateLead(d, s, initial.id, f) : createLead(d, s, f), initial ? 'Lead saved.' : 'Lead added.')) onSaved(initial?.id ?? useContent.getState().data.leads.at(-1)!.id)
  }

  return (
    <Modal title={initial ? 'Edit lead' : 'New lead'} onClose={onClose} wide
      footer={<>
        <button type="button" className={btn.secondary} onClick={onClose}>Cancel</button>
        <button type="button" className={btn.primary} onClick={save}>{initial ? 'Save' : 'Add lead'}</button>
      </>}>
      {!initial && (
        <div className="rounded-lg border border-dashed border-(--c-border) p-3 space-y-2 bg-(--c-muted)/30">
          <label className="hub-label flex items-center gap-1.5"><ClipboardPaste className="w-3.5 h-3.5" /> Paste from WhatsApp</label>
          <textarea className="hub-input min-h-20 text-sm" value={paste} onChange={e => { setPaste(e.target.value); setPasted(false) }}
            placeholder="Paste the message from the content research group: the title, date, time and venue are filled in for you." />
          <div className="flex items-center gap-2">
            <button type="button" className={btn.small} onClick={fill} disabled={!paste.trim()}>Fill in the form</button>
            {pasted && <span className="text-[11px] text-emerald-700">Filled in. Check the date and time below.</span>}
          </div>
        </div>
      )}
      <div>
        <label className="hub-label">Title *</label>
        <input className="hub-input" value={f.title} onChange={e => set('title', e.target.value)} placeholder="Guest lecture on patents, Faculty of Law" />
      </div>
      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
        <div>
          <label className="hub-label">Starts *</label>
          <input type="datetime-local" className="hub-input" value={toLocalInput(f.starts_at)} onChange={e => set('starts_at', fromLocalInput(e.target.value) ?? '')} />
        </div>
        <div>
          <label className="hub-label">Ends</label>
          <input type="datetime-local" className="hub-input" value={toLocalInput(f.ends_at)} onChange={e => set('ends_at', fromLocalInput(e.target.value))} />
        </div>
        <div>
          <label className="hub-label">Domain</label>
          <select className="hub-input" value={f.domain} onChange={e => set('domain', e.target.value)}>
            {DOMAINS.map(d => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="hub-label">Venue</label>
          <input className="hub-input" value={f.venue} onChange={e => set('venue', e.target.value)} placeholder="Seminar Hall, Faculty of Law" />
        </div>
        <div>
          <label className="hub-label">Where the lead came from</label>
          <select className="hub-input" value={f.source} onChange={e => set('source', e.target.value as LeadSource)}>
            {(['watcher_group', 'connection', 'self', 'other'] as LeadSource[]).map(s => <option key={s} value={s}>{SOURCE_LABEL[s]}</option>)}
            {f.source === 'public_link' && <option value="public_link">{SOURCE_LABEL.public_link}</option>}
          </select>
        </div>
        <div>
          <label className="hub-label">{f.source === 'connection' ? 'Who told you' : 'Source note'}</label>
          <input className="hub-input" value={f.source_note} onChange={e => set('source_note', e.target.value)} placeholder={f.source === 'connection' ? 'Dr. Rao, Robotics Club' : ''} />
        </div>
        <div>
          <label className="hub-label">Contact person</label>
          <input className="hub-input" value={f.contact_name} onChange={e => set('contact_name', e.target.value)} />
        </div>
        <div>
          <label className="hub-label">Contact number</label>
          <input className="hub-input" value={f.contact_phone} onChange={e => set('contact_phone', e.target.value)} inputMode="tel" />
        </div>
        <div className="@2xl:col-span-2">
          <label className="hub-label">Contact email</label>
          <input type="email" className="hub-input" value={f.contact_email} onChange={e => set('contact_email', e.target.value)} placeholder="They are emailed who is attending, once you assign people" />
        </div>
      </div>
      {manager && (
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <div>
            <label className="hub-label">Priority</label>
            <select className="hub-input" value={f.priority} onChange={e => set('priority', Number(e.target.value) as Priority)}>
              <option value={1}>Top: report this first</option>
              <option value={2}>Normal</option>
              <option value={3}>Low: when there is time</option>
            </select>
          </div>
          <div>
            <label className="hub-label flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Part of a multi-day event</label>
            <select className="hub-input" value={f.series_id ?? ''} onChange={e => set('series_id', e.target.value || null)}>
              <option value="">No, a one-off</option>
              {series.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <div className="flex gap-1.5 mt-1.5">
              <input className="hub-input text-xs" value={newSeries} onChange={e => setNewSeries(e.target.value)} placeholder="...or name a new one" />
              <button type="button" className={btn.small} onClick={addSeries} disabled={newSeries.trim().length < 3}>Add</button>
            </div>
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">Its reports wait until everyone&apos;s is in, then go to review together.</p>
          </div>
        </div>
      )}
      <div>
        <label className="hub-label">Details</label>
        <textarea className="hub-input min-h-24" value={f.details} onChange={e => set('details', e.target.value)} placeholder="Speakers, agenda, anything the person covering it should know" />
      </div>
      <ErrorLine error={error} />
    </Modal>
  )
}

