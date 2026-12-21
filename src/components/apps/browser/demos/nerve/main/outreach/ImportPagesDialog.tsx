"use client"
import { Overlay, notify } from '../host'
import { useMemo, useRef, useState } from 'react'
import { Upload, X, CheckCircle, AlertCircle, Plus, Trash2 } from 'lucide-react'
import {
  useOutreachData, addCampaign, updateCampaign, refreshOutreach, formatLocalDate,
  FOLLOWER_TIERS, type FollowerTier, type PageType,
} from '../data/outreach'
import { useOutreachPortal } from '../portal'
import { samplePages, parseInventorySheet, type ParsedPageRow, ensureInstagramPage, instagramPageIndex, PageNeedsPlaceError, PageStateUnknownError } from '../data/sheet'
import { canonicalState } from '@/lib/demos/nerve-main-states'
import StateSelect from './StateSelect'

interface EditableRow extends ParsedPageRow {
  rid: number
  include: boolean
}

let RID = 0

const isUnrecognisedState = (state: string) => canonicalState(state) === null
function toEditable(p: ParsedPageRow): EditableRow {
  return { rid: RID++, include: true, ...p, state: canonicalState(p.state) ?? p.state }
}

const BLANK: ParsedPageRow = {
  handle: '', displayName: '', geography: '', state: '', type: 'state',
  followerTier: '1', inventoryPosts: 0, inventoryStories: 0, postsDone: 0, assignedCampaigns: [],
}

