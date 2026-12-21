"use client";
import { useState, type FormEvent } from 'react'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { DOMAINS, fromLocalInput } from '@/lib/demos/nerve-dept-content'
import { publicLead } from '@/lib/demos/nerve-dept-content-work'
import { Link, useParams } from '../../../main/host'
import { useData, useStep } from '../hooks'
import { TOUCH } from '../shell/Layout'

/** The form people outside the team fill in. In the demo the Content Head opens it as a preview, and what is sent becomes a real lead. */
export default function PublicLeadForm() {
  const { token = '' } = useParams<{ token: string }>()
  const active = useData().settings.lead_token === token
  const [sent, setSent] = useState(false)
  const state = sent ? 'sent' : active ? 'ok' : 'dead'
  const [f, setF] = useState({ title: '', details: '', domain: 'Session / lecture', venue: '', starts: '', ends: '', contact_name: '', contact_phone: '', contact_email: '', organisation: '', speakers: '', audience: '' })
  const [coverage, setCoverage] = useState<string[]>([])
  const { run, error, setError } = useStep()
  const set = (k: keyof typeof f, v: string) => setF(cur => ({ ...cur, [k]: v }))

  function submit(e: FormEvent) {
    e.preventDefault()
    const starts_at = fromLocalInput(f.starts)
    if (!starts_at) return setError('When is it? Add the date and start time.')
    const ends_at = fromLocalInput(f.ends)
    if (ends_at && ends_at <= starts_at) return setError('The end time is before the start.')
    const { starts: _starts, ends: _ends, ...rest } = f
    void _starts; void _ends
    if (run((d, s) => publicLead(d, s, token, { ...rest, starts_at, ends_at, coverage }))) setSent(true)
  }

  return (
    <div className={`flex-1 overflow-y-auto bg-(--c-muted)/40 ${TOUCH}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 flex-wrap border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
        <span>Preview: this is what people outside the team see. What you send becomes a lead.</span>
        <Link to="/content/desk/leads" className="inline-flex items-center gap-1 font-medium underline @max-3xl:min-h-10"><ArrowLeft className="w-3.5 h-3.5" /> Back to Leads</Link>
      </div>
      <div className="max-w-xl mx-auto py-10 px-4">
        <p className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">Riverside University · Content Team</p>
        <h1 className="text-2xl text-(--c-foreground) mt-1">Tell us about something worth covering</h1>
        <p className="text-sm text-(--c-muted-foreground) mt-1">A session, a placement, an MoU, research, an achievement, the content team will see it straight away.</p>

        <div className="hub-card mt-5">
          {state === 'dead' && <p className="text-sm text-(--c-foreground)">This link is no longer active. Please ask the content team for the current one.</p>}
          {state === 'sent' && (
            <div className="text-center py-6 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="text-base text-(--c-foreground) font-medium">Thank you, the content team has it.</p>
              <p className="text-sm text-(--c-muted-foreground)">Once someone is assigned, we will email <span className="text-(--c-foreground) break-all">{f.contact_email}</span> with who is attending.</p>
              <button type="button" className="text-sm text-blue-600 underline" onClick={() => { setF(cur => ({ ...cur, title: '', details: '', venue: '', starts: '', ends: '', speakers: '', audience: '' })); setCoverage([]); setError(null); setSent(false) }}>Tell us about another</button>
            </div>
          )}
          {state === 'ok' && (
            <form onSubmit={submit} className="space-y-4">
              <h2 className="text-sm font-semibold text-(--c-foreground)">The event</h2>
              <div>
                <label className="hub-label" htmlFor="pl-title">What is happening? *</label>
                <input id="pl-title" className="hub-input" required minLength={3} value={f.title} onChange={e => set('title', e.target.value)} placeholder="Guest lecture by ... / Students placed at ... / MoU with ..." />
              </div>
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
                <div>
                  <label className="hub-label" htmlFor="pl-start">Starts *</label>
                  <input id="pl-start" type="datetime-local" className="hub-input" required value={f.starts} onChange={e => set('starts', e.target.value)} />
                </div>
                <div>
                  <label className="hub-label" htmlFor="pl-end">Ends</label>
                  <input id="pl-end" type="datetime-local" className="hub-input" min={f.starts || undefined} value={f.ends} onChange={e => set('ends', e.target.value)} />
                </div>
                <div>
                  <label className="hub-label" htmlFor="pl-domain">Kind</label>
                  <select id="pl-domain" className="hub-input" value={f.domain} onChange={e => set('domain', e.target.value)}>
                    {DOMAINS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="hub-label" htmlFor="pl-venue">Where *</label>
                  <input id="pl-venue" className="hub-input" required value={f.venue} onChange={e => set('venue', e.target.value)} placeholder="Building, hall or room" />
                </div>
              </div>
              <div>
                <label className="hub-label" htmlFor="pl-details">Details</label>
                <textarea id="pl-details" className="hub-input min-h-24" value={f.details} onChange={e => set('details', e.target.value)} placeholder="What it is about, the agenda, who to meet there" />
              </div>
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
                <div>
                  <label className="hub-label" htmlFor="pl-speakers">Speakers / guests</label>
                  <input id="pl-speakers" className="hub-input" maxLength={500} value={f.speakers} onChange={e => set('speakers', e.target.value)} placeholder="Name, designation" />
                </div>
                <div>
                  <label className="hub-label" htmlFor="pl-audience">How many people are expected?</label>
                  <input id="pl-audience" className="hub-input" maxLength={80} value={f.audience} onChange={e => set('audience', e.target.value)} placeholder="About 150 students" />
                </div>
              </div>
              <fieldset>
                <legend className="hub-label">What would you like from us?</legend>
                <div className="flex gap-x-5 gap-y-2 flex-wrap">
                  {['Report / article', 'Photographs', 'Interviews'].map(c => (
                    <label key={c} className="inline-flex items-center gap-2 text-sm text-(--c-foreground) py-1">
                      <input type="checkbox" className="w-4 h-4" checked={coverage.includes(c)} onChange={e => setCoverage(cur => e.target.checked ? [...cur, c] : cur.filter(x => x !== c))} /> {c}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="border-t border-(--c-border) pt-4">
                <h2 className="text-sm font-semibold text-(--c-foreground)">How to reach you</h2>
                <p className="text-xs text-(--c-muted-foreground) mt-0.5">We will email you who is attending from our team.</p>
              </div>
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
                <div>
                  <label className="hub-label" htmlFor="pl-name">Your name *</label>
                  <input id="pl-name" className="hub-input" required minLength={2} autoComplete="name" value={f.contact_name} onChange={e => set('contact_name', e.target.value)} />
                </div>
                <div>
                  <label className="hub-label" htmlFor="pl-org">Club / department</label>
                  <input id="pl-org" className="hub-input" autoComplete="organization" value={f.organisation} onChange={e => set('organisation', e.target.value)} />
                </div>
                <div>
                  <label className="hub-label" htmlFor="pl-email">Email *</label>
                  <input id="pl-email" type="email" className="hub-input" required autoComplete="email" value={f.contact_email} onChange={e => set('contact_email', e.target.value)} />
                </div>
                <div>
                  <label className="hub-label" htmlFor="pl-phone">Phone *</label>
                  <input id="pl-phone" type="tel" className="hub-input" required minLength={6} autoComplete="tel" value={f.contact_phone} onChange={e => set('contact_phone', e.target.value)} />
                </div>
              </div>
              {error && <p className="text-xs text-rose-600" role="alert">{error}</p>}
              <button type="submit" className="w-full text-sm px-3 py-2.5 rounded-lg bg-(--c-primary) text-(--c-primary-foreground) hover:bg-(--c-primary)/90 disabled:opacity-50">
                Send to the content team
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
