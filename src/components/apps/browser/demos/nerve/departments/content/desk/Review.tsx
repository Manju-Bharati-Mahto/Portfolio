"use client";
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Eye, Layers, Undo2 } from 'lucide-react'
import { CHECKLIST, fmtWhen, type Report, type ReviewChecklist } from '@/lib/demos/nerve-dept-content'
import { nameOf, reportsOf, reviewQueue, seriesHold } from '@/lib/demos/nerve-dept-content-desk'
import { approveReport, releaseSeries, sendBackReport, startReview } from '@/lib/demos/nerve-dept-content-work'
import { ask } from '../../../main/host'
import { useData, useMe, useNow, useParam, useStep } from '../hooks'
import { DeadlineChip, DeskFrame, Empty, ErrorLine, ListAndPane, PriorityBadge, StatusBadge, activityText, btn } from './Frame'
import { PhotosPanel, ReportEditor } from './Report'

const late = (r: Report) => !!r.first_submitted_at && r.first_submitted_at > r.due_at

export default function Review() {
  const { can } = useMe()
  const now = useNow()
  const data = useData()
  const q = reviewQueue(data)
  const [selected, setSelected] = useParam('report')
  const chosen = selected ? reportsOf(data, r => r.id === selected)[0] : undefined
  const { run, error } = useStep()

  async function release(id: string, name: string) {
    if (await ask(`Review "${name}" now, without waiting for the remaining reports?`)) run((d, s) => releaseSeries(d, s, id), 'Released. Its reports are ready for review.')
  }
  const overdue = q.outstanding.filter(r => new Date(r.due_at) < now)
  const pending = q.outstanding.filter(r => new Date(r.due_at) >= now)

  return (
    <DeskFrame title="Review" subtitle="Check facts, fit for the website, LinkedIn, and anything that shouldn't be there. Then approve or send back.">
      <ErrorLine error={error} />
      <ListAndPane chosen={!!selected} onBack={() => setSelected(null)} list={<>
          <Lane title={`Ready for review (${q.ready.length})`}>
            {q.ready.length === 0 && <p className="text-xs text-(--c-muted-foreground)">Nothing waiting.</p>}
            {q.ready.map(r => <QueueItem key={r.id} r={r} active={selected === r.id} onOpen={setSelected} />)}
          </Lane>

          {q.series.length > 0 && (
            <Lane title="Waiting for the rest of a series">
              {q.series.map(s => (
                <div key={s.id} className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-(--c-foreground) font-medium inline-flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> {s.name}</span>
                    <span className="text-[11px] font-mono tabular-nums text-(--c-muted-foreground)">{s.submitted}/{s.total} in</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-(--c-muted) overflow-hidden"><div className="h-full bg-indigo-500" style={{ width: `${s.total ? (s.submitted / s.total) * 100 : 0}%` }} /></div>
                  {q.waiting.filter(r => r.series_id === s.id).map(r => <QueueItem key={r.id} r={r} active={selected === r.id} onOpen={setSelected} compact />)}
                  {can.review && <button type="button" className="text-[11px] text-indigo-700 hover:underline" onClick={() => release(s.id, s.name)}>Review now anyway</button>}
                </div>
              ))}
            </Lane>
          )}

          <Lane title={`Not in yet (${q.outstanding.length})`}>
            {overdue.length > 0 && <p className="text-[11px] text-rose-600 font-medium">{overdue.length} overdue</p>}
            {[...overdue, ...pending].map(r => (
              <div key={r.id} className="rounded-lg border border-(--c-border) px-3 py-2 text-xs">
                <div className="text-(--c-foreground) truncate">{r.lead_title}</div>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span className="text-(--c-muted-foreground)">{r.author_name}</span>
                  <DeadlineChip dueAt={r.due_at} submitted={false} now={now} />
                  {r.status === 'changes_requested' && <StatusBadge status={r.status} />}
                </div>
              </div>
            ))}
          </Lane>
      </>} pane={chosen ? <ReviewPane key={chosen.id} report={chosen} now={now} /> : <Empty>{selected ? 'That report is no longer here.' : 'Choose a report to review.'}</Empty>} />
    </DeskFrame>
  )
}

