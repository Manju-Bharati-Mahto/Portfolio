"use client"
import { useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { dayOf } from '@/lib/demos/nerve-dept-ops'
import { allocateFrame } from '@/lib/demos/nerve-dept-ops-rules'
import { allocationRows, frameRows } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { useOps } from '../store'
import { BoButton, BoCell, BoError, BoField, BoInput, BoPage, BoPick, BoRow, BoTable, HEADING, NOTE_BLUE, useAct } from '../ui'

/** The list holds individual asset IDs, not sizes: picking "9x6 ft" would not say which one left the store. */
export default function Allocate() {
  const data = useOps(s => s.data)
  const { error, act } = useAct()
  const [f, setF] = useState(() => ({ frame_id: '', institute_id: '', location: '', event: '', from_date: today(), until_date: '' }))
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })
  const available = frameRows(data, { status: 'available' })
  const ready = f.frame_id && f.institute_id && f.location.trim() && f.from_date && f.until_date

  return (
    <BoPage title="Allocate / Move Frame" icon={ArrowLeftRight} subtitle="Send a specific frame out to an institute, and record when it is due back.">
      <div className={NOTE_BLUE}>Pick the <b>exact asset ID</b>. Choosing only a size isn&apos;t enough: several identical frames exist, and the register has to know which one physically left the store.</div>
      <BoError message={error} />
      <div className="hub-card grid grid-cols-1 @3xl:grid-cols-3 gap-3">
        <BoField label="Available frame *"><BoPick value={f.frame_id} onChange={set('frame_id')} empty={available.length ? `Pick one of ${available.length}` : 'No frames available'} options={available.map(x => [x.id, `${x.asset_id}, ${x.size}, ${x.location}`])} /></BoField>
        <BoField label="Institute *"><BoPick value={f.institute_id} onChange={set('institute_id')} empty="Select institute" options={data.institutes.filter(i => i.active).map(i => [i.id, i.name])} /></BoField>
        <BoField label="Exact location *" hint="Where on campus it will stand"><BoInput value={f.location} onChange={set('location')} placeholder="e.g. Main Gate, Block A foyer" /></BoField>
        <BoField label="Event / purpose"><BoInput value={f.event} onChange={set('event')} placeholder="e.g. Orientation" /></BoField>
        <BoField label="From *"><BoInput type="date" value={f.from_date} onChange={set('from_date')} /></BoField>
        <BoField label="Until *" hint="When it should come back. Overdue frames are flagged."><BoInput type="date" value={f.until_date} onChange={set('until_date')} /></BoField>
        <div className="@3xl:col-span-3">
          <BoButton disabled={!ready} onClick={() => { if (act(allocateFrame(f))) setF({ ...f, frame_id: '', location: '', event: '', until_date: '' }) }}>Allocate frame</BoButton>
        </div>
      </div>
      <section>
        <h2 className={HEADING}>Movement history</h2>
        <BoTable head={['When', 'Asset', 'Size', 'Institute', 'Location', 'Event', 'Period', 'Returned']} empty="No movements recorded yet.">
          {allocationRows(data).map(a => (
            <BoRow key={a.id}>
              <BoCell nowrap>{dayOf(a.allocated_at)}</BoCell>
              <BoCell strong nowrap>{a.asset_id}</BoCell>
              <BoCell nowrap>{a.size}</BoCell>
              <BoCell>{a.institute_name}</BoCell>
              <BoCell>{a.location}</BoCell>
              <BoCell>{a.event || '-'}</BoCell>
              <BoCell nowrap>{a.from_date} → {a.until_date}</BoCell>
              <BoCell nowrap>{a.returned_at ? <span className="text-emerald-700">{dayOf(a.returned_at)}</span> : <span className="text-rose-600">Still out</span>}</BoCell>
            </BoRow>
          ))}
        </BoTable>
      </section>
    </BoPage>
  )
}
