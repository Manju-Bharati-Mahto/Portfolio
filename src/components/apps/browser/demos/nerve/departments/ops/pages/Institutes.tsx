"use client"
import { useState } from 'react'
import { Building2, Plus, Trash2 } from 'lucide-react'
import { ORGANISATION } from '@/lib/demos/nerve-dept-ops'
import { addInstitute, removeInstitute, toggleInstitute } from '@/lib/demos/nerve-dept-ops-rules'
import { instituteRows } from '@/lib/demos/nerve-dept-ops-views'
import { ask } from '../../../main/host'
import { useOps } from '../store'
import { ActiveBadge, BoButton, BoCell, BoDialog, BoError, BoField, BoInput, BoPage, BoRow, BoSearch, BoTable, MUTED, useAct } from '../ui'

/** The master list every other page's institute menu is drawn from. */
export default function Institutes() {
  const all = instituteRows(useOps(s => s.data))
  const { error, setError, act } = useAct()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const term = q.trim().toLowerCase()
  const list = all.filter(i => i.name.toLowerCase().includes(term) || i.faculty.toLowerCase().includes(term))
  return (
    <BoPage title="Institutes" icon={Building2} subtitle="Institute master list and current frame holdings."
      actions={<BoButton onClick={() => { setError(null); setAdding(true) }}><Plus className="w-3.5 h-3.5" /> Add institute</BoButton>}>
      <div className="hub-card flex flex-wrap items-center gap-2">
        <BoSearch value={q} onChange={setQ} placeholder="Search institute or faculty…" />
        <span className={`${MUTED} ml-auto`}>{list.length} of {all.length} · {all.filter(i => i.frames_in_use > 0).length} holding frames</span>
      </div>
      {!adding && <BoError message={error} />}
      <BoTable head={['Institute', 'Faculty', 'Frames in use', 'Status', '']} empty="No institute found.">
        {list.map(i => (
          <BoRow key={i.id}>
            <BoCell strong>{i.name}</BoCell>
            <BoCell>{i.faculty}</BoCell>
            <BoCell nowrap><span className={i.frames_in_use > 0 ? 'text-(--bp-700) font-semibold' : ''}>{i.frames_in_use}</span></BoCell>
            <BoCell nowrap><ActiveBadge active={i.active} /></BoCell>
            <BoCell nowrap>
              <div className="flex gap-1.5">
                <BoButton variant="ghost" label={`${i.active ? 'Deactivate' : 'Activate'} ${i.name}`} onClick={() => act(toggleInstitute(i.id))}>{i.active ? 'Deactivate' : 'Activate'}</BoButton>
                <BoButton variant="danger" label={`Remove ${i.name}`} disabled={i.frames_in_use > 0} title={i.frames_in_use > 0 ? 'Receive its frames back first' : undefined} onClick={async () => { if (await ask(`Remove ${i.name} from the master list?`)) act(removeInstitute(i.id)) }}><Trash2 className="w-3 h-3" /> Remove</BoButton>
              </div>
            </BoCell>
          </BoRow>
        ))}
      </BoTable>
      {adding && <AddInstituteDialog error={error} onClose={() => setAdding(false)} onSave={(name, faculty) => { if (act(addInstitute(name, faculty))) setAdding(false) }} />}
    </BoPage>
  )
}

function AddInstituteDialog({ error, onClose, onSave }: { error: string | null; onClose: () => void; onSave: (name: string, faculty: string) => void }) {
  const [name, setName] = useState('')
  const [faculty, setFaculty] = useState('')
  return (
    <BoDialog title="Add institute" error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!name.trim()} onClick={() => onSave(name, faculty)}>Add institute</BoButton>
      </>
    }>
      <BoField label="Institute name *"><BoInput value={name} onChange={setName} /></BoField>
      <BoField label="Faculty / department" hint={`Defaults to ${ORGANISATION} if left blank.`}><BoInput value={faculty} onChange={setFaculty} /></BoField>
    </BoDialog>
  )
}
