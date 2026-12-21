"use client";
import { useState } from 'react'
import { BarChart3, Clock, ExternalLink, Plus, QrCode as QrIcon, Search, ShieldCheck, Upload } from 'lucide-react'
import { destinationText, notices, stateOf, type QrCode, type QrState } from '@/lib/demos/nerve-dept-content-qrrules'
import { Link } from '../../../main/host'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../main/ui'
import { useData, useNow, useParam } from '../hooks'
import { AnalyticsPanel } from './Analytics'
import { ApprovalsPanel, TeamAccessPanel } from './Access'
import { BulkImport } from './Bulk'
import { CreateForm } from './CreateForm'
import { Artwork, Chip, StateBadge, TYPE_META, plain, solid } from './bits'

const STATE_FILTERS: { v: QrState | 'live'; label: string }[] = [
  { v: 'live', label: 'All' }, { v: 'active', label: 'Active' }, { v: 'draft', label: 'Draft' }, { v: 'paused', label: 'Paused' },
  { v: 'expired', label: 'Expired' }, { v: 'suspended', label: 'Suspended' }, { v: 'archived', label: 'Archived' },
]
const TABS = ['codes', 'analytics', 'approvals', 'settings']
const PAGE = 25
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const host = (url: string) => { try { return new URL(url).hostname } catch { return url } }

