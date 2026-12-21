"use client";
/** The frame around every desk page, and the small pieces they share. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Bell, X } from "lucide-react";
import {
  DEADLINE_TONE, DESK_ROLE_LABEL, PRIORITY_LABEL, STATUS_LABEL, STATUS_TONE, deadlineState, deadlineText, fmtWhen,
  type DeskNotification, type DeskUser, type Priority, type ReportStatus,
} from "@/lib/demos/nerve-dept-content";
import { readNotices } from "@/lib/demos/nerve-dept-content-work";
import { Link, Overlay, useLocation, useNavigate } from "../../../main/host";
import { useData, useMe, useStep } from "../hooks";
import { TOUCH } from "../shell/Layout";

const TABS: Array<{ to: string; label: string; show?: (u: DeskUser) => boolean }> = [
  { to: '/content/desk', label: 'Desk', show: u => u.can.board },
  { to: '/content/desk/board', label: 'Live board', show: u => u.can.board },
  { to: '/content/desk/leads', label: 'Leads' },
  { to: '/content/desk/my-work', label: 'My work' },
  { to: '/content/desk/review', label: 'Review', show: u => u.can.review || u.can.approve },
  { to: '/content/desk/tracker', label: 'Photos & tracker', show: u => u.can.tracker },
  { to: '/content/desk/blogs', label: 'Blogs', show: u => u.blogs.write || u.blogs.review || u.blogs.publish },
  { to: '/content/desk/archive', label: 'Past work', show: u => u.manager },
  { to: '/content/desk/settings', label: 'Settings', show: u => u.can.settings || u.desk_role === 'content_admin' },
]

export function DeskFrame({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  const me = useMe()
  const { pathname } = useLocation()
  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-(--c-muted-foreground)">Content Desk · {DESK_ROLE_LABEL[me.desk_role]}</p>
          <h1 className="text-xl text-(--c-foreground)">{title}</h1>
          {subtitle && <p className="text-sm text-(--c-muted-foreground) mt-0.5">{subtitle}</p>}
        </div>
        <div className="ml-auto flex items-center gap-2 flex-wrap justify-end">
          {actions}
          <NotificationBell />
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-(--c-border) scrollbar-none" aria-label="Content Desk">
        {TABS.filter(t => !t.show || t.show(me)).map(t => (
          <Link key={t.to} to={t.to} aria-current={pathname === t.to ? "page" : undefined}
            className={`@max-3xl:min-h-10 inline-flex items-center text-sm px-3 py-2 border-b-2 whitespace-nowrap transition-colors ${pathname === t.to ? 'border-blue-600 text-(--c-foreground) font-medium' : 'border-transparent text-(--c-muted-foreground) hover:text-(--c-foreground)'}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  )
}

function NotificationBell() {
  const me = useMe()
  const items = useData().notices.filter(n => n.user_id === me.id)
  const unread = items.filter(n => !n.read_at).length
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { run } = useStep()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  function openItem(n: DeskNotification) {
    setOpen(false)
    run((d, s) => readNotices(d, s, n.id))
    if (n.link) navigate(n.link)
  }

  return (
    <div className="relative" ref={box} onKeyDown={e => { if (e.key === "Escape") setOpen(false) }}>
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        className="relative p-2 min-w-9 inline-flex items-center justify-center @max-3xl:min-w-10 rounded-lg border border-(--c-border) bg-(--c-card) hover:bg-(--c-accent)">
        <Bell className="w-4 h-4 text-(--c-muted-foreground)" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-semibold flex items-center justify-center">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[min(calc(100cqw-2rem),380px)] max-h-[65cqh] overflow-y-auto rounded-xl border border-(--c-border) bg-(--c-card) shadow-xl z-40">
          <div className="flex items-center justify-between px-3 py-2 border-b border-(--c-border) sticky top-0 bg-(--c-card)">
            <span className="text-sm font-medium text-(--c-foreground)">Notifications</span>
            {unread > 0 && (
              <button type="button" className="text-xs text-blue-600 hover:underline" onClick={() => run(readNotices)}>
                Mark all read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="p-4 text-sm text-(--c-muted-foreground)">Nothing yet. You&apos;ll hear here when you&apos;re assigned, a report is due, or something needs you.</p>
          ) : items.map(n => (
            <button key={n.id} type="button" onClick={() => openItem(n)}
              className={`w-full text-left px-3 py-2.5 border-b border-(--c-border) last:border-0 hover:bg-(--c-accent)/60 ${n.read_at ? '' : 'bg-blue-50/60 '}`}>
              <div className="text-sm text-(--c-foreground) font-medium leading-snug">{n.title}</div>
              {n.body && <div className="text-xs text-(--c-muted-foreground) mt-0.5 whitespace-pre-line line-clamp-3">{n.body}</div>}
              <div className="text-[11px] text-(--c-muted-foreground) mt-1">{fmtWhen(n.created_at)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function StatusBadge({ status }: { status: ReportStatus }) {
  return <span className={`hub-badge ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === 2) return null
  return <span className={`hub-badge ${priority === 1 ? 'bg-rose-100 text-rose-700' : 'bg-(--c-muted) text-(--c-muted-foreground)'}`}>{PRIORITY_LABEL[priority]} priority</span>
}

export function DeadlineChip({ dueAt, submitted, now }: { dueAt: string; submitted: boolean; now: Date }) {
  const st = deadlineState(dueAt, now, submitted)
  return (
    <span className={`hub-badge ${DEADLINE_TONE[st]}`} title={`Due ${fmtWhen(dueAt)}`}>
      {st === 'done' ? 'Submitted' : deadlineText(dueAt, now)}
    </span>
  )
}

/** A dialog over the demo's window. Escape and a click outside close it. */
export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 !m-0 bg-black/50 flex items-center justify-center p-3 @2xl:p-4 nerve-overlay-in" onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`bg-(--c-card) rounded-xl border border-(--c-border) w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[90cqh] flex flex-col ${TOUCH}`}>
        <div className="flex items-center justify-between gap-2 p-4 border-b border-(--c-border)">
          <h2 className="text-base text-(--c-foreground)">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 rounded-lg hover:bg-(--c-accent) text-(--c-muted-foreground) @max-3xl:min-w-10"><X className="w-4 h-4 mx-auto" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">{children}</div>
        {footer && <div className="p-4 border-t border-(--c-border) flex justify-end gap-2 flex-wrap">{footer}</div>}
      </div>
    </Overlay>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="hub-card text-center py-10 text-sm text-(--c-muted-foreground)">{children}</div>
}

