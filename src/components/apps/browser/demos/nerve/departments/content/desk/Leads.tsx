"use client";
import { useState } from 'react'
import { Plus, Send } from 'lucide-react'
import { DOMAINS, ROLE_LABEL, SOURCE_LABEL, STATUS_LABEL, fmtDay, fmtTime, istDay, type Lead } from '@/lib/demos/nerve-dept-content'
import { leadsBetween } from '@/lib/demos/nerve-dept-content-desk'
import { DAY } from '@/lib/demos/nerve-dept-content-rules'
import { useData, useKept, useMe, useNow, useParam } from '../hooks'
import { DeskFrame, Empty, PriorityBadge, btn } from './Frame'
import { LeadDetail } from './LeadDetail'
import { LeadForm } from './LeadForm'
import { ShareLeadForm } from './ShareLeadForm'

type View = 'upcoming' | 'unassigned' | 'past'

export default function Leads() {
  const me = useMe()
  const data = useData()
  const now = useNow()
  const manager = me.can.assign
  const [openId, setOpenId] = useParam('lead')
  const [view, setView] = useKept<View>('leads.view', 'upcoming')
  const [domain, setDomain] = useKept('leads.domain', '')
  const [creating, setCreating] = useState(false)
  const [sharing, setSharing] = useState(false)

  const t = now.getTime()
  const shown = (view === 'past' ? leadsBetween(data, t - 30 * DAY, t).reverse() : leadsBetween(data, t - DAY))
    .filter(l => !domain || l.domain === domain)
    .filter(l => view !== 'unassigned' || (l.status === 'new' && l.assignments.length === 0))
  const byDay = [...new Set(shown.map(l => istDay(l.starts_at)))].map(day => [day, shown.filter(l => istDay(l.starts_at) === day)] as const)

  return (
    <DeskFrame
      title="Leads"
      subtitle="Everything coming up that the team could cover, and who is going."
      actions={<>
        {manager && <button type="button" className={btn.secondary} onClick={() => setSharing(true)}><Send className="w-4 h-4" /> Send the lead form</button>}
        <button type="button" className={btn.primary} onClick={() => setCreating(true)}><Plus className="w-4 h-4" /> New lead</button>
      </>}>
      <div className="flex items-center gap-2 flex-wrap">
        {([['upcoming', 'Upcoming'], ['unassigned', 'Nobody assigned'], ['past', 'Past 30 days']] as const).map(([v, label]) => (
          <button key={v} type="button" onClick={() => setView(v)}
            className={`text-xs px-3 py-1.5 rounded-lg border ${view === v ? 'bg-(--c-foreground)/10 border-(--c-foreground)/20 font-medium text-(--c-foreground)' : 'bg-(--c-card) border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent)'}`}>
            {label}
          </button>
        ))}
        <select className="hub-input !w-auto text-xs" value={domain} onChange={e => setDomain(e.target.value)} aria-label="Domain">
          <option value="">All domains</option>
          {DOMAINS.map(d => <option key={d}>{d}</option>)}
        </select>
      </div>

      {byDay.length === 0 ? (
        <Empty>{view === 'unassigned' ? 'Every lead has someone on it.' : 'No leads here yet. Add one, or paste one from WhatsApp.'}</Empty>
      ) : byDay.map(([day, list]) => (
        <section key={day} className="space-y-2">
          <h2 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">{fmtDay(list[0].starts_at)}{day === istDay(now) && ' · today'}</h2>
          <div className="hub-card p-0 divide-y divide-(--c-border)">
            {list.map(l => <LeadRow key={l.id} lead={l} onOpen={() => setOpenId(l.id)} />)}
          </div>
        </section>
      ))}

      {sharing && <ShareLeadForm onClose={() => setSharing(false)} />}
      {creating && <LeadForm onClose={() => setCreating(false)} onSaved={id => { setCreating(false); setOpenId(id) }} />}
      {openId && <LeadDetail key={openId} id={openId} onClose={() => setOpenId(null, true)} />}
    </DeskFrame>
  )
}

function LeadRow({ lead: l, onOpen }: { lead: Lead; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="w-full text-left px-4 py-3 hover:bg-(--c-accent)/40 flex flex-col @2xl:flex-row @2xl:items-center gap-2 @2xl:gap-4">
      <div className="text-xs font-mono tabular-nums text-(--c-muted-foreground) w-28 shrink-0">
        {fmtTime(l.starts_at)}{l.ends_at && `–${fmtTime(l.ends_at)}`}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-sm font-medium text-(--c-foreground) ${l.status === 'dropped' ? 'line-through opacity-60' : ''}`}>{l.title}</span>
          <PriorityBadge priority={l.priority} />
          {l.series_name && <span className="hub-badge bg-indigo-100 text-indigo-700">{l.series_name}</span>}
        </div>
        <div className="text-[11px] text-(--c-muted-foreground) mt-0.5 truncate">
          {l.domain}{l.venue &&` · ${l.venue}`} · {SOURCE_LABEL[l.source]}
        </div>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap @2xl:justify-end">
        {l.status === 'dropped' ? <span className="hub-badge bg-(--c-muted) text-(--c-muted-foreground)">Not covering</span>
          : l.assignments.length === 0 ? <span className="hub-badge bg-amber-100 text-amber-800">Nobody assigned</span>
          : l.assignments.map(a => (
            <span key={a.id} className="hub-badge bg-(--c-muted) text-(--c-foreground)" title={`${ROLE_LABEL[a.role]} · ${STATUS_LABEL[a.report_status]}`}>
              {a.user_name.split(' ')[0]}
            </span>
          ))}
      </div>
    </button>
  )
}

