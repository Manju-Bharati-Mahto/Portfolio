"use client";
import type { ReactNode } from 'react'
import { CornerDownRight, ExternalLink, FileText, FolderOpen, Link2 } from 'lucide-react'
import { BLOG_STATUS_LABEL, BOARD_STAGE_LABEL, BOARD_STAGE_TONE, ROLE_LABEL, STATUS_LABEL, STATUS_TONE, fmtTime, fmtWhen, type BoardColumn, type BoardRow } from '@/lib/demos/nerve-dept-content'
import { Ext, Link } from '../../../main/host'
import { DeadlineChip, PriorityBadge } from './Frame'

export const STUCK_MS = 2 * 86_400_000

/** The page a click on a row's topic opens: where its work is done. */
function rowLink(r: BoardRow): string {
  if (!r.report_id) return `/content/desk/leads?lead=${r.lead_id}`
  if (r.blog_id) return `/content/desk/blogs?blog=${r.blog_id}`
  if (r.stage === 'admin') return `/content/desk/blogs?report=${r.report_id}`
  return `/content/desk/review?report=${r.report_id}`
}
const shortDay = (d: string) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(d))
function since(iso: string, now: Date): string {
  const h = (now.getTime() - Date.parse(iso)) / 3_600_000
  return h < 1 ? 'just now' : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} d`
}
const Out = ({ href, children }: { href: string; children: ReactNode }) => <Ext href={href} onClick={e => e.stopPropagation()} className="text-blue-600 hover:underline inline-flex items-center gap-0.5">{children}</Ext>
const Dim = ({ children }: { children: ReactNode }) => <span className="text-(--c-muted-foreground)">{children}</span>
export function Cell({ row: r, col, now }: { row: BoardRow; col: Exclude<BoardColumn, 'row'>; now: Date }) {
  const rep = r.report, blog = r.blog
  // A second blog from the same report leaves the report's cells blank, as in the sheet.
  if (r.continuation && ['date', 'reporter', 'due', 'report', 'lead_review', 'photos'].includes(col)) return null
  switch (col) {
    case 'date':
      return <><div className="text-(--c-foreground) whitespace-nowrap">{shortDay(r.lead.starts_at)}</div><Dim>{fmtTime(r.lead.starts_at)}</Dim></>
    case 'topic':
      return (
        <div className="space-y-0.5">
          <Link to={rowLink(r)} onClick={e => e.stopPropagation()} className={`block font-medium text-(--c-foreground) hover:underline leading-snug ${r.lead.status === 'dropped' ? 'line-through opacity-60' : ''}`}>
            {r.continuation ? <span className="text-(--c-muted-foreground)"><CornerDownRight className="inline w-3 h-3" /> Another blog</span> : r.lead.title}
          </Link>
          {!r.continuation && (
            <div className="flex items-center gap-1 flex-wrap">
              <Dim>{r.lead.domain}{r.lead.venue &&` · ${r.lead.venue}`}</Dim>
              {r.lead.priority === 1 && <PriorityBadge priority={1} />}
              {r.lead.series && <span className="hub-badge bg-indigo-100 text-indigo-700">{r.lead.series}</span>}
            </div>
          )}
        </div>
      )
    case 'stage': {
      const waited = r.since ? now.getTime() - new Date(r.since).getTime() : 0
      const stuck = r.stage !== 'live' && r.stage !== 'dropped' && waited > STUCK_MS
      return (
        <div className="space-y-0.5">
          <span className={`hub-badge ${BOARD_STAGE_TONE[r.stage]}`}>{BOARD_STAGE_LABEL[r.stage]}</span>
          {r.stage !== 'dropped' && <div className="text-(--c-foreground)">{r.stage === 'live' ? `by ${r.owner}` : r.owner}</div>}
          {r.since && r.stage !== 'dropped' && (
            <div className={stuck ? 'text-rose-600 font-medium' : 'text-(--c-muted-foreground)'}>{r.stage === 'live' ? fmtWhen(r.since) : `waiting ${since(r.since, now)}`}</div>
          )}
        </div>
      )
    }
    case 'reporter':
      return rep ? <><div className="text-(--c-foreground)">{rep.author_name}</div><Dim>{ROLE_LABEL[rep.role]}</Dim></>
        : r.stage === 'dropped' ? <Dim>-</Dim> : <span className="text-amber-700">Nobody yet</span>
    case 'due':
      if (!rep) return null
      if (rep.status === 'draft' || rep.status === 'changes_requested') return <DeadlineChip dueAt={rep.due_at} submitted={false} now={now} />
      return <><div className="text-(--c-foreground)">In {fmtWhen(rep.first_submitted_at ?? rep.submitted_at)}</div>{rep.late ? <span className="hub-badge bg-rose-100 text-rose-700">Late</span> : <Dim>on time</Dim>}</>
    case 'report':
      if (!rep) return null
      return (
        <div className="space-y-1">
          <span className={`hub-badge ${STATUS_TONE[rep.status]}`}>{STATUS_LABEL[rep.status]}</span>
          {rep.headline && <div className="text-(--c-foreground) line-clamp-2">{rep.headline}</div>}
          <div className="flex items-center gap-2 flex-wrap">
            {rep.doc_url && <Out href={rep.doc_url}><Link2 className="w-3 h-3" /> Doc</Out>}
            {rep.file_name && <span className="inline-flex items-center gap-0.5 text-(--c-muted-foreground)"><FileText className="w-3 h-3" /> PDF</span>}
            {!rep.doc_url && !rep.file_name && <Dim>Nothing attached</Dim>}
          </div>
        </div>
      )
    case 'lead_review':
      if (!rep) return null
      return (
        <div className="space-y-0.5">
          <div className="text-(--c-foreground)">{rep.reviewer_name ?? <Dim>-</Dim>}</div>
          {rep.approved_at && <div className="text-emerald-700">Approved {shortDay(rep.approved_at)}</div>}
          {!rep.approved_at && rep.status === 'in_review' && <Dim>Reviewing</Dim>}
          {!rep.approved_at && rep.status === 'submitted' && <Dim>Not opened yet</Dim>}
          {rep.sent_back_count > 0 && <span className="hub-badge bg-amber-100 text-amber-800">Sent back x{rep.sent_back_count}</span>}
        </div>
      )
    case 'photos':
      if (!rep) return null
      return (
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            {rep.no_photos ? <Dim>None needed</Dim> : <span className={rep.photo_count ? 'text-(--c-foreground)' : 'text-(--c-muted-foreground)'}>{rep.photo_count} photo{rep.photo_count === 1 ? '' : 's'}</span>}
            {rep.photo_folder_url && <Out href={rep.photo_folder_url}><FolderOpen className="w-3 h-3" /> Folder</Out>}
          </div>
          {rep.sent_at ? <div className="text-teal-700">In tracker {shortDay(rep.sent_at)}</div> : rep.approved_at ? <Dim>Not in tracker</Dim> : null}
        </div>
      )
    case 'blog':
      if (blog) return (
        <div className="space-y-0.5">
          <div className="text-(--c-foreground) font-medium line-clamp-2">{blog.title}</div>
          <div className="flex items-center gap-2 flex-wrap">
            <Dim>{blog.writer_name ?? '-'}</Dim>
            {blog.doc_url && <Out href={blog.doc_url}><Link2 className="w-3 h-3" /> Doc</Out>}
          </div>
          {(blog.status === 'writing' || blog.status === 'changes_requested') && <span className="hub-badge bg-(--c-muted) text-(--c-muted-foreground)">{BLOG_STATUS_LABEL[blog.status]}</span>}
        </div>
      )
      if (r.stage === 'admin') return <span className="text-blue-700">Ready to write</span>
      return null
    case 'blog_review':
      if (!blog) return null
      return (
        <div className="space-y-0.5">
          <div className="text-(--c-foreground)">{blog.reviewer_name ?? <Dim>Not picked</Dim>}</div>
          {blog.status === 'in_review' && <Dim>Reviewing</Dim>}
          {blog.status === 'changes_requested' && <span className="hub-badge bg-amber-100 text-amber-800">Returned</span>}
          {blog.reviewed_at && blog.status !== 'changes_requested' && <div className="text-emerald-700">Passed {shortDay(blog.reviewed_at)}</div>}
        </div>
      )
    case 'publish':
      if (!blog) return null
      if (blog.status === 'published') return (
        <div className="space-y-0.5">
          <Out href={blog.live_url}><ExternalLink className="w-3 h-3" /> Live link</Out>
          {blog.medium_url && <div><Out href={blog.medium_url}>Medium</Out></div>}
          <Dim>{blog.publisher_name} · {shortDay(blog.published_at!)}</Dim>
        </div>
      )
      if (blog.status === 'reviewed') return <span className="text-orange-700">Waiting for the publisher</span>
      return null
  }
}

