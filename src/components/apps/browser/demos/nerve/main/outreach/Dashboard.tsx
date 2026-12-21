"use client"
import { Ext, useAuth } from '../host'
import { useMemo, useState } from 'react'
import { PORTAL_LABEL, useOutreachPortal, usePortalState, Link, useIsOutreachAdmin, useAllStatesLabel } from '../portal'
import PortalTabs from './PortalTabs'
import {
  Megaphone, Send, Calendar as CalendarIcon, BarChart3, FileText, Users, Sparkles,
  TrendingUp, Heart, Eye, MessageCircle, Share2, AlertTriangle, Activity, RefreshCw,
  ExternalLink, MapPin, X, Gauge, Download,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line,
} from '../charts'
import {
  useOutreachData, pageMetrics, campaignMetrics, syncNow, refreshReachNow,
  aggregateTotals, outreachStates, buildPostStateLookup, sameState,
  computeOutreachAlerts, dismissAlert, dailyTrend, formatLocalDate,
} from '../data/outreach'
import { buildDashboardReport, exportDashboardReportPdf } from '../data/report'

type Range = '7d' | '30d' | 'mtd' | 'all'

function rangeStart(range: Range): Date | null {
  const now = new Date()
  if (range === '7d') return new Date(now.getTime() - 7 * 86400_000)
  if (range === '30d') return new Date(now.getTime() - 30 * 86400_000)
  if (range === 'mtd') return new Date(now.getFullYear(), now.getMonth(), 1)
  return null
}

