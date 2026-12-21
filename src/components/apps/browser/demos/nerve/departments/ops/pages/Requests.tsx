"use client"
import { useState } from 'react'
import { CheckCircle2, ClipboardList, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { OPEN_REQUEST, PRIORITY, REQUEST_STATUS, styleOptions, type RequestStatus } from '@/lib/demos/nerve-dept-ops'
import { addRequest, completeRequest, editRequest, removeRequest, reopenRequest, type Change } from '@/lib/demos/nerve-dept-ops-rules'
import { requestRows, type RequestRow } from '@/lib/demos/nerve-dept-ops-views'
import { ask } from '../../../main/host'
import { CompleteRequestDialog, QuotationHistoryDialog, QuoteAmount, QuoteInfoButton, RemoveRequestDialog, RequestDialog } from '../requirements'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoError, BoPage, BoRow, BoSearch, BoSelect, BoTable, useAct, useSearchText } from '../ui'

/** One dialog at a time: which one, and for which row. */
type Open = { kind: 'add' } | { kind: 'edit' | 'complete' | 'remove' | 'quotes'; request: RequestRow }

/** The front of the pipeline: an institute wants something branded. */
export default function Requests() {
  const data = useOps(s => s.data)
  const { error, setError, act } = useAct()
  const [q, setQ] = useSearchText()
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState<Open | null>(null)
  const show = (next: Open | null) => { setError(null); setOpen(next) }
  // A form closes only once it is accepted, so a refusal never throws away what was typed. A confirmation closes either way.
  const save = (change: Change) => { if (act(change)) setOpen(null) }
  const settle = (change: Change) => { act(change); setOpen(null) }
  const reopen = async (r: RequestRow) => { if (await ask(`Reopen ${r.reference}? It goes back to where its quotations and work order leave it.`)) act(reopenRequest(r.id)) }

  return (
    <BoPage title="Branding Requests" icon={ClipboardList} subtitle="Requirement → vendor quotations → approval → work order."
      actions={<BoButton onClick={() => show({ kind: 'add' })}><Plus className="w-3.5 h-3.5" /> New requirement</BoButton>}>
      <div className="hub-card flex flex-wrap items-center gap-2">
        <BoSearch value={q} onChange={setQ} placeholder="Search reference, institute, work type, size, location or description…" />
        <BoSelect label="All statuses" value={status} onChange={setStatus} options={styleOptions(REQUEST_STATUS)} />
      </div>
      {!open && <BoError message={error} />}
      <BoTable head={['Ref', 'Institute', 'Work type', 'Size', 'Description', 'Location', 'Required', 'Qty', 'Priority', 'Status', 'Quotes', 'Actions']} empty={q || status ? 'No requirements match.' : 'No requirements yet.'}>
        {requestRows(data, { q, status: status as RequestStatus | '' }).map(r => (
          <BoRow key={r.id}>
            <BoCell strong nowrap>{r.reference}</BoCell>
            <BoCell>{r.institute_name}</BoCell>
            <BoCell nowrap>{r.work_type}</BoCell>
            <BoCell nowrap>{r.size || '-'}</BoCell>
            <BoCell><div className="min-w-40">{r.description}</div></BoCell>
            <BoCell>{r.location || '-'}</BoCell>
            <BoCell nowrap>{r.required_date}</BoCell>
            <BoCell nowrap>{r.quantity}</BoCell>
            <BoCell><BoBadge style={PRIORITY[r.priority]} /></BoCell>
            <BoCell>
              <BoBadge style={REQUEST_STATUS[r.status]} />
              {r.status === 'completed' && r.completion_note && <div className="text-[11px] mt-1 max-w-[180px]">{r.completion_note}</div>}
            </BoCell>
            <BoCell nowrap>
              <span className="inline-flex items-center gap-1">
                <QuoteAmount request={r} />
                {r.quote_count > 0 && <QuoteInfoButton onClick={() => show({ kind: 'quotes', request: r })} title={`Quotations for ${r.reference}`} />}
              </span>
            </BoCell>
            <BoCell nowrap>
              <div className="flex gap-1.5">
                <BoButton variant="ghost" title="Edit" label={`Edit ${r.reference}`} onClick={() => show({ kind: 'edit', request: r })}><Pencil className="w-3 h-3" /></BoButton>
                {OPEN_REQUEST.includes(r.status) && <BoButton variant="ghost" title="Mark completed: the work is finished" label={`Complete ${r.reference}`} onClick={() => show({ kind: 'complete', request: r })}><CheckCircle2 className="w-3 h-3 text-emerald-600" /> Complete</BoButton>}
                {r.status === 'completed' && <BoButton variant="ghost" title="Reopen: marked completed by mistake" label={`Reopen ${r.reference}`} onClick={() => reopen(r)}><RotateCcw className="w-3 h-3" /> Reopen</BoButton>}
                <BoButton variant="danger" title="Remove from Branding Requests and the Dashboard" label={`Remove ${r.reference}`} onClick={() => show({ kind: 'remove', request: r })}><Trash2 className="w-3 h-3" /></BoButton>
              </div>
            </BoCell>
          </BoRow>
        ))}
      </BoTable>
      {open?.kind === 'add' && <RequestDialog error={error} onClose={() => show(null)} onSave={f => save(addRequest(f))} />}
      {open?.kind === 'edit' && <RequestDialog initial={open.request} error={error} onClose={() => show(null)} onSave={f => save(editRequest(open.request.id, f))} />}
      {open?.kind === 'complete' && <CompleteRequestDialog request={open.request} onClose={() => show(null)} onConfirm={note => settle(completeRequest(open.request.id, note))} />}
      {open?.kind === 'remove' && <RemoveRequestDialog request={open.request} onClose={() => show(null)} onConfirm={reason => settle(removeRequest(open.request.id, reason))} />}
      {open?.kind === 'quotes' && <QuotationHistoryDialog requestId={open.request.id} onClose={() => show(null)} />}
    </BoPage>
  )
}
