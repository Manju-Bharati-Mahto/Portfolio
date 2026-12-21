"use client"
import { useState } from 'react'
import { BellRing, Package, PackageCheck, Plus } from 'lucide-react'
import { DELIVERY_STATUS, MATERIALS, photoProblem, when, type DeliveryStatus } from '@/lib/demos/nerve-dept-ops'
import { addDelivery, collectDelivery, notifyDelivery, receiveDelivery, type DeliveryInput } from '@/lib/demos/nerve-dept-ops-rules'
import { deliveryRows } from '@/lib/demos/nerve-dept-ops-views'
import { toast } from '../../../main/host'
import { PhotoInput, Thumb, readPictures } from '../pictures'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoCount, BoDialog, BoError, BoField, BoInput, BoKpi, BoPage, BoPick, BoRow, BoTable, BoText, useAct } from '../ui'

/** Printed matter: vendor delivers, office receives, institute is told, then it is collected. */
export default function Deliveries() {
  const list = deliveryRows(useOps(s => s.data))
  const { error, setError, act } = useAct()
  const [adding, setAdding] = useState(false)
  const [collecting, setCollecting] = useState<string | null>(null)
  const [by, setBy] = useState('')
  const count = (s: DeliveryStatus) => list.filter(x => x.status === s).length

  return (
    <BoPage title="Material Delivery" icon={Package} subtitle="Printed material from vendor delivery through to institute collection."
      actions={<BoButton onClick={() => { setError(null); setAdding(true) }}><Plus className="w-3.5 h-3.5" /> Log delivery</BoButton>}>
      <div className="grid grid-cols-3 gap-3">
        <BoKpi label="Awaiting vendor delivery" value={count('awaiting')} />
        <BoKpi label="Ready for collection" value={count('ready')} accent={count('ready') > 0} />
        <BoKpi label="Collected" value={count('collected')} />
      </div>
      {!adding && <BoError message={error} />}
      <BoTable head={['Ref', 'Institute', 'Material', 'Qty', 'Vendor', 'Images', 'Expected', 'Received', 'Notified', 'Collected', 'Status']} empty="No material deliveries logged yet.">
        {list.map(x => (
          <BoRow key={x.id}>
            <BoCell strong nowrap>{x.reference}</BoCell>
            <BoCell>{x.institute_name}</BoCell>
            <BoCell><div className="min-w-32">{x.material_type}: {x.description}{x.remarks && <div className="text-[11px]">{x.remarks}</div>}</div></BoCell>
            <BoCell nowrap>{x.quantity}</BoCell>
            <BoCell>{x.vendor_name || '-'}</BoCell>
            <BoCell>{x.images.length ? <div className="flex gap-1">{x.images.map(im => <Thumb key={im.id} picture={im} className="w-9 h-9 shrink-0 @max-3xl:w-10 @max-3xl:h-10" />)}</div> : '-'}</BoCell>
            <BoCell nowrap>{x.expected_date ?? '-'}</BoCell>
            <BoCell>{when(x.received_at)}</BoCell>
            <BoCell>{when(x.notified_at)}</BoCell>
            <BoCell>{when(x.collected_at)}{x.collected_by && ` · ${x.collected_by}`}</BoCell>
            <BoCell nowrap>
              <div className="flex items-center gap-1.5">
                <BoBadge style={DELIVERY_STATUS[x.status]} />
                {x.status === 'awaiting' && <BoButton variant="ghost" label={`Mark ${x.reference} received`} onClick={() => act(receiveDelivery(x.id))}>Received</BoButton>}
                {x.status === 'ready' && !x.notified_at && (
                  <BoButton variant="ghost" label={`Notify about ${x.reference}`} onClick={() => { if (act(notifyDelivery(x.id))) toast.success(`Recorded that ${x.institute_name} was told. This demo sends no messages.`) }}><BellRing className="w-3 h-3" /> Notify</BoButton>
                )}
                {x.status === 'ready' && <BoButton variant="success" label={`Mark ${x.reference} collected`} onClick={() => { setCollecting(x.id); setBy('') }}><PackageCheck className="w-3 h-3" /> Collected</BoButton>}
              </div>
            </BoCell>
          </BoRow>
        ))}
      </BoTable>
      {collecting && (
        <BoDialog title="Mark as collected" onClose={() => setCollecting(null)} footer={
          <>
            <BoButton variant="ghost" onClick={() => setCollecting(null)}>Cancel</BoButton>
            <BoButton variant="success" onClick={() => { act(collectDelivery(collecting, by)); setCollecting(null) }}>Confirm collection</BoButton>
          </>
        }>
          <BoField label="Collected by" hint="Who from the institute picked it up."><BoInput value={by} onChange={setBy} placeholder="e.g. Dr Ira Bhat" /></BoField>
        </BoDialog>
      )}
      {adding && <AddDeliveryDialog error={error} onClose={() => setAdding(false)} onSave={f => { if (act(addDelivery(f))) setAdding(false) }} />}
    </BoPage>
  )
}

function AddDeliveryDialog({ error, onClose, onSave }: { error: string | null; onClose: () => void; onSave: (f: DeliveryInput) => void }) {
  const { institutes, vendors } = useOps(s => s.data)
  const [f, setF] = useState({ institute_id: '', material_type: '', description: '', vendor_id: '', expected_date: '', remarks: '' })
  const [quantity, setQuantity] = useState(1)
  const [files, setFiles] = useState<File[]>([])
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })
  const problem = photoProblem(files)
  const ready = f.institute_id && f.material_type && f.description.trim() && !problem
  return (
    <BoDialog title="Log material delivery" error={error} onClose={onClose} wide footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!ready} onClick={() => onSave({ ...f, quantity, vendor_id: f.vendor_id || null, expected_date: f.expected_date || null, images: readPictures(files) })}>Add delivery</BoButton>
      </>
    }>
      <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-3">
        <BoField label="Institute *"><BoPick value={f.institute_id} onChange={set('institute_id')} empty="Select institute" options={institutes.filter(i => i.active).map(i => [i.id, i.name])} /></BoField>
        <BoField label="Material type *"><BoPick value={f.material_type} onChange={set('material_type')} empty="Select material" options={MATERIALS.map(m => [m, m])} /></BoField>
        <BoField label="Description *"><BoInput value={f.description} onChange={set('description')} placeholder="e.g. Convocation certificates" /></BoField>
        <BoField label="Quantity *"><BoCount value={quantity} onChange={setQuantity} /></BoField>
        <BoField label="Vendor"><BoPick value={f.vendor_id} onChange={set('vendor_id')} empty="None" options={vendors.filter(v => v.active).map(v => [v.id, v.name])} /></BoField>
        <BoField label="Expected delivery date"><BoInput type="date" value={f.expected_date} onChange={set('expected_date')} /></BoField>
      </div>
      <BoField group label="Material image / proof" hint="Photos of what arrived: JPG, PNG, WEBP or GIF, up to 10 photos of 10 MB each. They stay in this page.">
        <PhotoInput label="Material image or proof" onPick={setFiles} />
        {problem && <p className="text-xs text-rose-600 mt-1">{problem}</p>}
      </BoField>
      <BoField label="Remarks"><BoText value={f.remarks} onChange={set('remarks')} /></BoField>
    </BoDialog>
  )
}
