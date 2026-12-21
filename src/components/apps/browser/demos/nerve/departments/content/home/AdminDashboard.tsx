"use client";
import { useState } from 'react'
import { BookOpen, Download, FileText, MessageSquare, Newspaper, Plus, PlusCircle, Search, Star, Users } from 'lucide-react'
import { CONTENT_TYPES } from '@/lib/demos/nerve-main'
import type { Member } from '@/lib/demos/nerve-dept-content-desk'
import { addMember } from '@/lib/demos/nerve-dept-content-team'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from '../../../main/charts'
import { Link } from '../../../main/host'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../../main/ui'
import { ErrorLine, btn } from '../desk/Frame'
import { useData, useMe, useStep } from '../hooks'
import { ActionLink, EntryLine, Initial, Stats, Title, useEntryStats } from './bits'

export default function ContentAdminDashboard() {
  const me = useMe()
  const { people } = useData()
  const { entries, total, thisMonth, research } = useEntryStats()
  const [adding, setAdding] = useState<{ lead: Member | null } | null>(null)

  const team = people.filter(p => p.role !== 'admin')
  const leads = team.filter(p => p.role === 'sub_admin')
  const members = team.filter(p => p.role === 'user')
  const unassigned = members.filter(m => !leads.some(l => l.id === m.managed_by))
  const byType = CONTENT_TYPES.map(t => ({ type: t, Entries: entries.filter(e => e.type === t).length })).filter(d => d.Entries > 0)

  return (
    <div className="animate-fade-in space-y-6">
      <Title icon={FileText} title="Content Team Dashboard">{`Welcome, ${me.name}`}</Title>
      <Stats items={[
        { label: 'Content entries', value: total, icon: FileText, bg: 'bg-blue-50', color: 'text-blue-600' },
        { label: 'This month', value: thisMonth, icon: Star, bg: 'bg-amber-50', color: 'text-amber-600' },
        { label: 'Research papers', value: research, icon: BookOpen, bg: 'bg-green-50', color: 'text-green-600' },
        { label: 'Team members', value: team.length, icon: Users, bg: 'bg-purple-50', color: 'text-purple-600' },
      ]} />

      <div className="grid grid-cols-1 @5xl:grid-cols-3 gap-5">
        <div className="hub-card @5xl:col-span-2 min-w-0">
          <div className="flex items-center gap-2 mb-4"><BookOpen className="w-4 h-4 text-(--c-muted-foreground)" /><h2 className="text-sm font-semibold text-(--c-foreground)">Entries by type</h2></div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={byType} label="Entries by type">
              <CartesianGrid vertical={false} /><XAxis dataKey="type" /><YAxis width={24} /><Tooltip />
              <Bar dataKey="Entries" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="hub-card">
          <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Quick actions</h2>
          <div className="grid @2xl:grid-cols-2 @5xl:grid-cols-1">
            <ActionLink to="/add" icon={PlusCircle} label="Add entry" desc="Log a content update" />
            <ActionLink to="/browse" icon={Search} label="Browse all" desc="Search all entries" />
            <ActionLink to="/content/team" icon={Users} label="Team members" desc="View your team" />
            <ActionLink to="/ai/query" icon={MessageSquare} label="Ask AI" desc="Query knowledge base" />
            <ActionLink to="/ai/newsletter" icon={Newspaper} label="Newsletter" desc="Generate newsletter" />
            <ActionLink to="/admin/export" icon={Download} label="Export" desc="Download data" />
          </div>
        </div>
      </div>

      <div className="hub-card">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-sm font-semibold text-(--c-foreground)">Team management</h2>
          <button type="button" onClick={() => setAdding({ lead: null })} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 hover:opacity-80 transition-opacity"><Plus className="w-3.5 h-3.5" /> Add Team Lead</button>
        </div>
        <div className="space-y-3">
          {leads.map(lead => {
            const under = members.filter(m => m.managed_by === lead.id)
            return (
              <div key={lead.id} className="border border-(--c-border) rounded-xl overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3 bg-teal-50 border-b border-(--c-border) flex-wrap">
                  <Initial name={lead.full_name} tone="bg-teal-100 text-teal-700" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-(--c-foreground) truncate">{lead.full_name}</p>
                    <p className="text-xs text-(--c-muted-foreground) truncate">{[lead.email, lead.department].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className="hub-badge bg-teal-100 text-teal-700 shrink-0 @max-2xl:hidden">Team Lead</span>
                  <button type="button" onClick={() => setAdding({ lead })} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 hover:opacity-80 transition-opacity shrink-0"><Plus className="w-3 h-3" /> Add Member</button>
                </div>
                <div className="divide-y divide-(--c-border)">
                  {under.length ? under.map(m => <PersonRow key={m.id} person={m} />) : <p className="text-xs text-(--c-muted-foreground) px-4 py-3">No members assigned to this lead yet.</p>}
                </div>
              </div>
            )
          })}
        </div>
        {unassigned.length > 0 && (
          <div className="mt-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-(--c-muted-foreground) mb-2">Reporting to the Content Head</p>
            <div className="divide-y divide-(--c-border)">{unassigned.map(m => <PersonRow key={m.id} person={m} />)}</div>
          </div>
        )}
      </div>

      <div className="hub-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-(--c-foreground)">Recent content entries</h2>
          <Link to="/browse" className="text-xs text-blue-600 hover:underline cursor-pointer">View all</Link>
        </div>
        <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-x-6">{entries.slice(0, 6).map(e => <EntryLine key={e.id} entry={e} />)}</div>
      </div>

      {adding && <AddPerson lead={adding.lead} onClose={() => setAdding(null)} />}
    </div>
  )
}

function PersonRow({ person }: { person: Member }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <Initial name={person.full_name} size="w-7 h-7" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-(--c-foreground) truncate">{person.full_name}</p>
        <p className="text-xs text-(--c-muted-foreground) truncate">{person.email}</p>
      </div>
      <span className="hub-badge bg-green-100 text-green-700 shrink-0">Member</span>
    </div>
  )
}

