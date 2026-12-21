"use client"
import { useState } from 'react'
import { Undo2 } from 'lucide-react'
import { STORE_ROOM } from '@/lib/demos/nerve-dept-ops'
import { returnFrame } from '@/lib/demos/nerve-dept-ops-rules'
import { allocationRows, isOverdue, type AllocationRow } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { useOps } from '../store'
import { BoButton, BoDialog, BoEmpty, BoError, BoField, BoInput, BoPage, BoText, MUTED, useAct } from '../ui'

/** Receiving a frame back puts it straight into Available and records its condition. */
export default function Return() {
  const list = allocationRows(useOps(s => s.data), true)
  const { error, act } = useAct()
  const [receiving, setReceiving] = useState<AllocationRow | null>(null)
  return (
    <BoPage title="Frame Return / Receive" icon={Undo2} subtitle="When a deployed frame comes back, receive that exact asset here.">
      {!receiving && <BoError message={error} />}
      {list.length === 0 ? <BoEmpty>Nothing is out on loan. Every frame is in store.</BoEmpty> : (
        <div className="space-y-2">
          {list.map(a => {
            const late = isOverdue(a.until_date, today())
            return (
              <div key={a.id} className={`hub-card flex items-center justify-between gap-4 flex-wrap ${late ? '!border-rose-300 !bg-rose-50/40' : ''}`}>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-(--c-foreground)">{a.asset_id} <span className="text-(--c-muted-foreground) font-normal">· {a.size}</span></p>
                  <p className={MUTED}>{a.institute_name} · {a.location} · due {a.until_date}{late && <span className="text-rose-600 font-medium"> · overdue</span>}</p>
                </div>
                <BoButton variant="success" label={`Receive back ${a.asset_id}`} onClick={() => setReceiving(a)}>Receive back</BoButton>
              </div>
            )
          })}
        </div>
      )}
      {receiving && <ReceiveDialog allocation={receiving} error={error} onClose={() => setReceiving(null)} onSave={r => { if (act(returnFrame(receiving.frame_id, r))) setReceiving(null) }} />}
    </BoPage>
  )
}

function ReceiveDialog({ allocation: a, error, onClose, onSave }: { allocation: AllocationRow; error: string | null; onClose: () => void; onSave: (r: { condition: string; location: string; remarks: string }) => void }) {
  const [condition, setCondition] = useState('Good')
  const [location, setLocation] = useState(STORE_ROOM)
  const [remarks, setRemarks] = useState('')
  return (
    <BoDialog title={`Receive ${a.asset_id}`} error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton variant="success" onClick={() => onSave({ condition, location, remarks })}>Receive frame</BoButton>
      </>
    }>
      <p className={MUTED}>Coming back from <b className="text-(--c-foreground)">{a.institute_name}</b> ({a.location}), out since {a.from_date}.</p>
      <BoField label="Condition" hint="Good / Damaged / Needs repair. It is recorded against the frame."><BoInput value={condition} onChange={setCondition} /></BoField>
      <BoField label="Storage location"><BoInput value={location} onChange={setLocation} /></BoField>
      <BoField label="Return remarks"><BoText value={remarks} onChange={setRemarks} /></BoField>
    </BoDialog>
  )
}