export default function QrDashboard() {
  const { qr } = useData()
  const now = useNow().toISOString()
  const [asked, setAsked] = useParam('tab')
  const tab = asked && TABS.includes(asked) ? asked : 'codes'
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<QrState | 'live'>('live')
  const [panel, setPanel] = useState<'create' | 'bulk' | null>(null)
  const [most, setMost] = useState(PAGE)
  const setTab = (t: string) => setAsked(t === 'codes' ? null : t, true)
  const openPanel = (p: 'create' | 'bulk') => { setTab('codes'); setPanel(tab === 'codes' && panel === p ? null : p) }

  const codes = qr.codes.map(c => ({ ...c, state: stateOf(c, now) }))
  const within = (c: QrCode, f: QrState | 'live') => (f === 'live' ? c.state !== 'archived' : c.state === f)
  const count = (f: QrState | 'live') => codes.filter(c => within(c, f)).length
  const q = search.trim().toLowerCase()
  const found = codes.filter(c => within(c, filter) && `${c.title} ${destinationText(c.destination)}`.toLowerCase().includes(q))
  const due = notices(qr, now)

  return (
    <div className="animate-fade-in space-y-5 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0"><QrIcon className="w-5 h-5 text-indigo-600" /></div>
          <div className="min-w-0">
            <h1 className="text-2xl text-(--c-foreground)">QR Codes</h1>
            <p className="text-sm text-(--c-muted-foreground)">One printed code per asset. Change where it goes without reprinting.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-expanded={panel === 'bulk'} onClick={() => openPanel('bulk')} className={plain}><Upload className="w-4 h-4" /> Bulk upload</button>
          <button type="button" aria-expanded={panel === 'create'} onClick={() => openPanel('create')} className={solid}><Plus className="w-4 h-4" /> Create QR</button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="w-full gap-1 !h-auto">
          <TabsTrigger value="codes" className="gap-1.5"><QrIcon className="w-4 h-4" /> Codes <span className="text-[10px] px-1.5 rounded-full bg-(--c-muted) text-(--c-muted-foreground)">{count('live')}</span></TabsTrigger>
          <TabsTrigger value="analytics" className="gap-1.5"><BarChart3 className="w-4 h-4" /> Analytics</TabsTrigger>
          <TabsTrigger value="approvals" className="gap-1.5"><Clock className="w-4 h-4" /> Approvals {qr.pending.length > 0 && <span className="text-[10px] px-1.5 rounded-full bg-amber-100 text-amber-800">{qr.pending.length}</span>}</TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5"><ShieldCheck className="w-4 h-4" /> Access &amp; settings</TabsTrigger>
        </TabsList>

        <TabsContent value="codes" className="mt-5 space-y-4">
          {due.length > 0 && (
            <div className="hub-card border-amber-200 bg-amber-50 space-y-1.5">
              <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-amber-600" /><h2 className="text-sm font-semibold text-(--c-foreground)">Needs attention ({due.length})</h2></div>
              <ul className="space-y-1">
                {due.map(n => (
                  <li key={`${n.id}${n.detail}`} className="text-xs flex justify-between gap-2">
                    <Link to={`/qr/${n.id}`} className="text-(--c-foreground) hover:text-indigo-600 truncate cursor-pointer">{n.title}</Link>
                    <span className={`shrink-0 ${n.bad ? 'text-rose-600' : 'text-amber-700'}`}>{n.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {panel === 'create' && <CreateForm onClose={() => setPanel(null)} />}
          {panel === 'bulk' && <BulkImport />}

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-(--c-muted-foreground) absolute left-3 top-1/2 -translate-y-1/2" />
              <input aria-label="Search codes" className="hub-input !pl-9 w-full" placeholder="Search by name or destination..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STATE_FILTERS.filter(f => f.v === 'live' || count(f.v)).map(f => (
                <button key={f.v} type="button" aria-pressed={filter === f.v} onClick={() => setFilter(f.v)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition ${filter === f.v ? 'bg-(--c-foreground) text-(--c-background) border-(--c-foreground)' : 'bg-(--c-background) text-(--c-muted-foreground) border-(--c-border) hover:border-(--c-foreground)/30'}`}>
                  {f.label} <span className="opacity-60">{count(f.v)}</span>
                </button>
              ))}
            </div>
          </div>

          {found.length === 0 ? (
            <div className="hub-card text-center py-14">
              <QrIcon className="w-8 h-8 mx-auto text-(--c-muted-foreground)/60" />
              <p className="text-sm text-(--c-foreground) mt-3">No codes match</p>
              <p className="text-xs text-(--c-muted-foreground) mt-1">Try another search or filter.</p>
            </div>
          ) : (
            <div className="hub-card !p-0 overflow-x-auto">
              <table className="w-full text-sm min-w-[560px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-(--c-muted-foreground) border-b border-(--c-border) bg-(--c-muted)/30">
                    <th className="px-4 py-2.5">Code</th><th className="px-4 py-2.5">Opens</th><th className="px-4 py-2.5 hidden @5xl:table-cell">Lifetime</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5 hidden @6xl:table-cell">Updated</th>
                  </tr>
                </thead>
                <tbody>{found.slice(0, most).map(c => <CodeRow key={c.id} code={c} />)}</tbody>
              </table>
              {found.length > most && <button type="button" className="w-full py-3 text-xs text-indigo-600 hover:bg-(--c-accent)" onClick={() => setMost(most + PAGE)}>Show more ({found.length - most} left)</button>}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="mt-5"><AnalyticsPanel /></TabsContent>
        <TabsContent value="approvals" className="mt-5"><ApprovalsPanel /></TabsContent>
        <TabsContent value="settings" className="mt-5"><TeamAccessPanel /></TabsContent>
      </Tabs>
    </div>
  )
}

function CodeRow({ code: c }: { code: QrCode }) {
  const { type, url } = c.destination
  return (
    <tr className="border-b border-(--c-border)/60 last:border-0 hover:bg-(--c-accent)/40">
      <td className="px-4 py-2.5">
        <Link to={`/qr/${c.id}`} className="flex items-center gap-3 group cursor-pointer">
          <Artwork code={c} className="w-10 h-10 object-contain rounded-md border border-(--c-border) bg-white p-0.5 shrink-0" />
          <span className="min-w-0">
            <span className="block font-medium text-(--c-foreground) group-hover:text-indigo-600">{c.title}</span>
            <span className="block text-[11px] text-(--c-muted-foreground)">Content</span>
          </span>
        </Link>
      </td>
      <td className="px-4 py-2.5 max-w-[320px] min-w-0">
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 mr-1.5">{TYPE_META[type].short}</span>
        <span className="inline-flex items-center gap-1 text-(--c-muted-foreground) align-middle max-w-[160px] @6xl:max-w-[230px]" title={destinationText(c.destination)}>
          <span className="truncate">{type === 'url' ? host(url) : c.destination.config.file?.title || destinationText(c.destination)}</span>{type === 'url' && <ExternalLink className="w-3 h-3 shrink-0" />}
        </span>
      </td>
      <td className="px-4 py-2.5 hidden @5xl:table-cell"><Chip>{c.lifetime_mode === 'permanent' ? 'Permanent' : c.expires_at ? `Until ${day(c.expires_at)}` : 'Starts on first open'}</Chip></td>
      <td className="px-4 py-2.5"><StateBadge state={c.state} /></td>
      <td className="px-4 py-2.5 text-(--c-muted-foreground) hidden @6xl:table-cell whitespace-nowrap">{day(c.updated_at)}</td>
    </tr>
  )
}
