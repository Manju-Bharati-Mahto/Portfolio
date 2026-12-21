"use client"
import { Overlay } from '../host'
import { useRef, useState } from 'react'
import { useOutreachPortal } from '../portal'
import { X, Upload, CheckCircle, AlertCircle } from 'lucide-react'
import { useOutreachData, addCampaign, updateCampaign, addLivePostsByUrl, refreshOutreach, formatLocalDate, type Campaign } from '../data/outreach'
import { parseCampaignSheet, sampleCampaigns } from '../data/sheet'
import { canonicalState } from '@/lib/demos/nerve-main-states'
import { budgetProblem, isRealIsoDate, ensureInstagramPage, instagramPageIndex, handleKey, PageNeedsPlaceError, PageStateUnknownError } from '../data/sheet'

interface ImportOutcome {
  campaignsCreated: number
  campaignsUpdated: number
  pagesAssigned: number
  pagesCreated: number
  postsAdded: number
  skipped: string[]
}

export function ImportCampaignsModal({ onClose }: { onClose: () => void }) {
  const { campaigns, pages } = useOutreachData()
  const portal = useOutreachPortal()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [done, setDone] = useState<ImportOutcome | null>(null)

  async function onFile(file: File) {
    setBusy(true)
    const outcome: ImportOutcome = {
      campaignsCreated: 0, campaignsUpdated: 0, pagesAssigned: 0, pagesCreated: 0, postsAdded: 0, skipped: [],
    }
    try {
      setProgress('Reading sheet…')
      const { campaigns: groups, warnings } = await parseCampaignSheet(file)
      outcome.skipped.push(...warnings)
      if (groups.length === 0) {
        outcome.skipped.push('No campaigns found — the sheet needs at least a campaign-name column.')
        setDone(outcome)
        return
      }

      const campaignByName = new Map(campaigns.map(c => [c.name.trim().toLowerCase(), c]))
      const pageIdByHandle = instagramPageIndex(pages)

      for (const g of groups) {
        try {
          const existing = campaignByName.get(g.name.trim().toLowerCase())

          const problems: string[] = []
          const badDate = !!g.startDate && !isRealIsoDate(g.startDate)
          if (badDate && !existing) problems.push(`start date ${g.startDate} is not a real date`)
          for (const [label, n] of [['Posts', g.budgetPosts], ['Stories', g.budgetStories], ['Reels', g.budgetReels]] as const) {
            const p = budgetProblem(label, n)
            if (p) problems.push(p)
          }
          if (problems.length > 0) {
            outcome.skipped.push(`"${g.name}" — not imported: ${problems.join('; ')}. Fix the sheet and upload it again.`)
            continue
          }
          if (badDate) outcome.skipped.push(`"${g.name}" — start date ${g.startDate} is not a real date; kept the campaign's current start date.`)

          const campaignState = canonicalState(g.state)
          if (campaignState === null) {
            outcome.skipped.push(`"${g.name}" — State "${g.state}" is not an Indian state or union territory; ${existing ? "kept the campaign's current state" : 'saved the campaign without a state'}. Fix the sheet or pick the state on the campaign.`)
          }

          const rows: { pageId: string; handle: string; variant: string; links: string[] }[] = []
          for (const row of g.pages) {
            try {
              if (!pageIdByHandle.has(handleKey(row.handle))) {
                setProgress(`"${g.name}" — creating page @${row.handle}…`)
              }
              const { id, created } = await ensureInstagramPage({
                handle: row.handle, geography: g.state, state: g.state,
                type: 'state', followerTier: '3',
                inventoryPosts: 0, inventoryStories: 0,
                notes: `Created by campaign import (${g.name})`,
              }, pageIdByHandle, portal)
              if (created) outcome.pagesCreated++
              rows.push({ pageId: id, handle: row.handle, variant: row.variant, links: row.links })
            } catch (err) {
              outcome.skipped.push(err instanceof PageNeedsPlaceError
                ? `"${g.name}" — @${err.handle} not added: it is a new page and the sheet gives this campaign no State. Add a State column (or add the page on All Pages) and upload again — the campaign is updated, not duplicated.`
                : err instanceof PageStateUnknownError
                  ? `"${g.name}" — @${err.handle} not added: it is a new page and "${err.state}" is not an Indian state or union territory. Fix the State cell (or add the page on All Pages) and upload again.`
                  : `"${g.name}" — @${row.handle} not added: ${err instanceof Error ? err.message : 'failed'}`)
            }
          }

          setProgress(`"${g.name}" — saving campaign…`)
          let campaign: Campaign
          if (existing) {
            const patch: Partial<Campaign> = {
              assignedPageIds: Array.from(new Set([...existing.assignedPageIds, ...rows.map(r => r.pageId)])),
              creativeVariants: Array.from(new Set([...existing.creativeVariants, ...g.variants])),
            }
            if (g.startDate && !badDate) patch.startDate = g.startDate
            if (campaignState) patch.state = campaignState
            if (g.goal) patch.goal = g.goal
            if (g.budgetPosts) patch.budgetPosts = g.budgetPosts
            if (g.budgetStories) patch.budgetStories = g.budgetStories
            if (g.budgetReels) patch.budgetReels = g.budgetReels
            await updateCampaign(existing.id, patch)
            campaign = { ...existing, ...patch }
            outcome.campaignsUpdated++
          } else {
            const startDate = g.startDate || formatLocalDate(new Date())
            campaign = await addCampaign({
              portal, name: g.name, startDate, endDate: '',
              state: campaignState ?? '', goal: g.goal, status: 'planning',
              budgetPosts: g.budgetPosts, budgetStories: g.budgetStories, budgetReels: g.budgetReels,
              approvers: ['Outreach Manager'], creativeVariants: g.variants,
              assignedPageIds: rows.map(r => r.pageId), assignedCreatorIds: [],
            })
            outcome.campaignsCreated++
          }
          campaignByName.set(g.name.trim().toLowerCase(), campaign)
          outcome.pagesAssigned += rows.length

          for (const row of rows) {
            if (row.links.length === 0) continue
            setProgress(`"${g.name}" — fetching ${row.links.length} post link${row.links.length === 1 ? '' : 's'} for @${row.handle}…`)
            try {
              const res = await addLivePostsByUrl({
                urls: row.links, pageId: row.pageId, campaignId: campaign.id,
                creativeVariant: row.variant || undefined,
              })
              outcome.postsAdded += res.posts.length
              for (const s of res.skipped) outcome.skipped.push(`@${row.handle}: ${s.url} — ${s.reason}`)
            } catch (err) {
              outcome.skipped.push(`@${row.handle} (${row.links.length} link${row.links.length === 1 ? '' : 's'}) — ${err instanceof Error ? err.message : 'failed'}`)
            }
          }
        } catch (err) {
          outcome.skipped.push(`"${g.name}" — ${err instanceof Error ? err.message : 'failed'}`)
        }
      }
      if (outcome.pagesCreated > 0) await refreshOutreach().catch(() => {})
      setDone(outcome)
    } catch (err) {
      outcome.skipped.push(err instanceof Error ? err.message : 'Could not read the file.')
      setDone(outcome)
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in" onClick={() => { if (!busy) onClose() }}>
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-lg max-h-full overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
          <div>
            <h2 className="text-base text-(--c-foreground)">Import campaigns from Excel</h2>
            <p className="text-xs text-(--c-muted-foreground)">Campaign details, budgets, variants, pages and their live post links — all from one sheet. This demo reads CSV files.</p>
          </div>
          <button aria-label="Close" onClick={onClose} disabled={busy} className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground) disabled:opacity-40"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-3">
          {!done ? (
            <div className="text-center py-6">
              <Upload className={`w-10 h-10 text-(--c-muted-foreground) mx-auto mb-3 ${busy ? 'animate-pulse' : ''}`} />
              {busy ? (
                <>
                  <p className="text-sm text-(--c-foreground) mb-1">Importing…</p>
                  <p className="text-xs text-(--c-muted-foreground) mb-4">{progress || 'Working…'}</p>
                </>
              ) : (
                <>
                  <p className="text-sm text-(--c-foreground) mb-1">Choose a spreadsheet to upload</p>
                  <p className="text-xs text-(--c-muted-foreground) mb-1">
                    Recognised columns: campaign, start, state, description, posts, stories, reels, variant, page, post links.
                  </p>
                  <p className="text-[11px] text-(--c-muted-foreground) mb-4">
                    One row per page — leave the campaign cells blank on continuation rows .
                    Post links are added as live posts under each page, with made-up figures in this demo.
                    Re-uploading a sheet with an existing campaign name updates that campaign instead of duplicating it.
                  </p>
                </>
              )}
              <input ref={fileRef} type="file" accept=".csv" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f) }} />
              <button onClick={() => fileRef.current?.click()} disabled={busy}
                className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-50">
                {busy ? 'Importing…' : 'Select file'}
              </button>
              <button onClick={sampleCampaigns} disabled={busy}
                className="ml-2 px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-foreground) hover:bg-(--c-accent)">
                Get a sample file
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="hub-card bg-emerald-50 border-emerald-200 text-sm text-emerald-900">
                <p className="flex items-center gap-2 font-semibold"><CheckCircle className="w-4 h-4" /> Import finished</p>
                <ul className="text-xs mt-2 space-y-0.5">
                  <li>· {done.campaignsCreated} campaign{done.campaignsCreated === 1 ? '' : 's'} created{done.campaignsUpdated > 0 && `, ${done.campaignsUpdated} updated`}</li>
                  <li>· {done.pagesAssigned} page assignment{done.pagesAssigned === 1 ? '' : 's'}{done.pagesCreated > 0 && ` (${done.pagesCreated} new page${done.pagesCreated === 1 ? '' : 's'} created)`}</li>
                  <li>· {done.postsAdded} live post{done.postsAdded === 1 ? '' : 's'} added</li>
                </ul>
              </div>
              {done.skipped.length > 0 && (
                <div className="hub-card bg-amber-50 border-amber-200 text-xs text-amber-900">
                  <p className="flex items-center gap-1.5 font-semibold mb-2"><AlertCircle className="w-4 h-4" /> Skipped {done.skipped.length}</p>
                  <ul className="space-y-0.5 max-h-40 overflow-y-auto">
                    {done.skipped.slice(0, 30).map((s, i) => <li key={i}>· {s}</li>)}
                    {done.skipped.length > 30 && <li className="text-amber-700">…and {done.skipped.length - 30} more</li>}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border)">
          <button onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">
            {done ? 'Done' : busy ? 'Importing…' : 'Cancel'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