export default function ImportPagesDialog({ onClose }: { onClose: () => void }) {
  const { campaigns, pages } = useOutreachData()
  const portal = useOutreachPortal()
  const fileRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<'file' | 'edit' | 'done'>('file')
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<EditableRow[]>([])
  const [detectedCampaigns, setDetectedCampaigns] = useState<string[]>([])
  const [createCampaigns, setCreateCampaigns] = useState(true)
  const [result, setResult] = useState<{ pages: number; reused: number; campaigns: number; skipped: string[] } | null>(null)

  const includedCount = useMemo(() => rows.filter(r => r.include).length, [rows])
  const unrecognisedCount = useMemo(() => rows.filter(r => r.include && isUnrecognisedState(r.state)).length, [rows])

  async function onFile(file: File) {
    setBusy(true)
    setFileName(file.name)
    try {
      const { pages, campaigns: camps } = await parseInventorySheet(file)
      if (pages.length === 0) {
        notify('No page rows detected. Make sure the sheet has an "Inventory", "Posts done" and "… Social Media Pages" header row.')
        setStep('file')
      } else {
        setRows(pages.map(toEditable))
        setDetectedCampaigns(camps)
        setStep('edit')
      }
    } catch (e) {
      notify('Could not read the file: ' + (e instanceof Error ? e.message : 'parse error'))
      setStep('file')
    } finally {
      setBusy(false)
    }
  }

  function patch(rid: number, p: Partial<EditableRow>) {
    setRows(rs => rs.map(r => r.rid === rid ? { ...r, ...p } : r))
  }

  async function commit() {
    setBusy(true)
    const skipped: string[] = []
    let createdPages = 0
    let reusedPages = 0
    const included = rows.filter(r => r.include)
    const pageIdByRow = new Map<number, string>()
    const known = instagramPageIndex(pages)

    for (const r of included) {
      const handle = r.handle.trim()
      if (!handle) { skipped.push('(row with empty handle skipped)'); continue }
      try {
        const { id, created } = await ensureInstagramPage({
          handle,
          geography: r.geography,
          state: r.state,
          type: r.type,
          followerTier: r.followerTier,
          inventoryPosts: r.inventoryPosts,
          inventoryStories: r.inventoryStories,
          notes: r.postsDone ? `Posts done (imported): ${r.postsDone}` : '',
        }, known, portal)
        pageIdByRow.set(r.rid, id)
        if (created) createdPages++
        else reusedPages++
      } catch (e) {
        skipped.push(e instanceof PageNeedsPlaceError
          ? `@${e.handle}: fill in Geography and State, then import again.`
          : e instanceof PageStateUnknownError
            ? `@${e.handle}: "${e.state}" is not an Indian state or union territory — pick its state, then import again.`
            : `@${handle}: ${e instanceof Error ? e.message : 'failed to add'}`)
      }
    }

    let createdCampaigns = 0
    if (createCampaigns) {
      const byCampaign = new Map<string, string[]>()
      for (const r of included) {
        const pid = pageIdByRow.get(r.rid)
        if (!pid) continue
        for (const name of r.assignedCampaigns) {
          const arr = byCampaign.get(name) ?? []
          arr.push(pid)
          byCampaign.set(name, arr)
        }
      }
      const existingByName = new Map(campaigns.map(c => [c.name.trim().toLowerCase(), c]))
      const today = formatLocalDate(new Date())
      for (const [name, pageIds] of byCampaign) {
        const ids = Array.from(new Set(pageIds))
        const existing = existingByName.get(name.trim().toLowerCase())
        try {
          if (existing) {
            const merged = Array.from(new Set([...existing.assignedPageIds, ...ids]))
            await updateCampaign(existing.id, { assignedPageIds: merged })
          } else {
            await addCampaign({
              portal, name, startDate: today, endDate: '', state: '', goal: '', status: 'planning',
              budgetPosts: 0, budgetStories: 0, budgetReels: 0,
              approvers: [], creativeVariants: [], assignedPageIds: ids, assignedCreatorIds: [],
            })
            createdCampaigns++
          }
        } catch (e) {
          skipped.push(`campaign "${name}": ${e instanceof Error ? e.message : 'failed'}`)
        }
      }
    }

    await refreshOutreach().catch(() => {})
    setResult({ pages: createdPages, reused: reusedPages, campaigns: createdCampaigns, skipped })
    setStep('done')
    setBusy(false)
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-6xl max-h-[92cqh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
          <div>
            <h2 className="text-base text-(--c-foreground)">Import Pages via Excel</h2>
            <p className="text-xs text-(--c-muted-foreground)">
              {step === 'edit'
                ? `Review and edit the detected data before importing${fileName ? ` · ${fileName}` : ''}.`
                : 'Upload the master tracking sheet — pages, inventory, geography and campaigns are read automatically.'}
            </p>
          </div>
          <button aria-label="Close" onClick={onClose} className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground)"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {step === 'file' && (
            <div className="text-center py-10">
              <Upload className="w-10 h-10 text-(--c-muted-foreground) mx-auto mb-3" />
              <p className="text-sm text-(--c-foreground) mb-1">Choose your CSV file</p>
              <p className="text-xs text-(--c-muted-foreground) mb-4 max-w-md mx-auto">
                Reads the inventory matrix: page rows grouped under “&lt;City&gt; Social Media Pages” headers,
                “Inventory” like <span className="font-mono">48(P) 24 (S)</span>, “Posts done”, and the campaign columns to the right.
              </p>
              <input ref={fileRef} type="file" accept=".csv" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f) }} />
              <button onClick={() => fileRef.current?.click()} disabled={busy}
                className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-60">
                {busy ? 'Reading…' : 'Select file'}
              </button>
              <button onClick={samplePages} disabled={busy}
                className="ml-2 px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-foreground) hover:bg-(--c-accent)">
                Get a sample file
              </button>
            </div>
          )}

          {step === 'edit' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-xs text-(--c-muted-foreground)">
                  <span className="font-semibold text-(--c-foreground)">{includedCount}</span> of {rows.length} pages selected.
                  Edit any field below — uncheck a row to skip it. “Posts done” is kept in the page’s notes; consumed inventory counts the live posts you add.
                </p>
                <button onClick={() => setRows(rs => [...rs, toEditable(BLANK)])}
                  className="text-xs px-2.5 py-1.5 rounded-[12px] border border-(--c-border) hover:bg-(--c-accent) inline-flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add row
                </button>
              </div>

              {unrecognisedCount > 0 && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-[12px] px-3 py-2 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {unrecognisedCount} row{unrecognisedCount === 1 ? ' has' : 's have'} a state that is not on the list (highlighted). Pick the state —
                  a new page left that way is reported and not added; a page already in the ledger is unaffected.
                </p>
              )}

              <div className="border border-(--c-border) rounded-[12px] overflow-auto max-h-[52cqh]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-(--c-muted)/95 backdrop-blur">
                    <tr className="text-left text-[10px] uppercase tracking-widest text-(--c-muted-foreground)">
                      <th className="px-2 py-2 w-8"></th>
                      <th className="px-2 py-2 min-w-[160px]">Handle</th>
                      <th className="px-2 py-2 min-w-[120px]">Geography</th>
                      <th className="px-2 py-2 min-w-[120px]">State</th>
                      <th className="px-2 py-2">Type</th>
                      <th className="px-2 py-2">Tier</th>
                      <th className="px-2 py-2 w-16">Inv P</th>
                      <th className="px-2 py-2 w-16">Inv S</th>
                      <th className="px-2 py-2 w-20" title="Saved in the page's notes. Consumed inventory counts the live posts you add, not this number.">Posts done (note)</th>
                      <th className="px-2 py-2 min-w-[140px]">Campaigns</th>
                      <th className="px-2 py-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(r => (
                      <tr key={r.rid} className={`border-t border-(--c-border) ${r.include ? '' : 'opacity-40'} ${r.include && isUnrecognisedState(r.state) ? 'bg-amber-50/60' : ''}`}>
                        <td className="px-2 py-1.5">
                          <input type="checkbox" aria-label={`Include ${r.handle}`} checked={r.include} onChange={e => patch(r.rid, { include: e.target.checked })} />
                        </td>
                        <td className="px-2 py-1.5">
                          <input aria-label="handle" className="hub-input py-1 text-xs" value={r.handle}
                            onChange={e => patch(r.rid, { handle: e.target.value })} placeholder="handle" />
                        </td>
                        <td className="px-2 py-1.5">
                          <input aria-label="city" className="hub-input py-1 text-xs" value={r.geography}
                            onChange={e => patch(r.rid, { geography: e.target.value })} placeholder="city" />
                        </td>
                        <td className="px-2 py-1.5">
                          <StateSelect className="hub-input py-1 text-xs" value={r.state}
                            onChange={state => patch(r.rid, { state })} aria-label={`State for ${r.handle || 'new row'}`} />
                        </td>
                        <td className="px-2 py-1.5">
                          <select aria-label="Type" className="hub-input py-1 text-xs" value={r.type}
                            onChange={e => patch(r.rid, { type: e.target.value as PageType })}>
                            <option value="state">State</option>
                            <option value="ru">RU</option>
                          </select>
                        </td>
                        <td className="px-2 py-1.5">
                          <select aria-label="Follower tier" className="hub-input py-1 text-xs" value={r.followerTier}
                            onChange={e => patch(r.rid, { followerTier: e.target.value as FollowerTier })}>
                            {FOLLOWER_TIERS.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-1.5">
                          <input aria-label="Posts in inventory" type="number" min={0} className="hub-input py-1 text-xs" value={r.inventoryPosts}
                            onChange={e => patch(r.rid, { inventoryPosts: Number(e.target.value) || 0 })} />
                        </td>
                        <td className="px-2 py-1.5">
                          <input aria-label="Stories in inventory" type="number" min={0} className="hub-input py-1 text-xs" value={r.inventoryStories}
                            onChange={e => patch(r.rid, { inventoryStories: Number(e.target.value) || 0 })} />
                        </td>
                        <td className="px-2 py-1.5">
                          <input aria-label="Posts done" type="number" min={0} className="hub-input py-1 text-xs" value={r.postsDone}
                            onChange={e => patch(r.rid, { postsDone: Number(e.target.value) || 0 })} />
                        </td>
                        <td className="px-2 py-1.5">
                          {r.assignedCampaigns.length === 0 ? (
                            <span className="text-(--c-muted-foreground)">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {r.assignedCampaigns.map(c => (
                                <span key={c} className="hub-badge bg-orange-50 text-orange-700 text-[10px]">{c}</span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-1.5">
                          <button aria-label={`Remove ${r.handle}`} onClick={() => setRows(rs => rs.filter(x => x.rid !== r.rid))}
                            className="p-1 rounded text-(--c-muted-foreground) hover:bg-rose-50 hover:text-rose-600">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {detectedCampaigns.length > 0 && (
                <label className="flex items-start gap-2 hub-card bg-orange-50/50 border-orange-200 cursor-pointer py-2.5">
                  <input type="checkbox" className="mt-0.5" checked={createCampaigns} onChange={e => setCreateCampaigns(e.target.checked)} />
                  <span className="text-xs text-(--c-foreground)">
                    Also create the <strong>{detectedCampaigns.length}</strong> detected campaign{detectedCampaigns.length === 1 ? '' : 's'} and assign pages
                    <span className="block text-[11px] text-(--c-muted-foreground) mt-0.5">{detectedCampaigns.join(' · ')}</span>
                    <span className="block text-[11px] text-(--c-muted-foreground)">Existing campaigns (matched by name) are updated, not duplicated. Post links still need adding to record metrics.</span>
                  </span>
                </label>
              )}
            </div>
          )}

          {step === 'done' && result && (
            <div className="space-y-3">
              <div className="hub-card bg-emerald-50 border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Imported {result.pages} page{result.pages === 1 ? '' : 's'}
                {result.campaigns > 0 && ` and created ${result.campaigns} campaign${result.campaigns === 1 ? '' : 's'}`}.
                {result.reused > 0 && ` ${result.reused} already in the ledger (left unchanged).`}
              </div>
              {result.skipped.length > 0 && (
                <div className="hub-card bg-amber-50 border-amber-200 text-xs text-amber-900">
                  <p className="flex items-center gap-1.5 font-semibold mb-2"><AlertCircle className="w-4 h-4" /> Skipped {result.skipped.length}</p>
                  <ul className="space-y-0.5 max-h-40 overflow-y-auto font-mono">
                    {result.skipped.slice(0, 40).map((s, i) => <li key={i}>· {s}</li>)}
                    {result.skipped.length > 40 && <li className="text-amber-700">…and {result.skipped.length - 40} more</li>}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between p-4 border-t border-(--c-border)">
          <button onClick={() => step === 'edit' ? setStep('file') : onClose()} disabled={busy}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-60">
            {step === 'edit' ? 'Back' : step === 'done' ? 'Close' : 'Cancel'}
          </button>
          {step === 'edit' && (
            <button onClick={commit} disabled={busy || includedCount === 0}
              className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40">
              {busy ? 'Importing…' : `Import ${includedCount} page${includedCount === 1 ? '' : 's'}`}
            </button>
          )}
          {step === 'done' && (
            <button onClick={onClose}
              className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90">Done</button>
          )}
        </div>
      </div>
    </Overlay>
  )
}
