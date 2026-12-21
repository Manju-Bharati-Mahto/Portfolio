"use client"
import { Link } from '../host'
import type { AppUser, Entry } from '@/lib/demos/nerve-main'
import { Users, FileText, Palette, Shield, UserCheck, User, Image as ImageIcon, FolderKanban, ClipboardCheck, ThumbsUp, ThumbsDown } from 'lucide-react'
import { CONTENT_TYPES } from '@/lib/demos/nerve-main'
import { useMain } from '../store'

const CONTENT_STYLE = {
  bg50: 'bg-blue-50', bg100: 'bg-blue-100',
  text600: 'text-blue-600', text700: 'text-blue-700',
  bar: 'bg-blue-500', badge: 'bg-blue-100 text-blue-700',
}

export function ContentTeamContent({ allUsers, allEntries }: { allUsers: AppUser[]; allEntries: Entry[] }) {
  const s = CONTENT_STYLE
  const teamUsers    = allUsers.filter(u => u.team === 'content')
  const admins       = teamUsers.filter(u => u.role === 'admin')
  const subAdmins    = teamUsers.filter(u => u.role === 'sub_admin')
  const members      = teamUsers.filter(u => u.role === 'user')
  const teamEntries  = allEntries.filter(e => (CONTENT_TYPES as readonly string[]).includes(e.type))

  const statCards = [
    { label: 'Admins',     value: admins.length,      icon: Shield,    bg: s.bg50,         color: s.text600 },
    { label: 'Team Leads', value: subAdmins.length,   icon: UserCheck, bg: 'bg-teal-50',   color: 'text-teal-600' },
    { label: 'Members',    value: members.length,     icon: User,      bg: 'bg-green-50',  color: 'text-green-600' },
    { label: 'Entries',    value: teamEntries.length, icon: FileText,  bg: s.bg50,         color: s.text600 },
  ]
  const groups = [
    { label: 'Admins',     items: admins,    badge: s.badge },
    { label: 'Team Leads', items: subAdmins, badge: 'bg-teal-100 text-teal-700' },
    { label: 'Members',    items: members,   badge: 'bg-green-100 text-green-700' },
  ]

  return (
    <div className="space-y-5 pt-4">
      <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="hub-card flex items-center gap-3 py-3">
              <div className={`w-9 h-9 rounded-[12px] flex items-center justify-center ${card.bg} shrink-0`}>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div>
                <div className="text-2xl text-(--c-foreground) leading-none">{card.value}</div>
                <div className="text-xs text-(--c-muted-foreground) mt-0.5">{card.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 @3xl:grid-cols-5 gap-5">
        <div className="@3xl:col-span-3 hub-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Content Team Members</h2>
            <Link to="/content/team" className="text-xs text-(--c-primary) hover:underline">View all</Link>
          </div>
          {groups.map(group => group.items.length > 0 && (
            <div key={group.label} className="mb-4 last:mb-0">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-(--c-muted-foreground) mb-2">{group.label}</p>
              {group.items.map(u => (
                <div key={u.id} className="flex items-center justify-between py-2 border-b border-(--c-border) last:border-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-full ${s.bg100} flex items-center justify-center shrink-0`}>
                      <span className={`text-xs font-semibold ${s.text700}`}>{(u.full_name || u.email)[0].toUpperCase()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-(--c-foreground) truncate">{u.full_name || 'Unnamed'}</p>
                      <p className="text-xs text-(--c-muted-foreground) truncate">{u.email}</p>
                    </div>
                  </div>
                  <span className={`hub-badge shrink-0 ${group.badge}`}>{group.label.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          ))}
          {teamUsers.length === 0 && <p className="text-sm text-(--c-muted-foreground) text-center py-6">No members assigned yet.</p>}
        </div>

        <div className="@3xl:col-span-2 hub-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Recent entries</h2>
            <Link to="/browse" className="text-xs text-(--c-primary) hover:underline">Browse all</Link>
          </div>
          {teamEntries.length === 0 && <p className="text-sm text-(--c-muted-foreground) text-center py-6">No entries yet.</p>}
          {teamEntries.slice(0, 6).map(e => (
            <div key={e.id} className="py-2.5 border-b border-(--c-border) last:border-0">
              <p className="text-sm font-medium text-(--c-foreground) truncate leading-tight">{e.title}</p>
              <div className="flex gap-1.5 mt-1 flex-wrap">
                <span className={`hub-badge ${s.bg50} ${s.text700}`}>{e.type}</span>
                <span className="hub-badge bg-(--c-primary)/5 text-(--c-primary)/70">{e.dept}</span>
              </div>
              <p className="text-[11px] text-(--c-muted-foreground) mt-0.5">{e.entry_date}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function BrandingTeamContent({ allUsers }: { allUsers: AppUser[] }) {
  const stats = useMain(s => s.data.branding)

  const teamUsers = allUsers.filter(u => u.team === 'branding')
  const admins    = teamUsers.filter(u => u.role === 'admin')
  const subAdmins = teamUsers.filter(u => u.role === 'sub_admin')
  const members   = teamUsers.filter(u => u.role === 'user')

  const reportPct = stats && stats.today_total > 0
    ? Math.round((stats.today_submitted / stats.today_total) * 100) : 0

  const statCards = [
    { label: 'Admins',     value: admins.length,               icon: Shield,         bg: 'bg-pink-50',   color: 'text-pink-600' },
    { label: 'Team Leads', value: subAdmins.length,            icon: UserCheck,      bg: 'bg-teal-50',   color: 'text-teal-600' },
    { label: 'Members',    value: members.length,              icon: User,           bg: 'bg-green-50',  color: 'text-green-600' },
    { label: 'Designs',    value: stats?.designs_count ?? '—', icon: ImageIcon,          bg: 'bg-pink-50',   color: 'text-pink-600' },
    { label: 'Projects',   value: stats?.projects_count ?? '—',icon: FolderKanban,   bg: 'bg-purple-50', color: 'text-purple-600' },
    {
      label: "Today's Reports",
      value: stats ? `${stats.today_submitted}/${stats.today_total}` : '—',
      icon: ClipboardCheck,
      bg: reportPct === 100 ? 'bg-green-50' : 'bg-amber-50',
      color: reportPct === 100 ? 'text-green-600' : 'text-amber-600',
    },
  ]

  const groups = [
    { label: 'Admins',     items: admins,    badge: 'bg-pink-100 text-pink-700' },
    { label: 'Team Leads', items: subAdmins, badge: 'bg-teal-100 text-teal-700' },
    { label: 'Members',    items: members,   badge: 'bg-green-100 text-green-700' },
  ]

  return (
    <div className="space-y-5 pt-4">
      <div className="grid grid-cols-3 @3xl:grid-cols-3 @7xl:grid-cols-6 gap-3">
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="hub-card flex items-center gap-2.5 py-3">
              <div className={`w-8 h-8 rounded-[12px] flex items-center justify-center ${card.bg} shrink-0`}>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div>
                <div className={`text-xl leading-none ${!stats ? 'text-(--c-muted-foreground)' : 'text-(--c-foreground)'}`}>
                  {card.value}
                </div>
                <div className="text-[10px] text-(--c-muted-foreground) mt-0.5 leading-tight">{card.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 @3xl:grid-cols-5 gap-5">
        <div className="@3xl:col-span-3 hub-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Branding Team Members</h2>
            <Link to="/branding/team" className="text-xs text-(--c-primary) hover:underline">Manage</Link>
          </div>
          {groups.map(group => group.items.length > 0 && (
            <div key={group.label} className="mb-4 last:mb-0">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-(--c-muted-foreground) mb-2">{group.label}</p>
              {group.items.map(u => (
                <div key={u.id} className="flex items-center justify-between py-2 border-b border-(--c-border) last:border-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-pink-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-semibold text-pink-700">{(u.full_name || u.email)[0].toUpperCase()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-(--c-foreground) truncate">{u.full_name || 'Unnamed'}</p>
                      <p className="text-xs text-(--c-muted-foreground) truncate">{u.email}</p>
                    </div>
                  </div>
                  <span className={`hub-badge shrink-0 ${group.badge}`}>{group.label.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          ))}
          {teamUsers.length === 0 && <p className="text-sm text-(--c-muted-foreground) text-center py-6">No members assigned yet.</p>}
        </div>

        <div className="@3xl:col-span-2 space-y-4">
          <div className="hub-card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-(--c-foreground)">Daily Reports — Today</h2>
              <Link to="/branding/team" className="text-xs text-(--c-primary) hover:underline">Details</Link>
            </div>
            {!stats || stats.recent_designs.length === 0 ? (
              <p className="text-xs text-(--c-muted-foreground) text-center py-3">No designs uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {stats.recent_designs.map(d => (
                  <div key={d.id} className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="grid w-10 h-10 shrink-0 place-items-center rounded-[12px] bg-pink-100 text-pink-600"><ImageIcon className="w-4 h-4" /></span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-(--c-foreground) truncate">{d.title}</p>
                      <p className="text-[10px] text-(--c-muted-foreground) truncate">{d.uploader_name}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[10px] text-(--c-muted-foreground)">
                      <span className="flex items-center gap-0.5 text-green-600">
                        <ThumbsUp className="w-3 h-3" />{d.upvotes}
                      </span>
                      <span className="flex items-center gap-0.5 text-red-500">
                        <ThumbsDown className="w-3 h-3" />{d.downvotes}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hub-card">
            <h2 className="text-sm font-semibold text-(--c-foreground) mb-2">Quick links</h2>
            {[
              { to: '/branding/dashboard', icon: Palette,       label: 'Admin Dashboard' },
              { to: '/branding/browse',    icon: ImageIcon,         label: 'Design Gallery' },
              { to: '/branding/team',      icon: Users,         label: 'Team & Projects' },
            ].map(({ to, icon: Icon, label }) => (
              <Link key={to} to={to}
                className="flex items-center gap-2.5 px-2 py-2 rounded-[12px] hover:bg-(--c-accent) transition-colors text-sm text-(--c-foreground)">
                <Icon className="w-4 h-4 text-pink-500 shrink-0" />{label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
