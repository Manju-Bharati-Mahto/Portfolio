"use client";
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ExternalLink, FileText, ImageOff, Link2, Plus, Trash2, Upload } from 'lucide-react'
import { fmtWhen, type Person, type Photo, type Report } from '@/lib/demos/nerve-dept-content'
import { addPhotos, deletePhoto, saveReport, type ReportText } from '@/lib/demos/nerve-dept-content-work'
import { Ext, Link } from '../../../main/host'
import { say } from '../../../main/store'
import { useData, useStep } from '../hooks'
import { ErrorLine, btn } from './Frame'
import { kb } from './History'

const textOf = (r: Report): ReportText => ({ headline: r.headline, body: r.body, people: r.people, links: r.links, doc_url: r.doc_url })

/** The demo keeps a chosen PDF's name and size only. */
const PdfChip = ({ report }: { report: Report }): ReactNode => (
  <button type="button" onClick={() => say('The demo keeps the name and size of this PDF, not its pages.')} className="inline-flex items-center gap-1.5 rounded-lg border border-(--c-border) px-2.5 py-1.5 text-xs text-blue-600 hover:bg-(--c-muted) max-w-full">
    <FileText className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{report.file_name}</span> <span className="text-(--c-muted-foreground) whitespace-nowrap">{kb(report.file_size)}</span>
  </button>
)

/** Links to open the report's document: the reporter's doc and/or their PDF. */
export function ReportDocLinks({ report }: { report: Report }) {
  if (!report.doc_url && !report.file_name) return <p className="text-xs text-(--c-muted-foreground)">No document attached yet.</p>
  return (
    <div className="flex flex-wrap gap-2">
      {report.doc_url && (
        <Ext href={report.doc_url} className="inline-flex items-center gap-1.5 rounded-lg border border-(--c-border) px-2.5 py-1.5 text-xs text-blue-600 hover:bg-(--c-muted)">
          <Link2 className="w-3.5 h-3.5" /> Open the report doc <ExternalLink className="w-3 h-3" />
        </Ext>
      )}
      {report.file_name && <PdfChip report={report} />}
    </div>
  )
}

/**
 * The report's words: headline, body, the people met, links. With `autosave`
 * (the reporter's draft) every pause in typing is saved, so a closed tab
 * loses nothing. The reviewer saves explicitly.
 */
