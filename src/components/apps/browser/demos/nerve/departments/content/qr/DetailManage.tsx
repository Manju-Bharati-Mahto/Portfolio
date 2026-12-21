"use client";
/** Everything that changes a code: where it goes, how often and how long it works, and who looks after it. */
import { useState } from 'react'
import { Archive, CopyPlus, ExternalLink, Inbox, Pause, Pencil, Play, ShieldAlert, ShieldCheck, Ticket, UserCog } from 'lucide-react'
import { fmtWhen, fromLocalInput, toLocalInput } from '@/lib/demos/nerve-dept-content'
import { nameOf } from '@/lib/demos/nerve-dept-content-desk'
import { changeDestination, duplicate, resetUsage, setLifetime, setState, setUsage, transfer, usageOf, type QrCode, type QrDestination, type QrLifetimeMode, type QrResetPeriod, type QrUsageMode } from '@/lib/demos/nerve-dept-content-qrrules'
import { ask, useNavigate } from '../../../main/host'
import { useData, useNow, useStep } from '../hooks'
import DestinationEditor from './DestinationEditor'
import { useOpenCode } from './PublicPage'
import { solid, tiny, useCodeState } from './bits'

const Problem = ({ text }: { text: string | null }) => text && <p role="alert" className="text-xs text-rose-600">{text}</p>

export function Destination({ qr }: { qr: QrCode }) {
  const [dest, setDest] = useState<QrDestination>(qr.destination)
  const { runQr, error } = useStep()
  const { start, page } = useOpenCode(qr)
  const changed = JSON.stringify(dest) !== JSON.stringify(qr.destination)
  return (
    <div className="space-y-2">
      <h2 className="hub-label flex items-center gap-1.5"><Pencil className="w-3.5 h-3.5" /> Destination</h2>
      <DestinationEditor value={dest} onChange={setDest} />
      <Problem text={error} />
      <div className="flex items-center gap-3">
        <button type="button" disabled={!changed} onClick={() => runQr((q, s) => changeDestination(q, s, qr.id, dest), 'Published. The printed code is the same.')} className={solid}>Publish update</button>
        <button type="button" onClick={start} className="inline-flex items-center gap-1 text-xs text-(--c-muted-foreground) hover:text-(--c-foreground)"><ExternalLink className="w-3.5 h-3.5" /> Open public page</button>
      </div>
      <p className="text-[11px] text-(--c-muted-foreground)">Publishing a change creates a new version. The printed QR is unaffected.</p>
      {page}
    </div>
  )
}

export function Usage({ qr }: { qr: QrCode }) {
  const data = useData().qr
  const usage = usageOf(data, qr, useNow().toISOString())
  const [mode, setMode] = useState<QrUsageMode>(qr.usage_mode)
  const [limit, setLimit] = useState(qr.usage_limit ? `${qr.usage_limit}` : '')
  const [period, setPeriod] = useState<QrResetPeriod>(qr.reset_period === 'none' ? 'day' : qr.reset_period)
  const { runQr, error } = useStep()
  return (
    <div className="space-y-2">
      <h2 className="hub-label flex items-center gap-1.5"><Ticket className="w-3.5 h-3.5" /> Usage limit</h2>
      {usage.restricted && <p className="text-[11px] text-(--c-muted-foreground)">Used <b>{usage.used}</b> of <b>{usage.limit}</b> · {usage.remaining} remaining{qr.reset_period !== 'none' && ` · resets each ${qr.reset_period}`}</p>}
      <div className="flex flex-wrap items-end gap-2">
        <select aria-label="Usage limit" className="hub-input !w-40" value={mode} onChange={e => setMode(e.target.value as QrUsageMode)}><option value="unlimited">Unlimited</option><option value="single">Single use</option><option value="total">Total uses</option><option value="recurring">Uses per period</option></select>
        {(mode === 'total' || mode === 'recurring') && <input aria-label="How many uses" className="hub-input !w-24" type="number" min={1} placeholder="e.g. 5" value={limit} onChange={e => setLimit(e.target.value)} />}
        {mode === 'recurring' && <select aria-label="Period" className="hub-input !w-32" value={period} onChange={e => setPeriod(e.target.value as QrResetPeriod)}><option value="day">per day</option><option value="week">per week</option><option value="month">per month</option></select>}
        <button type="button" onClick={() => runQr((q, s) => setUsage(q, s, qr.id, mode, limit ? Number(limit) : null, period), 'Usage limit changed.')} className={tiny}>Apply</button>
        {usage.restricted && <button type="button" onClick={() => runQr((q, s) => resetUsage(q, s, qr.id), 'The counter starts again from zero.')} className={tiny}>Reset counter</button>}
      </div>
      <Problem text={error} />
      <p className="text-[11px] text-(--c-muted-foreground)">Limited codes ask for a confirmation before opening. A scan or a refresh never takes a use.</p>
    </div>
  )
}

