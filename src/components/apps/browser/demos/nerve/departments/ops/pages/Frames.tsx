"use client"
import { useState } from 'react'
import { Boxes, Plus, Trash2 } from 'lucide-react'
import { FRAME_STATUS, STORE_ROOM, type FrameStatus } from '@/lib/demos/nerve-dept-ops'
import { addFrame, nextAssetId, retireFrame } from '@/lib/demos/nerve-dept-ops-rules'
import { frameRows, frameSizes } from '@/lib/demos/nerve-dept-ops-views'
import { ask } from '../../../main/host'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoDialog, BoError, BoField, BoInput, BoPage, BoRow, BoSearch, BoSelect, BoTable, MUTED, useAct, useSearchText } from '../ui'

/** One row is one physical object with its own ID, so you always know which one is where. */
export default function Frames() {
  const data = useOps(s => s.data)
  const { error, setError, act } = useAct()
  const [q, setQ] = useSearchText()
  const [status, setStatus] = useState('')
  const [size, setSize] = useState('')
  const [adding, setAdding] = useState(false)
  const rows = frameRows(data, { q, status: status as FrameStatus | '', size })

  return (
    <BoPage title="Frame Inventory" icon={Boxes} subtitle="Every frame tracked individually, so you always know which one is where."
      actions={<BoButton onClick={() => { setError(null); setAdding(true) }}><Plus className="w-3.5 h-3.5" /> Add frame</BoButton>}>
      <div className="hub-card flex flex-wrap items-center gap-2">
        <BoSearch value={q} onChange={setQ} placeholder="Search asset ID, size, location, institute or event…" />
        <BoSelect label="All statuses" value={status} onChange={setStatus} options={[['available', 'Available'], ['in_use', 'In Use']]} />
        <BoSelect label="All sizes" value={size} onChange={setSize} options={frameSizes(data).map(s => [s, s])} />
        <span className={`${MUTED} ml-auto`}>{rows.length} shown</span>
      </div>
      {!adding && <BoError message={error} />}
      <BoTable head={['Asset ID', 'Size', 'Status', 'Location', 'Institute', 'Event', 'Condition', '']} empty="No frames match.">
        {rows.map(f => (
          <BoRow key={f.id}>
            <BoCell strong nowrap>{f.asset_id}</BoCell>
            <BoCell nowrap>{f.size}</BoCell>
            <BoCell><BoBadge style={FRAME_STATUS[f.status]} /></BoCell>
            <BoCell>{f.location}</BoCell>
            <BoCell>{f.institute_name || '-'}</BoCell>
            <BoCell>{f.event || '-'}</BoCell>
            <BoCell nowrap>{f.condition}</BoCell>
            <BoCell nowrap>
              {f.status === 'available' ? (
                <BoButton variant="danger" label={`Remove ${f.asset_id}`} onClick={async () => { if (await ask(`Remove ${f.asset_id} from inventory? Its allocation history is kept.`)) act(retireFrame(f.id)) }}><Trash2 className="w-3 h-3" /> Remove</BoButton>
              ) : <span className="text-[11px]">In use</span>}
            </BoCell>
          </BoRow>
        ))}
      </BoTable>
      {adding && <AddFrameDialog suggested={nextAssetId(data.frames)} error={error} onClose={() => { setError(null); setAdding(false) }} onSave={f => { if (act(addFrame(f))) setAdding(false) }} />}
    </BoPage>
  )
}

function AddFrameDialog({ suggested, error, onClose, onSave }: { suggested: string; error: string | null; onClose: () => void; onSave: (f: Parameters<typeof addFrame>[0]) => void }) {
  const [f, setF] = useState({ asset_id: suggested, size: '', location: STORE_ROOM, condition: 'Good' })
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })
  return (
    <BoDialog title="Add frame" error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!f.size.trim()} onClick={() => onSave(f)}>Add frame</BoButton>
      </>
    }>
      <BoField label="Asset ID" hint="Must be unique. The next free ID is filled in for you."><BoInput value={f.asset_id} onChange={set('asset_id')} /></BoField>
      <BoField label="Frame size *" hint="e.g. 9x6 ft, Box stand, Easel board"><BoInput value={f.size} onChange={set('size')} /></BoField>
      <BoField label="Storage location"><BoInput value={f.location} onChange={set('location')} /></BoField>
      <BoField label="Condition"><BoInput value={f.condition} onChange={set('condition')} /></BoField>
    </BoDialog>
  )
}
