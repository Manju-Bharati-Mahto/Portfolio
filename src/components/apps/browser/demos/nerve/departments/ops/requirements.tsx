"use client"
/** Requirement and quotation pieces shared by the Dashboard, Branding Requests and Quotations. */
import { Fragment, useState } from 'react'
import { CheckCircle2, History, Info, Trash2 } from 'lucide-react'
import { PRIORITY, QUOTE_STATUS, REQUEST_STATUS, WORK_TYPES, dayOf, emptyRequest, money, plural, requestReady, styleOptions, type Priority, type RequestForm } from '@/lib/demos/nerve-dept-ops'
import { quoteHistory, suggestedSizes, type QuoteRow, type RequestRow } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../session'
import { useOps } from './store'
import { BoBadge, BoButton, BoCount, BoDialog, BoField, BoInput, BoPick, BoText, MUTED } from './ui'

/** The requirement's fields, in its own dialog and inside Add quotation. */
export function RequestFields({ form, onChange, compact }: { form: RequestForm; onChange: (f: RequestForm) => void; /** Only what a quotation needs to create its requirement */ compact?: boolean }) {
  const data = useOps(s => s.data)
  const set = <K extends keyof RequestForm>(k: K, v: RequestForm[K]) => onChange({ ...form, [k]: v })
  return (
    <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-3">
      <BoField label="Institute *">
        <BoPick value={form.institute_id} onChange={v => set('institute_id', v)} empty="Select institute" options={data.institutes.filter(i => i.active || i.id === form.institute_id).map(i => [i.id, i.name])} />
      </BoField>
      <BoField label="Required date *"><BoInput type="date" value={form.required_date} onChange={v => set('required_date', v)} /></BoField>
      <BoField label="Work type *"><BoPick value={form.work_type} onChange={v => set('work_type', v)} empty="Select work type" options={WORK_TYPES.map(w => [w, w])} /></BoField>
      <BoField label="Size" hint="Pick a size or type a new one.">
        <BoInput list="bo-size-options" value={form.size} onChange={v => set('size', v)} placeholder="e.g. 9x6 ft, or any new size" />
        <datalist id="bo-size-options">{suggestedSizes(data).map(s => <option key={s} value={s} />)}</datalist>
      </BoField>
      {!compact && (
        <>
          <BoField label="Priority"><BoPick value={form.priority} onChange={v => set('priority', v as Priority)} options={styleOptions(PRIORITY)} /></BoField>
          <BoField label="Quantity"><BoCount value={form.quantity} onChange={v => set('quantity', v)} /></BoField>
          <BoField label="Location"><BoInput value={form.location} onChange={v => set('location', v)} placeholder="e.g. Main Gate / Block A / Auditorium" /></BoField>
        </>
      )}
    </div>
  )
}

/** New requirement, or edit an existing one. */
export function RequestDialog({ initial, error, onClose, onSave }: { initial?: RequestRow; error: string | null; onClose: () => void; onSave: (f: RequestForm) => void }) {
  const [form, setForm] = useState<RequestForm>(() => initial
    ? { institute_id: initial.institute_id, required_date: initial.required_date, work_type: initial.work_type, priority: initial.priority, description: initial.description, location: initial.location, quantity: initial.quantity, size: initial.size }
    : emptyRequest(today()))
  return (
    <BoDialog title={initial ? `Edit ${initial.reference}` : 'New branding requirement'} error={error} onClose={onClose} wide footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!requestReady(form)} onClick={() => onSave(form)}>{initial ? 'Save changes' : 'Create requirement'}</BoButton>
      </>
    }>
      {!initial && <p className={MUTED}>The reference number is generated for you.</p>}
      <RequestFields form={form} onChange={setForm} />
      <BoField label="Work / branding description *"><BoText value={form.description} onChange={v => setForm({ ...form, description: v })} placeholder="Describe what branding work is required…" /></BoField>
    </BoDialog>
  )
}