function Lane({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-2"><h2 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">{title}</h2>{children}</section>
}

function QueueItem({ r, active, onOpen, compact }: { r: Report; active: boolean; onOpen: (id: string) => void; compact?: boolean }) {
  return (
    <button type="button" onClick={() => onOpen(r.id)}
      className={`w-full text-left ${compact ? 'rounded-lg bg-(--c-card) border border-(--c-border) px-2.5 py-1.5' : 'hub-card !p-3'} hover:shadow-md transition-shadow ${active ? 'ring-2 ring-blue-500' : ''}`}>
      <span className="block text-sm text-(--c-foreground) font-medium truncate">{r.lead_title}</span>
      <span className="block text-[11px] text-(--c-muted-foreground) truncate">{r.author_name} · submitted {fmtWhen(r.submitted_at)}</span>
      {!compact && (
        <span className="flex items-center gap-1 mt-1 flex-wrap">
          <StatusBadge status={r.status} />
          <PriorityBadge priority={r.priority} />
          {late(r) && <span className="hub-badge bg-rose-100 text-rose-700">Late</span>}
          {r.sent_back_count > 0 && <span className="hub-badge bg-amber-100 text-amber-800">Sent back x{r.sent_back_count}</span>}
        </span>
      )}
    </button>
  )
}

function ReviewPane({ report, now }: { report: Report; now: Date }) {
  const { can } = useMe()
  const data = useData()
  const hold = seriesHold(data, report)
  const activity = data.activity.filter(a => a.report_id === report.id).toReversed()
  const [check, setCheck] = useState<Partial<ReviewChecklist>>(report.checklist)
  const [note, setNote] = useState('')
  const [showOriginal, setShowOriginal] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [doneMsg, setDone] = useState<string | null>(null)
  const { run, error, setError } = useStep()
  const reviewable = report.status === 'submitted' || report.status === 'in_review'
  const edited = report.submitted_body != null && report.submitted_body !== report.body

  // Opening a submitted report claims it, so two reviewers don't both work on it
  const claim = useRef(() => { run((d, s) => startReview(d, s, report.id)) })
  const free = report.status === 'submitted' && !hold.held && can.review
  useEffect(() => {
    if (!free) return
    const t = setTimeout(() => claim.current(), 0)
    return () => clearTimeout(t)
  }, [free])

  function act(step: Parameters<typeof run>[0], done: string) {
    if (dirty) return setError('Save your corrections first.')
    if (run(step)) { setNote(''); setDone(done) }
  }
  const sendBack = (done: string) => act((d, s) => sendBackReport(d, s, report.id, note), done)
  return (
    <div className="hub-card space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-lg text-(--c-foreground)">{report.lead_title}</h2>
          <p className="text-xs text-(--c-muted-foreground) mt-0.5">
            {report.author_name} · {report.domain}{report.venue &&` · ${report.venue}`} · session {fmtWhen(report.starts_at)}
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <StatusBadge status={report.status} />
          {report.submitted_at && <DeadlineChip dueAt={report.due_at} submitted now={now} />}
          {late(report) && <span className="hub-badge bg-rose-100 text-rose-700">Late</span>}
        </div>
      </div>

      {hold.held && (
        <p className="text-xs text-indigo-700 bg-indigo-50 rounded-lg p-2">
          “{report.series_name}” is waiting for {hold.total - hold.submitted} more report(s). You can read and correct this one; approving waits until the series is complete or released.
        </p>
      )}
      {doneMsg && <p className="text-sm text-emerald-700 bg-emerald-50 rounded-lg p-2">{doneMsg}</p>}

      {edited && (
        <button type="button" className={btn.small} onClick={() => setShowOriginal(s => !s)}>
          <Eye className="w-3 h-3" /> {showOriginal ? 'Hide' : 'Show'} what the reporter sent
        </button>
      )}
      {showOriginal && (
        <pre className="text-xs whitespace-pre-wrap bg-(--c-muted)/40 rounded-lg p-3 max-h-64 overflow-y-auto font-sans text-(--c-muted-foreground)">{report.submitted_body}</pre>
      )}

      <ReportEditor report={report} readOnly={!can.review || !['submitted', 'in_review', 'approved'].includes(report.status)} autosave={false} onDirty={setDirty} />

      {reviewable && (
        <div className="border-t border-(--c-border) pt-3 space-y-3">
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-(--c-foreground) mb-1">Before approving</legend>
            {CHECKLIST.map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-sm text-(--c-foreground) cursor-pointer">
                <input type="checkbox" checked={!!check[k]} onChange={e => setCheck(c => ({ ...c, [k]: e.target.checked }))} />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            {!can.approve && <p className="text-xs text-(--c-muted-foreground)">Tick the checklist as you go. Approval is with the Content Admin.</p>}
            {can.approve && <button type="button" className={btn.primary} disabled={CHECKLIST.some(([k]) => !check[k]) || hold.held}
              onClick={() => act((d, s) => approveReport(d, s, report.id, check), 'Approved. The reporter has been asked for photos if there are none yet.')}>
              <CheckCircle2 className="w-4 h-4" /> Approve
            </button>}
          </div>
        </div>
      )}
      {can.review && (reviewable || report.status === 'approved') && <div className="space-y-1.5">
            <label className="hub-label" htmlFor="rv-note">{reviewable ? "Or send it back" : "Send it back after all"}</label>
            <textarea id="rv-note" className="hub-input min-h-16" value={note} onChange={e => setNote(e.target.value)}
              placeholder="What needs fixing. The reporter sees exactly this, and gets 24 hours." />
            <button type="button" className={btn.secondary} disabled={note.trim().length < 5}
              onClick={() => sendBack('Sent back with your note.')}>
              <Undo2 className="w-4 h-4" /> Send back
            </button>
          </div>}
      {report.status === 'approved' && (
        <p className="text-xs text-(--c-muted-foreground) border-t border-(--c-border) pt-3">
          Approved by {report.reviewer_name ?? '-'} {fmtWhen(report.approved_at)}. It goes to the tracker from <b>Photos &amp; tracker</b>.
          {' '}{can.review && 'You can still send it back above.'}
        </p>
      )}

      <div className="border-t border-(--c-border) pt-3">
        <PhotosPanel report={report} canUpload={report.status !== 'sent'} />
      </div>

      {activity.length > 0 && (
        <details className="border-t border-(--c-border) pt-3">
          <summary className="text-xs text-(--c-muted-foreground) cursor-pointer">History</summary>
          <ul className="text-xs text-(--c-muted-foreground) space-y-1 mt-2">
            {activity.map(a => <li key={a.id}><span className="text-(--c-foreground)">{nameOf(data, a.actor_id) ?? 'Nerve'}</span> {activityText(a.action, a.detail)} · {fmtWhen(a.at)}</li>)}
          </ul>
        </details>
      )}
      <ErrorLine error={error} />
    </div>
  )
}
