"use client"
import { useMemo } from 'react'
import { Link } from '../host'
import type { AppUser } from '@/lib/demos/nerve-main'
import { Users, FileText, FolderKanban, ClipboardCheck, Clock, Megaphone, Send, Calendar as CalendarIcon, BarChart3, Sparkles, Video, Camera, Film, Inbox, ListChecks, History, UserCog, ClipboardList } from 'lucide-react'
import { useOutreachData, campaignMetrics } from '../data/outreach'
import { formatHours, workflowKpis } from '@/lib/demos/nerve-main-video'
import { useMain } from '../store'

export function OutreachTeamContent({ allUsers }: { allUsers: AppUser[] }) {
  const { pages, creators, campaigns, posts, loaded, error } = useOutreachData()

  const teamUsers = allUsers.filter(u => u.role === 'outreach_manager')

  const totalReach = useMemo(() => posts.reduce((s, p) => s + p.views, 0), [posts])
  const totalEng   = useMemo(() => posts.reduce((s, p) => s + p.likes + p.comments, 0), [posts])
  const activeCampaigns = useMemo(() => campaigns.filter(c => c.status === 'active').length, [campaigns])

  const topCampaigns = useMemo(() => {
    return campaigns.map(c => ({ c, m: campaignMetrics(c, posts) }))
      .sort((a, b) => b.m.totalReach - a.m.totalReach)
      .slice(0, 5)
  }, [campaigns, posts])

  const statCards = [
    { label: 'Managers',  value: teamUsers.length,     icon: Megaphone,  bg: 'bg-orange-50',  color: 'text-orange-600' },
    { label: 'Pages',     value: loaded ? pages.length    : '—', icon: FileText, bg: 'bg-blue-50',   color: 'text-blue-600' },
    { label: 'Creators',  value: loaded ? creators.length : '—', icon: Users,    bg: 'bg-amber-50',  color: 'text-amber-600' },
    { label: 'Campaigns', value: loaded ? `${activeCampaigns}/${campaigns.length}` : '—', icon: Send, bg: 'bg-emerald-50', color: 'text-emerald-600' },
    { label: 'Posts',     value: loaded ? posts.length    : '—', icon: ClipboardCheck, bg: 'bg-purple-50', color: 'text-purple-600' },
    { label: 'Reach',     value: loaded ? fmt(totalReach) : '—', icon: BarChart3, bg: 'bg-pink-50', color: 'text-pink-600' },
  ]

  return (
    <div className="space-y-5 pt-4">
      {error && (
        <div className="hub-card bg-rose-50 border-rose-200 text-xs text-rose-900">
          Couldn’t load outreach stats: {error}
        </div>
      )}

      <div className="grid grid-cols-3 @3xl:grid-cols-3 @7xl:grid-cols-6 gap-3">
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="hub-card flex items-center gap-2.5 py-3">
              <div className={`w-8 h-8 rounded-[12px] flex items-center justify-center ${card.bg} shrink-0`}>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div>
                <div className={`text-xl leading-none ${!loaded ? 'text-(--c-muted-foreground)' : 'text-(--c-foreground)'}`}>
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
            <h2 className="text-sm font-semibold text-(--c-foreground)">Outreach Managers</h2>
            <Link to="/super-admin/users" className="text-xs text-(--c-primary) hover:underline">Manage</Link>
          </div>
          {teamUsers.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) text-center py-6">No outreach managers assigned yet.</p>
          ) : (
            <div>
              {teamUsers.map(u => (
                <div key={u.id} className="flex items-center justify-between py-2 border-b border-(--c-border) last:border-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-semibold text-orange-700">{(u.full_name || u.email)[0].toUpperCase()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-(--c-foreground) truncate">{u.full_name || 'Unnamed'}</p>
                      <p className="text-xs text-(--c-muted-foreground) truncate">{u.email}</p>
                    </div>
                  </div>
                  <span className="hub-badge shrink-0 bg-orange-100 text-orange-700">Manager</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="@3xl:col-span-2 space-y-4">
          <div className="hub-card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-(--c-foreground)">Top campaigns</h2>
              <Link to="/outreach/campaigns" className="text-xs text-(--c-primary) hover:underline">All</Link>
            </div>
            {!loaded ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-8 rounded-[12px] bg-(--c-muted) animate-pulse" />)}
              </div>
            ) : topCampaigns.length === 0 ? (
              <p className="text-xs text-(--c-muted-foreground) text-center py-3">No campaigns yet.</p>
            ) : (
              <div className="space-y-1">
                {topCampaigns.map(({ c, m }) => (
                  <Link key={c.id} to={`/outreach/campaigns/${c.id}`}
                    className="flex items-center justify-between gap-2 p-2 rounded-[12px] hover:bg-(--c-accent) transition-colors">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-(--c-foreground) truncate">{c.name}</p>
                      <p className="text-[10px] text-(--c-muted-foreground) capitalize">{c.status} · {c.assignedPageIds.length}P / {c.assignedCreatorIds.length}C</p>
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-(--c-foreground) shrink-0">{fmt(m.totalReach)}</span>
                  </Link>
                ))}
              </div>
            )}
            <div className="border-t border-(--c-border) mt-3 pt-2 flex items-center justify-between text-[11px]">
              <span className="text-(--c-muted-foreground)">Total engagement</span>
              <span className="font-mono tabular-nums text-(--c-foreground)">{loaded ? fmt(totalEng) : '—'}</span>
            </div>
          </div>

          <div className="hub-card">
            <h2 className="text-sm font-semibold text-(--c-foreground) mb-2">Outreach surfaces</h2>
            {[
              { to: '/outreach/dashboard', icon: Megaphone,   label: 'Outreach Dashboard' },
              { to: '/outreach/campaigns', icon: Send,        label: 'Campaigns' },
              { to: '/outreach/calendar',  icon: CalendarIcon, label: 'Calendar' },
              { to: '/outreach/analytics', icon: BarChart3,   label: 'Analytics' },
              { to: '/outreach/pages',     icon: FileText,    label: 'All Pages' },
              { to: '/outreach/creators',  icon: Users,       label: 'Creators' },
              { to: '/outreach/ai',        icon: Sparkles,    label: 'AI Assist' },
            ].map(({ to, icon: Icon, label }) => (
              <Link key={to} to={to}
                className="flex items-center gap-2.5 px-2 py-2 rounded-[12px] hover:bg-(--c-accent) transition-colors text-sm text-(--c-foreground)">
                <Icon className="w-4 h-4 text-orange-500 shrink-0" />{label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-(--c-border) pt-4">
        <VideoWorkflowSection allUsers={allUsers} />
      </div>
    </div>
  )
}

function VideoWorkflowSection({ allUsers }: { allUsers: AppUser[] }) {
  const videos = useMain(s => s.data.videos)
  const events = useMain(s => s.data.events)
  const kpis = useMemo(() => workflowKpis(videos, events, allUsers.map(u => ({ id: u.id, name: u.full_name }))), [videos, events, allUsers])

  const editors    = allUsers.filter(u => u.role === 'outreach_editor')
  const publishers = allUsers.filter(u => u.role === 'outreach_publisher')
  const admins     = allUsers.filter(u => u.role === 'admin' && u.team === 'outreach')

  const statCards = [
    { label: 'Editors',    value: editors.length,    icon: Film,        bg: 'bg-orange-50',  color: 'text-orange-600' },
    { label: 'Publishers', value: publishers.length, icon: Send,        bg: 'bg-violet-50',  color: 'text-violet-600' },
    { label: 'Videos',     value: kpis.totalVideos ?? '—',       icon: Video,        bg: 'bg-blue-50',    color: 'text-blue-600' },
    { label: 'In queue',   value: kpis.pendingPublishingVideos ?? '—', icon: Inbox,  bg: 'bg-amber-50',   color: 'text-amber-600' },
    { label: 'Published',  value: kpis.publishedVideos ?? '—',   icon: ClipboardCheck, bg: 'bg-emerald-50', color: 'text-emerald-600' },
    { label: 'Unassigned', value: kpis.unassignedEvents ?? '—',  icon: ListChecks,   bg: 'bg-rose-50',    color: 'text-rose-600' },
  ]

  const roleGroups = [
    { label: 'Admin',      items: admins,     badge: 'bg-purple-100 text-purple-700' },
    { label: 'Editors',    items: editors,    badge: 'bg-orange-100 text-orange-700' },
    { label: 'Publishers', items: publishers, badge: 'bg-violet-100 text-violet-700' },
  ].filter(g => g.items.length > 0)

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center gap-2">
        <Film className="w-4 h-4 text-orange-500" />
        <h2 className="text-sm font-semibold text-(--c-foreground)">Video workflow</h2>
        <span className="text-xs text-(--c-muted-foreground)">
          Editors, publishers and the event calendar
        </span>
      </div>

      <div className="grid grid-cols-3 @3xl:grid-cols-3 @7xl:grid-cols-6 gap-3">
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="hub-card flex items-center gap-2.5 py-3">
              <div className={`w-8 h-8 rounded-[12px] flex items-center justify-center ${card.bg} shrink-0`}>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div>
                <div className={`text-xl leading-none ${kpis || typeof card.value === 'number' ? 'text-(--c-foreground)' : 'text-(--c-muted-foreground)'}`}>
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
            <h3 className="text-sm font-semibold text-(--c-foreground)">Workflow team</h3>
            <Link to="/outreach/video/users" className="text-xs text-(--c-primary) hover:underline">Manage</Link>
          </div>
          {roleGroups.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) text-center py-6">
              No editors or publishers assigned yet.
            </p>
          ) : (
            <div className="space-y-4">
              {roleGroups.map(g => (
                <div key={g.label}>
                  <p className="text-[11px] uppercase tracking-widest text-(--c-muted-foreground) mb-1.5">{g.label}</p>
                  {g.items.map(u => (
                    <div key={u.id} className="flex items-center justify-between py-2 border-b border-(--c-border) last:border-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                          <span className="text-xs font-semibold text-orange-700">
                            {(u.full_name || u.email)[0].toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-(--c-foreground) truncate">{u.full_name || 'Unnamed'}</p>
                          <p className="text-xs text-(--c-muted-foreground) truncate">{u.email}</p>
                        </div>
                      </div>
                      <span className={`hub-badge shrink-0 ${g.badge}`}>{g.label.replace(/s$/, '')}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="@3xl:col-span-2 space-y-4">
          <div className="hub-card">
            <h3 className="text-sm font-semibold text-(--c-foreground) mb-3">Throughput</h3>
            <dl className="space-y-2 text-xs">
              {[
                ['Published this week',  kpis ? String(kpis.publishedThisWeek) : '—'],
                ['Published this month', kpis ? String(kpis.publishedThisMonth) : '—'],
                ['Avg. upload → submitted',  kpis ? formatHours(kpis.avgUploadedToSubmittedHours) : '—'],
                ['Avg. submitted → published', kpis ? formatHours(kpis.avgSubmittedToPublishedHours) : '—'],
                ['Events upcoming',      kpis ? String(kpis.upcomingEvents) : '—'],
                ['Events completed',     kpis ? String(kpis.completedEvents) : '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <dt className="text-(--c-muted-foreground)">{label}</dt>
                  <dd className="font-mono tabular-nums text-(--c-foreground) shrink-0">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="hub-card">
            <h3 className="text-sm font-semibold text-(--c-foreground) mb-2">Video workflow surfaces</h3>
            {[
              { to: '/outreach/video/dashboard',  icon: BarChart3,     label: 'Workflow Dashboard' },
              { to: '/outreach/video/users',      icon: UserCog,       label: 'Workflow Users' },
              { to: '/outreach/video/calendar',   icon: CalendarIcon,  label: 'Event Calendar' },
              { to: '/outreach/video/all',        icon: Film,          label: 'All Videos' },
              { to: '/outreach/video/queue',      icon: Inbox,         label: 'Publishing Queue' },
              { to: '/outreach/video/editor-log', icon: ClipboardList, label: 'Editor Video Log' },
              { to: '/outreach/video/activity',   icon: History,       label: 'Activity Logs' },
            ].map(({ to, icon: Icon, label }) => (
              <Link key={to} to={to}
                className="flex items-center gap-2.5 px-2 py-2 rounded-[12px] hover:bg-(--c-accent) transition-colors text-sm text-(--c-foreground)">
                <Icon className="w-4 h-4 text-orange-500 shrink-0" />{label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function MediaTeamContent({ allUsers }: { allUsers: AppUser[] }) {
  const stats = useMain(s => s.data.media)

  const teamUsers = allUsers.filter(u => u.team === 'media')
  const admins    = teamUsers.filter(u => u.role === 'admin')
  const subAdmins = teamUsers.filter(u => u.role === 'sub_admin')
  const members   = teamUsers.filter(u => u.role === 'user')

  const statCards = [
    { label: 'Crew',             value: teamUsers.length,                    icon: Users,          bg: 'bg-emerald-50', color: 'text-emerald-600' },
    { label: 'Active projects',  value: stats.active_projects,       icon: FolderKanban,   bg: 'bg-green-50',   color: 'text-green-600' },
    { label: 'Due this week',    value: stats.deliverables_due_week, icon: ClipboardCheck, bg: 'bg-blue-50',    color: 'text-blue-600' },
    { label: 'Overdue',          value: stats.overdue_deliverables, icon: Clock,          bg: 'bg-rose-50',    color: 'text-rose-600' },
    { label: 'Shoots today',     value: stats.shoots_today,          icon: Video,          bg: 'bg-purple-50',  color: 'text-purple-600' },
    { label: 'Reports to review',value: stats.reports_to_review,     icon: FileText,       bg: 'bg-amber-50',   color: 'text-amber-600' },
  ]
  const roleGroups = [
    { label: 'Admin',      items: admins,    badge: 'bg-emerald-100 text-emerald-700' },
    { label: 'Team Leads', items: subAdmins, badge: 'bg-teal-100 text-teal-700' },
    { label: 'Members',    items: members,   badge: 'bg-slate-100 text-slate-700' },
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
                <div className={`text-xl leading-none ${stats == null && typeof card.value !== 'number' ? 'text-(--c-muted-foreground)' : 'text-(--c-foreground)'}`}>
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
            <h2 className="text-sm font-semibold text-(--c-foreground)">Media Crew Members</h2>
            <Link to="/super-admin/users" className="text-xs text-(--c-primary) hover:underline">Manage</Link>
          </div>
          {teamUsers.length === 0 ? (
            <p className="text-sm text-(--c-muted-foreground) text-center py-6">No crew assigned yet.</p>
          ) : (
            <div className="space-y-4">
              {roleGroups.filter(g => g.items.length).map(g => (
                <div key={g.label}>
                  <p className="text-[11px] uppercase tracking-wide text-(--c-muted-foreground) mb-1">{g.label}</p>
                  {g.items.map(u => (
                    <div key={u.id} className="flex items-center justify-between py-1.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                          <span className="text-xs font-semibold text-emerald-700">{(u.full_name || u.email)[0].toUpperCase()}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-(--c-foreground) truncate">{u.full_name || 'Unnamed'}</p>
                          <p className="text-xs text-(--c-muted-foreground) truncate">{u.email}</p>
                        </div>
                      </div>
                      <span className={`hub-badge shrink-0 ${g.badge}`}>{g.label}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="@3xl:col-span-2 space-y-4">
          <div className="hub-card">
            <h2 className="text-sm font-semibold text-(--c-foreground) mb-2">Media Ops surfaces</h2>
            {[
              { icon: Video,        label: 'Media Ops app' },
              { icon: FolderKanban, label: 'Projects & pipeline' },
              { icon: Camera,       label: 'Equipment & kiosk' },
              { icon: BarChart3,    label: 'Analytics & KRA' },
            ].map(({ icon: Icon, label }, i) => (
              <Link key={i} to="/media"
                className="flex items-center gap-2.5 px-2 py-2 rounded-[12px] hover:bg-(--c-accent) transition-colors text-sm text-(--c-foreground)">
                <Icon className="w-4 h-4 text-emerald-500 shrink-0" />{label}
              </Link>
            ))}
          </div>
          <div className="hub-card text-xs text-(--c-muted-foreground) leading-relaxed">
            Media Ops runs as its own operating system at{' '}
            <Link to="/media" className="text-(--c-primary) hover:underline">/media</Link>. You have full admin access there.
          </div>
        </div>
      </div>
    </div>
  )
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}
