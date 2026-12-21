"use client";
import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Copy, ExternalLink, FileSpreadsheet, ImageOff } from 'lucide-react'
import { fmtWhen, type Report } from '@/lib/demos/nerve-dept-content'
import { reportsOf } from '@/lib/demos/nerve-dept-content-desk'
import { sendToTracker, setNoPhotos, trackerRowFor } from '@/lib/demos/nerve-dept-content-work'
import { Link, ask, copyText } from '../../../main/host'
import { useData, useParam, useStep } from '../hooks'
import { useContent } from '../store'
import { DeskFrame, Empty, ErrorLine, PriorityBadge, btn } from './Frame'
import { PhotosPanel, ReportDocLinks } from './Report'

export default function Tracker() {
  const data = useData()
  const [asked] = useParam('report')
  const [open, setOpen] = useState<string | null>(asked)
  const { google } = data.settings
  const trackerReady = google.connected && !!google.sheet
  const approved = reportsOf(data, r => r.status === 'approved').sort((a, b) => a.priority - b.priority || a.approved_at!.localeCompare(b.approved_at!))
  const sent = reportsOf(data, r => r.status === 'sent').sort((a, b) => b.sent_at!.localeCompare(a.sent_at!))
  const needPhotos = approved.filter(r => !r.photo_count && !r.no_photos)
  const ready = approved.filter(r => r.photo_count || r.no_photos)

  return (
    <DeskFrame title="Photos & tracker" subtitle="Approved reports collect their photos here, then go to the Riverside tracker for the article team.">
      {!trackerReady && (
        <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
          The tracker sheet isn&apos;t connected yet, so “Send” isn&apos;t available. You can copy a report&apos;s row and paste it into the sheet, then mark it added.
          {' '}<Link to="/content/desk/settings" className="underline">Connect it in Settings</Link>.
        </p>
      )}
      <Section title={`Waiting for photos (${needPhotos.length})`}>
        {needPhotos.length === 0 && <p className="text-xs text-(--c-muted-foreground) px-1">None.</p>}
        {needPhotos.map(r => (
          <Row key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(o => o === r.id ? null : r.id)} trackerReady={trackerReady} />
        ))}
      </Section>

      <Section title={`Ready for the tracker (${ready.length})`}>
        {ready.length === 0 && <p className="text-xs text-(--c-muted-foreground) px-1">None.</p>}
        {ready.map(r => (
          <Row key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(o => o === r.id ? null : r.id)} trackerReady={trackerReady} />
        ))}
      </Section>

      <Section title="Recently in the tracker">
        {sent.length === 0 ? <Empty>Nothing sent yet.</Empty> : (
          <div className="hub-card p-0 overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead><tr className="text-[10px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
                <th className="text-left font-medium px-4 py-2">Report</th><th className="text-left font-medium px-3 py-2">By</th>
                <th className="text-left font-medium px-3 py-2">Sent</th><th className="text-left font-medium px-3 py-2">Where</th>
              </tr></thead>
              <tbody>
                {sent.slice(0, 40).map(r => (
                  <tr key={r.id} className="border-b border-(--c-border) last:border-0">
                    <td className="px-4 py-2 text-(--c-foreground) truncate max-w-[280px]">{r.headline || r.lead_title}</td>
                    <td className="px-3 py-2 text-xs text-(--c-muted-foreground)">{r.author_name}</td>
                    <td className="px-3 py-2 text-xs text-(--c-muted-foreground) whitespace-nowrap">{fmtWhen(r.sent_at)}</td>
                    <td className="px-3 py-2 text-[11px] font-mono text-(--c-muted-foreground) truncate max-w-[180px]" title={r.tracker_range ?? ''}>{r.tracker_range}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </DeskFrame>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-2"><h2 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">{title}</h2>{children}</section>
}

function Row({ r: report, open, onToggle, trackerReady }: { r: Report; open: boolean; onToggle: () => void; trackerReady: boolean }) {
  const { run, error } = useStep()
  const hasPhotos = report.photo_count > 0 || report.no_photos

  async function send(manual: boolean) {
    if (manual && !(await ask('Mark this report as added to the tracker by hand?'))) return
    run((d, s) => sendToTracker(d, s, report.id, manual), manual ? 'Marked as added.' : 'Sent to the tracker.')
  }
  const copyRow = () => copyText(trackerRowFor(useContent.getState().data, report.id, new Date().toISOString()).map(c => c.replace(/[\t\n]+/g, ' ')).join('\t'))

  return (
    <div className="hub-card !p-0">
      <div className="flex items-center gap-3 px-4 py-3 flex-wrap">
        <button type="button" onClick={onToggle} className="p-1 text-(--c-muted-foreground) @max-3xl:min-w-10" aria-expanded={open} aria-label={open ? 'Collapse' : 'Expand'}>
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-(--c-foreground) truncate">{report.headline || report.lead_title}</div>
          <div className="text-[11px] text-(--c-muted-foreground) truncate">{report.author_name} · {report.domain} · approved {fmtWhen(report.approved_at)}</div>
        </div>
        <PriorityBadge priority={report.priority} />
        <span className={`hub-badge ${hasPhotos ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
          {report.no_photos ? 'No photos needed' : `${report.photo_count} photo${report.photo_count === 1 ? '' : 's'}`}
        </span>
        <div className="flex items-center gap-1.5">
          {trackerReady ? (
            <button type="button" className={btn.primary} disabled={!hasPhotos} onClick={() => send(false)}
              title={hasPhotos ? 'Append it to the tracker sheet' : 'Add photos first, or mark it as needing none'}>
              <FileSpreadsheet className="w-4 h-4" /> Send to tracker
            </button>
          ) : <>
            <button type="button" className={btn.small} onClick={copyRow}><Copy className="w-3 h-3" /> Copy row</button>
            <button type="button" className={btn.small} disabled={!hasPhotos} onClick={() => send(true)}>Mark added</button>
          </>}
        </div>
      </div>
      {error && <div className="px-4 pb-3"><ErrorLine error={error} /></div>}
      {open && (
        <div className="border-t border-(--c-border) px-4 py-3 space-y-3">
          <ReportDocLinks report={report} />
          {report.body.trim() && <p className="text-sm text-(--c-foreground) whitespace-pre-line line-clamp-6">{report.body}</p>}
          <Link to={`/content/desk/review?report=${report.id}`} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">Open the full report <ExternalLink className="w-3 h-3" /></Link>
          <PhotosPanel report={report} canUpload />
          <button type="button" className={btn.small}
            onClick={() => run((d, s) => setNoPhotos(d, s, report.id, !report.no_photos))}>
            <ImageOff className="w-3 h-3" /> {report.no_photos ? 'Photos are needed after all' : 'No photos needed for this one'}
          </button>
        </div>
      )}
    </div>
  )
}
