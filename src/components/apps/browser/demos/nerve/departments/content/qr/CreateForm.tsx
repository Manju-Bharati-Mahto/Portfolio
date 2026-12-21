"use client";
import { useState } from 'react'
import { fromLocalInput } from '@/lib/demos/nerve-dept-content'
import { createQr, type QrDestination, type QrLifetimeMode } from '@/lib/demos/nerve-dept-content-qrrules'
import { useNavigate } from '../../../main/host'
import { useStep } from '../hooks'
import DestinationEditor, { emptyDestination } from './DestinationEditor'
import { plain, solid } from './bits'

const UNITS = { minute: 1, hour: 60, day: 1440, week: 10_080, month: 43_200 }

export function CreateForm({ onClose }: { onClose: () => void }) {
  const go = useNavigate()
  const { runQr, error } = useStep()
  const [title, setTitle] = useState('')
  const [dest, setDest] = useState<QrDestination>(() => emptyDestination('url'))
  const [mode, setMode] = useState<QrLifetimeMode>('permanent')
  const [kind, setKind] = useState<'duration' | 'date'>('duration')
  const [amount, setAmount] = useState('7')
  const [unit, setUnit] = useState<keyof typeof UNITS>('day')
  const [firstAccess, setFirstAccess] = useState(false)
  const [until, setUntil] = useState('')

  function submit() {
    const lasts = mode === 'temporary' && kind === 'duration'
    let id = ''
    const ok = runQr((q, s) => {
      const r = createQr(q, s, { title, destination: dest, mode, expires_at: mode === 'temporary' && kind === 'date' && until ? fromLocalInput(until) : null, duration_minutes: lasts ? Math.round(Number(amount) * UNITS[unit]) : null, first_access: lasts && firstAccess })
      id = r.id
      return r.data
    }, `${title.trim()} is ready to print.`)
    if (ok) { onClose(); go(`/qr/${id}`) }
  }

  return (
    <div className="hub-card space-y-3">
      <h2 className="text-sm font-semibold text-(--c-foreground)">New QR code</h2>
      <div>
        <label className="hub-label" htmlFor="qr-name">Name *</label>
        <input id="qr-name" className="hub-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Admissions poster" />
      </div>
      <DestinationEditor value={dest} onChange={setDest} />
      <div className="grid @2xl:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="hub-label" htmlFor="qr-life">Lifetime</label>
          <select id="qr-life" className="hub-input" value={mode} onChange={e => setMode(e.target.value as QrLifetimeMode)}><option value="permanent">Permanent</option><option value="temporary">Temporary</option></select>
        </div>
        {mode === 'temporary' && (
          <div className="@2xl:col-span-2">
            <span className="hub-label">Expiry</span>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="How it expires" className="hub-input !w-40" value={kind} onChange={e => setKind(e.target.value as 'duration' | 'date')}><option value="duration">After a duration</option><option value="date">On a date</option></select>
              {kind === 'duration' ? <>
                <input aria-label="How long" type="number" min={1} className="hub-input !w-20" value={amount} onChange={e => setAmount(e.target.value)} />
                <select aria-label="Unit" className="hub-input !w-28" value={unit} onChange={e => setUnit(e.target.value as keyof typeof UNITS)}>{Object.keys(UNITS).map(u => <option key={u} value={u}>{u}s</option>)}</select>
                <label className="text-xs text-(--c-muted-foreground) inline-flex items-center gap-1.5 min-h-10"><input type="checkbox" checked={firstAccess} onChange={e => setFirstAccess(e.target.checked)} /> Start the countdown on first open</label>
              </> : <input aria-label="Expiry date" type="datetime-local" className="hub-input !w-60" value={until} onChange={e => setUntil(e.target.value)} />}
            </div>
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
      <div className="flex items-center gap-2">
        <button type="button" onClick={submit} className={solid}>Generate QR</button>
        <button type="button" onClick={onClose} className={plain}>Cancel</button>
      </div>
    </div>
  )
}
