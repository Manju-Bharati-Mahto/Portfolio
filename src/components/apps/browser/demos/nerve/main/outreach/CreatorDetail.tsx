"use client"
import { Ext, Overlay, ask, notify, useParams } from '../host'
import { useMemo, useState } from 'react'
import { Link, useNavigate, BackLink, useCanEditPosts, useCanEditTab, useIsOutreachAdmin } from '../portal'
import {
  Users, Calendar, TrendingUp, FileText, Heart, Eye, MessageSquare,
  Bookmark, Share2, ExternalLink, Trash2, Pencil, Link as LinkIcon,
} from 'lucide-react'
import {
  LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid,
} from '../charts'
import {
  useOutreachData, removeCreator, updateCreator, instagramUrlForHandle, isValidInstagramHandle,
  formatLocalDate, PAGE_TYPES, FOLLOWER_TIERS, PAGE_CONTENT_TYPES,
  type OutreachCreator, type PageType, type FollowerTier, type PageContentType,
  effectiveViews, isEstimatedViews
} from '../data/outreach'
import StateSelect from './StateSelect'
import AddLivePostsDialog from './AddLivePostsDialog'
import MoveToPortalButton from './MoveToPortalButton'

export default function OutreachCreatorDetail() {
  const { creatorId } = useParams<{ creatorId: string }>()
  const { creators, campaigns, posts } = useOutreachData()
  const navigate = useNavigate()
  const creator = creators.find(c => c.id === creatorId)
  const [deleting, setDeleting] = useState(false)
  const [livePostsOpen, setLivePostsOpen] = useState(false)
  const canEdit = useCanEditTab('creators')
  const canEditPosts = useCanEditPosts()
  const isAdmin = useIsOutreachAdmin()
  const [editing, setEditing] = useState(false)

  const creatorPosts = useMemo(
    () => posts.filter(p => p.creatorId === creatorId).sort((a, b) => b.date.localeCompare(a.date)),
    [posts, creatorId],
  )

  async function handleDelete() {
    if (!creator) return
    const linked = creatorPosts.length
    const msg = linked > 0
      ? `Delete @${creator.handle}? This will also remove ${linked} post${linked === 1 ? '' : 's'} tied to this creator. This cannot be undone.`
      : `Delete @${creator.handle}? This cannot be undone.`
    if (!(await ask(msg))) return
    setDeleting(true)
    try {
      await removeCreator(creator.id)
      navigate('/outreach/creators')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete creator.')
      setDeleting(false)
    }
  }

  const trend = useMemo(() => {
    const days = 30
    const today = new Date()
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(today)
      d.setDate(today.getDate() - (days - 1 - i))
      const iso = formatLocalDate(d)
      const same = creatorPosts.filter(p => p.date === iso)
      return {
        day: `${d.getDate()}/${d.getMonth() + 1}`,
        engagement: same.reduce((s, p) => s + p.likes + p.comments + p.saves + p.shares, 0),
      }
    })
  }, [creatorPosts])

  const kpis = useMemo(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const mtd = creatorPosts.filter(p => new Date(p.date) >= monthStart)
    const postsCount = mtd.filter(p => p.type !== 'story').length
    const storyCount = mtd.filter(p => p.type === 'story').length
    const pctPosts   = creator?.inventoryPosts   ? postsCount / creator.inventoryPosts   : 0
    const pctStories = creator?.inventoryStories ? storyCount / creator.inventoryStories : 0
    const pctConsumed = (pctPosts + pctStories) / 2
    const totalEng = mtd.reduce((s, p) => s + p.likes + p.comments, 0)
    const avgEngagement = mtd.length ? Math.round(totalEng / mtd.length) : 0
    const totalReach = creatorPosts.reduce((s, p) => s + effectiveViews(p), 0)
    return {
      postsDoneMTD: postsCount + storyCount,
      pctConsumed,
      avgEngagement,
      totalReach,
      lastPostDate: creatorPosts[0]?.date ?? null,
    }
  }, [creatorPosts, creator])

  const campaignHistory = useMemo(() => {
    if (!creator) return []
    const ids = new Set<string>(creator ? campaigns.filter(c => c.assignedCreatorIds.includes(creator.id)).map(c => c.id) : [])
    for (const p of creatorPosts) if (p.campaignId) ids.add(p.campaignId)
    return Array.from(ids).map(id => campaigns.find(c => c.id === id)).filter((c): c is NonNullable<typeof c> => !!c)
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
  }, [campaigns, creator, creatorPosts])

  if (!creator) {
    return (
      <div className="animate-fade-in space-y-4">
        <BackLink fallback="/outreach/creators" label="Back to Creators" />
        <div className="hub-card text-center py-12">
          <p className="text-sm text-(--c-muted-foreground)">Creator not found.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-in space-y-5">

      <BackLink fallback="/outreach/creators" label="Back to Creators" />

      <div className="hub-card">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-orange-100 flex items-center justify-center">
              <span className="text-xl font-semibold text-orange-700">{creator.handle[0]?.toUpperCase()}</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl text-(--c-foreground)">@{creator.handle}</h1>
                {isValidInstagramHandle(creator.handle) && (
                  <Ext href={instagramUrlForHandle(creator.handle)} target="_blank" rel="noreferrer"
                    title={`Open @${creator.handle} on Instagram`}
                    className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-[12px] bg-orange-100 text-orange-700 hover:opacity-80">
                    <ExternalLink className="w-3 h-3" /> Open on Instagram
                  </Ext>
                )}
              </div>
              <p className="text-sm text-(--c-muted-foreground)">
                {creator.geography} · {creator.state} · <span className="uppercase">{creator.type}</span> · Tier {creator.followerTier}
              </p>
              {creator.notes && <p className="text-xs text-(--c-muted-foreground) mt-1">{creator.notes}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="hub-badge bg-orange-50 text-orange-700"><Users className="w-3 h-3 inline mr-1" />{fmt(creator.followers)}</span>
            <span className="hub-badge bg-blue-50 text-blue-700">Inv {creator.inventoryPosts}P / {creator.inventoryStories}S</span>
            {canEditPosts && (
              <button
                onClick={() => setLivePostsOpen(true)}
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-orange-100 text-orange-700 hover:opacity-80 inline-flex items-center gap-1"
              >
                <LinkIcon className="w-3 h-3" /> Add live posts
              </button>
            )}
            {canEdit && (
              <button onClick={() => setEditing(true)}
                title="Edit location, tier and inventory"
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-(--c-accent) text-(--c-foreground) hover:opacity-80 inline-flex items-center gap-1">
                <Pencil className="w-3 h-3" /> Edit
              </button>
            )}
            <MoveToPortalButton creator={creator} />
            {isAdmin && (
              <button onClick={handleDelete} disabled={deleting}
                title="Delete creator"
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-rose-100 text-rose-700 hover:opacity-80 inline-flex items-center gap-1 disabled:opacity-50">
                <Trash2 className="w-3 h-3" /> {deleting ? 'Deleting…' : 'Delete'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 @5xl:grid-cols-5 gap-3">
        <Kpi label="Posts MTD"   value={String(kpis.postsDoneMTD)}             icon={FileText}   bg="bg-orange-50"  color="text-orange-600" />
        <Kpi label="% consumed"  value={`${Math.round(kpis.pctConsumed * 100)}%`} icon={TrendingUp} bg="bg-blue-50"    color="text-blue-600" />
        <Kpi label="Avg eng"     value={fmt(kpis.avgEngagement)}                  icon={Heart}      bg="bg-rose-50"    color="text-rose-600" />
        <Kpi label="Total reach" value={fmt(kpis.totalReach)}                     icon={Eye}        bg="bg-emerald-50" color="text-emerald-600" />
        <Kpi label="Last post"   value={kpis.lastPostDate ?? '—'}                 icon={Calendar}   bg="bg-amber-50"   color="text-amber-600" />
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
            <h2 className="text-sm font-semibold text-(--c-foreground)">Historical posts ({creatorPosts.length})</h2>
            {canEditPosts && (
              <button
                onClick={() => setLivePostsOpen(true)}
                className="text-xs text-orange-600 hover:underline inline-flex items-center gap-1"
              >
                <LinkIcon className="w-3 h-3" /> Add live posts
              </button>
            )}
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
                </tr>
              </thead>
              <tbody>
                {creatorPosts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-12 text-center text-sm text-(--c-muted-foreground)">
                      No posts yet. Hit <span className="font-medium text-(--c-foreground)">Add live posts</span> to attach Instagram URLs and pull live metrics.
                    </td>
                  </tr>
                ) : creatorPosts.slice(0, 50).map(p => {
                  const c = campaigns.find(c => c.id === p.campaignId)
                  return (
                    <tr key={p.id} className="border-b border-(--c-border) last:border-0 hover:bg-(--c-accent)/40">
                      <td className="px-3 py-2 text-xs text-(--c-foreground)">
                        {p.permalink ? (
                          <Ext href={p.permalink} target="_blank" rel="noreferrer"
                            title="Open on Instagram"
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
                        title={isEstimatedViews(p) ? 'Estimated reach: likes × 20 — static posts and carousels have no view count' : undefined}>
                        {isEstimatedViews(p) && <span className="text-(--c-muted-foreground)">~</span>}{fmt(effectiveViews(p))}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.saves)}</td>
                      <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.shares)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="hub-card">
          <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Campaign history</h2>
          {campaignHistory.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) py-6 text-center">Not assigned to any campaigns yet.</p>
          ) : (
            <div className="space-y-1">
              {campaignHistory.map(c => (
                <Link key={c.id} to={`/outreach/campaigns/${c.id}`}
                  className="flex items-center justify-between gap-2 p-2 rounded-[12px] hover:bg-(--c-accent) transition-colors">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-(--c-foreground) truncate">{c.name}</p>
                    <p className="text-[11px] text-(--c-muted-foreground) capitalize">{c.status} · {c.startDate}</p>
                  </div>
                  <span className="hub-badge bg-orange-50 text-orange-700 shrink-0 capitalize">{c.status}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {livePostsOpen && (
        <AddLivePostsDialog
          mode="creator"
          creatorId={creator.id}
          onClose={() => setLivePostsOpen(false)}
        />
      )}

      {editing && <EditCreatorModal creator={creator} onClose={() => setEditing(false)} />}

    </div>
  )
}

type CreatorForm = Pick<OutreachCreator,
  'geography' | 'state' | 'type' | 'followerTier' | 'contentTypes' |
  'followers' | 'inventoryPosts' | 'inventoryStories' | 'notes'>

function EditCreatorModal({ creator, onClose }: { creator: OutreachCreator; onClose: () => void }) {
  const initial: CreatorForm = {
    geography: creator.geography, state: creator.state, type: creator.type,
    followerTier: creator.followerTier, contentTypes: creator.contentTypes,
    followers: creator.followers, inventoryPosts: creator.inventoryPosts,
    inventoryStories: creator.inventoryStories, notes: creator.notes,
  }
  const [form, setForm] = useState<CreatorForm>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const changed = JSON.stringify(form) !== JSON.stringify(initial)
  const canSave = changed && !!form.geography.trim() && !!form.state.trim() && !saving

  function toggleContentType(t: PageContentType) {
    setForm(f => ({
      ...f,
      contentTypes: f.contentTypes.includes(t) ? f.contentTypes.filter(x => x !== t) : [...f.contentTypes, t],
    }))
  }

  const count = (raw: string) => Math.max(0, Math.floor(Number(raw) || 0))

  async function save() {
    if (!canSave) return
    setSaving(true); setError(null)
    try {
      await updateCreator(creator.id, { ...form, geography: form.geography.trim(), state: form.state.trim() })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save creator.')
      setSaving(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in" onClick={() => { if (!saving) onClose() }}>
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-lg max-h-full overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
          <h2 className="text-base text-(--c-foreground)">Edit @{creator.handle}</h2>
          <button onClick={onClose} disabled={saving} className="text-(--c-muted-foreground) hover:text-(--c-foreground) text-xl leading-none disabled:opacity-40">×</button>
        </div>
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="hub-label">Geography *</label>
              <input aria-label="Geography" className="hub-input" value={form.geography} onChange={e => setForm(f => ({ ...f, geography: e.target.value }))} />
            </div>
            <div>
              <label className="hub-label">State *</label>
              <StateSelect value={form.state} onChange={state => setForm(f => ({ ...f, state }))} aria-label="State" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="hub-label">Type</label>
              <select aria-label="Type" className="hub-input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as PageType }))}>
                {PAGE_TYPES.map(t => <option key={t} value={t}>{t === 'ru' ? 'RU' : 'State'}</option>)}
              </select>
            </div>
            <div>
              <label className="hub-label">Follower tier</label>
              <select aria-label="Follower tier" className="hub-input" value={form.followerTier} onChange={e => setForm(f => ({ ...f, followerTier: e.target.value as FollowerTier }))}>
                {FOLLOWER_TIERS.map(t => <option key={t} value={t}>Tier {t}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="hub-label">Content type</label>
            <div className="flex gap-2 flex-wrap">
              {PAGE_CONTENT_TYPES.map(t => {
                const selected = form.contentTypes.includes(t)
                return (
                  <button key={t} type="button" onClick={() => toggleContentType(t)}
                    className={`text-xs px-3 py-1.5 rounded-[12px] border transition-colors capitalize ${
                      selected
                        ? 'bg-orange-100 border-orange-300 text-orange-700 font-medium'
                        : 'bg-(--c-card) border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent)'
                    }`}>
                    {t}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="hub-label">Followers</label>
              <input aria-label="Followers" type="number" min={0} step={1} className="hub-input" value={form.followers}
                onChange={e => setForm(f => ({ ...f, followers: count(e.target.value) }))} />
            </div>
            <div>
              <label className="hub-label">Inv. posts</label>
              <input aria-label="Inv. posts" type="number" min={0} step={1} className="hub-input" value={form.inventoryPosts}
                onChange={e => setForm(f => ({ ...f, inventoryPosts: count(e.target.value) }))} />
            </div>
            <div>
              <label className="hub-label">Inv. stories</label>
              <input aria-label="Inv. stories" type="number" min={0} step={1} className="hub-input" value={form.inventoryStories}
                onChange={e => setForm(f => ({ ...f, inventoryStories: count(e.target.value) }))} />
            </div>
          </div>
          <div>
            <label className="hub-label">Notes</label>
            <textarea aria-label="Notes" className="hub-input resize-none" rows={2} value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
        </div>
        {error && <div className="px-4 py-2 text-xs text-rose-700 bg-rose-50 border-t border-rose-200">{error}</div>}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border)">
          <button onClick={onClose} disabled={saving} className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">Cancel</button>
          <button onClick={save} disabled={!canSave}
            className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </Overlay>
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
