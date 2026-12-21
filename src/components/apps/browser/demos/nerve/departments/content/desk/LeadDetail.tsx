"use client";
import { useState } from 'react'
import { AlertTriangle, Clock, Mail, MapPin, Trash2, UserPlus } from 'lucide-react'
import { ROLE_LABEL, SOURCE_LABEL, fmtTime, fmtWhen, fromLocalInput, type AssignmentRole, type Lead } from '@/lib/demos/nerve-dept-content'
import { clashesFor, fullLead, nameOf } from '@/lib/demos/nerve-dept-content-desk'
import { assign, deleteLead, tellContact, unassign, updateLead } from '@/lib/demos/nerve-dept-content-work'
import { ask } from '../../../main/host'
import { useData, useMe, useNow, useStep } from '../hooks'
import { ErrorLine, Modal, PriorityBadge, StatusBadge, activityText, btn } from './Frame'
import { TopicHistory } from './History'
import { LeadForm } from './LeadForm'

/** One lead: what it is, who is going, and everything that happened to it. */
export function LeadDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const me = useMe()
  const data = useData()
  const record = data.leads.find(l => l.id === id)
  const lead = record && fullLead(data, record)
  const activity = data.activity.filter(a => a.lead_id === id && (!a.report_id || data.reports.find(r => r.id === a.report_id)?.author_id === me.id)).toReversed()
  const [editing, setEditing] = useState(false)
  const [dropping, setDropping] = useState(false)
  const [reason, setReason] = useState('')
  const { run, error } = useStep()
  const manager = me.can.assign
  const canEdit = manager || (lead?.created_by === me.id && lead?.status === 'new')

  function setStatus(status: 'dropped' | 'new') {
    if (run((d, s) => updateLead(d, s, id, { status, drop_reason: status === 'dropped' ? reason : '' }), status === 'dropped' ? 'Marked as not covering.' : 'Back on the list.')) setDropping(false)
  }
  async function remove() {
    if (lead && await ask(`Delete "${lead.title}"? Its reports go with it.`) && run((d, s) => deleteLead(d, s, id), 'Lead deleted.')) onClose()
  }

  if (editing && lead) {
    return <LeadForm initial={lead} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />
  }

  return (
    <Modal title={lead?.title ?? 'Lead'} onClose={onClose} wide
      footer={lead && <>
        {manager && <button type="button" className={btn.secondary} onClick={remove}><Trash2 className="w-4 h-4" /> Delete</button>}
        {manager && lead.status !== 'dropped' && <button type="button" className={btn.secondary} onClick={() => setDropping(d => !d)}>Not covering</button>}
        {manager && lead.status === 'dropped' && <button type="button" className={btn.secondary} onClick={() => setStatus('new')}>Cover it after all</button>}
        {canEdit && <button type="button" className={btn.primary} onClick={() => setEditing(true)}>Edit</button>}
      </>}>
      <ErrorLine error={error} />
      {!lead ? <p className="text-sm text-(--c-muted-foreground)">This lead has been deleted.</p> : <>
        <div className="flex items-center gap-2 flex-wrap text-sm">
          <span className="inline-flex items-center gap-1 text-(--c-foreground)"><Clock className="w-3.5 h-3.5" /> {fmtWhen(lead.starts_at)}{lead.ends_at &&` – ${fmtTime(lead.ends_at)}`}</span>
          {lead.venue && <span className="inline-flex items-center gap-1 text-(--c-muted-foreground)"><MapPin className="w-3.5 h-3.5" /> {lead.venue}</span>}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="hub-badge bg-blue-100 text-blue-700">{lead.domain}</span>
          <PriorityBadge priority={lead.priority} />
          {lead.series_name && <span className="hub-badge bg-indigo-100 text-indigo-700">{lead.series_name}</span>}
          <span className="hub-badge bg-(--c-muted) text-(--c-muted-foreground)">{SOURCE_LABEL[lead.source]}{lead.source_note && `: ${lead.source_note}`}</span>
          {lead.status === 'dropped' && <span className="hub-badge bg-(--c-muted) text-(--c-muted-foreground)">Not covering{lead.drop_reason && `: ${lead.drop_reason}`}</span>}
        </div>
        {(lead.contact_name || lead.contact_phone || lead.contact_email) && (
          <p className="text-xs text-(--c-muted-foreground)">Contact: {[lead.contact_name, lead.contact_phone, lead.contact_email].filter(Boolean).join(" · ")}</p>
        )}
        {lead.details && <p className="text-sm text-(--c-foreground) whitespace-pre-line bg-(--c-muted)/30 rounded-lg p-3 max-h-48 overflow-y-auto">{lead.details}</p>}

        {dropping && (
          <div className="rounded-lg border border-(--c-border) p-3 space-y-2">
            <label className="hub-label">Why aren&apos;t we covering it?</label>
            <input className="hub-input" value={reason} onChange={e => setReason(e.target.value)} placeholder="Cancelled / clashes with convocation / not university-level" />
            <button type="button" className={btn.small} onClick={() => setStatus('dropped')}>Mark as not covering</button>
          </div>
        )}

        <section className="space-y-2">
          <h3 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">Who is going</h3>
          {lead.assignments.length === 0 && <p className="text-sm text-(--c-muted-foreground)">Nobody yet.</p>}
          {lead.assignments.map(a => (
            <div key={a.id} className="flex items-center gap-2 flex-wrap rounded-lg border border-(--c-border) px-3 py-2">
              <span className="text-sm text-(--c-foreground) font-medium">{a.user_name}</span>
              <span className="text-[11px] text-(--c-muted-foreground)">{ROLE_LABEL[a.role]}{a.slot_start &&` · ${fmtTime(a.slot_start)}${a.slot_end ? `–${fmtTime(a.slot_end)}` : ''}`}</span>
              <StatusBadge status={a.report_status} />
              <span className="text-[11px] text-(--c-muted-foreground)">report due {fmtWhen(a.due_at)}</span>
              {manager && a.report_status === 'draft' && (
                <button type="button" className="ml-auto text-[11px] text-rose-600 hover:underline"
                  onClick={() => run((d, s) => unassign(d, s, a.id), `${a.user_name} is off this lead.`)}>
                  Remove
                </button>
              )}
            </div>
          ))}
          {manager && <ContactNotice lead={lead} />}
          {manager && lead.status !== 'dropped' && <AssignForm lead={lead} />}
        </section>

        {me.manager ? (
          <section className="space-y-1.5">
            <h3 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">Full history</h3>
            <TopicHistory leadId={id} />
          </section>
        ) : activity.length > 0 && (
          <section className="space-y-1">
            <h3 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">History</h3>
            <ul className="text-xs text-(--c-muted-foreground) space-y-1">
              {activity.slice(0, 12).map(a => (
                <li key={a.id}><span className="text-(--c-foreground)">{nameOf(data, a.actor_id) ?? 'Lead link'}</span> {activityText(a.action, a.detail)} · {fmtWhen(a.at)}</li>
              ))}
            </ul>
          </section>
        )}
      </>}
    </Modal>
  )
}

