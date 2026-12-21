"use client";
import { useState } from 'react'
import { Archive, ChevronDown, ChevronRight, Download, ExternalLink, FileSpreadsheet, RefreshCw, Search, Undo2, Upload, X } from 'lucide-react'
import { ARCHIVE_ROLE_LABEL, fmtWhen, type ArchiveCell, type ArchivePage, type ArchiveRole, type ArchiveRow } from '@/lib/demos/nerve-dept-content'
import { missingCopies, retryDoc, undoImport } from '@/lib/demos/nerve-dept-content-archive'
import { archivePage } from '@/lib/demos/nerve-dept-content-desk'
import { Ext, ask } from '../../../main/host'
import { say } from '../../../main/store'
import { useData, useKept, useMe, useStep } from '../hooks'
import { ImportPanel } from './ArchiveImport'
import { DeskFrame, Empty, ErrorLine, btn } from './Frame'
import { DocChips } from './History'

export const ROLE_TONE: Record<ArchiveRole, string> = {
  topic: 'bg-(--c-muted) text-(--c-foreground)', raw: 'bg-sky-100 text-sky-700 ',
  draft: 'bg-violet-100 text-violet-700 ', photos: 'bg-amber-100 text-amber-800 ',
  live: 'bg-emerald-100 text-emerald-700 ', status: 'bg-slate-100 text-slate-700 ',
  medium: 'bg-teal-100 text-teal-700 ', other: 'bg-(--c-muted) text-(--c-muted-foreground)',
}
const ROLE_ORDER: ArchiveRole[] = ['raw', 'draft', 'photos', 'live', 'medium', 'status', 'other']

function CellLink({ cell, short }: { cell: ArchiveCell; short?: boolean }) {
  const text = cell.text.length > 70 && short ? `${cell.text.slice(0, 68)}...` : cell.text
  return cell.url
    ? <Ext href={cell.url} className="text-blue-600 hover:underline break-words">{text}</Ext>
    : <span className="text-(--c-foreground) break-words">{text}</span>
}

/** Past work: the team's old tracker, kept as a record, with copies of the documents it linked to. */
export default function DeskArchive() {
  const all = useData()
  const canImport = useMe().desk_role === 'content_admin'
  const { run, error } = useStep()
  const [q, setQ] = useKept('archive.q', '')
  const [tab, setTab] = useKept('archive.tab', '')
  const [writer, setWriter] = useKept('archive.writer', '')
  const [live, setLive] = useKept<'' | 'yes' | 'no'>('archive.live', '')
  const [asked, setPage] = useState(1)
  const [importing, setImporting] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const find = (page: number) => archivePage(all, { q, tab, writer, live, page }, canImport)
  const pages = Math.max(1, Math.ceil(find(1).total / find(1).per))
  const page = Math.min(asked, pages)
  const data = find(page)
  const copies = data.copies
  function copyAll() {
    const found = missingCopies(all, { me: '', now: '', id: () => '' }).length
    run((d, s) => ({ ...d, docs: [...d.docs, ...missingCopies(d, s)] }), found ? `${found} more ${found === 1 ? 'doc' : 'docs'} copied into Nerve.` : 'Every linked doc is already copied.')
  }

  return (
    <DeskFrame title="Past work" subtitle="The Riverside content tracker, kept in Nerve as the record of the work done before the desk."
      actions={data.can_import && (
        <button type="button" className={btn.primary} onClick={() => setImporting(v => !v)}>
          <Upload className="w-4 h-4" /> {importing ? 'Close import' : 'Import the tracker'}
        </button>
      )}>
      {importing && <ImportPanel onDone={() => { setImporting(false); setPage(1) }} />}

      {data.total === 0 && !q && !tab && !writer && !live ? (importing ? null : (
        <Empty>
          Nothing imported yet.{data.can_import ? <> Use <b>Import the tracker</b> to bring the Riverside content tracker in as the history of past work.</> : ' The Content Admin can import the old tracker sheet here.'}
        </Empty>
      )) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-(--c-muted-foreground)" />
              <input className="hub-input pl-8" placeholder="Search topics, titles, writers, status..." aria-label="Search past work" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
            </div>
            <select className="hub-input w-auto @max-2xl:!w-full" value={tab} onChange={e => { setTab(e.target.value); setPage(1) }} aria-label="Tab">
              <option value="">All tabs</option>
              {data.tabs.map(t => <option key={t.tab} value={t.tab}>{t.tab.trim()} ({t.n})</option>)}
            </select>
            <select className="hub-input w-auto @max-2xl:!w-full" value={writer} onChange={e => { setWriter(e.target.value); setPage(1) }} aria-label="Prepared by">
              <option value="">Anyone</option>
              {data.writers.map(w => <option key={w} value={w}>Prepared by {w}</option>)}
            </select>
            <select className="hub-input w-auto @max-2xl:!w-full" value={live} onChange={e => { setLive(e.target.value as '' | 'yes' | 'no'); setPage(1) }} aria-label="Live">
              <option value="">Live or not</option>
              <option value="yes">Has a live link</option>
              <option value="no">No live link</option>
            </select>
          </div>

          {(copies.stored + copies.pending + copies.failed > 0 || data.can_import) && (
            <div className="text-xs text-(--c-muted-foreground) flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1"><Archive className="w-3.5 h-3.5" /> {copies.stored} {copies.stored === 1 ? 'doc' : 'docs'} copied into Nerve</span>
              {copies.failed > 0 && <span className="text-rose-600">{copies.failed} could not be opened by the content team&apos;s Google account</span>}
              {data.can_import && <button type="button" className={btn.small} onClick={copyAll}><RefreshCw className="w-3 h-3" /> Copy the linked docs now</button>}
            </div>
          )}

          <ErrorLine error={error} />

          <div className="hub-card p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-(--c-muted-foreground) border-b border-(--c-border)">
                <tr>
                  <th className="text-left font-medium px-3 py-2 w-[34%]">Topic</th>
                  <th className="text-left font-medium px-3 py-2">Raw</th>
                  <th className="text-left font-medium px-3 py-2">Prepared by</th>
                  <th className="text-left font-medium px-3 py-2">Live</th>
                  <th className="text-left font-medium px-3 py-2">Status</th>
                  <th className="text-left font-medium px-3 py-2">In Nerve</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map(r => <EntryRow key={r.id} row={r} open={open === r.id} onToggle={() => setOpen(o => o === r.id ? null : r.id)} />)}
                {data.rows.length === 0 && (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-(--c-muted-foreground) text-sm">Nothing matches those filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {data.total > 0 && (
            <div className="flex items-center justify-between text-xs text-(--c-muted-foreground)">
              <span>{data.total} {data.total === 1 ? 'entry' : 'entries'}</span>
              <div className="flex items-center gap-2">
                <button type="button" className={btn.small} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {pages}</span>
                <button type="button" className={btn.small} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          )}

          {data.imports.length > 0 && <Imports page={data} />}
        </>
      )}
    </DeskFrame>
  )
}

