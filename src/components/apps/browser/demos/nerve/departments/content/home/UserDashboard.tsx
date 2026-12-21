"use client";
import { useState } from 'react'
import { BookOpen, Download, FileText, MessageSquare, Newspaper, PlusCircle, Search } from 'lucide-react'
import { CONTENT_TYPES, DEPARTMENTS } from '@/lib/demos/nerve-main'
import { Link } from '../../../main/host'
import { useData, useMe } from '../hooks'
import { EntryLine, Title, dayText } from './bits'

const TOOLS = [
  { to: '/add', icon: PlusCircle, label: 'Add Entry', desc: 'Log a content update', accent: 'bg-blue-50 text-blue-700 hover:bg-blue-100' },
  { to: '/browse', icon: Search, label: 'Browse', desc: 'Search all content', accent: 'bg-(--c-muted) text-(--c-foreground) hover:bg-(--c-accent)' },
  { to: '/ai/query', icon: MessageSquare, label: 'Ask AI', desc: 'Query the knowledge base', accent: 'bg-violet-50 text-violet-700 hover:bg-violet-100' },
  { to: '/ai/newsletter', icon: Newspaper, label: 'Newsletter', desc: 'Generate AI newsletter', accent: 'bg-teal-50 text-teal-700 hover:bg-teal-100' },
  { to: '/admin/export', icon: Download, label: 'Export', desc: 'Download content data', accent: 'bg-amber-50 text-amber-700 hover:bg-amber-100' },
]

export default function ContentUserDashboard() {
  const me = useMe()
  const { entries } = useData()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [dept, setDept] = useState('')
  const q = search.trim().toLowerCase()
  const found = entries.filter(e => (!type || e.type === type) && (!dept || e.dept === dept) && `${e.title} ${e.body}`.toLowerCase().includes(q))
  const highlights = q || type || dept ? [] : entries.filter(e => e.type === 'Research' && e.priority === 'Key highlight').slice(0, 3)

  return (
    <div className="animate-fade-in space-y-6">
      <Title icon={FileText} title={`Welcome, ${me.name}`}>Content Team · Research, Programs & Updates</Title>
      <div className="grid grid-cols-2 @3xl:grid-cols-5 gap-3">
        {TOOLS.map(({ to, icon: Icon, label, desc, accent }) => (
          <Link key={to} to={to} className={`flex flex-col items-center gap-2 p-4 rounded-xl border border-(--c-border) text-center transition-colors cursor-pointer ${accent}`}>
            <Icon className="w-5 h-5" />
            <div><p className="text-sm font-semibold leading-tight">{label}</p><p className="text-[11px] text-(--c-muted-foreground) mt-0.5 leading-tight">{desc}</p></div>
          </Link>
        ))}
      </div>

      {highlights.length > 0 && (
        <div className="hub-card">
          <div className="flex items-center gap-2 mb-3"><BookOpen className="w-4 h-4 text-blue-500" /><h2 className="text-sm font-semibold text-(--c-foreground)">Research highlights</h2></div>
          <div className="space-y-2">
            {highlights.map(e => (
              <div key={e.id} className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 border border-blue-100">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-(--c-foreground)">{e.title}</p>
                  <div className="flex gap-1.5 mt-1 flex-wrap">
                    <span className="hub-badge bg-blue-100 text-blue-700">{e.dept}</span>
                    {e.collaborating_org && <span className="hub-badge bg-blue-50 text-blue-600">+ {e.collaborating_org}</span>}
                  </div>
                </div>
                <span className="text-xs text-(--c-muted-foreground) shrink-0">{dayText(e.entry_date)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="hub-card space-y-3">
        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-(--c-muted-foreground) pointer-events-none" />
            <input aria-label="Search content entries" className="hub-input !pl-9" placeholder="Search content entries..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select aria-label="Type" className="hub-input !w-44 @max-2xl:!w-full shrink-0" value={type} onChange={e => setType(e.target.value)}>
            <option value="">All types</option>{CONTENT_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
          <select aria-label="Department" className="hub-input !w-44 @max-2xl:!w-full shrink-0" value={dept} onChange={e => setDept(e.target.value)}>
            <option value="">All departments</option>{DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
          </select>
        </div>
        <p className="text-xs text-(--c-muted-foreground)">{found.length} {found.length === 1 ? 'entry' : 'entries'}{found.length > 20 && ', the newest 20 shown'}</p>
      </div>

      <div className="hub-card">
        {found.length === 0 ? <p className="text-sm text-(--c-muted-foreground) text-center py-8">No entries match your search.</p>
          : <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-x-6">{found.slice(0, 20).map(e => <EntryLine key={e.id} entry={e} body />)}</div>}
      </div>
    </div>
  )
}
