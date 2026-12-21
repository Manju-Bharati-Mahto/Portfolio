"use client";
import { BookOpen, FileText, MessageSquare, PlusCircle, Search, Users } from 'lucide-react'
import { Link } from '../../../main/host'
import { useData, useMe } from '../hooks'
import { ActionLink, EntryLine, Initial, Stats, Title, useEntryStats } from './bits'

export default function ContentLeadDashboard() {
  const me = useMe()
  const users = useData().people.filter(p => p.role === 'user')
  const { entries, total, thisMonth, research } = useEntryStats()
  return (
    <div className="animate-fade-in space-y-6">
      <Title icon={FileText} title="Content Team Lead Dashboard">{`Welcome, ${me.name}. You manage the content team.`}</Title>
      <Stats items={[
        { label: 'Content entries', value: total, icon: FileText, bg: 'bg-blue-50', color: 'text-blue-600' },
        { label: 'This month', value: thisMonth, icon: FileText, bg: 'bg-amber-50', color: 'text-amber-600' },
        { label: 'Research papers', value: research, icon: BookOpen, bg: 'bg-green-50', color: 'text-green-600' },
        { label: 'Team users', value: users.length, icon: Users, bg: 'bg-purple-50', color: 'text-purple-600' },
      ]} />
      <div className="grid grid-cols-1 @5xl:grid-cols-3 gap-5">
        <div className="hub-card @5xl:col-span-2 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Recent content entries</h2>
            <Link to="/browse" className="text-xs text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"><Search className="w-3 h-3" /> Browse all</Link>
          </div>
          {entries.slice(0, 6).map(e => <EntryLine key={e.id} entry={e} />)}
        </div>
        <div className="space-y-4">
          <div className="hub-card">
            <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Quick actions</h2>
            <ActionLink to="/add" icon={PlusCircle} label="Add entry" />
            <ActionLink to="/browse" icon={Search} label="Browse" />
            <ActionLink to="/content/team" icon={Users} label="Team members" />
            <ActionLink to="/ai/query" icon={MessageSquare} label="Ask AI" />
          </div>
          <div className="hub-card">
            <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">My team ({users.length})</h2>
            <div className="space-y-2">
              {users.map(u => <div key={u.id} className="flex items-center gap-2"><Initial name={u.full_name} size="w-6 h-6" /><span className="text-xs text-(--c-foreground) truncate">{u.full_name}</span></div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
