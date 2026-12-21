"use client"
import { Ext, ask, notify, useParams } from '../host'
import { useMemo, useState, Fragment } from 'react'
import { Link, useNavigate, BackLink, useCanEditPosts, useCanEditTab, useIsOutreachAdmin } from '../portal'
import MoveToPortalButton from './MoveToPortalButton'
import {
  Users, Calendar, TrendingUp, FileText, Heart, Eye, MessageSquare, Bookmark, Share2,
  ExternalLink, Trash2, Link as LinkIcon, Pencil, AlertTriangle,
} from 'lucide-react'
import {
  LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid,
} from '../charts'
import { useOutreachData, pageMetrics, removePage, removePost, pageOpenUrl, isValidInstagramHandle, formatLocalDate, refreshOutreach, analyzePostPerformance, effectiveViews, isEstimatedViews } from '../data/outreach'
import AddLivePostsDialog from './AddLivePostsDialog'
import EditPageModal from './EditPageModal'

export default function OutreachPageDetail() {
  const { pageId } = useParams<{ pageId: string }>()
  const { pages, posts, campaigns } = useOutreachData()
  const navigate = useNavigate()
  const page = pages.find(p => p.id === pageId)
  const canEdit = useCanEditTab('pages')
  const canEditPosts = useCanEditPosts()
  const isAdmin = useIsOutreachAdmin()
  const [deleting, setDeleting] = useState(false)
  const [addingLivePosts, setAddingLivePosts] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null)
  const [openReasonId, setOpenReasonId] = useState<string | null>(null)

  async function handleDeletePost(postId: string) {
    if (!(await ask('Remove this live post? This will reduce the page\'s analytics by its metrics.'))) return
    setDeletingPostId(postId)
    try {
      removePost(postId)
      await refreshOutreach()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to remove post.')
    } finally {
      setDeletingPostId(null)
    }
  }

  async function handleDelete() {
    if (!page) return
    const linked = posts.filter(p => p.pageId === page.id).length
    const msg = linked > 0
      ? `Delete @${page.handle}? This will also remove ${linked} post${linked === 1 ? '' : 's'} tied to this page. This cannot be undone.`
      : `Delete @${page.handle}? This cannot be undone.`
    if (!(await ask(msg))) return
    setDeleting(true)
    try {
      await removePage(page.id)
      navigate('/outreach/pages')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete page.')
      setDeleting(false)
    }
  }

  const pagePosts = useMemo(
    () => posts
      .filter(p => p.pageId === pageId && p.addedAsLive)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [posts, pageId]
  )
  const m = useMemo(() => page ? pageMetrics(page, posts) : null, [page, posts])

  const trend = useMemo(() => {
    const days = 30
    const today = new Date()
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(today)
      d.setDate(today.getDate() - (days - 1 - i))
      const iso = formatLocalDate(d)
      const same = pagePosts.filter(p => p.date === iso)
      return {
        day: `${d.getDate()}/${d.getMonth() + 1}`,
        engagement: same.reduce((s, p) => s + p.likes + p.comments + p.saves + p.shares, 0),
      }
    })
  }, [pagePosts])

  const campaignHistory = useMemo(() => {
    const grouped = new Map<string, number>()
    for (const p of pagePosts) if (p.campaignId) grouped.set(p.campaignId, (grouped.get(p.campaignId) ?? 0) + 1)
    return Array.from(grouped.entries())
      .map(([cid, count]) => ({ campaign: campaigns.find(c => c.id === cid), count }))
      .filter(x => x.campaign)
      .sort((a, b) => b.count - a.count)
  }, [pagePosts, campaigns])

  if (!page) {
    return (
      <div className="animate-fade-in space-y-4">
        <BackLink fallback="/outreach/pages" label="Back to All Pages" />
        <div className="hub-card text-center py-12">
          <p className="text-sm text-(--c-muted-foreground)">Page not found.</p>
        </div>
      </div>
    )
  }

  const totals = pagePosts.reduce((acc, p) => ({
    likes: acc.likes + p.likes, comments: acc.comments + p.comments,
    views: acc.views + effectiveViews(p), saves: acc.saves + p.saves, shares: acc.shares + p.shares,
  }), { likes: 0, comments: 0, views: 0, saves: 0, shares: 0 })

  return (
    <div className="animate-fade-in space-y-5">

      <BackLink fallback="/outreach/pages" label="Back to All Pages" />

      <div className="hub-card">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-orange-100 flex items-center justify-center">
              <span className="text-xl font-semibold text-orange-700">{page.handle[0]?.toUpperCase()}</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl text-(--c-foreground)">@{page.handle}</h1>
                {(page.pageLink || page.platform === 'facebook' || isValidInstagramHandle(page.handle)) && (
                  <Ext href={pageOpenUrl(page)} target="_blank" rel="noreferrer"
                    title={`Open @${page.handle} on ${page.platform === 'facebook' ? 'Facebook' : 'Instagram'}`}
                    className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-[12px] bg-orange-100 text-orange-700 hover:opacity-80">
                    <ExternalLink className="w-3 h-3" /> Open on {page.platform === 'facebook' ? 'Facebook' : 'Instagram'}
                  </Ext>
                )}
              </div>
              <p className="text-sm text-(--c-muted-foreground)">
                {page.geography} · {page.state} · <span className="uppercase">{page.type}</span> · Tier {page.followerTier}
              </p>
              <p className="text-xs mt-1">
                <span className="text-(--c-muted-foreground)">Content preference: </span>
                {page.contentPreferences.length > 0
                  ? <span className="text-(--c-foreground) font-medium">{page.contentPreferences.join(' · ')}</span>
                  : <span className="italic text-(--c-muted-foreground) opacity-70">Not set</span>}
              </p>
              {page.notes && <p className="text-xs text-(--c-muted-foreground) mt-1">{page.notes}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="hub-badge bg-orange-50 text-orange-700"><Users className="w-3 h-3 inline mr-1" />{fmt(page.followers)}</span>
            <span className="hub-badge bg-blue-50 text-blue-700">Inv {page.inventoryPosts}P / {page.inventoryStories}S</span>
            {canEditPosts && (
              <button onClick={() => setAddingLivePosts(true)}
                title="Add live posts (analytics + inventory feed off these)"
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-orange-100 text-orange-700 hover:opacity-80 inline-flex items-center gap-1">
                <LinkIcon className="w-3 h-3" /> Add live posts
              </button>
            )}
            {canEdit && (
              <button onClick={() => setEditing(true)}
                title="Edit page — name, link, state, inventory"
                className="text-xs px-2.5 py-1.5 rounded-[12px] border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent) inline-flex items-center gap-1">
                <Pencil className="w-3 h-3" /> Edit page
              </button>
            )}
            <MoveToPortalButton page={page} />
            {isAdmin && (
              <button onClick={handleDelete} disabled={deleting}
                title="Delete page"
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-rose-100 text-rose-700 hover:opacity-80 inline-flex items-center gap-1 disabled:opacity-50">
                <Trash2 className="w-3 h-3" /> {deleting ? 'Deleting…' : 'Delete'}
              </button>
            )}
          </div>
        </div>
      </div>

      {editing && <EditPageModal page={page} onClose={() => setEditing(false)} />}

      <div className="grid grid-cols-2 @5xl:grid-cols-5 gap-3">
        <Kpi label="Posts done"  value={String(m?.postsDone ?? 0)} icon={FileText}  bg="bg-orange-50" color="text-orange-600" />
        <Kpi label="% consumed"  value={`${Math.round((m?.pctConsumed ?? 0) * 100)}%`} icon={TrendingUp} bg="bg-blue-50" color="text-blue-600" />
        <Kpi label="Avg eng"     value={fmt(m?.avgEngagement ?? 0)} icon={Heart}    bg="bg-rose-50" color="text-rose-600" />
        <Kpi label="Total reach" value={fmt(totals.views)}            icon={Eye}      bg="bg-emerald-50" color="text-emerald-600" />
        <Kpi label="Last post"   value={m?.lastPostDate ?? '—'}       icon={Calendar} bg="bg-amber-50"   color="text-amber-600" />
      </div>

      <div className="hub-card">
        <h2 className="text-sm font-semibold text-(--c-foreground) mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-(--c-muted-foreground)" /> Engagement (last 30 days)
        </h2>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={trend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} tickLine={false} axisLine={false} width={36} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-card)' }} />
            <Line type="monotone" dataKey="engagement" stroke="#f97316" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 @5xl:grid-cols-3 gap-5">
        <div className="hub-card @5xl:col-span-2 p-0 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Historical posts ({pagePosts.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Campaign</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Variant</th>
                  <th className="px-3 py-2 text-right"><Heart className="w-3 h-3 inline" /></th>
                  <th className="px-3 py-2 text-right"><MessageSquare className="w-3 h-3 inline" /></th>
                  <th className="px-3 py-2 text-right"><Eye className="w-3 h-3 inline" /></th>
                  <th className="px-3 py-2 text-right"><Bookmark className="w-3 h-3 inline" /></th>
                  <th className="px-3 py-2 text-right"><Share2 className="w-3 h-3 inline" /></th>
                  <th className="px-3 py-2 w-8" aria-label="Actions"></th>
                </tr>
              </thead>
              <tbody>
                {pagePosts.length === 0 ? (
                  <tr><td colSpan={10} className="px-3 py-12 text-center text-sm text-(--c-muted-foreground)">No posts yet.</td></tr>
                ) : pagePosts.slice(0, 50).map(p => {
                  const c = campaigns.find(c => c.id === p.campaignId)
                  const isRowDeleting = deletingPostId === p.id
                  const perf = analyzePostPerformance(page, p, pagePosts)
                  const open = openReasonId === p.id
                  return (
                    <Fragment key={p.id}>
                    <tr className="border-b border-(--c-border) last:border-0 hover:bg-(--c-accent)/40">
                      <td className="px-3 py-2 text-xs text-(--c-foreground)">
                        {p.permalink ? (
                          <Ext href={p.permalink} target="_blank" rel="noreferrer"
                            title={`Open on ${p.platform === 'facebook' ? 'Facebook' : 'Instagram'}`}
                            className="inline-flex items-center gap-1 text-orange-600 hover:underline">
                            {p.date}
                            <ExternalLink className="w-3 h-3" />
                          </Ext>
                        ) : p.date}
                      </td>
                      <td className="px-3 py-2 text-xs text-(--c-foreground) truncate max-w-[160px]">{c?.name ?? '—'}</td>
                      <td className="px-3 py-2"><span className="hub-badge bg-orange-50 text-orange-700 capitalize">{p.type}</span></td>
                      <td className="px-3 py-2 text-xs text-(--c-muted-foreground)">{p.creativeVariant ?? '—'}</td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.likes)}</td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.comments)}</td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums"
                        title={isEstimatedViews(p)
                          ? `Estimated reach ${effectiveViews(p).toLocaleString('en-US')} — likes × 20 (static and carousel posts have no view count)`
                          : `${effectiveViews(p).toLocaleString('en-US')} views`}>
                        <div className="inline-flex items-center gap-1 justify-end">
                          {perf.underperforming && (
                            <button type="button" onClick={() => setOpenReasonId(open ? null : p.id)}
                              title="Underperforming — click for the likely reason"
                              className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-semibold hover:bg-rose-200">
                              <AlertTriangle className="w-2.5 h-2.5" /> Low
                            </button>
                          )}
                          <span>{isEstimatedViews(p) && <span className="text-(--c-muted-foreground)">~</span>}{effectiveViews(p).toLocaleString('en-US')}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.saves)}</td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.shares)}</td>
                      <td className="px-3 py-2 text-right">
                        {canEditPosts && <button
                          type="button"
                          onClick={() => void handleDeletePost(p.id)}
                          disabled={isRowDeleting}
                          aria-label="Remove this live post"
                          title="Remove this live post"
                          className="p-1 rounded-[10px] text-(--c-muted-foreground) hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>}
                      </td>
                    </tr>
                    {open && perf.underperforming && (
                      <tr className="bg-rose-50/60 border-b border-(--c-border)">
                        <td colSpan={10} className="px-4 py-2.5">
                          <p className="text-[11px] font-semibold text-rose-700 mb-1">Likely cause — based on this page’s own history:</p>
                          <ul className="text-[11px] text-(--c-foreground) list-disc pl-4 space-y-0.5">
                            {perf.reasons.map((r, i) => <li key={i}>{r}</li>)}
                          </ul>
                          {perf.alternate && (
                            <p className="text-[11px] text-emerald-700 mt-1.5">
                              Suggestion: try a <span className="font-semibold capitalize">{perf.alternate}</span> next — it has the highest average reach on this page.
                            </p>
                          )}
                          <p className="text-[10px] text-(--c-muted-foreground) mt-1">
                            Reach {effectiveViews(p).toLocaleString('en-US')}{isEstimatedViews(p) && ' (estimated)'} vs this page’s average {perf.pageAvgReach.toLocaleString('en-US')}. A likely cause, not a certainty.
                          </p>
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="hub-card">
          <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Campaign history</h2>
          {campaignHistory.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) py-6 text-center">No campaigns yet.</p>
          ) : (
            <div className="space-y-1">
              {campaignHistory.map(({ campaign, count }) => campaign && (
                <Link key={campaign.id} to={`/outreach/campaigns/${campaign.id}`}
                  className="flex items-center justify-between gap-2 p-2 rounded-[12px] hover:bg-(--c-accent) transition-colors">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-(--c-foreground) truncate">{campaign.name}</p>
                    <p className="text-[11px] text-(--c-muted-foreground) capitalize">{campaign.status}</p>
                  </div>
                  <span className="hub-badge bg-orange-50 text-orange-700 shrink-0">{count} posts</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {addingLivePosts && (
        <AddLivePostsDialog
          mode="page"
          pageId={page.id}
          onClose={() => setAddingLivePosts(false)}
        />
      )}

    </div>
  )
}

function Kpi({ label, value, icon: Icon, bg, color }: { label: string; value: string; icon: React.ElementType; bg: string; color: string }) {
  return (
    <div className="hub-card flex items-center gap-3 py-3">
      <div className={`w-9 h-9 rounded-[12px] flex items-center justify-center ${bg} shrink-0`}>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <div className="min-w-0">
        <div className="text-lg text-(--c-foreground) leading-none">{value}</div>
        <div className="text-[11px] text-(--c-muted-foreground) mt-1">{label}</div>
      </div>
    </div>
  )
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}
