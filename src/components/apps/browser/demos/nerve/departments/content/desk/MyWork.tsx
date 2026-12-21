"use client";
import { useRef, useState } from 'react'
import { Check, Clock, ExternalLink, Layers, MapPin, MessageSquareWarning, Send } from 'lucide-react'
import { BLOG_STATUS_LABEL, BLOG_STATUS_TONE, ROLE_LABEL, fmtTime, fmtWhen, type Report } from '@/lib/demos/nerve-dept-content'
import { myReports, seriesHold } from '@/lib/demos/nerve-dept-content-desk'
import { submitReport } from '@/lib/demos/nerve-dept-content-work'
import { Ext } from '../../../main/host'
import { useData, useMe, useNow, useParam, useStep } from '../hooks'
import { DeadlineChip, DeskFrame, Empty, ErrorLine, ListAndPane, PriorityBadge, StatusBadge, btn } from './Frame'
import { PhotosPanel, ReportEditor, type EditorHandle } from './Report'

export default function MyWork() {
  const data = useData()
  const now = useNow()
  const { queue, reports } = myReports(data, useMe().id)
  const [asked, setAsked] = useParam('report')
  // The first thing to do opens by itself when nothing is chosen
  const report = reports.find(r => r.id === asked) ?? queue[0]
  const inProgress = reports.filter(r => ['submitted', 'in_review', 'approved'].includes(r.status))
  const done = reports.filter(r => r.status === 'sent').slice(0, 10)

  return (
    <DeskFrame title="My work" subtitle={`Your reports in the order to do them. Each is due ${data.settings.report_hours} hours after the session.`}>
      <ListAndPane chosen={!!asked} onBack={() => setAsked(null)} list={<>
          <section className="space-y-2">
            <h2 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">To do, in this order</h2>
            {queue.length === 0 && <Empty>Nothing to write right now.</Empty>}
            <ol className="space-y-2">
              {queue.map((r, i) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setAsked(r.id)}
                    className={`w-full text-left hub-card !p-3 flex gap-3 hover:shadow-md transition-shadow ${report?.id === r.id ? 'ring-2 ring-blue-500' : ''}`}>
                    <span className={`w-6 h-6 shrink-0 rounded-full text-xs font-semibold flex items-center justify-center ${i === 0 ? 'bg-(--c-primary) text-(--c-primary-foreground)' : 'bg-(--c-muted) text-(--c-muted-foreground)'}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-(--c-foreground) truncate">{r.lead_title}</span>
                      <span className="block text-[11px] text-(--c-muted-foreground) truncate">{r.domain} · {fmtWhen(r.slot_start ?? r.starts_at)}</span>
                      <span className="flex items-center gap-1 mt-1 flex-wrap">
                        <DeadlineChip dueAt={r.due_at} submitted={false} now={now} />
                        {r.status === 'changes_requested' && <StatusBadge status={r.status} />}
                        <PriorityBadge priority={r.priority} />
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
          {inProgress.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">With the reviewer</h2>
              {inProgress.map(r => (
                <button key={r.id} type="button" onClick={() => setAsked(r.id)}
                  className={`w-full text-left rounded-lg border border-(--c-border) px-3 py-2 hover:bg-(--c-accent)/40 ${report?.id === r.id ? 'ring-2 ring-blue-500' : ''}`}>
                  <span className="block text-sm text-(--c-foreground) truncate">{r.lead_title}</span>
                  <span className="flex items-center gap-1 mt-1"><StatusBadge status={r.status} />
                    {r.status === 'approved' && !r.photo_count && !r.no_photos && <span className="hub-badge bg-amber-100 text-amber-800">Photos needed</span>}
                  </span>
                </button>
              ))}
            </section>
          )}
          {done.length > 0 && (
            <section className="space-y-1">
              <h2 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">Recently in the tracker</h2>
              {done.map(r => (
                <button key={r.id} type="button" onClick={() => setAsked(r.id)} className="block w-full text-left text-xs text-(--c-muted-foreground) hover:text-(--c-foreground) truncate py-0.5">
                  <Check className="inline w-3 h-3 -mt-0.5 mr-1 text-emerald-600" />{r.lead_title}
                </button>
              ))}
            </section>
          )}
      </>} pane={report ? <ReportPane key={report.id} report={report} now={now} /> : <Empty>Nothing is assigned to you yet.</Empty>} />
    </DeskFrame>
  )
}

/** What became of the report: the blogs written from it, with their live links once published. */
function BlogsFromReport({ reportId }: { reportId: string }) {
  const blogs = useData().blogs.filter(b => b.report_id === reportId)
  return (
    <div className="border-t border-(--c-border) pt-3 space-y-1.5">
      <h3 className="text-sm font-medium text-(--c-foreground)">Blogs from this report</h3>
      {blogs.map(b => (
        <div key={b.id} className="flex items-center gap-2 text-sm flex-wrap">
          <span className={`hub-badge ${BLOG_STATUS_TONE[b.status]}`}>{BLOG_STATUS_LABEL[b.status]}</span>
          <span className="text-(--c-foreground)">{b.title}</span>
          {b.live_url && <Ext href={b.live_url} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">Live <ExternalLink className="w-3 h-3" /></Ext>}
        </div>
      ))}
    </div>
  )
}

function ReportPane({ report, now }: { report: Report; now: Date }) {
  const me = useMe()
  const hold = seriesHold(useData(), report)
  const editor = useRef<EditorHandle>(null)
  const [sent, setSent] = useState(false)
  const { run, error } = useStep()
  const mine = report.author_id === me.id
  const editable = mine && (report.status === 'draft' || report.status === 'changes_requested')

  function submit() {
    if (!editor.current?.flush()) return
    if (run((d, s) => submitReport(d, s, report.id))) setSent(true)
  }

  return (
    <div className="hub-card space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-lg text-(--c-foreground)">{report.lead_title}</h2>
          <p className="text-xs text-(--c-muted-foreground) flex items-center gap-3 flex-wrap mt-0.5">
            <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {fmtWhen(report.slot_start ?? report.starts_at)}{(report.slot_end ?? report.ends_at) && `–${fmtTime(report.slot_end ?? report.ends_at)}`}</span>
            {report.venue && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {report.venue}</span>}
            <span>{report.domain} · {ROLE_LABEL[report.role]}</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <StatusBadge status={report.status} />
          <DeadlineChip dueAt={report.due_at} submitted={!editable} now={now} />
          <PriorityBadge priority={report.priority} />
        </div>
      </div>

      {report.series_name && (
        <p className="text-xs text-indigo-700 bg-indigo-50 rounded-lg p-2 inline-flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" /> Part of “{report.series_name}”{hold.held && `, ${hold.submitted} of ${hold.total} reports in`}.
        </p>
      )}
      {report.status === 'changes_requested' && report.review_note && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium inline-flex items-center gap-1.5"><MessageSquareWarning className="w-4 h-4" /> {report.reviewer_name ?? 'The reviewer'} asked for changes</p>
          <p className="mt-1 whitespace-pre-line">{report.review_note}</p>
          <p className="text-xs mt-1">Fix it and resubmit by {fmtWhen(report.due_at)}.</p>
        </div>
      )}
      {sent && report.status === 'submitted' && <p role="status" className="text-sm text-emerald-700 bg-emerald-50 rounded-lg p-2">{hold.held ? `Submitted. "${report.series_name}" waits until all its reports are in (${hold.submitted} of ${hold.total}).` : 'Submitted. The reviewer has been told.'}</p>}

      <ReportEditor report={report} readOnly={!editable} autosave={editable} ref={editor} />

      {editable && (
        <div className="flex items-center gap-3 flex-wrap border-t border-(--c-border) pt-3">
          <button type="button" className={btn.primary} onClick={submit}>
            <Send className="w-4 h-4" /> {report.status === 'changes_requested' ? 'Resubmit for review' : 'Submit for review'}
          </button>
          <span className="text-[11px] text-(--c-muted-foreground)">Your draft saves as you type. Attach the PDF or doc link, then submit. It goes to the Content Lead for review.</span>
        </div>
      )}
      {!editable && report.status !== 'sent' && (
        <p className="text-xs text-(--c-muted-foreground) border-t border-(--c-border) pt-3">
          {report.status === 'approved' ? report.photo_count || report.no_photos ? 'Approved. It goes to the tracker next.' : 'Approved. Add the photos below so it can go to the tracker.' : 'With the reviewer. You will be told if anything needs changing.'}
        </p>
      )}

      {report.blog_count > 0 && <BlogsFromReport reportId={report.id} />}

      {/* Photos can come in at any point, often the interviewee sends them days later. */}
      <div className="border-t border-(--c-border) pt-3">
        <PhotosPanel report={report} canUpload={mine && report.status !== 'sent'} />
      </div>
      <ErrorLine error={error} />
    </div>
  )
}
