"use client"
import { Overlay } from '../host'
import { useMemo, useState } from 'react'
import { useOutreachPortal } from '../portal'
import { X } from 'lucide-react'
import { useOutreachData, addCampaign, type Campaign } from '../data/outreach'
import StateSelect from './StateSelect'
import { MAX_BUDGET, toBudget } from '../data/sheet'

export function CreateCampaignModal({
  pages, creators, onClose, onCreated,
}: {
  pages: ReturnType<typeof useOutreachData>['pages']
  creators: ReturnType<typeof useOutreachData>['creators']
  onClose: () => void
  onCreated: (campaign: Campaign) => void
}) {
  const portal = useOutreachPortal()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '', startDate: '', state: '', goal: '',
    budgetPosts: 0, budgetStories: 0, budgetReels: 0,
    variantsRaw: 'set_1, set_2',
    pageIds: [] as string[],
    creatorIds: [] as string[],
    approversRaw: 'Outreach Manager',
  })
  const [pageQuery, setPageQuery] = useState('')
  const [creatorQuery, setCreatorQuery] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const filteredPages = useMemo(() => {
    const q = pageQuery.trim().toLowerCase()
    return pages.filter(p => !q || p.handle.toLowerCase().includes(q) || p.geography.toLowerCase().includes(q))
  }, [pages, pageQuery])

  const filteredCreators = useMemo(() => {
    const q = creatorQuery.trim().toLowerCase()
    return creators.filter(c => !q || c.handle.toLowerCase().includes(q) || c.geography.toLowerCase().includes(q))
  }, [creators, creatorQuery])

  function togglePage(id: string) {
    setForm(f => ({ ...f, pageIds: f.pageIds.includes(id) ? f.pageIds.filter(x => x !== id) : [...f.pageIds, id] }))
  }

  function toggleCreator(id: string) {
    setForm(f => ({ ...f, creatorIds: f.creatorIds.includes(id) ? f.creatorIds.filter(x => x !== id) : [...f.creatorIds, id] }))
  }

  async function submit() {
    if (submitting) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      const created = await addCampaign({
        portal,
        name: form.name.trim(),
        startDate: form.startDate,
        endDate: '',
        state: form.state.trim(),
        goal: form.goal.trim(),
        status: 'planning',
        budgetPosts: form.budgetPosts,
        budgetStories: form.budgetStories,
        budgetReels: form.budgetReels,
        approvers: form.approversRaw.split(',').map(s => s.trim()).filter(Boolean),
        creativeVariants: form.variantsRaw.split(',').map(s => s.trim()).filter(Boolean),
        assignedPageIds: form.pageIds,
        assignedCreatorIds: form.creatorIds,
      })
      onCreated(created)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create campaign.')
      setSubmitting(false)
    }
  }

  const canStep1 = !!form.name.trim() && !!form.startDate
  const canStep2 = form.budgetPosts + form.budgetStories + form.budgetReels > 0

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-2xl max-h-[90cqh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
          <div>
            <h2 className="text-base text-(--c-foreground)">New campaign</h2>
            <p className="text-xs text-(--c-muted-foreground)">Step {step} of 4</p>
          </div>
          <button aria-label="Close" onClick={onClose} className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground)"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex border-b border-(--c-border)">
          {['Basics', 'Budget', 'Pages & Creators', 'Variants & Approvers'].map((label, i) => (
            <div key={label} className={`flex-1 px-3 py-2 text-center text-[11px] uppercase tracking-widest border-b-2 transition-colors ${
              step === i + 1 ? 'border-orange-600 text-orange-700' : i + 1 < step ? 'border-emerald-500 text-emerald-700' : 'border-transparent text-(--c-muted-foreground)'
            }`}>
              {i + 1}. {label}
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {step === 1 && (
            <>
              <div>
                <label className="hub-label">Name *</label>
                <input aria-label="Name" className="hub-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Tech Expo April" />
              </div>
              <div>
                <label className="hub-label">Start date *</label>
                <input aria-label="Start date" type="date" className="hub-input" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div>
                <label className="hub-label">State</label>
                <StateSelect value={form.state} onChange={state => setForm(f => ({ ...f, state }))}
                  allowEmpty="Not tied to one state" aria-label="State" />
              </div>
              <div>
                <label className="hub-label">Description</label>
                <textarea aria-label="Description" className="hub-input resize-none" rows={3} value={form.goal} onChange={e => setForm(f => ({ ...f, goal: e.target.value }))}
                  placeholder="Optional — e.g. 500k reach, 2% engagement rate" />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-xs text-(--c-muted-foreground) mb-2">Budget = inventory units this campaign should consume across all assigned pages.</p>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="hub-label">Posts</label>
                  <input aria-label="Posts" type="number" min={0} max={MAX_BUDGET} step={1} className="hub-input" value={form.budgetPosts}
                    onChange={e => setForm(f => ({ ...f, budgetPosts: toBudget(e.target.value) }))} />
                </div>
                <div>
                  <label className="hub-label">Stories</label>
                  <input aria-label="Stories" type="number" min={0} max={MAX_BUDGET} step={1} className="hub-input" value={form.budgetStories}
                    onChange={e => setForm(f => ({ ...f, budgetStories: toBudget(e.target.value) }))} />
                </div>
                <div>
                  <label className="hub-label">Reels</label>
                  <input aria-label="Reels" type="number" min={0} max={MAX_BUDGET} step={1} className="hub-input" value={form.budgetReels}
                    onChange={e => setForm(f => ({ ...f, budgetReels: toBudget(e.target.value) }))} />
                </div>
              </div>
              <div className="hub-card bg-orange-50 border-orange-200 text-xs text-orange-900 py-2">
                Total budget: <strong>{form.budgetPosts + form.budgetStories + form.budgetReels}</strong> units across {form.pageIds.length + form.creatorIds.length || '—'} pages + creators
              </div>
              {!canStep2 && (
                <p className="text-[11px] text-(--c-muted-foreground)">Enter at least one post, story or reel to continue (whole numbers, up to {MAX_BUDGET.toLocaleString('en-IN')} each).</p>
              )}
            </>
          )}

          {step === 3 && (
            <>
              {form.pageIds.length + form.creatorIds.length === 0 && (
                <p className="text-[11px] text-(--c-muted-foreground)">
                  Nothing selected yet — that’s fine; you can assign pages and creators later from the campaign’s Edit.
                </p>
              )}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-(--c-muted-foreground)">
                    Pages <span className="font-normal normal-case tracking-normal">— {form.pageIds.length} of {pages.length} selected</span>
                  </p>
                  <input aria-label="Filter pages…" value={pageQuery} onChange={e => setPageQuery(e.target.value)} placeholder="Filter pages…" className="hub-input py-1 text-xs w-48" />
                </div>
                <div className="border border-(--c-border) rounded-[12px] max-h-48 overflow-y-auto divide-y divide-(--c-border)">
                  {filteredPages.length === 0 ? (
                    <p className="px-3 py-6 text-xs text-(--c-muted-foreground) text-center">No pages match.</p>
                  ) : filteredPages.map(p => (
                    <label key={p.id} className="flex items-center gap-3 px-3 py-2 hover:bg-(--c-accent) cursor-pointer">
                      <input type="checkbox" checked={form.pageIds.includes(p.id)} onChange={() => togglePage(p.id)} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-(--c-foreground) truncate">@{p.handle}</p>
                        <p className="text-[11px] text-(--c-muted-foreground) truncate">{p.geography} · {p.type}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-(--c-muted-foreground)">
                    Creators <span className="font-normal normal-case tracking-normal">— {form.creatorIds.length} of {creators.length} selected</span>
                  </p>
                  <input aria-label="Filter creators…" value={creatorQuery} onChange={e => setCreatorQuery(e.target.value)} placeholder="Filter creators…" className="hub-input py-1 text-xs w-48" />
                </div>
                <div className="border border-(--c-border) rounded-[12px] max-h-48 overflow-y-auto divide-y divide-(--c-border)">
                  {filteredCreators.length === 0 ? (
                    <p className="px-3 py-6 text-xs text-(--c-muted-foreground) text-center">
                      {creators.length === 0 ? 'No creators yet — add them from the Creators page.' : 'No creators match.'}
                    </p>
                  ) : filteredCreators.map(c => (
                    <label key={c.id} className="flex items-center gap-3 px-3 py-2 hover:bg-(--c-accent) cursor-pointer">
                      <input type="checkbox" checked={form.creatorIds.includes(c.id)} onChange={() => toggleCreator(c.id)} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-(--c-foreground) truncate">@{c.handle}</p>
                        <p className="text-[11px] text-(--c-muted-foreground) truncate">{c.geography} · {c.type}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div>
                <label className="hub-label">Creative variants (comma-separated)</label>
                <input aria-label="Creative variants (comma-separated)" className="hub-input" value={form.variantsRaw}
                  onChange={e => setForm(f => ({ ...f, variantsRaw: e.target.value }))}
                  placeholder="set_1, set_2, garud, drone" />
                <p className="text-[11px] text-(--c-muted-foreground) mt-1">Variants tag each post so you can compare which creative pulled best.</p>
              </div>
              <div>
                <label className="hub-label">Approvers (comma-separated)</label>
                <input aria-label="Approvers (comma-separated)" className="hub-input" value={form.approversRaw}
                  onChange={e => setForm(f => ({ ...f, approversRaw: e.target.value }))}
                  placeholder="Outreach Manager, Brand Lead" />
              </div>
              <div className="hub-card bg-(--c-muted) text-xs space-y-1">
                <p><strong>{form.name}</strong> · {form.startDate}{form.state && ` · ${form.state}`}</p>
                <p>{form.budgetPosts} posts · {form.budgetStories} stories · {form.budgetReels} reels</p>
                <p>{form.pageIds.length} pages · {form.creatorIds.length} creators · {form.variantsRaw.split(',').filter(Boolean).length} variants</p>
              </div>
            </>
          )}
        </div>

        {submitError && (
          <div className="px-4 py-2 text-xs text-rose-700 bg-rose-50 border-t border-rose-200">{submitError}</div>
        )}
        <div className="flex items-center justify-between p-4 border-t border-(--c-border)">
          <button onClick={() => step > 1 ? setStep(step - 1) : onClose()}
            disabled={submitting}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">
            {step > 1 ? 'Back' : 'Cancel'}
          </button>
          {step < 4 ? (
            <button onClick={() => setStep(step + 1)}
              disabled={(step === 1 && !canStep1) || (step === 2 && !canStep2)}
              className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed">
              Next
            </button>
          ) : (
            <button onClick={submit}
              disabled={submitting}
              className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed">
              {submitting ? 'Creating…' : 'Create campaign'}
            </button>
          )}
        </div>
      </div>
    </Overlay>
  )
}
