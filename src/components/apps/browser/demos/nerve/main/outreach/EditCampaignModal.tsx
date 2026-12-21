"use client"
import { Overlay } from '../host'
import { useMemo, useState } from 'react'
import { X, Sparkles } from 'lucide-react'
import { updateCampaign, recommendPages, PAGE_CONTENT_PREFERENCES, type Campaign, type OutreachPage, type OutreachCreator, type Post } from '../data/outreach'

const BUDGET_MAX = 100000

function toBudget(raw: string): number {
  return Math.min(BUDGET_MAX, Math.max(0, Math.floor(Number(raw) || 0)))
}

export function EditCampaignModal({ campaign, pages, creators, posts, onClose }: {
  campaign: Campaign
  pages: OutreachPage[]
  creators: OutreachCreator[]
  posts: Post[]
  onClose: () => void
}) {
  const [budgetPosts, setBudgetPosts] = useState(campaign.budgetPosts)
  const [budgetStories, setBudgetStories] = useState(campaign.budgetStories)
  const [budgetReels, setBudgetReels] = useState(campaign.budgetReels)
  const [variantsRaw, setVariantsRaw] = useState(campaign.creativeVariants.join(', '))
  const [pageIds, setPageIds] = useState<string[]>(campaign.assignedPageIds)
  const [creatorIds, setCreatorIds] = useState<string[]>(campaign.assignedCreatorIds)
  const [query, setQuery] = useState('')
  const [creatorQuery, setCreatorQuery] = useState('')
  const [recPref, setRecPref] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = pages.filter(p => !q || p.handle.toLowerCase().includes(q) || p.geography.toLowerCase().includes(q))
    return [...list].sort((a, b) => Number(pageIds.includes(b.id)) - Number(pageIds.includes(a.id)) || a.handle.localeCompare(b.handle))
    // Ticked ones come first when the list opens or is searched, but do not jump while ticking
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, query])

  const filteredCreators = useMemo(() => {
    const q = creatorQuery.trim().toLowerCase()
    const list = creators.filter(c => !q || c.handle.toLowerCase().includes(q) || c.geography.toLowerCase().includes(q))
    return [...list].sort((a, b) => Number(creatorIds.includes(b.id)) - Number(creatorIds.includes(a.id)) || a.handle.localeCompare(b.handle))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creators, creatorQuery])

  const recommendations = useMemo(
    () => recommendPages(pages, posts, {
      campaignState: campaign.state,
      preference: recPref || undefined,
      excludeIds: new Set(pageIds),
      limit: 5,
    }),
    [pages, posts, campaign.state, recPref, pageIds],
  )

  function toggle(id: string) {
    setPageIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id])
  }
  function toggleCreator(id: string) {
    setCreatorIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id])
  }

  async function save() {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await updateCampaign(campaign.id, {
        budgetPosts, budgetStories, budgetReels,
        creativeVariants: variantsRaw.split(',').map(s => s.trim()).filter(Boolean),
        assignedPageIds: pageIds,
        assignedCreatorIds: creatorIds,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.')
      setSaving(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in" onClick={() => { if (!saving) onClose() }}>
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-2xl max-h-[90cqh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
          <div>
            <h2 className="text-base text-(--c-foreground)">Edit “{campaign.name}”</h2>
            <p className="text-xs text-(--c-muted-foreground)">Pages, creators, post/story/reel budgets and creative variants.</p>
          </div>
          <button aria-label="Close" onClick={onClose} disabled={saving} className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground) disabled:opacity-40"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-(--c-muted-foreground) mb-2">Budget (inventory units)</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="hub-label">Posts</label>
                <input aria-label="Posts" type="number" min={0} max={BUDGET_MAX} step={1} className="hub-input" value={budgetPosts}
                  onChange={e => setBudgetPosts(toBudget(e.target.value))} />
              </div>
              <div>
                <label className="hub-label">Stories</label>
                <input aria-label="Stories" type="number" min={0} max={BUDGET_MAX} step={1} className="hub-input" value={budgetStories}
                  onChange={e => setBudgetStories(toBudget(e.target.value))} />
              </div>
              <div>
                <label className="hub-label">Reels</label>
                <input aria-label="Reels" type="number" min={0} max={BUDGET_MAX} step={1} className="hub-input" value={budgetReels}
                  onChange={e => setBudgetReels(toBudget(e.target.value))} />
              </div>
            </div>
          </div>

          <div>
            <label className="hub-label">Creative variants (comma-separated)</label>
            <input aria-label="Creative variants (comma-separated)" className="hub-input" value={variantsRaw} onChange={e => setVariantsRaw(e.target.value)}
              placeholder="set_1, set_2, garud, drone" />
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">Removing a variant doesn’t touch posts already tagged with it.</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-(--c-muted-foreground)">
                Pages <span className="font-normal normal-case tracking-normal">— {pageIds.length} assigned</span>
              </p>
              <input aria-label="Filter pages…" value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter pages…" className="hub-input py-1 text-xs w-48" />
            </div>

            <div className="mb-3 rounded-[12px] border border-amber-200 bg-amber-50/60 p-2.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-700 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Recommended pages
                </p>
                <select aria-label="Content preference" value={recPref} onChange={e => setRecPref(e.target.value)}
                  title="Match recommendations to a content preference"
                  className="hub-input py-1 text-[11px] w-40">
                  <option value="">Any content</option>
                  {PAGE_CONTENT_PREFERENCES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              {recommendations.length === 0 ? (
                <p className="text-[11px] text-(--c-muted-foreground)">
                  No recommendations yet — set the campaign’s state, add pages with post history, or pick a content preference.
                </p>
              ) : (
                <div className="space-y-1">
                  {recommendations.map(r => (
                    <div key={r.page.id} className="flex items-center gap-2 text-xs">
                      <button type="button" onClick={() => toggle(r.page.id)}
                        className="px-1.5 py-0.5 rounded border border-amber-300 bg-(--nv-surface) text-amber-700 hover:bg-amber-100 text-[11px] font-medium shrink-0">
                        + Add
                      </button>
                      <span className="font-medium text-(--c-foreground) shrink-0">@{r.page.handle}</span>
                      <span className="text-(--c-muted-foreground) truncate">
                        {r.stateMatch && <span className="text-emerald-600">{campaign.state}</span>}
                        {r.prefMatch && <span>{r.stateMatch ? ' · ' : ''}{recPref}</span>}
                        {(r.stateMatch || r.prefMatch) && ' · '}
                        avg reach {r.avgReach.toLocaleString('en-IN')}
                        {r.postsConsidered > 0 ? ` (${r.postsConsidered} post${r.postsConsidered === 1 ? '' : 's'})` : ' (no history)'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-(--c-border) rounded-[12px] max-h-56 overflow-y-auto divide-y divide-(--c-border)">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-xs text-(--c-muted-foreground) text-center">No pages match.</p>
              ) : filtered.map(p => (
                <label key={p.id} className="flex items-center gap-3 px-3 py-2 hover:bg-(--c-accent) cursor-pointer">
                  <input type="checkbox" checked={pageIds.includes(p.id)} onChange={() => toggle(p.id)} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-(--c-foreground) truncate">@{p.handle}</p>
                    <p className="text-[11px] text-(--c-muted-foreground) truncate">{p.geography} · {p.type}</p>
                  </div>
                </label>
              ))}
            </div>
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">Unassigning a page keeps its posts attributed to the campaign; it just leaves the delivery table.</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-(--c-muted-foreground)">
                Creators <span className="font-normal normal-case tracking-normal">— {creatorIds.length} assigned</span>
              </p>
              <input aria-label="Filter creators…" value={creatorQuery} onChange={e => setCreatorQuery(e.target.value)} placeholder="Filter creators…" className="hub-input py-1 text-xs w-48" />
            </div>
            <div className="border border-(--c-border) rounded-[12px] max-h-56 overflow-y-auto divide-y divide-(--c-border)">
              {filteredCreators.length === 0 ? (
                <p className="px-3 py-6 text-xs text-(--c-muted-foreground) text-center">
                  {creators.length === 0 ? 'No creators yet — add them in the Creators panel first.' : 'No creators match.'}
                </p>
              ) : filteredCreators.map(c => (
                <label key={c.id} className="flex items-center gap-3 px-3 py-2 hover:bg-(--c-accent) cursor-pointer">
                  <input type="checkbox" checked={creatorIds.includes(c.id)} onChange={() => toggleCreator(c.id)} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-(--c-foreground) truncate">@{c.handle}</p>
                    <p className="text-[11px] text-(--c-muted-foreground) truncate">{c.geography} · {c.type} · Tier {c.followerTier}</p>
                  </div>
                </label>
              ))}
            </div>
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">Linked creators show on the campaign and in its exported report. Attribute a creator’s post to the campaign via “Add live posts”.</p>
          </div>
        </div>

        {error && <div className="px-4 py-2 text-xs text-rose-700 bg-rose-50 border-t border-rose-200">{error}</div>}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border)">
          <button onClick={onClose} disabled={saving}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">Cancel</button>
          <button onClick={save} disabled={saving}
            className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
