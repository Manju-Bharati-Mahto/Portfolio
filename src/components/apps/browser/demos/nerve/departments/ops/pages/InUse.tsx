"use client"
import { Radio } from 'lucide-react'
import { allocationRows, isOverdue } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { useOps } from '../store'
import { BoBadge, BoEmpty, BoKpi, BoPage } from '../ui'

const Cell = ({ label, value }: { label: string; value: string }) => (
  <div className="bg-(--c-muted)/40 rounded-lg px-3 py-2 min-w-0">
    <div className="text-[10px] text-(--c-muted-foreground)">{label}</div>
    <div className="text-xs font-medium text-(--c-foreground) break-words">{value}</div>
  </div>
)

/** Which size is deployed, where, and for how long. */
export default function InUse() {
  const list = allocationRows(useOps(s => s.data), true)
  const overdue = list.filter(a => isOverdue(a.until_date, today()))
  return (
    <BoPage title="In Use Frames" icon={Radio} subtitle="Every deployed frame, where it is and the period it is out for.">
      <div className="grid grid-cols-2 @5xl:grid-cols-4 gap-3">
        <BoKpi label="Deployed" value={list.length} />
        <BoKpi label="Overdue back" value={overdue.length} accent={overdue.length > 0} />
        <BoKpi label="Institutes holding" value={new Set(list.map(a => a.institute_id)).size} />
        <BoKpi label="Sizes out" value={new Set(list.map(a => a.size)).size} />
      </div>
      {list.length === 0 ? <BoEmpty>No frames are currently in use.</BoEmpty> : (
        <div className="space-y-3">
          {list.map(a => {
            const late = overdue.includes(a)
            return (
              <div key={a.id} className={`hub-card ${late ? '!border-rose-300 !bg-rose-50/40' : ''}`}>
                <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                  <div><span className="text-sm font-semibold text-(--c-foreground)">{a.asset_id}</span><span className="text-xs text-(--c-muted-foreground) ml-2">{a.size}</span></div>
                  <BoBadge style={{ label: late ? 'Overdue' : 'In Use', cls: 'bg-rose-100 text-rose-700' }} />
                </div>
                <div className="grid grid-cols-2 @5xl:grid-cols-4 gap-3">
                  <Cell label="Institute" value={a.institute_name} />
                  <Cell label="Exact location" value={a.location} />
                  <Cell label="Usage period" value={`${a.from_date} → ${a.until_date}`} />
                  <Cell label="Event" value={a.event || '-'} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </BoPage>
  )
}
