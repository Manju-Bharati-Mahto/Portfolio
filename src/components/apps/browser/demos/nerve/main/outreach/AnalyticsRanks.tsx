"use client"
import { Ext, saveFile } from '../host'
import { useMemo, useState } from 'react'
import { useOutreachPortal, usePortalState, Link, useIsOutreachAdmin } from '../portal'
import { Download, Plus, Filter as FilterIcon, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react'
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from '../charts'
import { useOutreachData, pageMetrics, campaignMetrics, outreachStates, sameState, toCsv, effectiveViews, isEstimatedViews } from '../data/outreach'
import { TIERS, rangeMetrics, TierChip, fmt } from './analyticsBits'
import { StatusChip } from './AnalyticsCharts'
import { AddPageModal } from './AddPageModal'

export function PagesPerformance() {
  const { pages, posts, campaigns } = useOutreachData()
  const isAdmin = useIsOutreachAdmin()
  const portal = useOutreachPortal()
  const [statusFilter, setStatusFilter] = usePortalState<'all' | 'over-used' | 'on-track' | 'under-used' | 'idle'>('outreach.analytics.pages.status', 'all')
  const [campaignFilter, setCampaignFilter] = usePortalState<string>('outreach.analytics.pages.campaign', '')
  const [stateFilter, setStateFilter] = usePortalState('outreach.analytics.pages.state', '')
  const [from, setFrom] = usePortalState('outreach.analytics.pages.from', '')
  const [to, setTo] = usePortalState('outreach.analytics.pages.to', '')
  const [creating, setCreating] = useState(false)

  const states = useMemo(() => outreachStates(pages, []), [pages])

  const pagesByCampaign = useMemo(() => {
    if (!campaignFilter) return null
    const c = campaigns.find(cc => cc.id === campaignFilter)
    return c ? new Set(c.assignedPageIds) : new Set<string>()
  }, [campaigns, campaignFilter])

  const rangeActive = !!(from || to)

  const rows = useMemo(() => {
    const enriched = pages.map(p => ({
      page: p,
      m: pageMetrics(p, posts),
      range: from || to
        ? rangeMetrics(p.id, posts, from, to)
        : rangeMetrics(p.id, posts, '', ''),
    }))
    return enriched
      .filter(({ page, m }) => {
        if (statusFilter !== 'all' && m.status !== statusFilter) return false
        if (pagesByCampaign && !pagesByCampaign.has(page.id)) return false
        if (stateFilter && !sameState(page.state, stateFilter)) return false
        return true
      })
      .sort((a, b) => b.range.reach - a.range.reach)
  }, [pages, posts, statusFilter, pagesByCampaign, stateFilter, from, to])

  function exportCSV() {
    const header = ['handle', 'geography', 'state', 'type', 'posts', 'reach', 'likes', 'comments', 'eng_rate_pct', 'status']
    const lines = rows.map(({ page, m, range }) => [
      page.handle, page.geography, page.state, page.type,
      range.posts, range.reach, range.likes, range.comments, range.engRate.toFixed(1), m.status,
    ])
    const csv = toCsv([header, ...lines])
    saveFile(`${portal === 'meme' ? 'meme' : 'outreach'}-pages-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv')
  }

  return (
    <div className="space-y-3">
      <div className="hub-card py-3 flex items-center gap-2 flex-wrap">
        <FilterIcon className="w-4 h-4 text-(--c-muted-foreground)" />
        <select aria-label="Status" value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)} className="hub-input py-1.5 text-xs w-36">
          <option value="all">Any status</option>
          <option value="over-used">Over-used</option>
          <option value="on-track">On-track</option>
          <option value="under-used">Under-used</option>
          <option value="idle">Idle</option>
        </select>
        <select aria-label="State" value={stateFilter} onChange={e => setStateFilter(e.target.value)} className="hub-input py-1.5 text-xs w-36">
          <option value="">Any state</option>
          {states.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select aria-label="Campaign" value={campaignFilter} onChange={e => setCampaignFilter(e.target.value)} className="hub-input py-1.5 text-xs w-48">
          <option value="">Any campaign</option>
          {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="text-[11px] text-(--c-muted-foreground) inline-flex items-center gap-1">
          From <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="hub-input py-1 text-xs w-36" />
        </label>
        <label className="text-[11px] text-(--c-muted-foreground) inline-flex items-center gap-1">
          To <input type="date" value={to} onChange={e => setTo(e.target.value)} className="hub-input py-1 text-xs w-36" />
        </label>
        {rangeActive && (
          <button onClick={() => { setFrom(''); setTo('') }}
            className="text-xs px-2 py-1 rounded-[12px] border border-(--c-border) hover:bg-(--c-accent)">
            Clear
          </button>
        )}
        <span className="text-xs text-(--c-muted-foreground)">{rows.length} pages</span>
        {rangeActive && (
          <span className="text-[11px] text-(--c-muted-foreground)">Showing {from || '…'} → {to || '…'}</span>
        )}
        <div className="ml-auto flex items-center gap-2">
          {isAdmin && (
            <button onClick={() => setCreating(true)} className="text-xs px-3 py-1.5 rounded-[12px] bg-orange-600 text-white hover:opacity-90 inline-flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add page
            </button>
          )}
          <button onClick={exportCSV} className="text-xs px-3 py-1.5 rounded-[12px] border border-(--c-border) hover:bg-(--c-accent) inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>
      <div className="hub-card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
              <th className="px-3 py-2">Page</th>
              <th className="px-3 py-2">Geography</th>
              <th className="px-3 py-2">State</th>
              <th className="px-3 py-2 text-right">Posts</th>
              <th className="px-3 py-2 text-right">Reach</th>
              <th className="px-3 py-2 text-right">Likes</th>
              <th className="px-3 py-2 text-right">Comments</th>
              <th className="px-3 py-2 text-right">Eng. rate</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={9} className="px-3 py-12 text-center text-sm text-(--c-muted-foreground)">No pages match these filters.</td></tr>
            ) : rows.map(({ page, m, range }) => (
              <tr key={page.id} className="border-b border-(--c-border) last:border-0 hover:bg-(--c-accent)/40">
                <td className="px-3 py-2.5">
                  <Link to={`/outreach/pages/${page.id}`} className="text-xs font-medium text-(--c-foreground) hover:underline">@{page.handle}</Link>
                </td>
                <td className="px-3 py-2.5 text-xs text-(--c-muted-foreground)">{page.geography}</td>
                <td className="px-3 py-2.5 text-xs text-(--c-muted-foreground)">{page.state}</td>
                <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{range.posts}</td>
                <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{fmt(range.reach)}</td>
                <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{fmt(range.likes)}</td>
                <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{fmt(range.comments)}</td>
                <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{range.engRate.toFixed(1)}%</td>
                <td className="px-3 py-2.5"><StatusChip s={m.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {creating && <AddPageModal onClose={() => setCreating(false)} />}
    </div>
  )
}

export function CampaignsCompare() {
  const { campaigns, posts } = useOutreachData()
  const enriched = useMemo(() => campaigns.map(c => ({ c, m: campaignMetrics(c, posts) })), [campaigns, posts])
  const top3 = useMemo(() => [...enriched].sort((a, b) => b.m.totalReach - a.m.totalReach).slice(0, 3).map(x => x.c.id), [enriched])
  const [selected, setSelected] = useState<string[]>(top3)

  function toggle(id: string) {
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : s.length >= 4 ? s : [...s, id])
  }

  const compared = enriched.filter(x => selected.includes(x.c.id))
  const chartData = compared.map(({ c, m }) => ({
    name: c.name.length > 16 ? c.name.slice(0, 16) + '…' : c.name,
    Reach: m.totalReach,
    Engagement: m.totalEngagement,
    Delivered: m.postsDelivered + m.storiesDelivered + m.reelsDelivered,
  }))

  return (
    <div className="grid grid-cols-1 @5xl:grid-cols-3 gap-5">
      <div className="hub-card @5xl:col-span-1">
        <h2 className="text-sm font-semibold text-(--c-foreground) mb-2">Pick up to 4 campaigns</h2>
        <p className="text-[11px] text-(--c-muted-foreground) mb-3">{selected.length} selected</p>
        <div className="space-y-1 max-h-96 overflow-y-auto">
          {enriched.map(({ c }) => (
            <label key={c.id} className="flex items-center gap-2 px-2 py-1.5 rounded-[12px] hover:bg-(--c-accent) cursor-pointer">
              <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggle(c.id)} />
              <span className="text-xs text-(--c-foreground) truncate">{c.name}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="hub-card @5xl:col-span-2">
        <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Side-by-side comparison</h2>
        {compared.length === 0 ? (
          <p className="text-sm text-(--c-muted-foreground) py-12 text-center">Select campaigns to compare.</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} />
              <YAxis yAxisId="l" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} width={48} />
              <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} width={36} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-card)' }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar yAxisId="l" dataKey="Reach"      fill="#f97316" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="l" dataKey="Engagement" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="r" dataKey="Delivered"  fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

export function BestPosts() {
  const { posts, pages, campaigns } = useOutreachData()
  const [tier, setTier] = usePortalState<'all' | 'high' | 'moderate' | 'low'>('outreach.analytics.best.tier', 'high')
  const [campaignFilter, setCampaignFilter] = usePortalState<string>('outreach.analytics.best.campaign', '')
  const [pageFilter, setPageFilter] = usePortalState<string>('outreach.analytics.best.page', '')
  const [dir, setDir] = usePortalState<'desc' | 'asc'>('outreach.analytics.best.dir', 'desc')

  const scored = useMemo(() => posts.filter(p => p.addedAsLive).map(p => {
    const eng = p.likes + p.comments
    const t: 'high' | 'moderate' | 'low' = eng >= TIERS.high ? 'high' : eng >= TIERS.moderate ? 'moderate' : 'low'
    return { post: p, eng, tier: t }
  }), [posts])

  const filtered = useMemo(() => {
    const out = scored.filter(x => {
      if (tier !== 'all' && x.tier !== tier) return false
      if (campaignFilter && x.post.campaignId !== campaignFilter) return false
      if (pageFilter && x.post.pageId !== pageFilter) return false
      return true
    })
    out.sort((a, b) => dir === 'desc' ? b.eng - a.eng : a.eng - b.eng)
    return out.slice(0, 50)
  }, [scored, tier, campaignFilter, pageFilter, dir])

  return (
    <div className="space-y-3">
      <div className="hub-card py-3 flex items-center gap-2 flex-wrap">
        <span className="text-xs text-(--c-muted-foreground)">Tier:</span>
        {(['all', 'high', 'moderate', 'low'] as const).map(t => (
          <button key={t} onClick={() => setTier(t)}
            className={`text-xs px-3 py-1.5 rounded-[12px] capitalize transition-colors ${
              tier === t ? 'bg-orange-100 text-orange-700 font-medium' : 'border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent)'
            }`}>
            {t}
          </button>
        ))}
        <span className="w-px h-5 bg-(--c-border) mx-1" />
        <FilterIcon className="w-4 h-4 text-(--c-muted-foreground)" />
        <select aria-label="Campaign" value={campaignFilter} onChange={e => setCampaignFilter(e.target.value)} className="hub-input py-1.5 text-xs w-44">
          <option value="">Any campaign</option>
          {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Page" value={pageFilter} onChange={e => setPageFilter(e.target.value)} className="hub-input py-1.5 text-xs w-40">
          <option value="">Any page</option>
          {pages.map(p => <option key={p.id} value={p.id}>@{p.handle}</option>)}
        </select>
        <button onClick={() => setDir(d => d === 'desc' ? 'asc' : 'desc')}
          className="text-xs px-3 py-1.5 rounded-[12px] border border-(--c-border) hover:bg-(--c-accent) inline-flex items-center gap-1.5">
          {dir === 'desc' ? <ArrowDown className="w-3.5 h-3.5" /> : <ArrowUp className="w-3.5 h-3.5" />}
          {dir === 'desc' ? 'Descending' : 'Ascending'}
        </button>
        <span className="text-[11px] text-(--c-muted-foreground) ml-auto">Thresholds: ≥{TIERS.high} = high · ≥{TIERS.moderate} = moderate</span>
      </div>
      <div className="hub-card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Page</th>
              <th className="px-3 py-2">Campaign</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Variant</th>
              <th className="px-3 py-2 text-right">Engagement</th>
              <th className="px-3 py-2 text-right">Reach</th>
              <th className="px-3 py-2">Tier</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-12 text-center text-sm text-(--c-muted-foreground)">No posts in this tier.</td></tr>
            ) : filtered.map(({ post, eng, tier: t }) => {
              const page = pages.find(p => p.id === post.pageId)
              const camp = campaigns.find(c => c.id === post.campaignId)
              return (
                <tr key={post.id} className="border-b border-(--c-border) last:border-0 hover:bg-(--c-accent)/40">
                  <td className="px-3 py-2.5 text-xs">
                    {post.permalink ? (
                      <Ext href={post.permalink} target="_blank" rel="noreferrer"
                        title="Open on Instagram"
                        className="inline-flex items-center gap-1 text-orange-600 hover:underline">
                        {post.date}
                        <ExternalLink className="w-3 h-3" />
                      </Ext>
                    ) : post.date}
                  </td>
                  <td className="px-3 py-2.5 text-xs">{page ? <Link to={`/outreach/pages/${page.id}`} className="hover:underline">@{page.handle}</Link> : '—'}</td>
                  <td className="px-3 py-2.5 text-xs">{camp ? <Link to={`/outreach/campaigns/${camp.id}`} className="hover:underline">{camp.name}</Link> : '—'}</td>
                  <td className="px-3 py-2.5"><span className="hub-badge bg-orange-50 text-orange-700 capitalize">{post.type}</span></td>
                  <td className="px-3 py-2.5 text-xs text-(--c-muted-foreground)">{post.creativeVariant ?? '—'}</td>
                  <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums">{fmt(eng)}</td>
                  <td className="px-3 py-2.5 text-right text-xs font-mono tabular-nums"
                    title={isEstimatedViews(post) ? 'Estimated reach: likes × 20 — static posts and carousels have no view count' : undefined}>
                    {isEstimatedViews(post) && <span className="text-(--c-muted-foreground)">~</span>}{fmt(effectiveViews(post))}
                  </td>
                  <td className="px-3 py-2.5"><TierChip t={t} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
