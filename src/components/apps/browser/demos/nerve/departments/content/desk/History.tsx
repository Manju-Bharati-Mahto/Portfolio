"use client";
import { useState } from 'react'
import { AlertTriangle, Archive, ArrowRight, Clock, ExternalLink, FileText, Link2, Loader2, MessageSquare, RotateCw } from 'lucide-react'
import { retryDoc } from '@/lib/demos/nerve-dept-content-archive'
import { fmtWhen, type HistoryEvent, type StoredDoc } from '@/lib/demos/nerve-dept-content'
import { docName, topicHistory } from '@/lib/demos/nerve-dept-content-desk'
import { Ext } from '../../../main/host'
import { useData, useNow, useStep } from '../hooks'
import { Modal, activityText } from './Frame'

export const BOARD_COLUMN_NAME: Record<string, string> = {
  date: 'Date', topic: 'Topic', stage: 'Where it is', reporter: 'Reporter', due: 'Report due', report: 'Report',
  lead_review: 'Content Lead', photos: 'Photos · tracker', blog: 'Blog', blog_review: 'Blog reviewer', publish: 'Published', row: 'Whole row',
}

/** What a step set in motion: where the work went next. */
function outcome(e: HistoryEvent): string | null {
  const d = e.detail
  const due = typeof d.due_at === 'string' ? fmtWhen(d.due_at) : null
  switch (e.action) {
    case 'lead_created': return 'Waiting to be assigned'
    case 'assigned': return due ? `Report due ${due}` : null
    case 'submitted': case 'resubmitted': return 'Went to the Content Lead for review'
    case 'sent_back': return `Back with the reporter${due ? `, due again ${due}` : ''}`
    case 'approved': return 'Went to the Content Admin to write the blog'
    case 'sent_to_tracker': return 'Row added to the Riverside tracker'
    case 'blog_started': return 'Being written'
    case 'blog_submitted': case 'blog_resubmitted': return `Went to ${d.reviewer_name ? String(d.reviewer_name) : 'the blog reviewer'} for review`
    case 'blog_reviewed': case 'blog_passed': return 'Went to the publisher'
    case 'blog_sent_back': return 'Back to the writer'
    case 'unassigned': return 'Their report was withdrawn'
    case 'contact_told': return d.kind !== 'withdrawn' && Array.isArray(d.people) && d.people.length ? `Told them to expect ${d.people.join(', ')}` : null
    case 'rag_imported': return 'Ask AI can now answer from it'
    case 'blog_removed': return 'Blog removed; the report stays approved'
    default: return null
  }
}

