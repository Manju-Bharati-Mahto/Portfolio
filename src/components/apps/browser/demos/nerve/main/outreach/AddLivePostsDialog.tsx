"use client"
import { Ext, Overlay } from '../host'
import { useMemo, useState } from 'react'
import { X, Plus, Trash2, Loader2, Link as LinkIcon, ExternalLink, AlertCircle, CheckCircle2 } from 'lucide-react'
import {
  addLivePostsByUrl, refreshOutreach, useOutreachStore, effectiveViews, isEstimatedViews,
  type Campaign, type Post, type Platform,
} from '../data/outreach'

type Props =
  | {
      mode?: 'campaign'
      campaign: Campaign
      onClose: () => void
    }
  | {
      mode: 'creator'
      creatorId: string
      onClose: () => void
    }
  | {
      mode: 'page'
      pageId: string
      onClose: () => void
    }

export default function AddLivePostsDialog(props: Props) {
  if (props.mode === 'creator') return <CreatorMode creatorId={props.creatorId} onClose={props.onClose} />
  if (props.mode === 'page')    return <PageMode    pageId={props.pageId}       onClose={props.onClose} />
  return <CampaignMode campaign={props.campaign} onClose={props.onClose} />
}

function CampaignMode({ campaign, onClose }: { campaign: Campaign; onClose: () => void }) {
  const { pages, creators } = useOutreachStore()

  type Assignee = { kind: 'page' | 'creator'; id: string; handle: string; sub: string; platform: Platform }
  const assignees = useMemo<Assignee[]>(() => {
    const out: Assignee[] = []
    for (const id of campaign.assignedPageIds) {
      const p = pages.find(x => x.id === id)
      if (p) out.push({ kind: 'page', id: p.id, handle: p.handle, sub: `${p.geography} · ${p.type}`, platform: p.platform })
    }
    for (const id of campaign.assignedCreatorIds) {
      const c = creators.find(x => x.id === id)
      if (c) out.push({ kind: 'creator', id: c.id, handle: c.handle, sub: `${c.geography} · ${c.type}`, platform: 'instagram' })
    }
    return out
  }, [pages, creators, campaign.assignedPageIds, campaign.assignedCreatorIds])

  const [assigneeKey, setAssigneeKey] = useState<string>(() =>
    assignees[0] ? `${assignees[0].kind}:${assignees[0].id}` : '',
  )
  const selected = assignees.find(a => `${a.kind}:${a.id}` === assigneeKey) ?? assignees[0] ?? null

  const variants = campaign.creativeVariants ?? []
  const [variant, setVariant] = useState<string>('')

  return (
    <DialogShell
      title="Add live posts"
      subtitle={<>Pull metrics into <span className="font-medium text-(--c-foreground)">{campaign.name}</span> by URL.</>}
      onClose={onClose}
      empty={
        assignees.length === 0 ? (
          <div className="hub-card bg-amber-50 border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>This campaign has no pages or creators assigned. Add some first, then come back to attach live posts.</span>
          </div>
        ) : null
      }
      selectorLabel="Assignee from this campaign"
      selector={
        <>
          <select aria-label="Page or creator" className="hub-input" value={assigneeKey} onChange={e => setAssigneeKey(e.target.value)}>
            {assignees.map(a => (
              <option key={`${a.kind}:${a.id}`} value={`${a.kind}:${a.id}`}>
                {a.kind === 'creator' ? 'Creator: ' : a.platform === 'facebook' ? 'FB Page: ' : 'IG Page: '}@{a.handle} · {a.sub}
              </option>
            ))}
          </select>
          {selected && (
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">
              URLs you paste below must belong to @{selected.handle}.
            </p>
          )}
          {variants.length > 0 && (
            <div className="mt-3">
              <label className="hub-label">Set (creative variant) <span className="text-(--c-muted-foreground) font-normal">— optional</span></label>
              <select aria-label="Set (creative variant) — optional" className="hub-input" value={variant} onChange={e => setVariant(e.target.value)}>
                <option value="">— Auto-match from caption —</option>
                {variants.map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <p className="text-[11px] text-(--c-muted-foreground) mt-1">
                {variant
                  ? `All URLs you add will be tagged with set "${variant}".`
                  : 'Without a set, Nerve tries to match each post’s caption against this campaign’s variants.'}
              </p>
            </div>
          )}
        </>
      }
      platform={selected?.platform ?? 'instagram'}
      submit={(urls) => addLivePostsByUrl({
        urls,
        campaignId: campaign.id,
        ...(selected?.kind === 'page'    ? { pageId: selected.id }    : {}),
        ...(selected?.kind === 'creator' ? { creatorId: selected.id } : {}),
        ...(variant ? { creativeVariant: variant } : {}),
      })}
      canSubmit={!!selected}
    />
  )
}

function PageMode({ pageId, onClose }: { pageId: string; onClose: () => void }) {
  const { pages } = useOutreachStore()
  const page = pages.find(p => p.id === pageId)

  if (!page) {
    return (
      <DialogShell title="Add live posts" subtitle="" onClose={onClose}
        empty={
          <div className="hub-card bg-rose-50 border-rose-200 text-xs text-rose-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Page not found.</span>
          </div>
        }
        selectorLabel="" selector={null}
        submit={async () => ({ ok: true as const, posts: [], skipped: [] })}
        canSubmit={false}
      />
    )
  }

  return (
    <DialogShell
      title="Add live posts"
      subtitle={<>Pull metrics for <span className="font-medium text-(--c-foreground)">@{page.handle}</span> by URL.</>}
      onClose={onClose}
      empty={null}
      selectorLabel=""
      selector={
        <p className="text-[11px] text-(--c-muted-foreground)">
          URLs you paste below must belong to @{page.handle}. These posts feed only this page’s analytics + inventory — they’re not attached to any campaign.
        </p>
      }
      platform={page.platform}
      submit={(urls) => addLivePostsByUrl({ urls, pageId: page.id })}
      canSubmit
    />
  )
}

function CreatorMode({ creatorId, onClose }: { creatorId: string; onClose: () => void }) {
  const { creators, campaigns } = useOutreachStore()
  const creator = creators.find(c => c.id === creatorId)

  const creatorCampaigns = useMemo(
    () => campaigns.filter(c => c.assignedCreatorIds.includes(creatorId)),
    [campaigns, creatorId],
  )
  const [campaignId, setCampaignId] = useState<string>('')

  if (!creator) {
    return (
      <DialogShell title="Add live posts" subtitle="" onClose={onClose}
        empty={
          <div className="hub-card bg-rose-50 border-rose-200 text-xs text-rose-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Creator not found.</span>
          </div>
        }
        selectorLabel="" selector={null}
        submit={async () => ({ ok: true as const, posts: [], skipped: [] })}
        canSubmit={false}
      />
    )
  }

  return (
    <DialogShell
      title="Add live posts"
      subtitle={<>Pull metrics for <span className="font-medium text-(--c-foreground)">@{creator.handle}</span> by URL.</>}
      onClose={onClose}
      empty={null}
      selectorLabel="Campaign (optional)"
      selector={
        <>
          <select aria-label="Campaign" className="hub-input" value={campaignId} onChange={e => setCampaignId(e.target.value)}>
            <option value="">— No campaign (standalone) —</option>
            {creatorCampaigns.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <p className="text-[11px] text-(--c-muted-foreground) mt-1">
            URLs you paste below must belong to @{creator.handle}.
            {creatorCampaigns.length === 0 && ' This creator isn\'t in any campaign yet.'}
          </p>
        </>
      }
      submit={(urls) => addLivePostsByUrl({
        urls,
        creatorId: creator.id,
        ...(campaignId ? { campaignId } : {}),
      })}
      canSubmit
    />
  )
}

function DialogShell({
  title, subtitle, onClose, empty, selectorLabel, selector, submit, canSubmit, platform = 'instagram',
}: {
  title: string
  subtitle: React.ReactNode
  onClose: () => void
  empty: React.ReactNode | null
  selectorLabel: string
  selector: React.ReactNode
  submit: (urls: string[]) => Promise<{ ok: true; posts: Post[]; skipped: { url: string; reason: string }[] }>
  canSubmit: boolean
  platform?: Platform
}) {
  const [urls, setUrls] = useState<string[]>([''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<{ posts: Post[]; skipped: { url: string; reason: string }[] } | null>(null)

  function updateUrl(i: number, value: string) {
    setUrls(prev => prev.map((u, idx) => (idx === i ? value : u)))
  }
  function addUrlRow() { setUrls(prev => [...prev, '']) }
  function removeUrlRow(i: number) {
    setUrls(prev => (prev.length <= 1 ? [''] : prev.filter((_, idx) => idx !== i)))
  }

  const cleanedUrls = urls.map(u => u.trim()).filter(Boolean)
  const formEnabled = !empty
  const submitEnabled = formEnabled && canSubmit && cleanedUrls.length > 0 && !loading

  async function onSubmit() {
    if (!submitEnabled) return
    setLoading(true)
    setError(null)
    setResults(null)
    try {
      const res = await submit(cleanedUrls)
      setResults({ posts: res.posts, skipped: res.skipped })
      if (res.posts.length > 0) {
        await refreshOutreach()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-2xl max-h-[90cqh] flex flex-col">

        <div className="flex items-start justify-between p-4 border-b border-(--c-border)">
          <div className="min-w-0">
            <h2 className="text-base text-(--c-foreground)">{title}</h2>
            {subtitle && <p className="text-xs text-(--c-muted-foreground) truncate">{subtitle}</p>}
          </div>
          <button aria-label="Close" onClick={onClose} className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground)">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">

          {empty ?? (
            <>
              <div>
                <label className="hub-label">{selectorLabel}</label>
                {selector}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="hub-label mb-0">{platform === 'facebook' ? 'Facebook post / reel URLs' : 'Instagram post / reel URLs'}</label>
                  <button
                    type="button"
                    onClick={addUrlRow}
                    disabled={urls.length >= 20}
                    className="text-xs text-orange-600 hover:underline inline-flex items-center gap-1 disabled:opacity-40 disabled:no-underline"
                  >
                    <Plus className="w-3 h-3" /> Add another
                  </button>
                </div>
                <div className="space-y-2">
                  {urls.map((u, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <LinkIcon className="w-3.5 h-3.5 text-(--c-muted-foreground) shrink-0" />
                      <input aria-label={`Post link ${i + 1}`}
                        className="hub-input py-1.5 text-xs flex-1"
                        placeholder={platform === 'facebook'
                          ? 'https://www.facebook.com/PAGE/posts/… or /reel/… or /videos/…'
                          : 'https://www.instagram.com/p/SHORTCODE/ or /reel/SHORTCODE/'}
                        value={u}
                        onChange={e => updateUrl(i, e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => removeUrlRow(i)}
                        className="p-1.5 rounded-[12px] text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40"
                        disabled={urls.length === 1 && !u}
                        aria-label="Remove URL"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-(--c-muted-foreground) mt-1">
                  {platform === 'facebook'
                    ? 'Up to 20 URLs per request. Each one is saved as a published post, with invented figures in this demo.'
                    : 'Up to 20 URLs per request. Each one is saved as a published post, with invented figures in this demo.'}
                </p>
              </div>
            </>
          )}

          {error && (
            <div className="hub-card bg-rose-50 border-rose-200 text-xs text-rose-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {results && <ResultsBlock results={results} />}
        </div>

        <div className="flex items-center justify-between p-4 border-t border-(--c-border) gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent)"
          >
            {results ? 'Done' : 'Cancel'}
          </button>
          <button
            onClick={onSubmit}
            disabled={!submitEnabled}
            className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Fetching…' : results ? 'Fetch more' : 'Fetch analytics'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}

function ResultsBlock({ results }: { results: { posts: Post[]; skipped: { url: string; reason: string }[] } }) {
  const nothingSaved = results.posts.length === 0 && results.skipped.length > 0

  return (
    <div className="space-y-3">
      {nothingSaved && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
          <div className="text-xs">
            <p className="font-semibold text-red-900">
              No posts were saved. {results.skipped.length} URL{results.skipped.length === 1 ? '' : 's'} rejected — see below for the reason on each.
            </p>
            <p className="text-red-800 mt-0.5">
              Fix the URLs (or the page/handle they’re attached to) and try again. Nothing was added to the database.
            </p>
          </div>
        </div>
      )}

      {results.posts.length > 0 && (
        <div className="hub-card p-0 overflow-hidden">
          <div className="px-3 py-2 border-b border-(--c-border) bg-emerald-50/50 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <p className="text-xs font-medium text-(--c-foreground)">
              {results.posts.length} post{results.posts.length === 1 ? '' : 's'} saved
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-(--c-muted-foreground) border-b border-(--c-border)">
                  <th className="px-3 py-2">Post</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2 text-right">Likes</th>
                  <th className="px-3 py-2 text-right">Comments</th>
                  <th className="px-3 py-2 text-right">Views</th>
                </tr>
              </thead>
              <tbody>
                {results.posts.map(p => (
                  <tr key={p.id} className="border-b border-(--c-border) last:border-0">
                    <td className="px-3 py-2 max-w-[200px]">
                      {p.permalink ? (
                        <Ext href={p.permalink} target="_blank" rel="noreferrer"
                          className="text-xs text-orange-600 hover:underline inline-flex items-center gap-1 truncate">
                          {truncate(p.caption || p.permalink, 36)}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </Ext>
                      ) : (
                        <span className="text-xs text-(--c-muted-foreground) truncate">{truncate(p.caption || '—', 36)}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs text-(--c-muted-foreground) capitalize">{p.type}</td>
                    <td className="px-3 py-2 text-xs text-(--c-muted-foreground)">{p.date}</td>
                    <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.likes)}</td>
                    <td className="px-3 py-2 text-right text-xs font-mono tabular-nums">{fmt(p.comments)}</td>
                    <td className="px-3 py-2 text-right text-xs font-mono tabular-nums"
                      title={isEstimatedViews(p) ? 'Estimated reach: likes × 20 — static posts and carousels have no view count' : undefined}>
                      {isEstimatedViews(p) && <span className="text-(--c-muted-foreground)">~</span>}{fmt(effectiveViews(p))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {results.skipped.length > 0 && (
        <div className="hub-card bg-amber-50 border-amber-200 p-0 overflow-hidden">
          <div className="px-3 py-2 border-b border-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700" />
            <p className="text-xs font-medium text-amber-900">
              {results.skipped.length} skipped
            </p>
          </div>
          <ul className="divide-y divide-amber-200">
            {results.skipped.map((s, i) => (
              <li key={i} className="px-3 py-2 text-xs">
                <p className="font-mono text-amber-900 truncate">{s.url}</p>
                <p className="text-amber-800">{s.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {results.posts.length === 0 && results.skipped.length === 0 && (
        <p className="text-xs text-(--c-muted-foreground) text-center py-2">Nothing to show.</p>
      )}
    </div>
  )
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

function truncate(s: string, n: number): string {
  if (s.length <= n) return s
  return s.slice(0, n - 1) + '…'
}