/** Says plainly that it goes from both pages, and that it is kept on record. */
export function RemoveRequestDialog({ request, onClose, onConfirm }: { request: RequestRow; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  return (
    <BoDialog title={`Remove ${request.reference}?`} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton variant="danger" onClick={() => onConfirm(reason)}><Trash2 className="w-3.5 h-3.5" /> Remove requirement</BoButton>
      </>
    }>
      <p className="text-sm text-(--c-foreground)">{request.work_type} for {request.institute_name}.</p>
      <p className={MUTED}>
        It will disappear from Branding Requests and the Dashboard
        {request.quote_count > 0 && `, and its ${plural(request.quote_count, 'quotation')} from Quotations and Approvals`}.
        Nothing is deleted: it stays on record in the Activity Log.
      </p>
      <BoField label="Reason (optional)"><BoInput value={reason} onChange={setReason} placeholder="e.g. Duplicate of REQ-0012, or no longer needed" /></BoField>
    </BoDialog>
  )
}

export function CompleteRequestDialog({ request, onClose, onConfirm }: { request: RequestRow; onClose: () => void; onConfirm: (note: string) => void }) {
  const [note, setNote] = useState('')
  return (
    <BoDialog title={`Mark ${request.reference} completed?`} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton variant="success" onClick={() => onConfirm(note)}><CheckCircle2 className="w-3.5 h-3.5" /> Mark completed</BoButton>
      </>
    }>
      <p className="text-sm text-(--c-foreground)">{request.work_type} for {request.institute_name}.</p>
      <p className={MUTED}>It leaves the Dashboard&apos;s outstanding work. If it was marked by mistake, it can be reopened.</p>
      <BoField label="Note (optional)"><BoInput value={note} onChange={setNote} placeholder="e.g. Installed and checked on site" /></BoField>
    </BoDialog>
  )
}

/** The approved price once there is one, otherwise the cheapest quotation still standing. */
export function QuoteAmount({ request: r }: { request: RequestRow }) {
  if (r.quote_count === 0) return <span className="text-(--c-muted-foreground)">No quotes</span>
  if (r.approved_amount !== null) return <span className="text-emerald-700 font-medium">{money(r.approved_amount)} <span className="text-[10px] font-normal">approved</span></span>
  if (r.lowest_amount === null) return <span>{plural(r.quote_count, 'quote')}</span>
  return <span>{money(r.lowest_amount)} <span className="text-[10px] text-(--c-muted-foreground)">lowest of {r.quote_count}</span></span>
}

export const QuoteInfoButton = ({ onClick, title }: { onClick: () => void; title: string }) => (
  <button type="button" onClick={onClick} title={title} aria-label={title.split('\n')[0]} className="inline-flex items-center justify-center w-5 h-5 @max-3xl:w-10 @max-3xl:h-10 shrink-0 rounded-full text-(--bp-700) hover:bg-blue-50 align-middle">
    <Info className="w-3.5 h-3.5" />
  </button>
)