export const kb = (n: number | null) => n == null ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`

/**
 * The copies Nerve kept of a piece of work: open the PDF or the text, or the
 * original link. A copy still being fetched, or one Google would not give, says so.
 */
export function DocChips({ docs, onRetry }: { docs: StoredDoc[]; onRetry?: (d: StoredDoc) => void }) {
  const [open, setOpen] = useState<StoredDoc | null>(null)
  if (!docs.length) return null
  return (
    <div className="flex flex-wrap gap-1.5 mt-1">
      {docs.map(d => {
        const name = docName(d)
        const tone = d.status === 'stored' ? 'border-emerald-200 bg-emerald-50/70 '
          : d.status === 'failed' ? 'border-rose-200 bg-rose-50/70 '
          : 'border-(--c-border) bg-(--c-muted)/40'
        return (
          <span key={d.id} title={d.note ?? (d.captured_at ? `Copied ${fmtWhen(d.captured_at)}` : undefined)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[11px] ${tone}`}>
            {d.status === 'stored' ? <Archive className="w-3 h-3 text-emerald-600" />
              : d.status === 'pending' ? <Loader2 className="w-3 h-3 animate-spin text-(--c-muted-foreground)" />
              : d.status === 'failed' ? <AlertTriangle className="w-3 h-3 text-rose-600" />
              : <Link2 className="w-3 h-3 text-(--c-muted-foreground)" />}
            <span className="text-(--c-foreground)">{name}{d.version > 1 ?` v${d.version}` : ''}</span>
            {d.status === 'stored' && (
              <button type="button" className="text-blue-600 hover:underline inline-flex items-center gap-0.5 whitespace-nowrap" onClick={() => setOpen(d)}><FileText className="w-3 h-3" />{d.mime === 'application/pdf' ? 'PDF' : 'Text'}{d.size ? ` · ${kb(d.size)}` : ''}</button>
            )}
            {d.status === 'pending' && <span className="text-(--c-muted-foreground)">copying...</span>}
            {d.status === 'failed' && <span className="text-rose-700">not copied</span>}
            {d.status === 'failed' && onRetry && (
              <button type="button" onClick={() => onRetry(d)} className="text-blue-600 hover:underline inline-flex items-center gap-0.5"><RotateCw className="w-3 h-3" />Retry</button>
            )}
            {d.source_url && (
              <Ext className="text-(--c-muted-foreground) hover:text-(--c-foreground)" href={d.source_url} title="Open the original"><ExternalLink className="w-3 h-3" /></Ext>
            )}
          </span>
        )
      })}
      {open && <DocView doc={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** What a kept copy says. The demo holds its words, not the file itself. */
function DocView({ doc: d, onClose }: { doc: StoredDoc; onClose: () => void }) {
  return (
    <Modal title={d.title} onClose={onClose}>
      <p className="text-xs text-(--c-muted-foreground)">{docName(d)}, version {d.version}. Kept {fmtWhen(d.captured_at)}{d.created_by_name && ` when ${d.created_by_name} passed it on`}.</p>
      <div className="rounded-lg border border-(--c-border) bg-white p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-line min-h-40">{d.text || `${d.title}\n\nThe demo keeps the name and size of this file, not its pages.`}</div>
    </Modal>
  )
}

const gap = (h: number) => h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} d`

/**
 * Everything that happened to one topic, oldest first: who did what, where
 * the work went, what followed and how long it took, or that nothing has yet.
 */
export function TopicHistory({ leadId, compact }: { leadId: string; compact?: boolean }) {
  const h = topicHistory(useData(), leadId, useNow().toISOString())
  const [comments, setComments] = useState(true)
  const { run } = useStep()
  if (!h) return <p className="text-xs text-(--c-muted-foreground)">This topic is no longer here.</p>

  const events = h.events.filter(e => comments || e.kind === 'activity')
  const docs = h.documents
  const docsOf = (e: HistoryEvent) => docs.filter(d => d.activity_id === e.id)
  const kept = docs.filter(d => d.status === 'stored').length
  const retry = (d: StoredDoc) => { run((x, s) => retryDoc(x, s, d.id), 'Copied into Nerve.') }
  const part = (e: HistoryEvent) =>
    e.blog_id ? `Blog: ${h.blogs[e.blog_id] ?? String(e.detail.title ?? 'removed')}` : e.report_id && h.reports[e.report_id] ? `${h.reports[e.report_id]}'s report` : null

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-(--c-muted-foreground)">
          {h.events.filter(e => e.kind === 'activity').length} steps · oldest first
          {docs.length > 0 && <> · <Archive className="w-3 h-3 inline -mt-0.5" /> {kept} {kept === 1 ? 'copy' : 'copies'} kept in Nerve</>}
        </span>
        <label className="text-[11px] text-(--c-muted-foreground) inline-flex items-center gap-1 cursor-pointer">
          <input type="checkbox" checked={comments} onChange={e => setComments(e.target.checked)} /> Comments
        </label>
      </div>
      {events.length === 0 && <p className="text-xs text-(--c-muted-foreground)">Nothing has happened on this topic yet.</p>}
      <ol className="relative border-l border-(--c-border) ml-1.5 space-y-3">
        {events.map(e => {
          const p = part(e)
          if (e.kind === 'comment') return (
            <li key={e.id} className="ml-4 relative">
              <span className="absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-(--c-card)" />
              <div className="text-[11px] text-(--c-muted-foreground)">{fmtWhen(e.at)}</div>
              <div className={`mt-0.5 rounded-lg border px-2.5 py-1.5 text-xs ${e.detail.resolved ? 'border-(--c-border) opacity-70' : 'border-amber-200 bg-amber-50/60 '}`}>
                <div className="flex items-center gap-1.5 flex-wrap text-(--c-muted-foreground)">
                  <MessageSquare className="w-3 h-3" /><b className="text-(--c-foreground)">{e.actor_name ?? 'Someone'}</b> commented on {BOARD_COLUMN_NAME[String(e.detail.column_key)] ?? 'the row'}
                  {Boolean(e.detail.resolved) && <span>· resolved</span>}
                </div>
                <p className="mt-0.5 text-(--c-foreground) whitespace-pre-line">{String(e.detail.body ?? '')}</p>
              </div>
            </li>
          )
          const out = outcome(e)
          const live = e.action === 'blog_published' && typeof e.detail.live_url === 'string' ? e.detail.live_url : null
          return (
            <li key={e.id} className="ml-4 relative">
              <span className={`absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full ring-2 ring-(--c-card) ${e.action === 'blog_published' ? 'bg-emerald-500' : e.action.includes('sent_back') ? 'bg-amber-500' : 'bg-blue-500'}`} />
              <div className="text-[11px] text-(--c-muted-foreground) flex items-center gap-1.5 flex-wrap">
                {fmtWhen(e.at)}
                {p && <span className="hub-badge bg-(--c-muted) text-(--c-muted-foreground)">{p}</span>}
              </div>
              <div className="text-sm text-(--c-foreground) leading-snug">
                <b className="font-medium">{e.actor_name ?? (e.action === 'lead_created' ? 'Lead link' : 'Nerve')}</b> {activityText(e.action, e.detail)}
              </div>
              {out && <div className="text-xs text-(--c-muted-foreground) inline-flex items-center gap-1"><ArrowRight className="w-3 h-3" /> {out}</div>}
              <DocChips docs={docsOf(e)} onRetry={retry} />
              {live && <div><Ext href={live} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 break-all">{live} <ExternalLink className="w-3 h-3" /></Ext></div>}
              {!compact && e.next && (
                <div className="text-[11px] text-emerald-700 mt-0.5">
                  Followed {gap(e.next.hours)} later: {e.next.actor_name ?? 'Nerve'} {activityText(e.next.action, e.next.detail)}
                </div>
              )}
              {e.waiting_hours != null && (
                <div className={`text-[11px] mt-0.5 inline-flex items-center gap-1 ${e.waiting_hours > 48 ? 'text-rose-600 font-medium' : 'text-amber-700 '}`}>
                  <Clock className="w-3 h-3" /> Nothing has followed yet · {gap(e.waiting_hours)}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
