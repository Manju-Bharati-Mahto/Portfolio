"use client";
import { History, RotateCcw } from 'lucide-react'
import { fmtWhen } from '@/lib/demos/nerve-dept-content'
import { nameOf } from '@/lib/demos/nerve-dept-content-desk'
import { destinationText, restoreVersion, type QrAudit, type QrCode, type QrVersion } from '@/lib/demos/nerve-dept-content-qrrules'
import { useData, useStep } from '../hooks'
import { TYPE_META, cap, tiny } from './bits'

const AUDIT_LABEL: Record<string, string> = {
  qr_created: 'Created', destination_changed: 'Destination changed', qr_edited: 'Design updated', lifetime_changed: 'Lifetime changed', usage_policy_changed: 'Usage limit changed', quota_reset: 'Usage counter reset',
  qr_paused: 'Paused', qr_resumed: 'Resumed', qr_archived: 'Archived', qr_published: 'Published', qr_duplicated: 'Duplicated', rolled_back: 'Restored an earlier version', owner_transferred: 'Ownership transferred',
  admin_suspended: 'Suspended', approval_granted: 'Change approved', approval_rejected: 'Change rejected',
}
function detail(a: QrAudit): string {
  if (a.action === 'lifetime_changed' || a.action === 'usage_policy_changed') return `From ${a.before} to ${a.after}`
  if (a.action === 'quota_reset') return `Was ${a.before}`
  if (a.action === 'qr_duplicated') return `From ${a.before}`
  if (a.action === 'owner_transferred') return `To ${a.after}`
  return ['qr_paused', 'qr_resumed', 'qr_archived', 'qr_published', 'admin_suspended'].includes(a.action) ? '' : a.after
}
const label = (v: QrVersion) => (v.destination.type === 'url' ? v.destination.url : `${TYPE_META[v.destination.type].label}: ${destinationText(v.destination)}`)

export function VersionsAndAudit({ qr }: { qr: QrCode }) {
  const data = useData()
  const { runQr } = useStep()
  const versions = data.qr.versions.filter(v => v.qr_id === qr.id)
  return (
    <div className="grid @5xl:grid-cols-2 gap-5 items-start">
      <div className="hub-card p-5 min-w-0">
        <h2 className="text-sm font-semibold text-(--c-foreground) mb-1 flex items-center gap-1.5"><History className="w-4 h-4" /> Destination history</h2>
        <p className="text-[11px] text-(--c-muted-foreground) mb-4">Restoring publishes that destination again as a new version. The printed code never changes.</p>
        <ul className="divide-y divide-(--c-border)">
          {versions.map(v => (
            <li key={v.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-(--c-muted-foreground) flex-wrap">{fmtWhen(v.created_at)} · {nameOf(data, v.created_by) ?? 'Nerve'}{v.id === qr.version_id && <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-medium">Current</span>}</div>
                <div className="text-sm text-(--c-foreground) truncate mt-0.5" title={label(v)}>{label(v)}</div>
              </div>
              {v.id !== qr.version_id && <button type="button" onClick={() => runQr((q, s) => restoreVersion(q, s, v.id), 'Restored. The code opens that destination again.')} className={`${tiny} shrink-0`}><RotateCcw className="w-3.5 h-3.5" /> Restore</button>}
            </li>
          ))}
        </ul>
      </div>
      <div className="hub-card p-5 min-w-0">
        <h2 className="text-sm font-semibold text-(--c-foreground) mb-1">Audit log</h2>
        <p className="text-[11px] text-(--c-muted-foreground) mb-4">Every change to this code, newest first.</p>
        <ol className="relative border-l border-(--c-border) ml-1.5 space-y-4">
          {data.qr.audit.filter(a => a.qr_id === qr.id).map(a => (
            <li key={a.id} className="pl-4 relative min-w-0">
              <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-indigo-500 ring-4 ring-(--c-card)" />
              <div className="flex flex-wrap items-baseline gap-x-2"><span className="text-sm font-medium text-(--c-foreground)">{AUDIT_LABEL[a.action] ?? cap(a.action.replace(/_/g, ' '))}</span><span className="text-[11px] text-(--c-muted-foreground)">{fmtWhen(a.created_at)} · {nameOf(data, a.actor_id) ?? 'Nerve'}</span></div>
              {detail(a) && <div className="text-xs text-(--c-muted-foreground) mt-0.5 truncate" title={detail(a)}>{detail(a)}</div>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