function EntryRow({ row, open, onToggle }: { row: ArchiveRow; open: boolean; onToggle: () => void }) {
  const raw = row.cells.find(c => c.role === 'raw')
  const live = row.cells.filter(c => c.role === 'live')
  const kept = row.copies.stored
  return (
    <>
      <tr className={`border-b border-(--c-border) align-top hover:bg-(--c-accent)/40 cursor-pointer ${open ? 'bg-(--c-accent)/30' : ''}`} onClick={onToggle}>
        <td className="px-3 py-2">
          <button type="button" aria-expanded={open} className="flex items-start gap-1.5 text-left w-full min-w-[200px]">
            {open ? <ChevronDown className="w-3.5 h-3.5 mt-1 shrink-0 text-(--c-muted-foreground)" /> : <ChevronRight className="w-3.5 h-3.5 mt-1 shrink-0 text-(--c-muted-foreground)" />}
            <div className="min-w-0">
              <div className="text-(--c-foreground) leading-snug">{row.topic}</div>
              <div className="text-[11px] text-(--c-muted-foreground)">{row.tab.trim()} · row {row.row_no}</div>
            </div>
          </button>
        </td>
        <td className="px-3 py-2 text-xs max-w-[180px]" onClick={e => e.stopPropagation()}>{raw ? <CellLink cell={raw} short /> : <span className="text-(--c-muted-foreground)">-</span>}</td>
        <td className="px-3 py-2 text-xs">
          {row.writers.length ? row.writers.join(', ') : <span className="text-(--c-muted-foreground)">-</span>}
        </td>
        <td className="px-3 py-2 text-xs max-w-[240px]" onClick={e => e.stopPropagation()}>
          {live.length ? (
            <div className="space-y-0.5">{live.slice(0, 2).map((c, i) => <div key={i}><CellLink cell={c} short /></div>)}{live.length > 2 && <div className="text-(--c-muted-foreground)">+{live.length - 2} more</div>}</div>
          ) : <span className="text-(--c-muted-foreground)">-</span>}
        </td>
        <td className="px-3 py-2 text-xs text-(--c-muted-foreground) max-w-[160px]">{row.status || '-'}</td>
        <td className="px-3 py-2 text-xs whitespace-nowrap">
          {kept > 0 && <span className="text-emerald-700 inline-flex items-center gap-1"><Archive className="w-3 h-3" />{kept}</span>}
          {row.copies.failed > 0 && <span className="text-rose-600 ml-1.5" title="Could not be opened by the content team's Google account"><X className="inline w-3 h-3" />{row.copies.failed}</span>}
          {!kept && !row.copies.failed && <span className="text-(--c-muted-foreground)">-</span>}
        </td>
      </tr>
      {open && (
        <tr className="border-b border-(--c-border) bg-(--c-accent)/20">
          <td colSpan={6} className="px-3 py-3"><EntryDetail entry={row} /></td>
        </tr>
      )}
    </>
  )
}

