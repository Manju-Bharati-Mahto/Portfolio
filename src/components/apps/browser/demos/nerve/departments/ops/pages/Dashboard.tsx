"use client"
import { useState } from 'react'
import { AlertTriangle, CheckCircle2, LayoutDashboard, Trash2 } from 'lucide-react'
import { FRAME_STATUS, PRIORITY, QUOTE_STATUS, REQUEST_STATUS, money } from '@/lib/demos/nerve-dept-ops'
import { completeRequest, removeRequest } from '@/lib/demos/nerve-dept-ops-rules'
import { allocationRows, isOverdue, kpis, outstanding, quoteRows, sizeBreakdown, type RequestRow } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { Link } from '../../../main/host'
import { CompleteRequestDialog, QuotationHistoryDialog, QuoteAmount, QuoteInfoButton, RemoveRequestDialog } from '../requirements'
import { useOps } from '../store'
import { BoBadge, BoButton, BoCell, BoError, BoKpi, BoPage, BoRow, BoTable, HEADING, NOTE_AMBER, useAct } from '../ui'

/** What is deployed, what is overdue back, and what branding work is outstanding, counted from the records the other pages edit. */
export default function Dashboard() {
  const data = useOps(s => s.data)
  const { error, act } = useAct()
  const [removing, setRemoving] = useState<RequestRow | null>(null)
  const [completing, setCompleting] = useState<RequestRow | null>(null)
  const [quotesOf, setQuotesOf] = useState<string | null>(null)
  const now = today()
  const k = kpis(data, now)
  const quotes = quoteRows(data).sort((a, b) => a.amount - b.amount)
  const hover = (id: string) => ['Quotation details', ...quotes.filter(q => q.request_id === id).map(q => `${q.vendor_name}: ${money(q.amount)} (${QUOTE_STATUS[q.status].label})`)].join('\n')

  return (
    <BoPage title="Dashboard" subtitle="Frames, branding work and vendor activity" icon={LayoutDashboard}>
      <div className="grid grid-cols-2 @2xl:grid-cols-3 @5xl:grid-cols-6 gap-3">
        <BoKpi label="Total frames" value={k.totalFrames} />
        <BoKpi label="Available" value={k.available} />
        <BoKpi label="In use" value={k.inUse} />
        <BoKpi label="Overdue back" value={k.overdue} accent={k.overdue > 0} />
        <BoKpi label="Pending branding" value={k.pendingRequests} accent={k.pendingRequests > 0} />
        <BoKpi label="Different sizes" value={k.distinctSizes} />
        <BoKpi label="Open quotations" value={k.openQuotations} />
        <BoKpi label="Active work orders" value={k.activeWorkOrders} />
        <BoKpi label="Vendors on site" value={k.vendorsOnSite} accent={k.vendorsOnSite > 0} />
        <BoKpi label="Material awaiting" value={k.deliveriesAwaiting} />
        <BoKpi label="Ready to collect" value={k.deliveriesReady} accent={k.deliveriesReady > 0} />
        <BoKpi label="Institutes holding" value={`${k.institutesHolding}/${k.totalInstitutes}`} />
      </div>

      {k.sheetLineTotal !== k.sheetStatedTotal && (
        <div className={`${NOTE_AMBER} flex items-start gap-2`}>
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            The source frame sheet lists {k.sheetLineTotal} frames across its line items but its Total row says {k.sheetStatedTotal}. The line items were loaded.
            Someone should decide which is right: the difference is {Math.abs(k.sheetLineTotal - k.sheetStatedTotal)} frames.
          </span>
        </div>
      )}

      <section>
        <h2 className={HEADING}>Live frame allocations</h2>
        <BoTable head={['Asset', 'Size', 'Institute', 'Location', 'Event', 'From', 'Until', 'Status']} empty="No frame is currently allocated.">
          {allocationRows(data, true).map(a => (
            <BoRow key={a.id}>
              <BoCell strong nowrap><Link className="cursor-pointer hover:underline" to={`/branding/ops/frames?q=${a.asset_id}`}>{a.asset_id}</Link></BoCell>
              <BoCell nowrap>{a.size}</BoCell>
              <BoCell strong>{a.institute_name}</BoCell>
              <BoCell>{a.location}</BoCell>
              <BoCell>{a.event || '-'}</BoCell>
              <BoCell nowrap>{a.from_date}</BoCell>
              <BoCell nowrap><span className={isOverdue(a.until_date, now) ? 'text-rose-600 font-medium' : ''}>{a.until_date}{isOverdue(a.until_date, now) && ' · overdue'}</span></BoCell>
              <BoCell><BoBadge style={FRAME_STATUS.in_use} /></BoCell>
            </BoRow>
          ))}
        </BoTable>
      </section>

      <div className="grid grid-cols-1 @5xl:grid-cols-3 gap-5">
        <section className="@5xl:col-span-2 min-w-0">
          <h2 className={HEADING}>Outstanding branding work</h2>
          {error && <div className="mb-2"><BoError message={error} /></div>}
          <BoTable head={['Ref', 'Institute', 'Work', 'Size', 'Required', 'Priority', 'Status', 'Quotation', '']} empty="No outstanding requirements.">
            {outstanding(data).map(r => (
              <BoRow key={r.id}>
                <BoCell strong nowrap>{r.reference}</BoCell>
                <BoCell>{r.institute_name}</BoCell>
                <BoCell>{r.work_type}</BoCell>
                <BoCell nowrap>{r.size || '-'}</BoCell>
                <BoCell nowrap>{r.required_date}</BoCell>
                <BoCell><BoBadge style={PRIORITY[r.priority]} /></BoCell>
                <BoCell><BoBadge style={REQUEST_STATUS[r.status]} /></BoCell>
                <BoCell nowrap>
                  <span className="inline-flex items-center gap-1">
                    <QuoteAmount request={r} />
                    {r.quote_count > 0 && <QuoteInfoButton title={hover(r.id)} onClick={() => setQuotesOf(r.id)} />}
                  </span>
                </BoCell>
                <BoCell nowrap>
                  <div className="flex gap-1.5">
                    <BoButton variant="ghost" title="Mark completed: the work is finished" label={`Mark ${r.reference} completed`} onClick={() => setCompleting(r)}><CheckCircle2 className="w-3 h-3 text-emerald-600" /></BoButton>
                    <BoButton variant="danger" title="Remove requirement" label={`Remove ${r.reference}`} onClick={() => setRemoving(r)}><Trash2 className="w-3 h-3" /></BoButton>
                  </div>
                </BoCell>
              </BoRow>
            ))}
          </BoTable>
        </section>

        <section>
          <h2 className={HEADING}>Stock by size</h2>
          <div className="hub-card max-h-[420px] overflow-y-auto">
            <ul className="space-y-2.5">
              {sizeBreakdown(data).map(s => (
                <li key={s.size}>
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-(--c-foreground) truncate">{s.size}</span>
                    <span className="text-(--c-muted-foreground) shrink-0 tabular-nums" title={`${s.available} of ${s.total} available`}>{s.available}/{s.total}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-rose-200 overflow-hidden"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(s.available / s.total) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* These close either way: a refusal, such as a work order still open, shows above the table */}
      {removing && <RemoveRequestDialog request={removing} onClose={() => setRemoving(null)} onConfirm={reason => { act(removeRequest(removing.id, reason)); setRemoving(null) }} />}
      {completing && <CompleteRequestDialog request={completing} onClose={() => setCompleting(null)} onConfirm={note => { act(completeRequest(completing.id, note)); setCompleting(null) }} />}
      {quotesOf && <QuotationHistoryDialog requestId={quotesOf} onClose={() => setQuotesOf(null)} />}
    </BoPage>
  )
}