export interface EditorHandle { flush: () => boolean }
export function ReportEditor({ report, readOnly, autosave, onDirty, ref }: { report: Report; readOnly: boolean; autosave: boolean; onDirty?: (dirty: boolean) => void; ref?: Ref<EditorHandle> }) {
  const [t, setT] = useState<ReportText>(() => textOf(report))
  const [dirty, setDirty] = useState(false)
  const { run, error, setError } = useStep()
  const fileInput = useRef<HTMLInputElement>(null)
  const mark = (yes: boolean) => { setDirty(yes); onDirty?.(yes) }
  const save = () => { const ok = run((d, s) => saveReport(d, s, report.id, t)); if (ok) mark(false); return ok }
  // Submitting saves what was typed since the last pause first
  useImperativeHandle(ref, () => ({ flush: () => !dirty || save() }))

  // Every pause in typing is saved
  const latest = useRef(save)
  useEffect(() => { latest.current = save })
  useEffect(() => {
    if (!autosave || !dirty) return
    const id = setTimeout(() => latest.current(), 700)
    return () => clearTimeout(id)
  }, [t, autosave, dirty])

  const edit = (patch: Partial<ReportText>) => { setT(cur => ({ ...cur, ...patch })); mark(true) }
  const setPerson = (i: number, p: Partial<Person>) => edit({ people: t.people.map((x, j) => j === i ? { ...x, ...p } : x) })
  function attach(file: File | undefined) {
    if (fileInput.current) fileInput.current.value = ''
    if (!file) return
    if (!/\.pdf$/i.test(file.name)) return setError('Choose a PDF.')
    if (file.size > 15 * 1024 * 1024) return setError('That PDF is over 15 MB.')
    if (run((d, s) => saveReport(d, s, report.id, { ...t, file_name: file.name, file_size: file.size }), 'PDF attached.')) mark(false)
  }
  const detach = () => { run((d, s) => saveReport(d, s, report.id, { file_name: null, file_size: null })) }

  return (
    <div className="space-y-3">
      <div>
        <label className="hub-label" htmlFor="rp-headline">Headline</label>
        <input id="rp-headline" className="hub-input" value={t.headline} readOnly={readOnly} onChange={e => edit({ headline: e.target.value })}
          placeholder="A line the article team can start from" />
      </div>
      <div className="rounded-lg border border-(--c-border) p-3 space-y-2.5">
        <div>
          <h3 className="text-sm font-medium text-(--c-foreground)">The report</h3>
          {!readOnly && <p className="text-[11px] text-(--c-muted-foreground)">Upload it as a PDF, or paste the link to your doc. Either is enough; both is fine.</p>}
        </div>
        {readOnly ? <ReportDocLinks report={report} /> : (
          <>
            <div>
              <label className="hub-label" htmlFor="rp-doc">Google Doc / Drive link</label>
              <input id="rp-doc" className="hub-input" type="url" inputMode="url" value={t.doc_url} onChange={e => edit({ doc_url: e.target.value.trim() })}
                placeholder="https://docs.demo/..." />
              <p className="text-[11px] text-(--c-muted-foreground) mt-1">
                Share the doc so the content team can open it.
                {/^https?:\/\//i.test(t.doc_url) && <> <Ext href={t.doc_url} className="text-blue-600 hover:underline inline-flex items-center gap-0.5">Open <ExternalLink className="w-3 h-3" /></Ext></>}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="hidden" onChange={e => attach(e.target.files?.[0])} />
              {report.file_name ? (
                <>
                  <PdfChip report={report} />
                  <button type="button" className={btn.small} onClick={() => fileInput.current?.click()}>Replace</button>
                  <button type="button" className="text-[11px] text-rose-600 hover:underline" onClick={() => detach()}>Remove</button>
                </>
              ) : (
                <button type="button" className={btn.secondary} onClick={() => fileInput.current?.click()}>
                  <Upload className="w-4 h-4" /> Upload PDF
                </button>
              )}
              <span className="text-[11px] text-(--c-muted-foreground)">PDF, up to 15 MB</span>
            </div>
          </>
        )}
      </div>

      <div>
        <label className="hub-label" htmlFor="rp-note">Note for the reviewer (optional)</label>
        <textarea id="rp-note" className="hub-input min-h-20" value={t.body} readOnly={readOnly} onChange={e => edit({ body: e.target.value })}
          placeholder="Anything the reviewer should know: what's still to come, who to check a name with." />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="hub-label !mb-0">People met / interviewed</h3>
          {!readOnly && <button type="button" className={btn.small} onClick={() => edit({ people: [...t.people, { name: '' }] })}><Plus className="w-3 h-3" /> Add person</button>}
        </div>
        {t.people.length === 0 && <p className="text-[11px] text-(--c-muted-foreground)">Names, designations and LinkedIn of the people you met. The photo request goes to them.</p>}
        {t.people.map((p, i) => (
          <div key={i} className="rounded-lg border border-(--c-border) p-2 grid grid-cols-1 @2xl:grid-cols-2 gap-2">
            <input className="hub-input" value={p.name} readOnly={readOnly} onChange={e => setPerson(i, { name: e.target.value })} placeholder="Name" />
            <input className="hub-input" value={p.designation ?? ''} readOnly={readOnly} onChange={e => setPerson(i, { designation: e.target.value })} placeholder="Designation, department" />
            <input className="hub-input" value={p.linkedin ?? ''} readOnly={readOnly} onChange={e => setPerson(i, { linkedin: e.target.value })} placeholder="LinkedIn profile link" />
            <input className="hub-input" value={p.contact ?? ''} readOnly={readOnly} onChange={e => setPerson(i, { contact: e.target.value })} placeholder="Phone / email (for photos)" />
            <textarea className="hub-input @2xl:col-span-2 min-h-14" value={p.quote ?? ''} readOnly={readOnly} onChange={e => setPerson(i, { quote: e.target.value })} placeholder="Quote (optional)" />
            {!readOnly && (
              <button type="button" className="text-[11px] text-rose-600 hover:underline justify-self-start" onClick={() => edit({ people: t.people.filter((_, j) => j !== i) })}>Remove</button>
            )}
          </div>
        ))}
      </div>

      <div>
        <label className="hub-label" htmlFor="rp-links">Links (LinkedIn posts, event page)</label>
        <textarea id="rp-links" className="hub-input min-h-14 text-xs" readOnly={readOnly} value={t.links.join('\n')}
          onChange={e => edit({ links: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })} placeholder="One link per line" />
      </div>

      {!readOnly && (
        <div className="flex items-center gap-2">
          {!autosave && <button type="button" className={btn.secondary} onClick={save} disabled={!dirty}>Save corrections</button>}
          <span className="text-[11px] text-(--c-muted-foreground)">{dirty ? (autosave ? 'Unsaved, saving shortly' : 'Unsaved changes') : 'Saved'}</span>
        </div>
      )}
      <ErrorLine error={error} />
    </div>
  )
}

/** Photos for a report. Ones picked here are shown from this page's memory; the demo's own are drawn. */
export function PhotosPanel({ report, canUpload }: { report: Report; canUpload: boolean }) {
  const data = useData()
  const photos = data.photos.filter(p => p.report_id === report.id)
  const driveReady = data.settings.google.connected && !!data.settings.google.folder
  const [credit, setCredit] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const { run, error } = useStep()

  function upload(files: FileList | null) {
    const picked = [...(files ?? [])].map(f => ({ name: f.name, type: f.type, size: f.size, url: URL.createObjectURL(f) }))
    if (input.current) input.current.value = ''
    if (picked.length) run((d, s) => addPhotos(d, s, report.id, picked, credit), `${picked.length} photo${picked.length === 1 ? '' : 's'} added.`)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-medium text-(--c-foreground)">Photos {photos.length > 0 && <span className="text-(--c-muted-foreground) font-normal">({photos.length})</span>}</h3>
        {report.photo_folder_url && (
          <Ext href={report.photo_folder_url} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
            Drive folder <ExternalLink className="w-3 h-3" />
          </Ext>
        )}
      </div>
      {report.no_photos && <p className="text-xs text-(--c-muted-foreground) inline-flex items-center gap-1"><ImageOff className="w-3.5 h-3.5" /> Marked as needing no photos.</p>}
      {photos.length > 0 && (
        <div className="grid grid-cols-3 @2xl:grid-cols-4 gap-2">
          {photos.map(p => (
            <figure key={p.id} className="relative group rounded-lg overflow-hidden border border-(--c-border) bg-(--c-muted) aspect-square">
              <Picture photo={p} />
              <figcaption className="absolute inset-x-0 bottom-0 bg-black/55 text-white text-[10px] px-1.5 py-0.5 truncate" title={`${p.name}${p.credit ?` · ${p.credit}` : ''} · ${fmtWhen(p.created_at)}`}>
                {p.credit || p.name}
              </figcaption>
              {canUpload && (
                <button type="button" aria-label={`Remove ${p.name}`}
                  className="absolute top-1 right-1 p-1 rounded bg-black/60 text-white @5xl:opacity-0 group-hover:opacity-100 focus:opacity-100"
                  onClick={() => { if (run((d, s) => deletePhoto(d, s, p.id)) && p.url) URL.revokeObjectURL(p.url) }}>
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </figure>
          ))}
        </div>
      )}
      {canUpload && (driveReady ? (
        <div className="rounded-lg border border-dashed border-(--c-border) p-3 space-y-2">
          <input className="hub-input text-xs" value={credit} onChange={e => setCredit(e.target.value)} placeholder="Photo credit / who sent them (optional)" />
          <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={e => upload(e.target.files)} />
          <button type="button" className={btn.secondary} onClick={() => input.current?.click()}>
            <Upload className="w-4 h-4" /> Add photos
          </button>
          <p className="text-[11px] text-(--c-muted-foreground)">In Nerve they go into this report&apos;s own Drive folder. Here they stay in this page and are gone when you reload.</p>
        </div>
      ) : (
        <p className="text-[11px] text-amber-800 bg-amber-50 rounded-lg p-2">
          Photo uploads start once the content team&apos;s Google account is connected, in <Link to="/content/desk/settings" className="underline">Settings</Link>.
        </p>
      ))}
      <ErrorLine error={error} />
    </div>
  )
}

/** A drawn stand-in: a sky and hills in colours taken from the file's name. */
function Picture({ photo: p }: { photo: Photo }) {
  // A file picked from this computer only has an address inside this page, so the site's image loader can't fetch it
  // eslint-disable-next-line @next/next/no-img-element
  if (p.url) return <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
  const hue = [...p.name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7), tilt = hue % 18
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={p.name} className="w-full h-full">
      <rect width="100" height="100" fill={`hsl(${hue} 45% 78%)`} /><circle cx={25 + tilt * 3} cy="28" r="9" fill={`hsl(${hue} 70% 92%)`} />
      <path d={`M0 ${62 - tilt} Q30 ${40 + tilt} 55 60 T100 ${52 + tilt} V100 H0Z`} fill={`hsl(${(hue + 30) % 360} 35% 55%)`} /><path d={`M0 ${80 - tilt / 2} Q40 ${62 + tilt} 100 ${78 - tilt} V100 H0Z`} fill={`hsl(${(hue + 60) % 360} 35% 38%)`} />
    </svg>
  )
}
