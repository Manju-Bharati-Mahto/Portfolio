"use client"
import { Ext, Overlay } from '../host'
import { useState } from 'react'
import { useOutreachPortal } from '../portal'
import { addPage, updatePage, parseInstagramHandle, profileUrlForPage, FOLLOWER_TIERS, PAGE_CONTENT_TYPES, PAGE_CONTENT_PREFERENCES, PLATFORMS, type PageType, type FollowerTier, type PageContentType, type OutreachPage, type Platform } from '../data/outreach'
import StateSelect from './StateSelect'

export function AddPageModal({ onClose, defaultPlatform = 'instagram' }: { onClose: () => void; defaultPlatform?: Platform }) {
  const [form, setForm] = useState<{
    handle: string; platform: Platform; geography: string; state: string; type: PageType;
    followerTier: FollowerTier; contentTypes: PageContentType[]; contentPreferences: string[];
    followers: number; inventoryPosts: number; inventoryStories: number; notes: string;
  }>({
    handle: '', platform: defaultPlatform, geography: '', state: '', type: 'state',
    followerTier: '1', contentTypes: [], contentPreferences: [],
    followers: 20000, inventoryPosts: 24, inventoryStories: 24, notes: '',
  })

  function toggleContentType(t: PageContentType) {
    setForm(f => ({
      ...f,
      contentTypes: f.contentTypes.includes(t)
        ? f.contentTypes.filter(x => x !== t)
        : [...f.contentTypes, t],
    }))
  }

  function toggleContentPref(p: string) {
    setForm(f => ({
      ...f,
      contentPreferences: f.contentPreferences.includes(p)
        ? f.contentPreferences.filter(x => x !== p)
        : [...f.contentPreferences, p],
    }))
  }

  const portal = useOutreachPortal()
  const normalisedHandle = form.platform === 'facebook'
    ? form.handle.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?(facebook\.com|fb\.com)\//i, '').replace(/[/?#].*$/, '')
    : parseInstagramHandle(form.handle)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const canSubmit = !!normalisedHandle && form.geography.trim() && form.state.trim() && !submitting

  async function submit() {
    if (submitting) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await addPage({
        ...form,
        portal,
        handle: normalisedHandle,
        geography: form.geography.trim(),
        state: form.state.trim(),
      })
      onClose()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to add page.')
      setSubmitting(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-lg max-h-full overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
          <h2 className="text-base text-(--c-foreground)">Add page</h2>
          <button onClick={onClose} className="text-(--c-muted-foreground) hover:text-(--c-foreground) text-xl leading-none">×</button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="hub-label">Platform *</label>
            <div className="flex gap-2">
              {PLATFORMS.map(pl => (
                <button key={pl} type="button" onClick={() => setForm(f => ({ ...f, platform: pl }))}
                  className={`text-xs px-3 py-1.5 rounded-[12px] border capitalize ${
                    form.platform === pl
                      ? pl === 'facebook' ? 'bg-blue-100 border-blue-300 text-blue-700 font-medium' : 'bg-orange-100 border-orange-300 text-orange-700 font-medium'
                      : 'bg-(--c-card) border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent)'
                  }`}>
                  {pl}
                </button>
              ))}
            </div>
            {form.platform === 'facebook' && (
              <p className="text-[11px] text-(--c-muted-foreground) mt-1">
                Facebook pages sync the same way Instagram pages do — pull real metrics via Sync now or Add live posts.
              </p>
            )}
          </div>
          <div>
            <label className="hub-label">{form.platform === 'facebook' ? 'Facebook page name or URL *' : 'Instagram handle or URL *'}</label>
            <input aria-label={form.platform === 'facebook' ? 'Facebook page name or URL' : 'Instagram handle or URL'} className="hub-input" value={form.handle}
              onChange={e => setForm(f => ({ ...f, handle: e.target.value }))}
              placeholder={form.platform === 'facebook'
                ? 'mycitypage  —or—  https://www.facebook.com/mycitypage'
                : 'mycitypage  —or—  https://www.instagram.com/mycitypage/'} />
            {normalisedHandle && (
              <p className="text-[11px] text-(--c-muted-foreground) mt-1">
                Will save as <span className="font-mono text-(--c-foreground)">@{normalisedHandle}</span> ·{' '}
                <Ext href={profileUrlForPage({ handle: normalisedHandle, platform: form.platform })} target="_blank" rel="noreferrer"
                  className="text-orange-600 hover:underline">
                  preview on {form.platform === 'facebook' ? 'Facebook' : 'Instagram'}
                </Ext>
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="hub-label">Geography *</label>
              <input aria-label="Geography" className="hub-input" value={form.geography} onChange={e => setForm(f => ({ ...f, geography: e.target.value }))} placeholder="Riverside City" />
            </div>
            <div>
              <label className="hub-label">State *</label>
              <StateSelect value={form.state} onChange={state => setForm(f => ({ ...f, state }))} aria-label="State" />
            </div>
          </div>
          <div>
            <label className="hub-label">Follower tier</label>
            <select aria-label="Follower tier" className="hub-input" value={form.followerTier} onChange={e => setForm(f => ({ ...f, followerTier: e.target.value as FollowerTier }))}>
              {FOLLOWER_TIERS.map(t => <option key={t} value={t}>Tier {t}</option>)}
            </select>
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
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">Pick all formats this page accepts. Drives the filters on All pages.</p>
          </div>
          <div>
            <label className="hub-label">Content preference</label>
            <div className="flex gap-2 flex-wrap">
              {PAGE_CONTENT_PREFERENCES.map(p => {
                const selected = form.contentPreferences.includes(p)
                return (
                  <button key={p} type="button" onClick={() => toggleContentPref(p)}
                    className={`text-xs px-3 py-1.5 rounded-[12px] border transition-colors ${
                      selected
                        ? 'bg-orange-100 border-orange-300 text-orange-700 font-medium'
                        : 'bg-(--c-card) border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent)'
                    }`}>
                    {p}
                  </button>
                )
              })}
            </div>
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">The kind of content this page is known for. Powers page recommendations and underperformance hints.</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="hub-label">Followers</label>
              <input aria-label="Followers" type="number" min={0} className="hub-input" value={form.followers}
                onChange={e => setForm(f => ({ ...f, followers: Number(e.target.value) || 0 }))} />
            </div>
            <div>
              <label className="hub-label">Inv. posts</label>
              <input aria-label="Inv. posts" type="number" min={0} className="hub-input" value={form.inventoryPosts}
                onChange={e => setForm(f => ({ ...f, inventoryPosts: Number(e.target.value) || 0 }))} />
            </div>
            <div>
              <label className="hub-label">Inv. stories</label>
              <input aria-label="Inv. stories" type="number" min={0} className="hub-input" value={form.inventoryStories}
                onChange={e => setForm(f => ({ ...f, inventoryStories: Number(e.target.value) || 0 }))} />
            </div>
          </div>
        </div>
        {submitError && (
          <div className="px-4 py-2 text-xs text-rose-700 bg-rose-50 border-t border-rose-200">{submitError}</div>
        )}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border)">
          <button onClick={onClose} disabled={submitting} className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">Cancel</button>
          <button onClick={submit} disabled={!canSubmit}
            className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed">
            {submitting ? 'Adding…' : 'Add page'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}

export function AddInventoryModal({ pages, initialPage, onClose }:
  { pages: OutreachPage[]; initialPage: OutreachPage; onClose: () => void }) {
  const [pageId, setPageId] = useState(initialPage.id)
  const [addPosts, setAddPosts] = useState(0)
  const [addStories, setAddStories] = useState(0)
  const current = pages.find(p => p.id === pageId) ?? initialPage
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    if (saving) return
    setSaving(true); setError(null)
    try {
      await updatePage(pageId, {
        inventoryPosts: current.inventoryPosts + addPosts,
        inventoryStories: current.inventoryStories + addStories,
      })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add inventory.')
      setSaving(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-md max-h-full overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-(--c-border)">
          <h2 className="text-base text-(--c-foreground)">Top up inventory</h2>
          <button onClick={onClose} className="text-(--c-muted-foreground) hover:text-(--c-foreground) text-xl leading-none">×</button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="hub-label">Page</label>
            <select aria-label="Page" className="hub-input" value={pageId} onChange={e => setPageId(e.target.value)}>
              {pages.map(p => <option key={p.id} value={p.id}>@{p.handle}</option>)}
            </select>
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">
              Current: {current.inventoryPosts} posts · {current.inventoryStories} stories
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="hub-label">Add posts</label>
              <input aria-label="Add posts" type="number" min={0} className="hub-input" value={addPosts}
                onChange={e => setAddPosts(Number(e.target.value) || 0)} />
            </div>
            <div>
              <label className="hub-label">Add stories</label>
              <input aria-label="Add stories" type="number" min={0} className="hub-input" value={addStories}
                onChange={e => setAddStories(Number(e.target.value) || 0)} />
            </div>
          </div>
          <div className="hub-card bg-(--c-muted) text-xs py-2">
            New totals: <strong>{current.inventoryPosts + addPosts}</strong> posts · <strong>{current.inventoryStories + addStories}</strong> stories
          </div>
        </div>
        {error && <div role="alert" className="px-4 py-2 text-xs text-rose-700 bg-rose-50 border-t border-rose-200">{error}</div>}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border)">
          <button onClick={onClose} disabled={saving} className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">Cancel</button>
          <button onClick={submit} disabled={saving || addPosts + addStories === 0}
            className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed">
            {saving ? 'Adding…' : 'Add inventory'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