/** Whether the person who told us about this knows who is coming. */
function ContactNotice({ lead: l }: { lead: Lead }) {
  const { run, error } = useStep()
  const who = l.contact_name || 'The contact'
  const team = l.status !== 'dropped' && l.assignments.length > 0
  if (new Date(l.starts_at) <= useNow() || (!team && !l.contact_told_at)) return null
  if (!l.contact_email) return <p className="text-xs text-(--c-muted-foreground) inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 shrink-0" /> No contact email on this lead, so nobody outside the desk is told who is attending. Add one with Edit.</p>
  return (
    <div className="rounded-lg bg-(--c-muted)/40 px-3 py-2 space-y-1">
      <div className="flex items-center gap-2 flex-wrap text-xs">
        <Mail className="w-3.5 h-3.5 text-(--c-muted-foreground)" />
        <span className="min-w-0 flex-1 text-(--c-foreground)">
          {!l.contact_told_at ? `${who} has not been told who is attending.` : l.contact_changed ? `The team or time changed since ${who} was told.` : `${who} was told who is attending on ${fmtWhen(l.contact_told_at)}.`}
        </span>
        <button type="button" className={btn.small} onClick={() => run((d, s) => tellContact(d, s, l.id), `Noted for ${who}. Nerve sends an email here; the demo sends nothing.`)}>{l.contact_told_at && !l.contact_changed ? 'Send again' : 'Send now'}</button>
      </div>
      <ErrorLine error={error} />
    </div>
  )
}

function AssignForm({ lead }: { lead: Lead }) {
  const data = useData()
  const [userId, setUserId] = useState('')
  const [role, setRole] = useState<AssignmentRole>('reporter')
  const [slotStart, setSlotStart] = useState('')
  const [slotEnd, setSlotEnd] = useState('')
  const [note, setNote] = useState('')
  const { run, error } = useStep()
  const taken = new Set(lead.assignments.map(a => a.user_id))
  const clashes = clashesFor(data, lead.id, userId, fromLocalInput(slotStart), fromLocalInput(slotEnd))

  function save() {
    if (!run((d, s) => assign(d, s, lead.id, { user_id: userId, role, slot_start: fromLocalInput(slotStart), slot_end: fromLocalInput(slotEnd), note }), 'Assigned. They have a notice.')) return
    setUserId(''); setNote(''); setSlotStart(''); setSlotEnd('')
  }

  return (
    <div className="rounded-lg border border-dashed border-(--c-border) p-3 space-y-2">
      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2">
        <select className="hub-input" value={userId} onChange={e => setUserId(e.target.value)} aria-label="Person">
          <option value="">Assign someone...</option>
          {data.people.filter(p => !taken.has(p.id)).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
        </select>
        <select className="hub-input" value={role} onChange={e => setRole(e.target.value as AssignmentRole)} aria-label="Role">
          {(Object.keys(ROLE_LABEL) as AssignmentRole[]).map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
        <div>
          <label className="text-[11px] text-(--c-muted-foreground)">Their slot from (optional)</label>
          <input type="datetime-local" className="hub-input" value={slotStart} onChange={e => setSlotStart(e.target.value)} />
        </div>
        <div>
          <label className="text-[11px] text-(--c-muted-foreground)">to</label>
          <input type="datetime-local" className="hub-input" value={slotEnd} onChange={e => setSlotEnd(e.target.value)} />
        </div>
      </div>
      <input className="hub-input" value={note} onChange={e => setNote(e.target.value)} placeholder="Note for them (optional), such as: interview the chief guest" />
      {clashes.length > 0 && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900 space-y-1">
          <p className="font-medium inline-flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> They already have:</p>
          {clashes.map(c => (
            <p key={c.with.lead_id}>
              {c.with.title} ({c.with.domain}), {fmtWhen(c.with.starts_at)}, {c.overlap ? 'the times overlap' : 'a different domain the same day'}
            </p>
          ))}
          <p>You can still assign them; set the priority so they know which report comes first.</p>
        </div>
      )}
      <ErrorLine error={error} />
      <button type="button" className={btn.primary} onClick={save} disabled={!userId}>
        <UserPlus className="w-4 h-4" /> Assign
      </button>
    </div>
  )
}