/** Everything the sheet held for one topic, and the copies kept in Nerve. */
function EntryDetail({ entry }: { entry: ArchiveRow }) {
  const documents = useData().docs.filter(x => x.archive_id === entry.id)
  const { run } = useStep()
  const groups = ROLE_ORDER.map(role => [role, entry.cells.filter(c => c.role === role)] as const).filter(([, cells]) => cells.length)
  return (
    <div className="grid gap-4 @3xl:grid-cols-[1fr_minmax(220px,320px)]">
      <dl className="space-y-2 text-xs">
        {groups.map(([role, cells]) => (
          <div key={role} className="grid grid-cols-[110px_1fr] gap-2">
            <dt><span className={`hub-badge ${ROLE_TONE[role]}`}>{ARCHIVE_ROLE_LABEL[role]}</span></dt>
            <dd className="space-y-1">
              {cells.map((c, i) => (
                <div key={i}>
                  <span className="text-(--c-muted-foreground)">{c.label}: </span><CellLink cell={c} />
                  {c.row !== entry.row_no && <span className="text-(--c-muted-foreground)"> · row {c.row}</span>}
                </div>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <div>
        <h4 className="text-[11px] uppercase tracking-widest text-(--c-muted-foreground)">Kept in Nerve</h4>
        {documents.length
          ? <DocChips docs={documents} onRetry={doc => { run((d, s) => retryDoc(d, s, doc.id), 'Copied into Nerve.') }} />
          : <p className="text-xs text-(--c-muted-foreground) mt-1">No copies yet. The linked Google Docs are copied when the import keeps copies.</p>}
        <p className="text-[11px] text-(--c-muted-foreground) mt-2">Imported from the {entry.tab.trim()} tab, row {entry.row_no} · updated {fmtWhen(entry.updated_at)}</p>
      </div>
    </div>
  )
}

function Imports({ page }: { page: ArchivePage }) {
  const { run, error } = useStep()
  return (
    <details className="hub-card">
      <summary className="cursor-pointer text-sm text-(--c-foreground)">Imports ({page.imports.filter(i => i.status === 'imported').length})</summary>
      <ErrorLine error={error} />
      <ul className="mt-3 divide-y divide-(--c-border) text-xs">
        {page.imports.map(i => (
          <li key={i.id} className="py-2 flex items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <div className="text-(--c-foreground) inline-flex items-center gap-1.5"><FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />{i.name}</div>
              <div className="text-(--c-muted-foreground)">
                {i.status === 'undone' ? 'Undone' : `${i.added} new, ${i.updated} updated${i.entries === 0 ? ' · since re-imported' : ''}`} · {i.tabs.map(t => t.trim()).join(', ')} ·
                {' '}{i.source === 'google' ? 'read from Google Sheets' : 'uploaded file'} · {i.created_by_name ?? 'someone'} · {fmtWhen(i.imported_at ?? i.created_at)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {i.has_file && <button type="button" className={btn.small} onClick={() => say('The demo keeps the name of the sheet, not the file itself.')}><Download className="w-3 h-3" /> Original file</button>}
              {i.sheet_url && <Ext className={btn.small} href={i.sheet_url}><ExternalLink className="w-3 h-3" /> Sheet</Ext>}
              {page.can_import && i.status === 'imported' && (i.entries ?? 0) > 0 && (
                <button type="button" className={btn.small} onClick={async () => { if (await ask(`Undo "${i.name}"? The ${i.entries ?? 0} entries it last wrote, and their copies, are removed from Past work.`)) run((d, s) => undoImport(d, s, i.id), 'Import undone.') }}><Undo2 className="w-3 h-3" /> Undo</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </details>
  )
}

