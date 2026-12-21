"use client";
import { useState, type ElementType } from 'react'
import { AlertTriangle, CalendarClock, ChevronRight, ClipboardCheck, ExternalLink, FileSpreadsheet, Globe, Image as ImageIcon, Inbox, LayoutGrid, Sparkles, Timer } from 'lucide-react'
import { BOARD_STAGES, BOARD_STAGE_LABEL, BOARD_STAGE_TONE, fmtDay, fmtTime, fmtWhen } from '@/lib/demos/nerve-dept-content'
import { stats as statsOf, summary } from '@/lib/demos/nerve-dept-content-desk'
import { Ext, Link } from '../../../main/host'
import { useData, useKept, useMe, useNow } from '../hooks'
import { DeadlineChip, DeskFrame, PriorityBadge } from './Frame'
import { ShareLeadForm } from './ShareLeadForm'

export default function Home() {
  const me = useMe()
  const data = useData()
  const now = useNow()
  const [days, setDays] = useKept('home.days', 30)
  const [sharing, setSharing] = useState(false)
  const s = summary(data, now.toISOString())
  const stats = statsOf(data, days, now.toISOString())
  const c = s.counts

  const tiles: Array<{ label: string; value: number; to: string; icon: ElementType; tone: string }> = [
    { label: 'Sessions today', value: c.sessions_today, to: '/content/desk/leads', icon: CalendarClock, tone: 'text-blue-600 bg-blue-50' },
    { label: 'Leads with nobody on them', value: c.new_leads, to: '#to-assign', icon: Inbox, tone: 'text-amber-600 bg-amber-50' },
    { label: 'Reports due in 24 h', value: c.due_24h, to: '/content/desk/review', icon: Timer, tone: 'text-orange-600 bg-orange-50' },
    { label: 'Overdue', value: c.overdue, to: '/content/desk/review', icon: AlertTriangle, tone: 'text-rose-600 bg-rose-50' },
    { label: 'Waiting for review', value: c.to_review, to: '/content/desk/review', icon: ClipboardCheck, tone: 'text-violet-600 bg-violet-50' },
    { label: 'Approved, not in tracker', value: c.approved, to: '/content/desk/tracker', icon: ImageIcon, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Sent this week', value: c.sent_7d, to: '/content/desk/tracker', icon: FileSpreadsheet, tone: 'text-teal-600 bg-teal-50' },
  ]

  return (
    <DeskFrame title="Desk" subtitle="What's happening today, what's late, and who needs a nudge.">
      <div className="grid grid-cols-2 @2xl:grid-cols-3 @6xl:grid-cols-7 gap-3">
        {tiles.map(t => (
          <Link key={t.label} to={t.to} onClick={t.to.startsWith('#') ? e => { e.preventDefault(); document.getElementById("to-assign")?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) } : undefined} className="hub-card !p-3 hover:shadow-md transition-shadow">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${t.tone} `}><t.icon className="w-4 h-4" /></div>
            <div className="text-2xl text-(--c-foreground) mt-2 tabular-nums">{t.value}</div>
            <div className="text-[11px] text-(--c-muted-foreground) leading-tight">{t.label}</div>
          </Link>
        ))}
      </div>

      <section id="to-assign" className="hub-card space-y-2 scroll-mt-24">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-(--c-foreground) inline-flex items-center gap-1.5"><Inbox className="w-4 h-4 text-amber-600" /> Leads to assign</h2>
          {me.can.assign && <button type="button" className="text-xs text-blue-600 hover:underline" onClick={() => setSharing(true)}>Send the lead form</button>}
        </div>
        {s.to_assign.length === 0 && <p className="text-sm text-(--c-muted-foreground)">Every lead has someone on it. New ones from the lead form show up here.</p>}
        {s.to_assign.map(l => (
          <Link key={l.id} to={`/content/desk/leads?lead=${l.id}`} className="flex items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-(--c-accent)/50">
            <span className="text-xs text-(--c-muted-foreground) w-40 shrink-0 pt-0.5">{fmtWhen(l.starts_at)}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-(--c-foreground) truncate">{l.title}</span>
              <span className="block text-[11px] text-(--c-muted-foreground) truncate">{[l.venue, l.contact_name, l.source_note].filter(Boolean).join(' · ')}</span>
            </span>
            {l.source === 'public_link' && <span className="hub-badge bg-blue-100 text-blue-700 shrink-0">Lead form</span>}
            <PriorityBadge priority={l.priority} />
          </Link>
        ))}
      </section>
      {sharing && <ShareLeadForm onClose={() => setSharing(false)} />}

      {/* Every stage of the work, from lead to live blog. Each opens the live board on that stage. */}
      <section className="hub-card space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-(--c-foreground)">The whole pipeline <span className="font-normal text-(--c-muted-foreground)">· sessions in the last 60 days</span></h2>
          <Link to="/content/desk/board" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"><LayoutGrid className="w-3.5 h-3.5" /> Open the live board</Link>
        </div>
        <div className="flex items-stretch gap-1 overflow-x-auto pb-1">
          {BOARD_STAGES.filter(st => st !== 'dropped').map((st, i) => (
            <div key={st} className="flex items-center gap-1 flex-1 min-w-[112px]">
              {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-(--c-muted-foreground) shrink-0" />}
              <Link to={`/content/desk/board?stage=${st}`}
                className="flex-1 rounded-lg border border-(--c-border) px-2.5 py-2 hover:shadow-sm transition-shadow">
                <span className={`block text-[10px] font-medium rounded px-1.5 py-0.5 w-fit ${BOARD_STAGE_TONE[st]}`}>{BOARD_STAGE_LABEL[st]}</span>
                <span className="block text-xl tabular-nums text-(--c-foreground) mt-1">{s.pipeline?.[st]}</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="hub-card space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-(--c-foreground) inline-flex items-center gap-1.5"><Globe className="w-4 h-4 text-emerald-600" /> Recently published</h2>
          <Link to="/content/desk/blogs" className="text-xs text-blue-600 hover:underline">All blogs</Link>
        </div>
        {s.published.length === 0 && <p className="text-sm text-(--c-muted-foreground)">No blogs published yet. When a publisher attaches a live link, it shows here.</p>}
        {s.published.map(b => (
          <div key={b.id} className="flex items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-(--c-accent)/50">
            <span className="min-w-0 flex-1">
              <Link to={`/content/desk/blogs?blog=${b.id}`} className="block text-sm text-(--c-foreground) truncate hover:underline">{b.title}</Link>
              <span className="block text-[11px] text-(--c-muted-foreground) truncate">
                Published by {b.publisher_name ?? '-'} · {fmtWhen(b.published_at)} · from {b.author_name}&apos;s report
              </span>
            </span>
            <Ext href={b.live_url} className="text-xs text-blue-600 hover:underline shrink-0 inline-flex items-center gap-1">Live link <ExternalLink className="w-3 h-3" /></Ext>
          </div>
        ))}
      </section>

      {s.clashes.length > 0 && (
        <div className="hub-card border-amber-200 bg-amber-50/60   space-y-1.5">
          <h2 className="text-sm font-semibold text-amber-900  inline-flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Double-booked this week</h2>
          {s.clashes.map((x, i) => (
            <p key={i} className="text-xs text-amber-900 ">
              <b>{x.user_name}</b>, {fmtDay(`${x.day}T12:00:00+05:30`)}: {x.items.join(' + ')}. {x.overlap ? 'The times overlap' : 'Two domains the same day'}. Set the priority so they know which report comes first.
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-5">
        <section className="hub-card space-y-2">
          <h2 className="text-sm font-semibold text-(--c-foreground)">Today</h2>
          {s.today.length === 0 && <p className="text-sm text-(--c-muted-foreground)">No sessions today.</p>}
          {s.today.map(l => (
            <Link key={l.id} to={`/content/desk/leads?lead=${l.id}`} className="flex items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-(--c-accent)/50">
              <span className="text-xs font-mono tabular-nums text-(--c-muted-foreground) w-16 shrink-0 pt-0.5">{fmtTime(l.starts_at)}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-(--c-foreground) truncate">{l.title}</span>
                <span className="block text-[11px] text-(--c-muted-foreground) truncate">
                  {l.assignments.length ? l.assignments.map(a => a.user_name.split(' ')[0]).join(', ') : <span className="text-amber-700">Nobody assigned</span>}
                  {l.venue && ` · ${l.venue}`}
                </span>
              </span>
              <PriorityBadge priority={l.priority} />
            </Link>
          ))}
        </section>

        <section className="hub-card space-y-2">
          <h2 className="text-sm font-semibold text-(--c-foreground)">Overdue reports</h2>
          {s.overdue.length === 0 && <p className="text-sm text-(--c-muted-foreground)">Nothing overdue.</p>}
          {s.overdue.map(r => (
            <div key={r.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5">
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-(--c-foreground) truncate">{r.lead_title}</span>
                <span className="block text-[11px] text-(--c-muted-foreground)">{r.author_name} · session {fmtWhen(r.starts_at)}</span>
              </span>
              <DeadlineChip dueAt={r.due_at} submitted={false} now={now} />
            </div>
          ))}
          {s.overdue.length > 0 && <p className="text-[11px] text-(--c-muted-foreground)">In Nerve, reporters are reminded at 24 h, 6 h and when overdue, and you are told after a day.</p>}
        </section>
      </div>

      <section className="hub-card p-0 overflow-hidden">
        <div className="flex items-center justify-between gap-3 p-4 border-b border-(--c-border) flex-wrap">
          <h2 className="text-sm font-semibold text-(--c-foreground)">On-time board</h2>
          <div className="flex gap-1">
            {[30, 90].map(d => (
              <button key={d} type="button" onClick={() => setDays(d)}
                className={`text-[11px] px-2.5 py-1 rounded-lg border ${days === d ? 'bg-(--c-foreground)/10 border-(--c-foreground)/20 text-(--c-foreground) font-medium' : 'bg-(--c-card) border-(--c-border) text-(--c-muted-foreground)'}`}>
                {d} days
              </button>
            ))}
          </div>
        </div>
        {stats.length === 0 ? <p className="p-4 text-sm text-(--c-muted-foreground)">No reports in this period yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[620px]">
              <thead><tr className="text-[10px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
                <th className="text-left font-medium px-4 py-2">Person</th>
                <th className="text-right font-medium px-3 py-2">Assigned</th>
                <th className="text-right font-medium px-3 py-2">In on time</th>
                <th className="text-right font-medium px-3 py-2">Late</th>
                <th className="text-right font-medium px-3 py-2">Overdue now</th>
                <th className="text-right font-medium px-3 py-2">Sent back</th>
                <th className="text-right font-medium px-3 py-2">Avg. hours</th>
                <th className="text-left font-medium px-4 py-2 w-40">On-time rate</th>
              </tr></thead>
              <tbody>
                {stats.map(p => {
                  const pct = p.on_time_rate == null ? null : Math.round(p.on_time_rate * 100)
                  return (
                    <tr key={p.user_id} className="border-b border-(--c-border) last:border-0">
                      <td className="px-4 py-2 text-(--c-foreground)">{p.name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.assigned}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.on_time}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.late}</td>
                      <td className={`px-3 py-2 text-right tabular-nums ${p.overdue_open ? 'text-rose-600 font-medium' : ''}`}>{p.overdue_open}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.sent_back}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.avg_hours_to_submit ?? '-'}</td>
                      <td className="px-4 py-2">
                        {pct == null ? <span className="text-xs text-(--c-muted-foreground)">No reports yet</span> : (
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 rounded-full bg-(--c-muted) overflow-hidden">
                              <div className={`h-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs tabular-nums w-9 text-right">{pct}%</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {s.upcoming.length > 0 && (
        <section className="hub-card space-y-1">
          <h2 className="text-sm font-semibold text-(--c-foreground) inline-flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-blue-600" /> Coming up</h2>
          {s.upcoming.map(l => (
            <Link key={l.id} to={`/content/desk/leads?lead=${l.id}`} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-(--c-accent)/50 text-sm">
              <span className="text-xs text-(--c-muted-foreground) w-32 shrink-0">{fmtWhen(l.starts_at)}</span>
              <span className="truncate flex-1 text-(--c-foreground)">{l.title}</span>
              {l.assignments.length === 0 && <span className="hub-badge bg-amber-100 text-amber-800">Nobody yet</span>}
            </Link>
          ))}
        </section>
      )}
    </DeskFrame>
  )
}
