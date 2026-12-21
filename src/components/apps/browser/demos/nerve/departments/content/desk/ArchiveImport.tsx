"use client";
import { useRef, useState } from 'react'
import { Archive, FileSpreadsheet, Upload } from 'lucide-react'
import { ARCHIVE_ROLE_LABEL } from '@/lib/demos/nerve-dept-content'
import { commitImport, parseTab, type SheetPreview } from '@/lib/demos/nerve-dept-content-archive'
import { readCsv } from '@/lib/demos/nerve-main-sheet'
import { say } from '../../../main/store'
import { useData, useStep } from '../hooks'
import { ROLE_TONE } from './Archive'
import { ErrorLine, btn } from './Frame'

/** What the linked sheet holds in the demo. The first topic is already in Past work, so it updates. */
const SAMPLE_CSV = `Topic,Raw information,Prepared by Anika,Prepared by Farhan,Photos,Live link,Status
Annual sports day,https://docs.demo/d/raw-sports,https://docs.demo/d/draft-sports,,https://drive.demo/photos-sports,https://blog.riverside.demo/annual-sports-day,Published
Orchard walk with the farming club,https://docs.demo/d/raw-orchard,,https://docs.demo/d/draft-orchard,,,Draft ready
,https://docs.demo/d/raw-orchard-2,,,,,
Open mic at the hostel lawn,https://docs.demo/d/raw-mic,https://docs.demo/d/draft-mic,,https://drive.demo/photos-mic,https://blog.riverside.demo/open-mic,Published
Robotics demo for school visitors,https://docs.demo/d/private-robots,,https://docs.demo/d/draft-robots,,,In review`

