"use client";
import { EVENT_LABEL, analytics } from '@/lib/demos/nerve-dept-content-qrrules'
import { Link } from '../../../main/host'
import { useData, useNow } from '../hooks'

const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Thirty days, with quiet days drawn as empty ones. Every figure is counted from the same events. */
export function AnalyticsPanel() {
  const { qr } = useData()
  const now = useNow()
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29 + i); return { key: keyOf(d), label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) } })
  const a = analytics(qr.events.filter(e => e.day >= days[0].key))
  const bars = days.map(d => ({ ...d, count: a.onDay(d.key) }))
  const max = Math.max(1, ...bars.map(d => d.count))
  const nameOf = (id: string) => qr.codes.find(c => c.id === id)?.title ?? 'A code'

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 @2xl:grid-cols-3 @6xl:grid-cols-6 gap-3">
        {EVENT_LABEL.map(([type, label]) => (
          <div key={type} className="hub-card px-4 py-3.5">
            <div className="text-2xl text-(--c-foreground) leading-none tabular-nums">{a.byType[type].toLocaleString('en-IN')}</div>
            <div className="text-[11px] text-(--c-muted-foreground) mt-1.5">{label}</div>
          </div>
        ))}
      </div>
      <div className="grid @5xl:grid-cols-[minmax(0,1fr)_300px] gap-5 items-start">
        <div className="hub-card p-5 min-w-0">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-(--c-foreground)">Activity · last 30 days</h3>
            <span className="text-[11px] text-(--c-muted-foreground)">{a.total.toLocaleString('en-IN')} events</span>
          </div>
          <ul className="flex items-end gap-0.5 @2xl:gap-1 h-40" aria-label="Daily activity">
            {bars.map((d, i) => (
              <li key={d.key} tabIndex={0} aria-label={`${d.label}: ${d.count} events`} className="flex-1 h-full flex items-end group relative outline-none">
                <div className={`w-full rounded-t ${d.count ? 'bg-indigo-500/80 group-hover:bg-indigo-600 group-focus:bg-indigo-600' : 'bg-(--c-muted)'}`} style={{ height: d.count ? `${Math.max(4, (d.count / max) * 100)}%` : '3px' }} />
                <span className={`pointer-events-none absolute z-10 -top-7 ${i < 4 ? 'left-0' : i > 25 ? 'right-0' : 'left-1/2 -translate-x-1/2'} whitespace-nowrap rounded bg-(--c-foreground) text-(--c-background) text-[10px] px-1.5 py-0.5 opacity-0 group-hover:opacity-100 group-focus:opacity-100`}>{d.label}: {d.count}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between text-[10px] text-(--c-muted-foreground) mt-2"><span>{days[0].label}</span><span>Today</span></div>
        </div>
        <div className="hub-card p-5">
          <h3 className="text-sm font-semibold text-(--c-foreground) mb-3">Top codes by scans</h3>
          {a.top.length === 0 ? <p className="text-xs text-(--c-muted-foreground)">No scans yet.</p> : (
            <ul className="space-y-2.5">
              {a.top.slice(0, 8).map(t => (
                <li key={t.id}>
                  <div className="flex justify-between text-xs gap-2">
                    <Link to={`/qr/${t.id}`} className="text-(--c-foreground) hover:text-indigo-600 truncate cursor-pointer">{nameOf(t.id)}</Link>
                    <span className="text-(--c-muted-foreground) shrink-0 tabular-nums">{t.hits.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-(--c-muted) overflow-hidden"><div className="h-full rounded-full bg-indigo-500/80" style={{ width: `${(t.hits / a.top[0].hits) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="text-[11px] text-(--c-muted-foreground)">Counts are events on Nerve itself: scans, page views, clicks and downloads. What people do on other sites can&apos;t be seen.</p>
    </div>
  )
}