export function Manage({ qr }: { qr: QrCode }) {
  const go = useNavigate()
  const data = useData()
  const owner = nameOf(data, qr.owner_id) ?? 'nobody'
  const { runQr, error } = useStep()
  const [to, setTo] = useState('')
  function copy() {
    let id = ''
    if (runQr((q, s) => { const r = duplicate(q, s, qr.id); id = r.id; return r.data }, 'Copied as a draft, with its own link.')) go(`/qr/${id}`)
  }
  async function suspend() {
    if (await ask(`Suspend "${qr.title}"? Nobody can open it until the suspension is lifted.`)) runQr((q, s) => setState(q, s, qr.id, 'suspended'), 'Suspended.')
  }
  function hand() {
    const name = nameOf(data, to) ?? ''
    if (runQr((q, s) => transfer(q, s, qr.id, to, name), `${name} looks after this code now.`)) setTo('')
  }
  return (
    <div className="space-y-3">
      <h2 className="hub-label">Manage</h2>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={tiny}><CopyPlus className="w-3.5 h-3.5" /> Duplicate</button>
        {qr.state === 'suspended'
          ? <button type="button" onClick={() => runQr((q, s) => setState(q, s, qr.id, 'active'), 'Suspension lifted.')} className={`${tiny} !text-emerald-700`}><ShieldCheck className="w-3.5 h-3.5" /> Lift suspension</button>
          : <button type="button" disabled={qr.state === 'archived'} onClick={() => void suspend()} className={`${tiny} !text-rose-700`}><ShieldAlert className="w-3.5 h-3.5" /> Suspend</button>}
      </div>
      <p className="text-xs text-(--c-muted-foreground)">Looked after by {owner}.</p>
      <div className="flex gap-2 items-center">
        <UserCog className="w-4 h-4 text-(--c-muted-foreground) shrink-0" />
        <select aria-label="Transfer ownership to" className="hub-input flex-1 text-xs min-w-0" value={to} onChange={e => setTo(e.target.value)}>
          <option value="">Transfer ownership to...</option>
          {data.people.filter(p => p.id !== qr.owner_id).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
        </select>
        <button type="button" disabled={!to} onClick={hand} className={tiny}>Transfer</button>
      </div>
      <Problem text={error} />
    </div>
  )
}

export function Submissions({ qr }: { qr: QrCode }) {
  const rows = useData().qr.submissions.filter(r => r.qr_id === qr.id)
  const fields = qr.destination.config.form?.fields ?? []
  const keys = [...new Set([...fields.map(f => f.key), ...rows.flatMap(r => Object.keys(r.data))])]
  return (
    <div className="hub-card">
      <h2 className="text-sm font-semibold text-(--c-foreground) mb-3 flex items-center gap-1.5"><Inbox className="w-4 h-4" /> Responses ({rows.length})</h2>
      {rows.length === 0 ? <p className="text-xs text-(--c-muted-foreground)">No responses yet.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="text-left text-(--c-muted-foreground) border-b border-(--c-border)"><th className="py-2 pr-3">When</th>{keys.map(k => <th key={k} className="py-2 pr-3">{fields.find(f => f.key === k)?.label ?? k}</th>)}</tr></thead>
            <tbody>{rows.map(r => <tr key={r.id} className="border-b border-(--c-border)/60"><td className="py-2 pr-3 text-(--c-muted-foreground) whitespace-nowrap">{fmtWhen(r.created_at)}</td>{keys.map(k => <td key={k} className="py-2 pr-3">{r.data[k] ?? ''}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function Lifecycle({ qr }: { qr: QrCode }) {
  const [mode, setMode] = useState<QrLifetimeMode>(qr.lifetime_mode)
  const [until, setUntil] = useState(toLocalInput(qr.expires_at))
  const { runQr, error } = useStep()
  const state = useCodeState(qr)
  const stopped = state === 'archived' || state === 'draft' || state === 'suspended'
  async function archive() {
    if (await ask(`Archive "${qr.title}"? The printed code stops working.`)) runQr((q, s) => setState(q, s, qr.id, 'archived'), 'Archived.')
  }
  return (
    <div className="space-y-3">
      <h2 className="hub-label">Lifecycle</h2>
      <div className="flex flex-wrap gap-2">
        {qr.state === 'paused' || qr.state === 'archived'
          ? <button type="button" onClick={() => runQr((q, s) => setState(q, s, qr.id, 'active'), 'The code works again.')} className={tiny}><Play className="w-3.5 h-3.5" /> {qr.state === 'paused' ? 'Resume' : 'Bring back'}</button>
          : <button type="button" disabled={stopped} onClick={() => runQr((q, s) => setState(q, s, qr.id, 'paused'), 'Paused. People who scan it are asked to try later.')} className={tiny}><Pause className="w-3.5 h-3.5" /> Pause</button>}
        <button type="button" disabled={qr.state === 'archived'} onClick={() => void archive()} className={tiny}><Archive className="w-3.5 h-3.5" /> Archive</button>
      </div>
      <div className="flex flex-wrap items-end gap-2 pt-1">
        <label className="text-[11px] text-(--c-muted-foreground)">Lifetime
          <select className="hub-input mt-0.5" value={mode} onChange={e => setMode(e.target.value as QrLifetimeMode)}><option value="permanent">Permanent</option><option value="temporary">Temporary</option></select>
        </label>
        {mode === 'temporary' && <label className="text-[11px] text-(--c-muted-foreground)">Expires<input type="datetime-local" className="hub-input mt-0.5" value={until} onChange={e => setUntil(e.target.value)} /></label>}
        <button type="button" onClick={() => runQr((q, s) => setLifetime(q, s, qr.id, mode, mode === 'temporary' ? fromLocalInput(until) : null), 'Lifetime changed.')} className={tiny}>Apply</button>
      </div>
      <Problem text={error} />
    </div>
  )
}
