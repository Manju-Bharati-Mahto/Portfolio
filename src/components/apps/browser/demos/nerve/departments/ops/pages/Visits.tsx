"use client"
import { LogIn, LogOut } from 'lucide-react'
import { WO_STATUS, onSite, when } from '@/lib/demos/nerve-dept-ops'
import { checkIn, checkOut } from '@/lib/demos/nerve-dept-ops-rules'
import { orderRows, visitRows } from '@/lib/demos/nerve-dept-ops-views'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoEmpty, BoError, BoPage, BoRow, BoTable, HEADING, MUTED, useAct } from '../ui'

/** Times are captured when the button is pressed, so this is an attendance record rather than something anyone can type. */
export default function Visits() {
  const data = useOps(s => s.data)
  const { error, act } = useAct()
  const open = orderRows(data).filter(w => w.status !== 'closed')
  return (
    <BoPage title="Vendor Visits" icon={LogIn} subtitle="Check vendors in and out on site. Times are recorded by the system.">
      <BoError message={error} />
      {open.length === 0 ? <BoEmpty>No open work orders to check a vendor in against.</BoEmpty> : (
        <div className="space-y-2">
          {open.map(w => (
            <div key={w.id} className="hub-card flex items-center justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <p className="text-sm font-medium text-(--c-foreground)">{w.reference} · {w.vendor_name}</p>
                <p className={MUTED}>{w.institute_name} · assigned {w.assigned_date}</p>
              </div>
              <div className="flex items-center gap-2">
                <BoBadge style={WO_STATUS[w.status]} />
                {w.on_site
                  ? <BoButton variant="ghost" label={`Check out ${w.reference}`} onClick={() => act(checkOut(w.id))}><LogOut className="w-3.5 h-3.5" /> Check out</BoButton>
                  : <BoButton label={`Check in ${w.reference}`} onClick={() => act(checkIn(w.id))}><LogIn className="w-3.5 h-3.5" /> Check in</BoButton>}
              </div>
            </div>
          ))}
        </div>
      )}
      <section>
        <h2 className={HEADING}>Visit log</h2>
        <BoTable head={['Work order', 'Vendor', 'Institute', 'Checked in', 'Checked out', 'On site', 'Notes']} empty="No visits recorded yet.">
          {visitRows(data).map(v => (
            <BoRow key={v.id}>
              <BoCell strong nowrap>{v.order.reference}</BoCell>
              <BoCell>{v.order.vendor_name}</BoCell>
              <BoCell>{v.order.institute_name}</BoCell>
              <BoCell nowrap>{when(v.check_in_at)}</BoCell>
              <BoCell nowrap>{v.check_out_at ? when(v.check_out_at) : <span className="text-emerald-700">On site now</span>}</BoCell>
              <BoCell nowrap>{onSite(v)}</BoCell>
              <BoCell>{v.notes || '-'}</BoCell>
            </BoRow>
          ))}
        </BoTable>
      </section>
    </BoPage>
  )
}
