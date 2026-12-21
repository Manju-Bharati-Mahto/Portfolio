"use client"
import { useState } from 'react'
import { ArrowRight, Hammer, Plus } from 'lucide-react'
import { WO_NEXT, WO_STATUS, money, styleOptions, type WorkOrderStatus } from '@/lib/demos/nerve-dept-ops'
import { addWorkOrder, moveWorkOrder } from '@/lib/demos/nerve-dept-ops-rules'
import { orderRows, readyForOrder } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoDialog, BoError, BoField, BoInput, BoPage, BoPick, BoRow, BoSearch, BoSelect, BoTable, BoText, MUTED, useAct, useSearchText } from '../ui'

/** Work orders only follow an approved quotation, so the new one is picked from approved requirements, never typed in. */
export default function WorkOrders() {
  const data = useOps(s => s.data)
  const { error, setError, act } = useAct()
  const [q, setQ] = useSearchText()
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const eligible = readyForOrder(data)

  return (
    <BoPage title="Work Orders" icon={Hammer} subtitle="Issued from approved quotations, and moved through to close."
      actions={<BoButton disabled={eligible.length === 0} onClick={() => { setError(null); setAdding(true) }}><Plus className="w-3.5 h-3.5" /> New work order</BoButton>}>
      <div className="hub-card flex flex-wrap items-center gap-2">
        <BoSearch value={q} onChange={setQ} placeholder="Search reference, vendor, institute…" />
        <BoSelect label="All statuses" value={status} onChange={setStatus} options={styleOptions(WO_STATUS)} />
        {eligible.length === 0 && <span className="text-[11px] text-(--c-muted-foreground) ml-auto">Approve a quotation to raise a new work order.</span>}
      </div>
      {!adding && <BoError message={error} />}
      <BoTable head={['WO', 'Requirement', 'Institute', 'Vendor', 'Amount', 'Assigned', 'Photos', 'Status', 'Next step']} empty={q || status ? 'No work orders match.' : 'No work orders yet.'}>
        {orderRows(data, { q, status: status as WorkOrderStatus | '' }).map(w => (
          <BoRow key={w.id}>
            <BoCell strong nowrap>{w.reference}</BoCell>
            <BoCell nowrap>{w.request_reference}</BoCell>
            <BoCell>{w.institute_name}</BoCell>
            <BoCell strong>{w.vendor_name}</BoCell>
            <BoCell nowrap>{money(w.amount)}</BoCell>
            <BoCell nowrap>{w.assigned_date}</BoCell>
            <BoCell nowrap>{w.photo_count}</BoCell>
            <BoCell><BoBadge style={WO_STATUS[w.status]} /></BoCell>
            <BoCell nowrap>
              <div className="flex gap-1.5">
                {WO_NEXT[w.status].map(next => <BoButton key={next} variant="ghost" label={`Move ${w.reference} to ${WO_STATUS[next].label}`} onClick={() => act(moveWorkOrder(w.id, next))}><ArrowRight className="w-3 h-3" /> {WO_STATUS[next].label}</BoButton>)}
                {WO_NEXT[w.status].length === 0 && <span className="text-[11px]">Done</span>}
              </div>
            </BoCell>
          </BoRow>
        ))}
      </BoTable>
      {adding && <AddWorkOrderDialog error={error} onClose={() => setAdding(false)} onSave={(request, date, text) => { if (act(addWorkOrder(request, date, text))) setAdding(false) }} />}
    </BoPage>
  )
}

function AddWorkOrderDialog({ error, onClose, onSave }: { error: string | null; onClose: () => void; onSave: (requestId: string, assigned: string, description: string) => void }) {
  const eligible = readyForOrder(useOps(s => s.data))
  const [requestId, setRequestId] = useState('')
  const [assigned, setAssigned] = useState(today)
  const [description, setDescription] = useState('')
  return (
    <BoDialog title="New work order" error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!requestId || !assigned} onClick={() => onSave(requestId, assigned, description)}>Create work order</BoButton>
      </>
    }>
      <p className={MUTED}>Only requirements with an approved quotation appear here. The vendor and amount come from that approved quote.</p>
      <BoField label="Approved requirement *"><BoPick value={requestId} onChange={setRequestId} empty="Select requirement" options={eligible.map(r => [r.id, `${r.reference}, ${r.work_type}, ${r.institute_name}, ${money(r.approved_amount)}`])} /></BoField>
      <BoField label="Assigned date *"><BoInput type="date" value={assigned} onChange={setAssigned} /></BoField>
      <BoField label="Work description"><BoText value={description} onChange={setDescription} /></BoField>
    </BoDialog>
  )
}
