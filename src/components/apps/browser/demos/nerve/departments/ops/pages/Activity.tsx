"use client"
import { useState } from 'react'
import { History } from 'lucide-react'
import { MODULES, when } from '@/lib/demos/nerve-dept-ops'
import { activityRows } from '@/lib/demos/nerve-dept-ops-views'
import { useOps } from '../store'
import { BoEmpty, BoPage, BoSearch, BoSelect, MUTED } from '../ui'

/** Everything that happened, who did it, and when. Only a branding admin can clear it, so this login has no button for that. */
export default function Activity() {
  const data = useOps(s => s.data)
  const [q, setQ] = useState('')
  const [module, setModule] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const rows = activityRows(data, { q, module, from, to })
  const date = (label: string, value: string, set: (v: string) => void) => (
    <label className={`${MUTED} flex items-center gap-1.5`}>{label} <input type="date" className="hub-input !py-1.5 text-xs !w-auto @max-3xl:min-h-10" value={value} onChange={e => set(e.target.value)} /></label>
  )
  return (
    <BoPage title="Activity Log" icon={History} subtitle="Every BrandOps action across all modules, newest first.">
      <div className="hub-card flex flex-wrap items-center gap-2">
        <BoSearch value={q} onChange={setQ} placeholder="Search action, detail or person…" />
        <BoSelect label="All modules" value={module} onChange={setModule} options={MODULES.map(m => [m, m])} />
        {date('From', from, setFrom)}
        {date('To', to, setTo)}
      </div>
      {rows.length === 0 ? <BoEmpty>{q || module || from || to ? 'No activity matches.' : 'No activity recorded yet.'}</BoEmpty> : (
        <ol className="hub-card space-y-3.5">
          {rows.slice(0, 200).map(a => (
            <li key={a.id} className="flex gap-3">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-(--bp-600) shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-(--c-foreground) break-words"><span className="font-medium">{a.action}</span>{a.details && <span className="text-(--c-muted-foreground)"> · {a.details}</span>}</p>
                <p className="text-[11px] text-(--c-muted-foreground)">{a.actor} · {when(a.created_at)}<span className="@2xl:hidden"> · {a.module}</span></p>
              </div>
              <span className="text-[11px] text-(--c-muted-foreground) shrink-0 whitespace-nowrap @max-2xl:hidden">{a.module}</span>
            </li>
          ))}
        </ol>
      )}
    </BoPage>
  )
}