/** Read a .csv, or the tracker the desk is linked to, look at the preview, then import. */
export function ImportPanel({ onDone }: { onDone: () => void }) {
  const data = useData()
  const { run, error, setError } = useStep()
  const [sheetUrl, setSheetUrl] = useState(data.settings.google.sheet?.url ?? '')
  const [preview, setPreview] = useState<SheetPreview | null>(null)
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [keepCopies, setKeepCopies] = useState(true)
  const fileInput = useRef<HTMLInputElement>(null)

  function show(p: SheetPreview) {
    if (!p.tabs.some(t => t.entries)) return setError('No topics were found in that sheet.')
    setError(null); setPreview(p); setChosen(new Set(p.tabs.map(t => t.tab)))
  }
  const read = (name: string, csv: string, source: SheetPreview['source'], sheet_url: string | null) => show({ name, source, sheet_url, tabs: [parseTab(name.replace(/\.csv$/i, ''), readCsv(csv))] })
  async function fromFile(f: File) {
    if (!/\.csv$/i.test(f.name)) return setError('The demo reads .csv files. In your sheet: File, Download, Comma-separated values.')
    if (f.size > 2_000_000) return setError('That file is over 2 MB.')
    read(f.name, await f.text(), 'file', null)
  }
  function fromSheet() {
    if (!data.settings.google.connected) return setError("The content team's Google account isn't connected. Connect it in Desk settings.")
    read('Events', SAMPLE_CSV, 'google', sheetUrl)
  }
  const tabs = preview?.tabs.filter(t => chosen.has(t.tab)) ?? []
  const totals = { entries: tabs.reduce((n, t) => n + t.entries, 0), files: tabs.reduce((n, t) => n + t.google_files, 0) }

  function commit() {
    if (!preview) return
    let said = ''
    const ok = run((d, s) => { const r = commitImport(d, s, preview, [...chosen], keepCopies); said = `Imported: ${r.added} new, ${r.updated} updated.`; return r.data })
    if (ok) { say(said); onDone() }
  }

  return (
    <div className="hub-card space-y-4">
      <div>
        <h2 className="text-sm font-medium text-(--c-foreground)">Import the Riverside content tracker</h2>
        <p className="text-xs text-(--c-muted-foreground) mt-0.5">
          Every tab is read on its own: Nerve finds each tab&apos;s header row, works out the columns (topic, raw information, “Prepared by ...”, photos, live link, status, Medium) and folds rows with a blank topic into the topic above.
          Importing the same sheet again updates what changed. Nothing is added twice.
        </p>
      </div>

      {!preview && (
        <div className="grid gap-3 @3xl:grid-cols-2">
          <div className="rounded-lg border border-(--c-border) p-3 space-y-2">
            <div className="text-sm text-(--c-foreground) font-medium">Upload the file</div>
            <p className="text-xs text-(--c-muted-foreground)">In your sheet: File, Download, Comma-separated values (.csv). The demo reads .csv files, and nothing leaves this window.</p>
            <input ref={fileInput} type="file" accept=".csv,text/csv" className="hidden" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void fromFile(f) }} />
            <button type="button" className={btn.secondary} onClick={() => fileInput.current?.click()}>
              <Upload className="w-4 h-4" /> Choose the tracker file
            </button>
          </div>
          <div className="rounded-lg border border-(--c-border) p-3 space-y-2">
            <div className="text-sm text-(--c-foreground) font-medium">Or read it from Google Sheets</div>
            <p className="text-xs text-(--c-muted-foreground)">Through the content team&apos;s Google account (Desk settings). The demo reads a short sample sheet here.</p>
            <div className="flex gap-2">
              <input className="hub-input" aria-label="Sheet link" placeholder="https://sheets.demo/..." value={sheetUrl} onChange={e => setSheetUrl(e.target.value.trim())} />
              <button type="button" className={btn.secondary} disabled={!sheetUrl} onClick={fromSheet}>
                <FileSpreadsheet className="w-4 h-4" /> Read
              </button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="space-y-3">
          <div className="text-xs text-(--c-muted-foreground)">
            <b className="text-(--c-foreground)">{preview.name}</b> · {preview.source === 'google' ? 'read from Google Sheets' : 'uploaded file'} · choose the tabs to import.
          </div>
          {preview.tabs.map(t => (
            <label key={t.tab} className={`block rounded-lg border p-3 cursor-pointer ${chosen.has(t.tab) ? 'border-blue-400 bg-blue-50 ' : 'border-(--c-border)'}`}>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={chosen.has(t.tab)} onChange={e => setChosen(s => { const n = new Set(s); if (e.target.checked) n.add(t.tab); else n.delete(t.tab); return n })} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="text-sm text-(--c-foreground)">
                    <b>{t.tab.trim()}</b>: {t.entries} {t.entries === 1 ? 'topic' : 'topics'} from {t.rows} rows · {t.links} links ({t.google_files} Google files)
                    <span className="text-(--c-muted-foreground) text-xs"> · {t.header_row ? `header on row ${t.header_row}` : 'no header row, read by position'}{t.skipped ?` · ${t.skipped} title-only rows left out` : ''}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {t.columns.filter(c => c.header).map(c => (
                      <span key={c.index} className={`hub-badge ${ROLE_TONE[c.role]}`} title={ARCHIVE_ROLE_LABEL[c.role]}>{c.header.trim()}: {c.role === 'draft' && c.by ? `draft by ${c.by}` : ARCHIVE_ROLE_LABEL[c.role]}</span>
                    ))}
                  </div>
                  <ul className="text-xs space-y-1">
                    {t.sample.slice(0, 3).map(e => (
                      <li key={e.key} className="text-(--c-muted-foreground)">
                        <span className="text-(--c-foreground)">{e.topic}</span>
                        {e.rows > 1 && <> · {e.rows} rows</>}
                        {' '}· {e.cells.filter(c => c.url).length} links{e.status && <> · {e.status}</>}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </label>
          ))}
          <label className="flex items-start gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="mt-1" checked={keepCopies} onChange={e => setKeepCopies(e.target.checked)} />
            <span>
              Keep a copy of every linked Google Doc in Nerve ({totals.files} files)
              <span className="block text-xs text-(--c-muted-foreground)">Each doc is saved as a PDF and as text, in the demo from the invented sheet. Docs the content team&apos;s Google account can&apos;t open are listed, with a retry.</span>
            </span>
          </label>
          <div className="flex items-center gap-2">
            <button type="button" className={btn.primary} disabled={!totals.entries} onClick={commit}>
              <Archive className="w-4 h-4" /> Import {totals.entries} {totals.entries === 1 ? 'topic' : 'topics'}
            </button>
            <button type="button" className={btn.secondary} onClick={() => setPreview(null)}>Start again</button>
          </div>
        </div>
      )}
      <ErrorLine error={error} />
      
    </div>
  )
}
