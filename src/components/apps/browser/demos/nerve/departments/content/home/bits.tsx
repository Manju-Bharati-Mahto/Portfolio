"use client";
/** The pieces the dashboards share. */
import type { ElementType } from 'react'
import type { Entry } from '@/lib/demos/nerve-main'
import { istDay } from '@/lib/demos/nerve-dept-content'
import { Link } from '../../../main/host'
import { useData, useNow } from '../hooks'

export const dayText = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function useEntryStats() {
  const { entries } = useData()
  const month = istDay(useNow()).slice(0, 7)
  return { entries, total: entries.length, thisMonth: entries.filter(e => e.entry_date.startsWith(month)).length, research: entries.filter(e => e.type === 'Research').length }
}

export interface Stat { label: string; value: number; icon: ElementType; bg: string; color: string }
export function Stats({ items }: { items: Stat[] }) {
  return (
    <div className="grid grid-cols-2 @5xl:grid-cols-4 gap-3">
      {items.map(({ label, value, icon: Icon, bg, color }) => (
        <div key={label} className="hub-card flex items-center gap-3 py-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${bg} shrink-0`}><Icon className={`w-4 h-4 ${color}`} /></div>
          <div>
            <div className="text-2xl text-(--c-foreground) leading-none">{value}</div>
            <div className="text-xs text-(--c-muted-foreground) mt-0.5">{label}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Title({ icon: Icon, title, children }: { icon: ElementType; title: string; children: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0"><Icon className="w-5 h-5 text-blue-600" /></div>
      <div className="min-w-0">
        <h1 className="text-2xl text-(--c-foreground)">{title}</h1>
        <p className="text-sm text-(--c-muted-foreground)">{children}</p>
      </div>
    </div>
  )
}

export function EntryLine({ entry: e, body }: { entry: Entry; body?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-(--c-border) last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-(--c-foreground) truncate" title={e.title}>{e.title}</p>
        {body && <p className="text-xs text-(--c-muted-foreground) mt-0.5 line-clamp-1">{e.body}</p>}
        <div className="flex gap-1.5 mt-1 flex-wrap">
          <span className="hub-badge bg-blue-50 text-blue-700">{e.type}</span>
          <span className="hub-badge bg-(--c-primary)/5 text-(--c-foreground)/70">{e.dept}</span>
          {e.priority !== 'Normal' && <span className="hub-badge bg-amber-50 text-amber-700">{e.priority}</span>}
        </div>
      </div>
      <span className="text-xs text-(--c-muted-foreground) shrink-0 pt-0.5">{dayText(e.entry_date)}</span>
    </div>
  )
}

export function Initial({ name, tone = 'bg-blue-100 text-blue-700', size = 'w-8 h-8' }: { name: string; tone?: string; size?: string }) {
  return <div className={`${size} ${tone} rounded-full flex items-center justify-center shrink-0 text-xs font-semibold`}>{name.charAt(0).toUpperCase()}</div>
}

export interface Action { to: string; icon: ElementType; label: string; desc?: string }
export function ActionLink({ to, icon: Icon, label, desc }: Action) {
  return (
    <Link to={to} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-(--c-accent) transition-colors group cursor-pointer">
      <div className="w-8 h-8 rounded-lg bg-(--c-muted) flex items-center justify-center shrink-0 group-hover:bg-blue-50 transition-colors"><Icon className="w-4 h-4 text-(--c-muted-foreground) group-hover:text-blue-600 transition-colors" /></div>
      <div>
        <p className="text-sm font-medium text-(--c-foreground)">{label}</p>
        {desc && <p className="text-xs text-(--c-muted-foreground)">{desc}</p>}
      </div>
    </Link>
  )
}
