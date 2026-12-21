"use client";
import { Check, Clock, Users, X } from 'lucide-react'
import { decide, destinationText } from '@/lib/demos/nerve-dept-content-qrrules'
import { fmtWhen } from '@/lib/demos/nerve-dept-content'
import { nameOf } from '@/lib/demos/nerve-dept-content-desk'
import { Link } from '../../../main/host'
import { useData, useStep } from '../hooks'
import { TYPE_META, tiny } from './bits'

export function ApprovalsPanel() {
  const data = useData()
  const { pending, codes } = data.qr
  const { runQr, error } = useStep()
  if (pending.length === 0) return (
    <div className="hub-card text-center py-14">
      <Check className="w-8 h-8 mx-auto text-emerald-500" />
      <p className="text-sm text-(--c-foreground) mt-3">Nothing waiting for approval</p>
      <p className="text-xs text-(--c-muted-foreground) mt-1">Destination changes your team asks for appear here.</p>
    </div>
  )
  return (
    <div className="hub-card space-y-2 border-amber-200">
      <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-amber-600" /><h2 className="text-sm font-semibold text-(--c-foreground)">Pending approvals ({pending.length})</h2></div>
      <ul className="divide-y divide-(--c-border)">
        {pending.map(p => {
          const title = codes.find(c => c.id === p.qr_id)?.title ?? 'A code'
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm flex-wrap">
              <div className="min-w-0 flex-1 basis-60">
                <Link to={`/qr/${p.qr_id}`} className="text-(--c-foreground) hover:text-indigo-600 cursor-pointer">{title}</Link>
                <div className="text-[11px] text-(--c-muted-foreground) break-words">New destination: {p.destination.type !== 'url' && `${TYPE_META[p.destination.type].label}, `}{destinationText(p.destination)}</div>
                <div className="text-[11px] text-(--c-muted-foreground)">Asked by {nameOf(data, p.requested_by)} · {fmtWhen(p.created_at)}</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button type="button" aria-label={`Approve the change to ${title}`} onClick={() => runQr((q, s) => decide(q, s, p.id, true), `${title} now opens the new destination.`)} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-emerald-700 text-white hover:opacity-90"><Check className="w-3.5 h-3.5" /> Approve</button>
                <button type="button" aria-label={`Reject the change to ${title}`} onClick={() => runQr((q, s) => decide(q, s, p.id, false), 'Change rejected. The code keeps its destination.')} className={tiny}><X className="w-3.5 h-3.5" /> Reject</button>
              </div>
            </li>
          )
        })}
      </ul>
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
      <p className="text-[11px] text-(--c-muted-foreground)">You can&apos;t approve a change you requested yourself.</p>
    </div>
  )
}

export function TeamAccessPanel() {
  const { people, qr } = useData()
  const { runQr } = useStep()
  return (
    <div className="hub-card space-y-3 border-indigo-200">
      <div className="flex items-center gap-2 flex-wrap">
        <Users className="w-4 h-4 text-indigo-600" />
        <h2 className="text-sm font-semibold text-(--c-foreground)">Team access</h2>
        <span className="text-[11px] text-(--c-muted-foreground)">Choose who in Content can use QR codes.</span>
      </div>
      <ul className="divide-y divide-(--c-border)">
        {people.filter(p => p.role !== 'admin').map(p => {
          const on = qr.granted.includes(p.id)
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div><span className="text-(--c-foreground)">{p.full_name}</span><span className="text-[11px] text-(--c-muted-foreground) ml-2">{p.role === 'sub_admin' ? 'team lead' : 'member'}</span></div>
              {p.role === 'sub_admin' ? <span className="text-[11px] text-emerald-600">Always has access</span> : (
                <button type="button" aria-pressed={on} aria-label={`QR access for ${p.full_name}`} onClick={() => runQr(q => ({ ...q, granted: on ? q.granted.filter(id => id !== p.id) : [...q.granted, p.id] }), on ? `${p.full_name} can no longer use QR codes.` : `${p.full_name} can now use QR codes.`)}
                  className={`text-xs px-3 py-1 rounded-full border transition-colors ${on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-(--c-background) text-(--c-muted-foreground) border-(--c-border) hover:border-indigo-300'}`}>{on ? 'Has access' : 'No access'}</button>
              )}
            </li>
          )
        })}
      </ul>
      <p className="text-[11px] text-(--c-muted-foreground)">Admins and managers of this department always have access. You can grant or remove it for everyone else. In this demo, only the Content Head&apos;s login opens these pages.</p>
    </div>
  )
}
