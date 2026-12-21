"use client"
import { ask, notify } from '../host'
import { useMemo, useState } from 'react'
import { usePortalState, Link, useNavigate, useCanEditTab, useOutreachAccess } from '../portal'
import { Send, Plus, Search, X, ChevronRight, Filter as FilterIcon, Trash2, Upload, ArrowDown } from 'lucide-react'
import { useOutreachData, removeCampaign, campaignMetrics, campaignProgressForScope, type Campaign, type CampaignStatus } from '../data/outreach'
import AddLivePostsDialog from './AddLivePostsDialog'
import { CreateCampaignModal } from './CreateCampaignModal'
import { ImportCampaignsModal } from './ImportCampaignsModal'

const STATUS_CFG: Record<CampaignStatus, { label: string; cls: string }> = {
  planning:  { label: 'Planning',  cls: 'bg-blue-100 text-blue-700' },
  active:    { label: 'Active',    cls: 'bg-emerald-100 text-emerald-700' },
  paused:    { label: 'Paused',    cls: 'bg-amber-100 text-amber-700' },
  completed: { label: 'Completed', cls: 'bg-(--c-muted) text-(--c-muted-foreground)' },
}

export default function OutreachCampaigns() {
  const { campaigns, posts, pages, creators } = useOutreachData()
  const { access } = useOutreachAccess()
  const scopeStates = access && !access.admin && access.scope.kind === 'states' ? access.scope.states : null
  const canEdit = useCanEditTab('campaigns')
  const navigate = useNavigate()
  const [view, setView] = usePortalState<'cards' | 'table' | 'state'>('outreach.campaigns.view', 'cards')
  const [search, setSearch] = usePortalState('outreach.campaigns.search', '')
  const [status, setStatus] = usePortalState<CampaignStatus | ''>('outreach.campaigns.status', '')
  const [stateFilter, setStateFilter] = usePortalState('outreach.campaigns.state', '')
  const [stateSort, setStateSort] = usePortalState<'reach' | 'engagement'>('outreach.campaigns.stateSort', 'reach')
  const [creating, setCreating] = useState(false)
  const [importing, setImporting] = useState(false)
  const [livePostsFor, setLivePostsFor] = useState<Campaign | null>(null)

  const enriched = useMemo(
    () => campaigns.map(c => ({
      c, m: campaignMetrics(c, posts),
      scoped: scopeStates ? campaignProgressForScope(c, pages, posts, scopeStates) : null,
    })),
    [campaigns, posts, pages, scopeStates],
  )

  async function confirmDelete(c: Campaign) {
    const linked = posts.filter(p => p.campaignId === c.id).length
    const msg = linked > 0
      ? `Delete "${c.name}"? ${linked} post${linked === 1 ? '' : 's'} attributed to it will be kept but unattributed. This cannot be undone.`
      : `Delete "${c.name}"? This cannot be undone.`
    if (!(await ask(msg))) return
    try { await removeCampaign(c.id) }
    catch (err) { notify(err instanceof Error ? err.message : 'Failed to delete campaign.') }
  }

  const base = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enriched.filter(({ c }) => {
      if (q && !c.name.toLowerCase().includes(q)) return false
      if (status && c.status !== status) return false
      return true
    })
  }, [enriched, search, status])

  const filtered = useMemo(() => {
    const list = stateFilter ? base.filter(({ c }) => (c.state || 'No state') === stateFilter) : base
    return [...list].sort((a, b) => a.c.startDate < b.c.startDate ? 1 : -1)
  }, [base, stateFilter])

  const stateRollup = useMemo(() => {
    const map = new Map<string, { state: string; count: number; reach: number; engagement: number }>()
    for (const { c, m } of base) {
      const key = c.state || 'No state'
      const e = map.get(key) ?? { state: key, count: 0, reach: 0, engagement: 0 }
      e.count++; e.reach += m.totalReach; e.engagement += m.totalEngagement
      map.set(key, e)
    }
    return [...map.values()].sort((a, b) => stateSort === 'reach' ? b.reach - a.reach : b.engagement - a.engagement)
  }, [base, stateSort])

  return (
    <div className="animate-fade-in space-y-5">

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
            <Send className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <h1 className="text-2xl text-(--c-foreground)">Campaigns</h1>
            <p className="text-sm text-(--c-muted-foreground)">Plan, launch, and track outreach campaigns.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-(--c-card) border border-(--c-border) rounded-[12px] overflow-hidden text-xs">
            {([['cards', 'Cards'], ['table', 'Table'], ['state', 'State-wise']] as const).map(([v, label]) => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-1.5 transition-colors ${view === v ? 'bg-orange-100 text-orange-700 font-medium' : 'text-(--c-muted-foreground) hover:bg-(--c-accent)'}`}>
                {label}
              </button>
            ))}
          </div>
          {canEdit && (
            <>
              <button onClick={() => setImporting(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-[12px] text-sm font-medium border border-(--c-border) hover:bg-(--c-accent) transition-colors">
                <Upload className="w-4 h-4" /> Import Excel
              </button>
              <button onClick={() => setCreating(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-[12px] text-sm font-medium bg-orange-600 text-white hover:opacity-90 transition-opacity">
                <Plus className="w-4 h-4" /> New campaign
              </button>
            </>
          )}
        </div>
      </div>

      <div className="hub-card py-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-(--c-muted-foreground) absolute left-3 top-1/2 -translate-y-1/2" />
            <input aria-label="Search campaigns…" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search campaigns…"
              className="hub-input pl-9 py-1.5" />
          </div>
          <FilterIcon className="w-4 h-4 text-(--c-muted-foreground)" />
          <select aria-label="Status" value={status} onChange={e => setStatus(e.target.value as CampaignStatus | '')} className="hub-input py-1.5 text-xs w-32">
            <option value="">Any status</option>
            {Object.entries(STATUS_CFG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          {stateFilter && (
            <button onClick={() => setStateFilter('')}
              className="ml-auto inline-flex items-center gap-1 text-xs px-2 py-1 rounded-[12px] bg-orange-100 text-orange-700 hover:bg-orange-200">
              State: {stateFilter} <X className="w-3 h-3" />
            </button>
          )}
          <span className="text-xs text-(--c-muted-foreground) ml-auto">{filtered.length} of {campaigns.length} campaigns</span>
        </div>
      </div>

      {view === 'state' ? (
        <div className="hub-card p-0 overflow-x-auto">
          <div className="px-4 py-2.5 border-b border-(--c-border) text-[11px] text-(--c-muted-foreground)">
            Reach + engagement by state — click a row to drill into that state’s campaigns.
          </div>
          {stateRollup.length === 0 ? (
            <p className="px-3 py-16 text-center text-sm text-(--c-muted-foreground)">No campaigns match these filters.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
                  <th className="px-3 py-2 w-10">#</th>
                  <th className="px-3 py-2">State</th>
                  <th className="px-3 py-2 text-right">Campaigns</th>
                  <th className="px-3 py-2 text-right">
                    <button onClick={() => setStateSort('reach')}
                      className={`inline-flex items-center gap-1 hover:text-(--c-foreground) ${stateSort === 'reach' ? 'text-orange-600 font-semibold' : ''}`}>
                      Total Reach {stateSort === 'reach' && <ArrowDown className="w-3 h-3" />}
                    </button>
                  </th>
                  <th className="px-3 py-2 text-right">
                    <button onClick={() => setStateSort('engagement')}
                      className={`inline-flex items-center gap-1 hover:text-(--c-foreground) ${stateSort === 'engagement' ? 'text-orange-600 font-semibold' : ''}`}>
                      Total Engagement {stateSort === 'engagement' && <ArrowDown className="w-3 h-3" />}
                    </button>
                  </th>
                  <th className="px-3 py-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {stateRollup.map((s, i) => (
                  <tr key={s.state} onClick={() => { setStateFilter(s.state); setView('cards') }}
                    title={`View ${s.state} campaigns`}
                    className="border-b border-(--c-border) last:border-0 hover:bg-(--c-accent)/40 cursor-pointer transition-colors">
                    <td className="px-3 py-2.5 text-xs text-(--c-muted-foreground) tabular-nums">{i + 1}</td>
                    <td className="px-3 py-2.5 text-xs font-medium text-(--c-foreground)">{s.state}</td>
                    <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{s.count}</td>
                    <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{s.reach.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{s.engagement.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2.5"><ChevronRight className="w-4 h-4 text-(--c-muted-foreground)" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="hub-card text-center py-16">
          <div className="w-12 h-12 rounded-xl bg-orange-50 mx-auto flex items-center justify-center mb-3">
            <Send className="w-6 h-6 text-orange-600" />
          </div>
          <p className="text-sm font-medium text-(--c-foreground)">No campaigns match these filters.</p>
        </div>
      ) : view === 'cards' ? (
        <div className="grid grid-cols-1 @3xl:grid-cols-2 @5xl:grid-cols-3 gap-4">
          {filtered.map(({ c, m, scoped }) => (
            <Link key={c.id} to={`/outreach/campaigns/${c.id}`}
              className="hub-card hover:shadow-md transition-shadow block">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-(--c-foreground) truncate">{c.name}</h3>
                  <p className="text-[11px] text-(--c-muted-foreground)">{c.startDate}{c.endDate && ` → ${c.endDate}`}{c.state && ` · ${c.state}`}</p>
                </div>
                <span className={`hub-badge ${STATUS_CFG[c.status].cls} shrink-0`}>{STATUS_CFG[c.status].label}</span>
              </div>
              <p className="text-xs text-(--c-muted-foreground) mb-3 line-clamp-2">{c.goal || 'No goal set'}</p>

              <div className="mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] uppercase tracking-widest text-(--c-muted-foreground)">Post completion{scoped ? ' · my part' : ''}</span>
                  <span className="text-xs font-mono tabular-nums text-(--c-foreground)">{Math.round((scoped ? scoped.pct : m.pctConsumed) * 100)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-(--c-muted) overflow-hidden">
                  <div className={`h-full ${
                    scoped
                      ? (scoped.pct >= 1 ? 'bg-emerald-500' : scoped.pct >= 0.5 ? 'bg-amber-500' : 'bg-orange-500')
                      : (m.pctConsumed >= 1 ? 'bg-rose-500' : m.pctConsumed >= 0.7 ? 'bg-amber-500' : 'bg-orange-500')}`}
                    style={{ width: `${Math.min(100, (scoped ? scoped.pct : m.pctConsumed) * 100)}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-(--c-border)">
                <div>
                  <p className="text-sm font-mono tabular-nums text-(--c-foreground)">{m.postsDelivered}<span className="text-[10px] text-(--c-muted-foreground)">/{c.budgetPosts}</span></p>
                  <p className="text-[10px] text-(--c-muted-foreground)">Posts</p>
                </div>
                <div>
                  <p className="text-sm font-mono tabular-nums text-(--c-foreground)">{m.storiesDelivered}<span className="text-[10px] text-(--c-muted-foreground)">/{c.budgetStories}</span></p>
                  <p className="text-[10px] text-(--c-muted-foreground)">Stories</p>
                </div>
                <div>
                  <p className="text-sm font-mono tabular-nums text-(--c-foreground)">{m.reelsDelivered}<span className="text-[10px] text-(--c-muted-foreground)">/{c.budgetReels}</span></p>
                  <p className="text-[10px] text-(--c-muted-foreground)">Reels</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                {c.creativeVariants.map(v => (
                  <span key={v} className="hub-badge bg-(--c-muted) text-(--c-muted-foreground) text-[10px]">{v}</span>
                ))}
              </div>
              <p className="text-[11px] text-(--c-muted-foreground) mt-2">
                {c.assignedPageIds.length} pages
                {c.assignedCreatorIds.length > 0 && ` · ${c.assignedCreatorIds.length} creators`} assigned
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="hub-card p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Dates</th>
                <th className="px-3 py-2">State</th>
                <th className="px-3 py-2 text-right">Budget (P/S/R)</th>
                <th className="px-3 py-2 text-right">Pages + Creators</th>
                <th className="px-3 py-2 text-right">Delivered</th>
                <th className="px-3 py-2 text-right">% consumed</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ c, m, scoped }) => (
                <tr key={c.id} className="border-b border-(--c-border) last:border-0 hover:bg-(--c-accent)/40 transition-colors">
                  <td className="px-3 py-2.5">
                    <Link to={`/outreach/campaigns/${c.id}`} className="text-xs font-medium text-(--c-foreground) hover:underline">{c.name}</Link>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-(--c-muted-foreground)">{c.startDate}{c.endDate && ` → ${c.endDate}`}</td>
                  <td className="px-3 py-2.5 text-xs text-(--c-muted-foreground)">{c.state || '—'}</td>
                  <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{c.budgetPosts}/{c.budgetStories}/{c.budgetReels}</td>
                  <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{c.assignedPageIds.length} / {c.assignedCreatorIds.length}</td>
                  <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{m.postsDelivered + m.storiesDelivered + m.reelsDelivered}</td>
                  <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{Math.round((scoped ? scoped.pct : m.pctConsumed) * 100)}%</td>
                  <td className="px-3 py-2.5"><span className={`hub-badge ${STATUS_CFG[c.status].cls}`}>{STATUS_CFG[c.status].label}</span></td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      {canEdit && (
                        <button aria-label="Delete campaign" onClick={() => confirmDelete(c)}
                          title="Delete campaign"
                          className="p-1 rounded-[10px] text-(--c-muted-foreground) hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <ChevronRight className="w-4 h-4 text-(--c-muted-foreground)" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <CreateCampaignModal
          pages={pages}
          creators={creators}
          onClose={() => setCreating(false)}
          onCreated={c => {
            setCreating(false)
            if (c.assignedPageIds.length + c.assignedCreatorIds.length > 0) {
              setLivePostsFor(c)
            } else {
              navigate(`/outreach/campaigns/${c.id}`)
            }
          }}
        />
      )}

      {livePostsFor && (
        <AddLivePostsDialog
          campaign={livePostsFor}
          onClose={() => setLivePostsFor(null)}
        />
      )}

      {importing && <ImportCampaignsModal onClose={() => setImporting(false)} />}

    </div>
  )
}
