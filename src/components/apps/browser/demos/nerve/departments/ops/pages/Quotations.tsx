"use client"
import { useState } from 'react'
import { IndianRupee, Pencil, Plus, Trash2 } from 'lucide-react'
import { QUOTE_STATUS, money, plural, styleOptions, type QuoteStatus } from '@/lib/demos/nerve-dept-ops'
import { addQuotation, addQuotationWithRequest, editQuotation, removeQuotation } from '@/lib/demos/nerve-dept-ops-rules'
import { quoteRows, type QuoteRow } from '@/lib/demos/nerve-dept-ops-views'
import { QuotationHistoryDialog, QuoteInfoButton } from '../requirements'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoError, BoPage, BoRow, BoSelect, BoTable, MUTED, useAct } from '../ui'
import { AddQuotationDialog, EditQuotationDialog, RemoveQuotationDialog } from './QuotationDialogs'

const LOCKED = 'Approved quotations are locked: the decision was made on that figure.'

/** Recording what vendors have quoted. Choosing between them is Approvals. An edit keeps the old version and a removal only hides it. */
export default function Quotations() {
  const data = useOps(s => s.data)
  const { error, setError, act } = useAct()
  const [status, setStatus] = useState('')
  const [showRemoved, setShowRemoved] = useState(false)
  const [open, setOpen] = useState<{ kind: 'add' } | { kind: 'edit' | 'remove' | 'history'; q: QuoteRow } | null>(null)
  const show = (next: typeof open) => { setError(null); setOpen(next) }
  const rows = quoteRows(data, { status: status as QuoteStatus | '', removed: showRemoved })
  const gone = rows.filter(q => q.removed_at || q.request_gone).length

  return (
    <BoPage title="Quotations" icon={IndianRupee} subtitle="What each vendor has quoted against a requirement."
      actions={<BoButton onClick={() => show({ kind: 'add' })}><Plus className="w-3.5 h-3.5" /> Add quotation</BoButton>}>
      <div className="hub-card flex flex-wrap items-center gap-2">
        <BoSelect label="All statuses" value={status} onChange={setStatus} options={styleOptions(QUOTE_STATUS)} />
        <label className={`${MUTED} flex items-center gap-1.5 @max-3xl:min-h-10`}><input type="checkbox" checked={showRemoved} onChange={e => setShowRemoved(e.target.checked)} /> Show removed</label>
        <span className={`${MUTED} ml-auto`}>{plural(rows.length - gone, 'quotation')}{gone > 0 && ` · ${gone} removed`}</span>
      </div>
      {!open && <BoError message={error} />}
      <BoTable head={['Ref', 'Requirement', 'Institute', 'Size', 'Vendor', 'Amount', 'Quoted', 'Status', 'Note', '']} empty={status ? 'No quotations match.' : 'No quotations recorded yet.'}>
        {rows.map(q => {
          const removed = !!q.removed_at || q.request_gone
          const locked = q.status === 'approved'
          return (
            <BoRow key={q.id} faded={removed}>
              <BoCell strong nowrap>
                {q.reference}
                {q.revision > 1 && <span className="ml-1.5 hub-badge bg-slate-100 text-slate-600" title={`Edited ${plural(q.revision - 1, 'time')}. The details button shows every earlier version.`}>v{q.revision}</span>}
              </BoCell>
              <BoCell nowrap>{q.request_reference}<div className="text-[11px]">{q.work_type}</div></BoCell>
              <BoCell>{q.institute_name}</BoCell>
              <BoCell nowrap>{q.request_size || '-'}</BoCell>
              <BoCell strong>{q.vendor_name}</BoCell>
              <BoCell strong nowrap>{money(q.amount)}</BoCell>
              <BoCell nowrap>{q.quote_date}</BoCell>
              <BoCell>{removed ? <BoBadge style={{ label: q.request_gone && !q.removed_at ? 'Requirement removed' : 'Removed', cls: 'bg-slate-100 text-slate-600' }} /> : <BoBadge style={QUOTE_STATUS[q.status]} />}</BoCell>
              <BoCell>{removed ? q.removal_reason || (q.request_gone ? 'Its requirement was removed' : 'Removed') : q.decision_note || q.notes || '-'}</BoCell>
              <BoCell nowrap>
                <div className="flex items-center gap-1.5">
                  {!q.request_gone && <QuoteInfoButton onClick={() => show({ kind: 'history', q })} title={`Every quotation for ${q.request_reference}, with earlier versions`} />}
                  {!removed && (
                    <>
                      <BoButton variant="ghost" disabled={locked} label={`Edit ${q.reference}`} title={locked ? LOCKED : 'Edit. The current version is kept in the history'} onClick={() => show({ kind: 'edit', q })}><Pencil className="w-3 h-3" /> Edit</BoButton>
                      <BoButton variant="danger" disabled={locked} label={`Remove ${q.reference}`} title={locked ? LOCKED : "Remove. It stays in the requirement's history"} onClick={() => show({ kind: 'remove', q })}><Trash2 className="w-3 h-3" /> Remove</BoButton>
                    </>
                  )}
                </div>
              </BoCell>
            </BoRow>
          )
        })}
      </BoTable>
      {open?.kind === 'add' && <AddQuotationDialog error={error} onClose={() => show(null)} onSave={(quote, to) => { if (act(typeof to === 'string' ? addQuotation(to, quote) : addQuotationWithRequest(to, quote))) setOpen(null) }} />}
      {open?.kind === 'edit' && <EditQuotationDialog quotation={open.q} error={error} onClose={() => show(null)} onSave={next => { if (act(editQuotation(open.q.id, next))) setOpen(null) }} />}
      {open?.kind === 'remove' && <RemoveQuotationDialog quotation={open.q} onClose={() => show(null)} onConfirm={reason => { act(removeQuotation(open.q.id, reason)); setOpen(null) }} />}
      {open?.kind === 'history' && <QuotationHistoryDialog requestId={open.q.request_id} onClose={() => show(null)} />}
    </BoPage>
  )
}
