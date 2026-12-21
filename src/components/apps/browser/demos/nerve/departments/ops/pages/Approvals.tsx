"use client"
import { useState } from 'react'
import { BadgeCheck, CheckCircle2, XCircle } from 'lucide-react'
import { QUOTE_STATUS, money } from '@/lib/demos/nerve-dept-ops'
import { decideQuotation } from '@/lib/demos/nerve-dept-ops-rules'
import { quoteRows, type QuoteRow } from '@/lib/demos/nerve-dept-ops-views'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoDialog, BoEmpty, BoError, BoField, BoPage, BoRow, BoTable, BoText, HEADING, MUTED, NOTE_AMBER, useAct } from '../ui'

type Decision = 'approved' | 'rejected'

/** Deciding between quotations. Approving one turns down the competing ones, and the dialog says so. */
export default function Approvals() {
  const data = useOps(s => s.data)
  const { error, setError, act } = useAct()
  const [deciding, setDeciding] = useState<{ q: QuoteRow; decision: Decision } | null>(null)
  const all = quoteRows(data)
  const pending = all.filter(q => q.status === 'pending'), decided = all.filter(q => q.status !== 'pending')
  const rivals = (q: QuoteRow) => pending.filter(p => p.request_id === q.request_id && p.id !== q.id)
  const start = (q: QuoteRow, decision: Decision) => { setError(null); setDeciding({ q, decision }) }

  return (
    <BoPage title="Approvals" icon={BadgeCheck} subtitle="Approve or reject vendor quotations. Approving one unlocks the work order.">
      {!deciding && <BoError message={error} />}
      {pending.length === 0 ? <BoEmpty>No quotations are waiting for a decision.</BoEmpty> : (
        <div className="space-y-3">
          {pending.map(q => {
            const others = rivals(q)
            return (
              <div key={q.id} className="hub-card flex items-start justify-between gap-4 flex-wrap">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-(--c-foreground)">
                    {q.vendor_name} · {money(q.amount)}
                    {others.length > 0 && others.every(o => o.amount >= q.amount) && <span className="ml-2 hub-badge bg-emerald-100 text-emerald-700">Lowest</span>}
                  </p>
                  <p className={MUTED}>{q.request_reference} · {q.institute_name} · quoted {q.quote_date}</p>
                  {q.notes && <p className={`${MUTED} mt-1`}>{q.notes}</p>}
                  {others.length > 0 && <p className="text-[11px] text-(--c-muted-foreground) mt-1.5">Competing: {others.map(o => `${o.vendor_name} ${money(o.amount)}`).join(' · ')}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <BoButton variant="danger" label={`Reject ${q.reference}`} onClick={() => start(q, 'rejected')}><XCircle className="w-3.5 h-3.5" /> Reject</BoButton>
                  <BoButton variant="success" label={`Approve ${q.reference}`} onClick={() => start(q, 'approved')}><CheckCircle2 className="w-3.5 h-3.5" /> Approve</BoButton>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {decided.length > 0 && (
        <section>
          <h2 className={HEADING}>Already decided</h2>
          <BoTable head={['Ref', 'Requirement', 'Vendor', 'Amount', 'Status', 'Reason']}>
            {decided.map(q => (
              <BoRow key={q.id}>
                <BoCell strong nowrap>{q.reference}</BoCell>
                <BoCell nowrap>{q.request_reference}</BoCell>
                <BoCell>{q.vendor_name}</BoCell>
                <BoCell nowrap>{money(q.amount)}</BoCell>
                <BoCell><BoBadge style={QUOTE_STATUS[q.status]} /></BoCell>
                <BoCell>{q.decision_note || '-'}</BoCell>
              </BoRow>
            ))}
          </BoTable>
        </section>
      )}
      {deciding && <DecisionDialog {...deciding} others={rivals(deciding.q)} error={error} onClose={() => setDeciding(null)} onConfirm={note => { if (act(decideQuotation(deciding.q.id, deciding.decision, note))) setDeciding(null) }} />}
    </BoPage>
  )
}

function DecisionDialog({ q, decision, others, error, onClose, onConfirm }: { q: QuoteRow; decision: Decision; others: QuoteRow[]; error: string | null; onClose: () => void; onConfirm: (note: string) => void }) {
  const approving = decision === 'approved'
  const [note, setNote] = useState(approving && others.length && others.every(o => o.amount >= q.amount) ? 'Lowest quote' : '')
  return (
    <BoDialog title={`${approving ? 'Approve' : 'Reject'} ${q.vendor_name}?`} error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton variant={approving ? 'success' : 'danger'} onClick={() => onConfirm(note)}>{approving ? 'Approve quotation' : 'Reject quotation'}</BoButton>
      </>
    }>
      <p className="text-sm text-(--c-foreground)">{q.vendor_name} quoted <b>{money(q.amount)}</b> for {q.request_reference} ({q.institute_name}).</p>
      {approving && others.length > 0 && (
        <div className={NOTE_AMBER}>
          This also rejects {others.length === 1 ? 'the competing quotation' : `the ${others.length} competing quotations`} on this requirement: {others.map(o => o.vendor_name).join(', ')}. Only one quote per requirement can be approved.
        </div>
      )}
      {approving && <p className={MUTED}>Once approved, a work order can be raised against this requirement.</p>}
      <BoField label="Reason / note"><BoText value={note} onChange={setNote} /></BoField>
    </BoDialog>
  )
}
