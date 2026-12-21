"use client";
import { Layers } from 'lucide-react'
import { useData } from '../hooks'
import { Initial } from './bits'

const GROUPS = [
  { role: 'admin', label: 'Admins', badge: 'bg-blue-100 text-blue-700' },
  { role: 'sub_admin', label: 'Team Leaders (Sub Admin)', badge: 'bg-teal-100 text-teal-700' },
  { role: 'user', label: 'Members', badge: 'bg-green-100 text-green-700' },
]

export default function TeamPanel() {
  const { people } = useData()
  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl text-(--c-foreground)">Team Members</h1>
        <p className="text-sm text-(--c-muted-foreground) mt-1">Members of your Content team</p>
      </div>
      <div className="hub-card">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-100"><Layers className="w-4 h-4 text-blue-700" /></div>
          <h2 className="text-sm font-semibold text-(--c-foreground)">Content Team</h2>
          <span className="ml-auto text-xs text-(--c-muted-foreground)">{people.length} members</span>
        </div>
        {GROUPS.map(({ role, label, badge }) => {
          const group = people.filter(p => p.role === role)
          return group.length > 0 && (
            <div key={role} className="mb-4 last:mb-0">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-(--c-muted-foreground) mb-2 px-1">{label}</h3>
              {group.map(u => (
                <div key={u.id} className="flex items-center justify-between gap-3 py-2.5 px-1 border-b border-(--c-border) last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <Initial name={u.full_name} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-(--c-foreground)">{u.full_name}</p>
                      <p className="text-xs text-(--c-muted-foreground) truncate">{[u.email, u.department].filter(Boolean).join(' · ')}</p>
                    </div>
                  </div>
                  <span className={`hub-badge shrink-0 ${badge}`}>{label.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