export default function OutreachDashboard() {
  const { profile } = useAuth()
  const portal = useOutreachPortal()
  const { pages, creators, campaigns, posts, dismissedAlertIds } = useOutreachData()
  const isAdmin = useIsOutreachAdmin()
  const allStatesLabel = useAllStatesLabel()
  const [range, setRange] = usePortalState<Range>('outreach.dashboard.range', '30d')
  const [stateFilter, setStateFilter] = usePortalState('outreach.dashboard.state', '')
  const [syncing, setSyncing] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [syncErr, setSyncErr] = useState<string | null>(null)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

  const states = useMemo(() => outreachStates(pages, campaigns), [pages, campaigns])
  const stateOf = useMemo(() => buildPostStateLookup(pages, creators), [pages, creators])
  const statePages = useMemo(() => stateFilter ? pages.filter(p => sameState(p.state, stateFilter)) : pages, [pages, stateFilter])
  const stateCampaigns = useMemo(() => stateFilter ? campaigns.filter(c => sameState(c.state, stateFilter)) : campaigns, [campaigns, stateFilter])

  const mostRecentSync = useMemo(() => {
    const ts = pages
      .map(p => p.lastSyncedAt)
      .filter((x): x is string => !!x)
      .sort()
      .pop()
    return ts ?? null
  }, [pages])

  async function onSyncNow() {
    if (syncing) return
    setSyncing(true)
    setSyncErr(null)
    setSyncMsg(null)
    try {
      const result = await syncNow(undefined, portal)
      setSyncMsg(`Synced ${result.synced_pages} page${result.synced_pages === 1 ? '' : 's'}`)
    } catch (err) {
      setSyncErr(err instanceof Error ? err.message : 'Sync failed.')
    } finally {
      setSyncing(false)
    }
  }

  async function onRefreshReach() {
    if (refreshing) return
    setRefreshing(true)
    setSyncErr(null)
    setSyncMsg(null)
    try {
      const result = await refreshReachNow(portal)
      setSyncMsg(`Reach refreshed for ${result.refreshed} post${result.refreshed === 1 ? '' : 's'}`)
    } catch (err) {
      setSyncErr(err instanceof Error ? err.message : 'Reach refresh failed.')
    } finally {
      setRefreshing(false)
    }
  }

  function onDismissAlert(id: string) {
    dismissAlert(id)
  }

  function onDownloadReport() {
    const report = buildDashboardReport(campaigns, pages, creators, posts, { stateFilter, days: 30 })
    exportDashboardReportPdf(report, PORTAL_LABEL[portal])
  }

  const livePosts = useMemo(() => {
    const live = posts.filter(p => p.addedAsLive)
    return stateFilter ? live.filter(p => sameState(stateOf(p), stateFilter)) : live
  }, [posts, stateFilter, stateOf])

  const filteredPosts = useMemo(() => {
    const start = rangeStart(range)
    const startDay = start ? formatLocalDate(start) : null
    return startDay ? livePosts.filter(p => p.date >= startDay) : livePosts
  }, [livePosts, range])

  const totals = useMemo(() => aggregateTotals(filteredPosts), [filteredPosts])

  const engagementPct = totals.reach ? (totals.engagement / totals.reach) * 100 : 0
  const activeCampaigns = useMemo(() => stateCampaigns.filter(c => c.status === 'active'), [stateCampaigns])

  const topPosts = useMemo(() => {
    return [...filteredPosts]
      .map(p => ({ post: p, score: p.likes + p.comments * 4 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
  }, [filteredPosts])

  const topCampaigns = useMemo(() => {
    return stateCampaigns
      .map(c => ({ c, m: campaignMetrics(c, filteredPosts) }))
      .filter(x => x.m.totalReach > 0 || x.c.status === 'active')
      .sort((a, b) => b.m.totalReach - a.m.totalReach)
      .slice(0, 5)
  }, [stateCampaigns, filteredPosts])

  const topByType = useMemo(() => {
    function topPagesOfType(type: 'state' | 'ru') {
      return statePages.filter(p => p.type === type)
        .map(p => ({ page: p, m: pageMetrics(p, filteredPosts) }))
        .sort((a, b) => b.m.avgEngagement - a.m.avgEngagement)
        .slice(0, 5)
    }
    return { state: topPagesOfType('state'), ru: topPagesOfType('ru') }
  }, [statePages, filteredPosts])

  const creatorSummary = useMemo(() => {
    const byType = { state: 0, ru: 0 }
    const byTier: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 }
    for (const c of creators) {
      byType[c.type]++
      byTier[c.followerTier] = (byTier[c.followerTier] ?? 0) + 1
    }
    return { byType, byTier, total: creators.length }
  }, [creators])

  const visibleAlerts = useMemo(() => {
    const all = computeOutreachAlerts(campaigns, pages, creators, posts, new Date(), dismissedAlertIds)
    return stateFilter ? all.filter(a => {
      const c = campaigns.find(cc => cc.id === a.campaignId)
      return sameState(c?.state, stateFilter)
    }) : all
  }, [campaigns, pages, creators, posts, stateFilter, dismissedAlertIds])

  const trendData = useMemo(() => dailyTrend(livePosts, 14), [livePosts])

  const inventoryUsage = useMemo(() => {
    let used = 0, total = 0
    for (const p of statePages) {
      const m = pageMetrics(p, posts)
      used += m.postsDone
      total += p.inventoryPosts
    }
    return { used, total, pct: total ? Math.round((used / total) * 100) : 0 }
  }, [statePages, posts])

  const kpiCards = [
    { label: 'Total Reach', value: fmt(totals.reach), sub: 'post views (reach proxy)', icon: Eye, bg: 'bg-orange-50', color: 'text-orange-600' },
    { label: 'Total Views', value: fmt(totals.views), sub: `${totals.posts} live post${totals.posts === 1 ? '' : 's'}`, icon: Activity, bg: 'bg-blue-50', color: 'text-blue-600' },
    { label: 'Total Likes', value: fmt(totals.likes), sub: 'across live posts', icon: Heart, bg: 'bg-rose-50', color: 'text-rose-600' },
    { label: 'Total Comments', value: fmt(totals.comments), sub: 'across live posts', icon: MessageCircle, bg: 'bg-violet-50', color: 'text-violet-600' },
    { label: 'Total Shares', value: fmt(totals.shares), sub: 'where recorded', icon: Share2, bg: 'bg-emerald-50', color: 'text-emerald-600' },
    { label: 'Page Inventory Used', value: `${fmt(inventoryUsage.used)} / ${fmt(inventoryUsage.total)}`, sub: `${inventoryUsage.pct}% of post+reel slots (stories excluded)`, icon: Gauge, bg: 'bg-amber-50', color: 'text-amber-600' },
  ]

  return (
    <div className="animate-fade-in space-y-6">

      {portal === 'outreach' && <PortalTabs />}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
            <Megaphone className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <h1 className="text-2xl text-(--c-foreground)">{PORTAL_LABEL[portal]} Dashboard</h1>
            <p className="text-sm text-(--c-muted-foreground)">
              Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <MapPin className="w-3.5 h-3.5 text-(--c-muted-foreground) absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select aria-label="State" value={stateFilter} onChange={e => setStateFilter(e.target.value)}
              className="hub-input py-1.5 pl-7 text-xs w-40" title="Filter all dashboard data by state">
              <option value="">{allStatesLabel}</option>
              {states.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="inline-flex bg-(--c-card) border border-(--c-border) rounded-[12px] overflow-hidden text-xs">
            {(['7d', '30d', 'mtd', 'all'] as Range[]).map(r => (
              <button key={r} onClick={() => setRange(r)}
                className={`px-3 py-1.5 transition-colors ${range === r ? 'bg-orange-100 text-orange-700 font-medium' : 'text-(--c-muted-foreground) hover:bg-(--c-accent)'}`}>
                {r === '7d' ? 'Last 7d' : r === '30d' ? 'Last 30d' : r === 'mtd' ? 'MTD' : 'All time'}
              </button>
            ))}
          </div>
          {isAdmin && (
            <button onClick={onSyncNow} disabled={syncing || refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-xs font-medium bg-orange-600 text-white hover:opacity-90 disabled:opacity-50">
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing…' : 'Sync now'}
            </button>
          )}
          <button onClick={onDownloadReport}
            title="Download a PDF summary of the last 30 days (respects the state filter)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-xs font-medium border border-(--c-border) hover:bg-(--c-accent)">
            <Download className="w-3.5 h-3.5" />
            Download report
          </button>
          {isAdmin && (
            <button onClick={onRefreshReach} disabled={refreshing || syncing}
              title="Re-pull the latest views/reach for every tracked live post across all pages"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-xs font-medium border border-(--c-border) hover:bg-(--c-accent) disabled:opacity-50">
              <Gauge className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing…' : 'Refresh reach'}
            </button>
          )}
          <span className="text-[11px] text-(--c-muted-foreground)">
            {syncErr
              ? <span className="text-rose-600">{syncErr}</span>
              : mostRecentSync
                ? `Last synced ${formatRelative(mostRecentSync)}`
                : 'Not synced yet'}
            {syncMsg && !syncErr && <span className="text-emerald-600"> · {syncMsg}</span>}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 @3xl:grid-cols-3 @7xl:grid-cols-6 gap-3">
        {kpiCards.map(k => {
          const Icon = k.icon
          return (
            <div key={k.label} className="hub-card flex items-start gap-3 py-3">
              <div className={`w-9 h-9 rounded-[12px] flex items-center justify-center ${k.bg} shrink-0`}>
                <Icon className={`w-4 h-4 ${k.color}`} />
              </div>
              <div className="min-w-0">
                <div className="text-2xl text-(--c-foreground) leading-none">{k.value}</div>
                <div className="text-xs font-medium text-(--c-foreground) mt-1">{k.label}</div>
                <div className="text-[11px] text-(--c-muted-foreground)">{k.sub}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-3">
        <div className="hub-card py-4">
          <div className="flex items-center gap-2 mb-1">
            <Heart className="w-4 h-4 text-rose-500" />
            <h2 className="text-xs font-semibold uppercase tracking-widest text-(--c-muted-foreground)">Engagement overview</h2>
          </div>
          <p className="text-3xl text-(--c-foreground) leading-none">{engagementPct.toFixed(2)}%</p>
          <p className="text-[11px] text-(--c-muted-foreground) mt-1.5">{fmt(totals.engagement)} engagements over {fmt(totals.reach)} reach</p>
        </div>

        <div className="hub-card py-4">
          <div className="flex items-center gap-2 mb-1">
            <Send className="w-4 h-4 text-blue-500" />
            <h2 className="text-xs font-semibold uppercase tracking-widest text-(--c-muted-foreground)">Active campaigns</h2>
          </div>
          <p className="text-3xl text-(--c-foreground) leading-none">{activeCampaigns.length}</p>
          {activeCampaigns.length === 0 ? (
            <p className="text-[11px] text-(--c-muted-foreground) mt-1.5">None running right now.</p>
          ) : (
            <div className="mt-2 space-y-0.5 max-h-20 overflow-y-auto">
              {activeCampaigns.slice(0, 4).map(c => (
                <Link key={c.id} to={`/outreach/campaigns/${c.id}`} className="block text-[11px] text-(--c-foreground) hover:text-orange-600 truncate">· {c.name}</Link>
              ))}
              {activeCampaigns.length > 4 && <p className="text-[11px] text-(--c-muted-foreground)">+{activeCampaigns.length - 4} more</p>}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 @5xl:grid-cols-3 gap-5">
        <div className="hub-card @5xl:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-(--c-foreground) flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-(--c-muted-foreground)" /> Activity (last 14 days)
            </h2>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} tickLine={false} axisLine={false} />
              <YAxis yAxisId="l" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} tickLine={false} axisLine={false} width={28} />
              <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} tickLine={false} axisLine={false} width={42} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-card)' }} />
              <Line yAxisId="l" type="monotone" dataKey="posts" stroke="#f97316" strokeWidth={2} dot={false} name="Posts" />
              <Line yAxisId="r" type="monotone" dataKey="reach" stroke="#3b82f6" strokeWidth={2} dot={false} name="Reach" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="hub-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-(--c-foreground) flex items-center gap-2">
              <AlertTriangle className={`w-4 h-4 ${visibleAlerts.length ? 'text-rose-500' : 'text-(--c-muted-foreground)'}`} /> Alerts
              {visibleAlerts.length > 0 && <span className="hub-badge bg-rose-100 text-rose-700">{visibleAlerts.length}</span>}
            </h2>
            <Link to="/outreach/alerts" className="text-xs text-orange-600 hover:underline">View all</Link>
          </div>
          {visibleAlerts.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) py-6 text-center">All clear — every assigned page has posted.</p>
          ) : (
            <div className="space-y-2">
              {visibleAlerts.slice(0, 6).map(a => (
                <div key={a.id} className="group relative">
                  <Link
                    to={a.subjectKind === 'page' ? `/outreach/pages/${a.subjectId}` : `/outreach/creators/${a.subjectId}`}
                    className="flex items-start gap-2 p-2 pr-8 rounded-[12px] bg-rose-50/60 hover:bg-rose-50 transition-colors">
                    <div className="w-7 h-7 rounded-[12px] flex items-center justify-center shrink-0 text-rose-600 bg-rose-100">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-(--c-foreground) truncate"><span className="font-medium">@{a.handle}</span> hasn’t posted for <span className="font-medium">{a.campaignName}</span></p>
                      <p className="text-[11px] text-rose-600">{a.hoursOverdue}h past the 24h deadline</p>
                    </div>
                  </Link>
                  <button
                    onClick={() => onDismissAlert(a.id)}
                    title="Dismiss this alert"
                    aria-label="Dismiss alert"
                    className="absolute top-1.5 right-1.5 p-1 rounded-[10px] text-(--c-muted-foreground) opacity-0 @max-5xl:opacity-100 group-hover:opacity-100 focus:opacity-100 hover:bg-rose-100 hover:text-rose-600 transition-opacity">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {visibleAlerts.length > 6 && <p className="text-[11px] text-(--c-muted-foreground) px-2">+{visibleAlerts.length - 6} more — see Alerts</p>}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-5">
        <div className="hub-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Top posts</h2>
            <Link to="/outreach/pages" className="text-xs text-orange-600 hover:underline">View all</Link>
          </div>
          {topPosts.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) py-6 text-center">No posts in this window.</p>
          ) : (
            <div className="space-y-2">
              {topPosts.map(({ post, score }) => {
                const page = pages.find(p => p.id === post.pageId)
                const camp = campaigns.find(c => c.id === post.campaignId)
                const body = (
                  <>
                    <span className="hub-badge bg-orange-50 text-orange-700 shrink-0 capitalize">{post.type}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-(--c-foreground) truncate">@{page?.handle ?? '—'}</p>
                      <p className="text-[11px] text-(--c-muted-foreground) truncate">{camp?.name ?? '—'} · {post.date}</p>
                    </div>
                    <span className="text-xs font-mono text-(--c-foreground) tabular-nums">{fmt(score)}</span>
                    {post.permalink && <ExternalLink className="w-3 h-3 text-(--c-muted-foreground) shrink-0" />}
                  </>
                )
                return post.permalink ? (
                  <Ext key={post.id} href={post.permalink} target="_blank" rel="noreferrer"
                    title="Open on Instagram"
                    className="flex items-center gap-3 p-2 rounded-[12px] hover:bg-(--c-accent) transition-colors">
                    {body}
                  </Ext>
                ) : (
                  <div key={post.id} className="flex items-center gap-3 p-2 rounded-[12px] hover:bg-(--c-accent) transition-colors">
                    {body}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="hub-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Top campaigns by reach</h2>
            <Link to="/outreach/campaigns" className="text-xs text-orange-600 hover:underline">View all</Link>
          </div>
          {topCampaigns.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) py-6 text-center">No campaign data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={topCampaigns.map(x => ({ name: x.c.name.length > 14 ? x.c.name.slice(0, 14) + '…' : x.c.name, reach: x.m.totalReach }))}
                margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} tickLine={false} axisLine={false} width={36} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-card)' }} />
                <Bar dataKey="reach" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-5">
        {(['state', 'ru'] as const).map(t => (
          <div key={t} className="hub-card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-(--c-foreground)">Top {t === 'ru' ? 'RU' : 'State'} pages</h2>
              <Link to="/outreach/pages" className="text-xs text-orange-600 hover:underline">All pages</Link>
            </div>
            {topByType[t].length === 0 ? (
              <p className="text-sm text-(--c-muted-foreground) py-6 text-center">No {t === 'ru' ? 'RU' : 'state'} pages yet.</p>
            ) : (
              <div className="space-y-1">
                {topByType[t].map(({ page, m }) => (
                  <Link key={page.id} to={`/outreach/pages/${page.id}`}
                    className="flex items-center gap-3 p-2 rounded-[12px] hover:bg-(--c-accent) transition-colors">
                    <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                      <span className="text-[10px] font-semibold text-orange-700">
                        {page.handle[0]?.toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-(--c-foreground) truncate">@{page.handle}</p>
                      <p className="text-[11px] text-(--c-muted-foreground) truncate">{page.geography} · {fmt(page.followers)} followers</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono tabular-nums text-(--c-foreground)">{fmt(m.avgEngagement)}</p>
                      <p className="text-[10px] text-(--c-muted-foreground)">avg eng/post</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="hub-card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-(--c-foreground) flex items-center gap-2">
            <Users className="w-4 h-4 text-(--c-muted-foreground)" /> Creators directory
          </h2>
          <Link to="/outreach/creators" className="text-xs text-orange-600 hover:underline">Manage creators</Link>
        </div>
        {creatorSummary.total === 0 ? (
          <p className="text-sm text-(--c-muted-foreground) py-6 text-center">
            No creators added yet. <Link to="/outreach/creators" className="text-orange-600 hover:underline">Add your first creator</Link>.
          </p>
        ) : (
          <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
            <div className="hub-card bg-orange-50/40 py-3">
              <p className="text-[10px] uppercase tracking-widest text-(--c-muted-foreground)">Total</p>
              <p className="text-2xl text-(--c-foreground) leading-none mt-1">{creatorSummary.total}</p>
              <p className="text-[11px] text-(--c-muted-foreground) mt-1">creators on file</p>
            </div>
            <div className="hub-card bg-blue-50/40 py-3">
              <p className="text-[10px] uppercase tracking-widest text-(--c-muted-foreground)">State</p>
              <p className="text-2xl text-(--c-foreground) leading-none mt-1">{creatorSummary.byType.state}</p>
              <p className="text-[11px] text-(--c-muted-foreground) mt-1">state-level reach</p>
            </div>
            <div className="hub-card bg-emerald-50/40 py-3">
              <p className="text-[10px] uppercase tracking-widest text-(--c-muted-foreground)">RU</p>
              <p className="text-2xl text-(--c-foreground) leading-none mt-1">{creatorSummary.byType.ru}</p>
              <p className="text-[11px] text-(--c-muted-foreground) mt-1">RU-owned</p>
            </div>
            <div className="hub-card bg-amber-50/40 py-3">
              <p className="text-[10px] uppercase tracking-widest text-(--c-muted-foreground)">By tier</p>
              <div className="flex items-baseline gap-2 mt-1">
                {(['1', '2', '3', '4', '5'] as const).map(t => (
                  <span key={t} className="text-[11px] font-mono tabular-nums text-(--c-foreground)">
                    T{t}: <span className="font-semibold">{creatorSummary.byTier[t] ?? 0}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="hub-card">
        <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Quick actions</h2>
        <div className="grid grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-6 gap-2">
          {[
            { to: '/outreach/campaigns', icon: Send,      label: 'Campaigns' },
            { to: '/outreach/calendar',  icon: CalendarIcon, label: 'Calendar' },
            { to: '/outreach/analytics', icon: BarChart3, label: 'Analytics' },
            { to: '/outreach/pages',     icon: FileText,  label: 'All Pages' },
            { to: '/outreach/creators',  icon: Users,     label: 'Creators' },
            { to: '/outreach/ai',        icon: Sparkles,  label: 'AI Assist' },
          ].map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to}
              className="flex items-center gap-2 p-2.5 rounded-[12px] hover:bg-(--c-accent) transition-colors group">
              <Icon className="w-4 h-4 text-(--c-muted-foreground) group-hover:text-orange-600" />
              <span className="text-sm text-(--c-foreground)">{label}</span>
            </Link>
          ))}
        </div>
      </div>

    </div>
  )
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

function formatRelative(iso: string): string {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diffSec < 60) return 'just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86400)}d ago`
}