const FIELDS = [['full_name', 'Full name *', 'text', 'Full name'], ['email', 'Email *', 'email', 'name@nerve.demo'], ['password', 'Password *', 'password', 'Set a password'], ['department', 'Department', 'text', 'e.g. Engineering']] as const

function AddPerson({ lead, onClose }: { lead: Member | null; onClose: () => void }) {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', department: '' })
  const { run, error } = useStep()
  const save = () => { if (run((d, s) => addMember(d, s, form, lead ? 'user' : 'sub_admin', lead?.id ?? null), `${form.full_name.trim()} was added to the Content team.`)) onClose() }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{lead ? `Add Member under ${lead.full_name}` : 'Add Team Lead'}</DialogTitle></DialogHeader>
        <div className="flex gap-2 flex-wrap">
          <span className="hub-badge bg-blue-50 text-blue-700">Content Team</span>
          <span className="hub-badge bg-(--c-muted) text-(--c-foreground)">{lead ? 'Member' : 'Team Lead'}</span>
          {lead && <span className="hub-badge bg-teal-50 text-teal-700">Under {lead.full_name}</span>}
        </div>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); save() }} noValidate>
          {FIELDS.map(([key, label, type, hint]) => (
            <div key={key}>
              <label className="hub-label" htmlFor={`person-${key}`}>{label}</label>
              <input id={`person-${key}`} className="hub-input" type={type} autoComplete="off" value={form[key]} placeholder={hint} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
            </div>
          ))}
          <ErrorLine error={error} />
          <div className="flex gap-3 pt-1">
            <button type="submit" className={`${btn.primary} flex-1 justify-center`}>Add user</button>
            <button type="button" onClick={onClose} className={btn.secondary}>Cancel</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
