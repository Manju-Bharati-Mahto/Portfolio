"use client"
import { useState } from 'react'
import { Plus, Store, Trash2 } from 'lucide-react'
import { plural } from '@/lib/demos/nerve-dept-ops'
import { addVendor, removeVendor, toggleVendor } from '@/lib/demos/nerve-dept-ops-rules'
import { ask } from '../../../main/host'
import { useOps } from '../store'
import { ActiveBadge, BoButton, BoCell, BoDialog, BoError, BoField, BoInput, BoPage, BoRow, BoSearch, BoTable, BoText, MUTED, useAct, useSearchText } from '../ui'

export default function Vendors() {
  const vendors = useOps(s => s.data.vendors)
  const { error, setError, act } = useAct()
  const [q, setQ] = useSearchText()
  const [adding, setAdding] = useState(false)
  const term = q.trim().toLowerCase()
  const list = vendors.filter(v => [v.name, v.phone, v.address].some(x => x.toLowerCase().includes(term))).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <BoPage title="Vendors" icon={Store} subtitle="The vendors who quote for and carry out branding work."
      actions={<BoButton onClick={() => { setError(null); setAdding(true) }}><Plus className="w-3.5 h-3.5" /> Add vendor</BoButton>}>
      <div className="hub-card flex flex-wrap items-center gap-2">
        <BoSearch value={q} onChange={setQ} placeholder="Search name, phone or address…" />
        <span className={`${MUTED} ml-auto`}>{plural(list.length, 'vendor')}</span>
      </div>
      {!adding && <BoError message={error} />}
      <BoTable head={['Vendor', 'Phone', 'Address', 'Status', '']} empty={term ? 'No vendors match.' : 'No vendors added yet.'}>
        {list.map(v => (
          <BoRow key={v.id}>
            <BoCell strong>{v.name}</BoCell>
            <BoCell nowrap>{v.phone}</BoCell>
            <BoCell>{v.address || '-'}</BoCell>
            <BoCell nowrap><ActiveBadge active={v.active} /></BoCell>
            <BoCell nowrap>
              <div className="flex gap-1.5">
                <BoButton variant="ghost" label={`${v.active ? 'Deactivate' : 'Activate'} ${v.name}`} onClick={() => act(toggleVendor(v.id))}>{v.active ? 'Deactivate' : 'Activate'}</BoButton>
                <BoButton variant="danger" label={`Delete ${v.name}`} onClick={async () => { if (await ask(`Delete ${v.name}?`)) act(removeVendor(v.id)) }}><Trash2 className="w-3 h-3" /> Delete</BoButton>
              </div>
            </BoCell>
          </BoRow>
        ))}
      </BoTable>
      {adding && <AddVendorDialog error={error} onClose={() => setAdding(false)} onSave={v => { if (act(addVendor(v))) setAdding(false) }} />}
    </BoPage>
  )
}

function AddVendorDialog({ error, onClose, onSave }: { error: string | null; onClose: () => void; onSave: (v: { name: string; phone: string; address: string }) => void }) {
  const [v, setV] = useState({ name: '', phone: '', address: '' })
  return (
    <BoDialog title="Add vendor" error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!v.name.trim() || !v.phone.trim()} onClick={() => onSave(v)}>Add vendor</BoButton>
      </>
    }>
      <BoField label="Vendor name *"><BoInput value={v.name} onChange={name => setV({ ...v, name })} placeholder="e.g. Harbour Signs" /></BoField>
      <BoField label="Phone number *"><BoInput type="tel" value={v.phone} onChange={phone => setV({ ...v, phone })} /></BoField>
      <BoField label="Address"><BoText value={v.address} onChange={address => setV({ ...v, address })} /></BoField>
    </BoDialog>
  )
}