export function ErrorLine({ error }: { error: string | null }) {
  return error ? <p className="text-xs text-rose-600" role="alert">{error}</p> : null
}

export const btn = {
  primary: 'text-sm px-3 py-2 rounded-lg bg-(--c-primary) text-(--c-primary-foreground) hover:bg-(--c-primary)/90 disabled:opacity-50 inline-flex items-center gap-1.5',
  secondary: 'text-sm px-3 py-2 rounded-lg border border-(--c-border) bg-(--c-card) hover:bg-(--c-accent) disabled:opacity-50 inline-flex items-center gap-1.5',
  danger: 'text-sm px-3 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 inline-flex items-center gap-1.5',
  small: 'text-xs px-2.5 py-1.5 rounded-lg border border-(--c-border) bg-(--c-card) hover:bg-(--c-accent) disabled:opacity-50 inline-flex items-center gap-1',
}

/** Human words for an activity row. */
export function activityText(action: string, detail: Record<string, unknown>): string {
  switch (action) {
    case 'lead_created': return 'added the lead'
    case 'lead_updated': return 'updated the lead'
    case 'assigned': return `assigned ${detail.user_name ? String(detail.user_name) : 'someone'} (${String(detail.role ?? 'reporter')})`
    case 'unassigned': return 'removed someone from the lead'
    case 'submitted': return detail.late ? 'submitted the report (late)' : 'submitted the report'
    case 'resubmitted': return 'resubmitted the report'
    case 'review_started': return 'started reviewing'
    case 'approved': return detail.edited ? 'approved it, with corrections' : 'approved it'
    case 'sent_back': return `sent it back: "${String(detail.note ?? '')}"`
    case 'no_photos': return 'marked it as needing no photos'
    case 'photos_needed': return 'asked for photos again'
    case 'sent_to_tracker': return detail.manual ? 'marked it as added to the tracker' : 'sent it to the tracker'
    case 'file_attached': return `attached the PDF (${String(detail.name ?? '')})`
    case 'blog_started': return `started a blog: "${String(detail.title ?? '')}"`
    case 'blog_submitted': return `sent the blog "${String(detail.title ?? '')}" for review${detail.reviewer_name ? ` to ${String(detail.reviewer_name)}` : ''}`
    case 'blog_resubmitted': return `sent the blog "${String(detail.title ?? '')}" back for review`
    case 'blog_reviewed': return `reviewed the blog "${String(detail.title ?? '')}"`
    case 'blog_passed': return `passed the blog "${String(detail.title ?? '')}" to the publisher${detail.skipped_review ? ' without review' : ''}`
    case 'blog_sent_back': return `returned the blog "${String(detail.title ?? '')}": "${String(detail.note ?? '')}"`
    case 'board_comment': return 'commented on the board'
    case 'blog_removed': return `removed the blog "${String(detail.title ?? '')}"`
    case 'archive_imported': return `imported "${String(detail.name ?? 'the tracker')}" into Past work`
    case 'archive_undone': return `undid the import of "${String(detail.name ?? 'the tracker')}"`
    case 'blog_published': return `published the blog "${String(detail.title ?? '')}"`
    case 'lead_link_sent': return `emailed the lead form to ${Array.isArray(detail.to) ? detail.to.join(', ') : 'someone'}`
    case 'contact_told': {
      const who = String(detail.contact ?? 'the contact')
      if (detail.kind === 'withdrawn') return `emailed ${who} that nobody is attending after all`
      return `emailed ${who} ${detail.kind === 'update' ? 'the change of team or time' : 'who is attending'}`
    }
    case 'rag_imported': return `${detail.updated ? 'updated' : 'added'} the blog "${String(detail.title ?? '')}" in Ask AI`
    default: return action.replace(/_/g, ' ')
  }
}

/** A list beside the thing it opens. On a narrow window one shows at a time. */
export function ListAndPane({ chosen, onBack, list, pane }: { chosen: boolean; onBack: () => void; list: ReactNode; pane: ReactNode }) {
  return (
    <div className="grid grid-cols-1 @5xl:grid-cols-[minmax(280px,360px)_minmax(0,1fr)] gap-5 items-start">
      <aside className={`min-w-0 space-y-4 ${chosen ? '@max-5xl:hidden' : ''}`}>{list}</aside>
      <section className={`min-w-0 space-y-3 ${chosen ? '' : '@max-5xl:hidden'}`}>
        <button type="button" className={`${btn.small} @5xl:hidden`} onClick={onBack}><ArrowLeft className="w-3.5 h-3.5" /> Back to the list</button>
        {pane}
      </section>
    </div>
  )
}
