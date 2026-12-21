"use client"
import { useMemo, useState } from 'react'
import { usePortalState, Link, useCanEditTab } from '../portal'
import { Plus, Filter as FilterIcon } from 'lucide-react'
import { ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend } from '../charts'
import { useOutreachData, pageMetrics, PAGE_TYPES, type PageType, type OutreachPage, effectiveViews } from '../data/outreach'
import { geographyKey, geographyOptions } from '@/lib/demos/nerve-main-states'
import { AddInventoryModal } from './AddPageModal'

export function CampaignTrend() {
  const { posts } = useOutreachData()
  const data = useMemo(() => {
    const byDay = new Map<string, { posts: number; reach: number; eng: number }>()
    for (const p of posts) {
      if (!p.addedAsLive) continue
      const cur = byDay.get(p.date) ?? { posts: 0, reach: 0, eng: 0 }
      cur.posts++
      cur.reach += effectiveViews(p)
      cur.eng += p.likes + p.comments
      byDay.set(p.date, cur)
    }
    return Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b))
      .map(([day, v]) => ({ day: day.slice(5), ...v }))
  }, [posts])

  return (
    <div className="hub-card">
      <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Overall campaign performance</h2>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} />
          <YAxis yAxisId="l" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} width={48} />
          <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 10, fill: 'var(--c-muted-foreground)' }} width={36} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-card)' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line yAxisId="l" type="monotone" dataKey="reach" name="Reach" stroke="#f97316" strokeWidth={2} dot={false} />
          <Line yAxisId="l" type="monotone" dataKey="eng"   name="Engagement" stroke="#3b82f6" strokeWidth={2} dot={false} />
          <Line yAxisId="r" type="monotone" dataKey="posts" name="Posts" stroke="#10b981" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function InventoryHeatmap() {
  const { pages, posts } = useOutreachData()
  const canEditPages = useCanEditTab('pages')
  const [geoFilter, setGeoFilter] = usePortalState<string>('outreach.analytics.heatmap.geo', '')
  const [typeFilter, setTypeFilter] = usePortalState<PageType | ''>('outreach.analytics.heatmap.type', '')
  const [topUp, setTopUp] = useState<OutreachPage | null>(null)

  const geographies = useMemo(() => geographyOptions(pages.map(p => p.geography)), [pages])
  const geographyLabel = useMemo(() => new Map(geographies.map(g => [g.key, g.label])), [geographies])

  const rows = useMemo(() => {
    return pages
      .filter(p => (!geoFilter || geographyKey(p.geography) === geoFilter) && (!typeFilter || p.type === typeFilter))
      .map(p => {
        const m = pageMetrics(p, posts)
        const pctPosts = p.inventoryPosts ? m.postsDone / p.inventoryPosts : 0
        return { page: p, m, pctPosts }
      })
      .sort((a, b) => b.pctPosts - a.pctPosts)
  }, [pages, posts, geoFilter, typeFilter])

  function bg(pct: number): string {
    if (pct >= 0.95) return 'bg-rose-500/90 text-white'
    if (pct >= 0.80) return 'bg-rose-300 text-rose-900'
    if (pct >= 0.60) return 'bg-amber-300 text-amber-900'
    if (pct >= 0.30) return 'bg-emerald-300 text-emerald-900'
    if (pct >= 0.01) return 'bg-emerald-100 text-emerald-700'
    return 'bg-(--c-muted) text-(--c-muted-foreground)'
  }

  const grouped = useMemo(() => {
    const byGeo = new Map<string, typeof rows>()
    for (const r of rows) {
      const key = geographyKey(r.page.geography)
      const arr = byGeo.get(key) ?? []
      arr.push(r)
      byGeo.set(key, arr)
    }
    return Array.from(byGeo.entries())
      .map(([key, gRows]) => [geographyLabel.get(key) ?? gRows[0].page.geography, gRows] as const)
      .sort(([a], [b]) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
  }, [rows, geographyLabel])

  return (
    <div className="space-y-4">
      <div className="hub-card py-3 flex items-center gap-2 flex-wrap">
        <FilterIcon className="w-4 h-4 text-(--c-muted-foreground)" />
        <select aria-label="Geography" value={geoFilter} onChange={e => setGeoFilter(e.target.value)} className="hub-input py-1.5 text-xs w-40">
          <option value="">All geographies</option>
          {geographies.map(g => <option key={g.key} value={g.key}>{g.label}</option>)}
        </select>
        <select aria-label="Type" value={typeFilter} onChange={e => setTypeFilter(e.target.value as PageType | '')} className="hub-input py-1.5 text-xs w-32">
          <option value="">Any type</option>
          {PAGE_TYPES.map(t => <option key={t} value={t}>{t === 'ru' ? 'RU' : 'State'}</option>)}
        </select>
        <span className="text-xs text-(--c-muted-foreground)">{rows.length} pages</span>
        {canEditPages && (
          <button onClick={() => setTopUp(pages[0] ?? null)} disabled={pages.length === 0}
            className="text-xs px-3 py-1.5 rounded-[12px] bg-orange-600 text-white hover:opacity-90 disabled:opacity-40 inline-flex items-center gap-1.5 ml-auto">
            <Plus className="w-3.5 h-3.5" /> Add inventory
          </button>
        )}
      </div>

      <div className="hub-card flex items-center gap-3 text-xs flex-wrap">
        <span className="text-(--c-muted-foreground)">Inventory consumption legend (posts + reels — stories excluded):</span>
        <Legend2 cls="bg-emerald-100 text-emerald-700"  label="<30% (under-used)" />
        <Legend2 cls="bg-emerald-300 text-emerald-900" label="30-60%" />
        <Legend2 cls="bg-amber-300 text-amber-900"     label="60-80%" />
        <Legend2 cls="bg-rose-300 text-rose-900"       label="80-95%" />
        <Legend2 cls="bg-rose-500/90 text-white"       label="≥95% (burned)" />
        <Legend2 cls="bg-(--c-muted) text-(--c-muted-foreground)"   label="Idle" />
      </div>

      {topUp && <AddInventoryModal pages={pages} initialPage={topUp} onClose={() => setTopUp(null)} />}

      {grouped.map(([geo, gRows]) => (
        <div key={geo} className="hub-card">
          <h3 className="text-sm font-semibold text-(--c-foreground) mb-3">{geo} <span className="text-xs text-(--c-muted-foreground) font-normal">({gRows.length} pages)</span></h3>
          <div className="grid grid-cols-2 @3xl:grid-cols-4 @5xl:grid-cols-6 gap-2">
            {gRows.map(({ page, m, pctPosts }) => (
              <Link key={page.id} to={`/outreach/pages/${page.id}`}
                title={`@${page.handle} — ${m.postsDone}/${page.inventoryPosts} posts+reels = ${Math.round(pctPosts * 100)}% (stories excluded)`}
                className={`p-3 rounded-[12px] ${bg(pctPosts)} hover:opacity-90 transition-opacity`}>
                <p className="text-xs font-medium truncate">@{page.handle}</p>
                <p className="text-lg font-mono tabular-nums leading-none mt-1">{Math.round(pctPosts * 100)}%</p>
                <p className="text-[10px] opacity-80 mt-1">{m.postsDone} of {page.inventoryPosts} posts + reels</p>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Legend2({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`w-3 h-3 rounded ${cls.split(' ')[0]}`} />
      <span className="text-(--c-muted-foreground)">{label}</span>
    </span>
  )
}

export function StatusChip({ s }: { s: 'over-used' | 'under-used' | 'on-track' | 'idle' }) {
  const map = {
    'over-used':  { label: 'Over-used',  cls: 'bg-rose-100 text-rose-700' },
    'on-track':   { label: 'On-track',   cls: 'bg-emerald-100 text-emerald-700' },
    'under-used': { label: 'Under-used', cls: 'bg-amber-100 text-amber-700' },
    'idle':       { label: 'Idle',       cls: 'bg-(--c-muted) text-(--c-muted-foreground)' },
  }[s]
  return <span className={`hub-badge ${map.cls}`}>{map.label}</span>
}
