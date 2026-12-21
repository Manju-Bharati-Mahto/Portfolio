"use client"
import { useState } from 'react'
import { Camera, CheckCircle2, Trash2, Upload } from 'lucide-react'
import { WO_NEXT, WO_STATUS, photoProblem, plural, when, type PhotoPhase } from '@/lib/demos/nerve-dept-ops'
import { addPhotos, moveWorkOrder, removePhoto } from '@/lib/demos/nerve-dept-ops-rules'
import { orderRows, type OrderRow } from '@/lib/demos/nerve-dept-ops-views'
import { ask } from '../../../main/host'
import { PhotoInput, Thumb, readPictures } from '../pictures'
import { useOps } from '../store'
import { BoBadge, BoButton, BoDialog, BoEmpty, BoField, BoPage, BoPick, HEADING, MUTED, NOTE_AMBER, NOTE_BLUE, useAct } from '../ui'

const PHASES: PhotoPhase[] = ['before', 'during', 'after']

/** Before, during and after photos, then verification. Verify stays off until a photo exists. */
export default function Completion() {
  const orders = orderRows(useOps(s => s.data)).filter(w => w.status !== 'closed')
  const [openId, setOpenId] = useState<string | null>(null)
  const open = orders.find(w => w.id === openId)
  return (
    <BoPage title="Work Completion & Photos" icon={Camera} subtitle="Before / during / after evidence, then verification and close.">
      <div className={NOTE_BLUE}>
        Status flow: Assigned → Vendor Checked In → Work Started → Work Completed → Photos Uploaded → Verified → Closed. A work order can&apos;t be verified until it has at least one photo.
      </div>
      {orders.length === 0 ? <BoEmpty>No open work orders.</BoEmpty> : (
        <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-3">
          {orders.map(w => (
            <div key={w.id} className="hub-card">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-(--c-foreground)">{w.reference} · {w.vendor_name}</p>
                  <p className={MUTED}>{w.institute_name} · {w.description || 'No description'}</p>
                </div>
                <BoBadge style={WO_STATUS[w.status]} />
              </div>
              <div className="flex items-center justify-between gap-2 mt-3 flex-wrap">
                <span className={MUTED}>{plural(w.photo_count, 'photo')}</span>
                <BoButton variant="ghost" label={`Photos and verification for ${w.reference}`} onClick={() => setOpenId(w.id)}><Camera className="w-3.5 h-3.5" /> Photos &amp; verification</BoButton>
              </div>
            </div>
          ))}
        </div>
      )}
      {open && <PhotoDialog order={open} onClose={() => setOpenId(null)} />}
    </BoPage>
  )
}

function PhotoDialog({ order: w, onClose }: { order: OrderRow; onClose: () => void }) {
  const allPhotos = useOps(s => s.data.photos)
  const photos = allPhotos.filter(p => p.work_order_id === w.id)
  const { error, act } = useAct()
  const [phase, setPhase] = useState<PhotoPhase>('after')
  const [files, setFiles] = useState<File[]>([])
  // A new key gives an empty file box after each upload
  const [round, setRound] = useState(0)
  const problem = photoProblem(files)
  const upload = () => { if (act(addPhotos(w.id, phase, readPictures(files)))) { setFiles([]); setRound(n => n + 1) } }

  return (
    <BoDialog title={`${w.reference}: ${w.vendor_name}`} error={error} onClose={onClose} wide footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Close</BoButton>
        {WO_NEXT[w.status].map(next => (
          <BoButton key={next} variant={next === 'verified' ? 'success' : 'primary'} disabled={next === 'verified' && photos.length === 0} onClick={() => act(moveWorkOrder(w.id, next))}><CheckCircle2 className="w-3.5 h-3.5" /> {WO_STATUS[next].label}</BoButton>
        ))}
      </>
    }>
      <div className={`${MUTED} flex items-center gap-2 flex-wrap`}>
        <BoBadge style={WO_STATUS[w.status]} />
        <span>{w.institute_name}</span>
        <span>· assigned {w.assigned_date}</span>
        {w.verified_at && <span>· verified {when(w.verified_at)}</span>}
      </div>
      {w.status === 'completed' && photos.length === 0 && <div className={NOTE_AMBER}>Upload at least one photo before verifying. The evidence is the point of this step.</div>}
      <div className="hub-card space-y-2">
        <div className="flex items-end gap-3 flex-wrap">
          <BoField label="Phase"><BoPick value={phase} onChange={v => setPhase(v as PhotoPhase)} options={PHASES.map(p => [p, p[0].toUpperCase() + p.slice(1)])} /></BoField>
          <div className="min-w-[200px] flex-1 pb-1"><PhotoInput key={round} label="Photos to upload" onPick={setFiles} /></div>
          <BoButton disabled={!files.length || !!problem} onClick={upload}><Upload className="w-3.5 h-3.5" /> Upload</BoButton>
        </div>
        {problem ? <p className="text-xs text-rose-600">{problem}</p> : <p className="text-[11px] text-(--c-muted-foreground)">In this demo your photos stay in this page and are never sent anywhere.</p>}
      </div>
      {PHASES.map(p => {
        const inPhase = photos.filter(x => x.phase === p)
        if (!inPhase.length) return null
        return (
          <div key={p}>
            <p className={HEADING}>{p}</p>
            <div className="flex flex-wrap gap-2">
              {inPhase.map(x => (
                <div key={x.id} className="relative group">
                  <Thumb picture={x} className="w-24 h-24" />
                  <button type="button" onClick={async () => { if (await ask(`Remove ${x.name}?`)) act(removePhoto(x.id)) }} title="Remove photo" aria-label={`Remove ${x.name}`}
                    className="absolute top-1 right-1 p-1 @max-3xl:p-3 rounded-md bg-white/90 border !border-rose-200 text-rose-600 @3xl:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          </div>
        )
      })}
      {photos.length === 0 && <p className={`${MUTED} text-center py-4`}>No photos uploaded yet.</p>}
    </BoDialog>
  )
}