/** Every quotation a requirement has had, side by side: each price against the lowest, and the prices it carried before it was edited. */
export function QuotationHistoryDialog({ requestId, onClose }: { requestId: string; onClose: () => void }) {
  const data = useOps(s => s.data)
  const [showRemoved, setShowRemoved] = useState(false)
  const { request: r, quotes, lowest } = quoteHistory(data, requestId)
  const gone = quotes.filter(q => q.removed_at).length
  return (
    <BoDialog title={r ? `Quotations: ${r.reference}` : 'Quotations'} onClose={onClose} wide footer={<BoButton variant="ghost" onClick={onClose}>Close</BoButton>}>
      {r && (
        <div className={`${MUTED} flex flex-wrap items-center gap-x-4 gap-y-1`}>
          <span><b className="text-(--c-foreground)">{r.work_type}</b> · {r.institute_name}</span>
          {r.size && <span>Size: <b className="text-(--c-foreground)">{r.size}</b></span>}
          <span>Qty {r.quantity}</span>
          <span>Required {r.required_date}</span>
          <BoBadge style={REQUEST_STATUS[r.status]} />
        </div>
      )}
      {quotes.length === 0 ? <p className="text-sm text-(--c-muted-foreground) py-6 text-center">No quotations recorded for this requirement yet.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
                {['Vendor', 'Amount', 'vs lowest', 'Quoted', 'Status', 'Changes'].map(h => <th key={h} scope="col" className="py-2 pr-3 font-medium whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>{quotes.filter(q => showRemoved || !q.removed_at).map(q => <QuoteRows key={q.id} q={q} lowest={lowest} />)}</tbody>
          </table>
        </div>
      )}
      {gone > 0 && (
        <label className={`${MUTED} flex items-center gap-2 @max-3xl:min-h-10`}>
          <input type="checkbox" checked={showRemoved} onChange={e => setShowRemoved(e.target.checked)} /> Show {plural(gone, 'removed quotation')}
        </label>
      )}
    </BoDialog>
  )
}

function QuoteRows({ q, lowest }: { q: QuoteRow; lowest: number | null }) {
  const [open, setOpen] = useState(false)
  const vendors = useOps(s => s.data.vendors)
  const diff = lowest === null || q.removed_at || q.status === 'rejected' ? null : q.amount - lowest
  const cell = 'py-2 pr-3'
  return (
    <Fragment>
      <tr className={`border-b border-(--c-border)/60 align-top ${q.removed_at ? 'opacity-50' : ''}`}>
        <td className={cell}>
          <div className="font-medium text-(--c-foreground)">{q.vendor_name}</div>
          <div className="text-[11px] text-(--c-muted-foreground)">{q.reference}{q.removed_at && ' · removed'}</div>
        </td>
        <td className={`${cell} whitespace-nowrap font-medium`}>{money(q.amount)}{diff === 0 && <span className="ml-1.5 text-[10px] text-emerald-700 font-normal">lowest</span>}</td>
        <td className={`${cell} whitespace-nowrap ${MUTED}`}>{diff ? `+${money(diff)}` : '-'}</td>
        <td className={`${cell} whitespace-nowrap text-xs`}>{q.quote_date}</td>
        <td className={cell}><BoBadge style={QUOTE_STATUS[q.status]} /></td>
        <td className={`${cell} text-xs`}>
          {q.revisions.length ? (
            <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="inline-flex items-center gap-1 text-(--bp-700) hover:underline whitespace-nowrap @max-3xl:min-h-10"><History className="w-3 h-3" /> {plural(q.revisions.length, 'earlier version')}</button>
          ) : <span className="text-(--c-muted-foreground)">Original</span>}
        </td>
      </tr>
      {(q.notes || q.decision_note || q.removal_reason) && (
        <tr className={q.removed_at ? 'opacity-50' : ''}>
          <td colSpan={6} className="pb-2 pr-3 text-[11px] text-(--c-muted-foreground)">
            {q.notes && <div>Notes: {q.notes}</div>}
            {q.decision_note && <div>Decision: {q.decision_note}</div>}
            {q.removal_reason && <div>Removed: {q.removal_reason}</div>}
          </td>
        </tr>
      )}
      {open && q.revisions.map(rev => {
        const change = q.amount - rev.amount
        return (
          <tr key={rev.revision} className="bg-(--c-muted)/40 text-xs text-(--c-muted-foreground)">
            <td className="py-1.5 pr-3 pl-3">v{rev.revision} · {vendors.find(v => v.id === rev.vendor_id)?.name}</td>
            <td className="py-1.5 pr-3 whitespace-nowrap line-through">{money(rev.amount)}</td>
            <td className="py-1.5 pr-3 whitespace-nowrap">{change === 0 ? 'same price' : `${change < 0 ? '−' : '+'}${money(Math.abs(change))} now`}</td>
            <td className="py-1.5 pr-3 whitespace-nowrap">{rev.quote_date}</td>
            <td colSpan={2} className="py-1.5 pr-3">Replaced {dayOf(rev.replaced_at)} by {rev.replaced_by}{rev.notes && <div>Notes then: {rev.notes}</div>}</td>
          </tr>
        )
      })}
    </Fragment>
  )
}
