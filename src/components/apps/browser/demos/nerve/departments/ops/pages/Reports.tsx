"use client"
import { AlertTriangle, FileBarChart } from 'lucide-react'
import { instituteRows, kpis, sizeBreakdown } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { useOps } from '../store'
import { BoCell, BoKpi, BoPage, BoRow, BoTable, HEADING, NOTE_AMBER } from '../ui'

/** Inventory totals, and the check against the sheet the register was loaded from. The sheet disagrees with itself, which is shown rather than settled. */
export default function Reports() {
  const data = useOps(s => s.data)
  const k = kpis(data, today())
  return (
    <BoPage title="Reports" icon={FileBarChart} subtitle="Inventory totals by size and institute.">
      <div className="grid grid-cols-2 @2xl:grid-cols-3 @5xl:grid-cols-6 gap-3">
        <BoKpi label="Total frames" value={k.totalFrames} />
        <BoKpi label="Available" value={k.available} />
        <BoKpi label="In use" value={k.inUse} />
        <BoKpi label="Removed" value={k.retired} />
        <BoKpi label="Tracked sizes" value={k.distinctSizes} />
        <BoKpi label="Institutes" value={k.totalInstitutes} />
      </div>
      {k.sheetLineTotal !== k.sheetStatedTotal && (
        <div className={`${NOTE_AMBER} flex items-start gap-2`}>
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <b>Source sheet disagrees with itself.</b> Its line-item quantities add up to {k.sheetLineTotal}, while its Total row says {k.sheetStatedTotal}. The line items were loaded, since they carry the detail.
            The {Math.abs(k.sheetLineTotal - k.sheetStatedTotal)}-frame difference needs a human decision: nothing here can tell which figure is the error.
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-5">
        <section className="min-w-0">
          <h2 className={HEADING}>Stock by size</h2>
          <BoTable head={['Size', 'Total', 'Available', 'In use']}>
            {sizeBreakdown(data).map(s => (
              <BoRow key={s.size}>
                <BoCell strong>{s.size}</BoCell>
                <BoCell nowrap>{s.total}</BoCell>
                <BoCell nowrap><span className="text-emerald-700">{s.available}</span></BoCell>
                <BoCell nowrap><span className={s.in_use ? 'text-rose-600' : ''}>{s.in_use}</span></BoCell>
              </BoRow>
            ))}
          </BoTable>
        </section>
        <section className="min-w-0">
          <h2 className={HEADING}>Institutes currently holding frames</h2>
          <BoTable head={['Institute', 'Faculty', 'Frames']} empty="No institute is holding frames.">
            {instituteRows(data).filter(i => i.frames_in_use > 0).map(i => (
              <BoRow key={i.id}><BoCell strong>{i.name}</BoCell><BoCell>{i.faculty}</BoCell><BoCell nowrap>{i.frames_in_use}</BoCell></BoRow>
            ))}
          </BoTable>
        </section>
      </div>
      <section>
        <h2 className={HEADING}>Source sheet, as loaded</h2>
        <BoTable head={['Frame size', 'Quantity in sheet']}>
          {data.sheet.lines.map(([size, n]) => <BoRow key={size}><BoCell strong>{size}</BoCell><BoCell nowrap>{n}</BoCell></BoRow>)}
          <BoRow key="total"><BoCell strong>Line-item total</BoCell><BoCell strong nowrap>{k.sheetLineTotal}</BoCell></BoRow>
        </BoTable>
      </section>
    </BoPage>
  )
}
