"use client"
import { useEffect, useMemo } from 'react'
import { useAuth, useAppData, Link, useSearchParams } from '../host'
import { Crown, Users, FileText, Palette, Settings, Database, Search, Megaphone, Video } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui'
import { BrandingTeamContent, ContentTeamContent } from './DashboardStaff'
import { MediaTeamContent, OutreachTeamContent } from './DashboardOps'

const DASHBOARD_TABS = ['overview', 'branding', 'content', 'outreach', 'media'] as const

type DashboardTab = (typeof DASHBOARD_TABS)[number]

function isDashboardTab(value: string | null): value is DashboardTab {
  return value !== null && DASHBOARD_TABS.includes(value as DashboardTab)
}

function getDashboardTab(value: string | null): DashboardTab {
  return isDashboardTab(value) ? value : 'overview'
}

export default function SuperAdminDashboard() {
  const { profile } = useAuth()
  const { users, entries } = useAppData()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTabs = searchParams.getAll('tab')
  const hasTabParam = rawTabs.length > 0
  const activeTab = getDashboardTab(rawTabs[0] ?? null)
  const shouldNormalizeTabParams =
    hasTabParam && (rawTabs.length !== 1 || rawTabs[0] !== activeTab)

  const stats = useMemo(() => ({
    totalUsers:   users.filter(u => u.role !== 'super_admin').length,
    totalEntries: entries.length,
    branding:     users.filter(u => u.team === 'branding').length,
    content:      users.filter(u => u.team === 'content').length,
    outreach:     users.filter(u => u.team === 'outreach' || u.role.startsWith('outreach_')).length,
    media:        users.filter(u => u.team === 'media').length,
  }), [users, entries])

  useEffect(() => {
    if (!shouldNormalizeTabParams) return

    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('tab')
    nextParams.set('tab', activeTab)
    setSearchParams(nextParams, { replace: true })
  }, [activeTab, searchParams, setSearchParams, shouldNormalizeTabParams])

  function handleTabChange(nextTab: string) {
    if (!isDashboardTab(nextTab) || nextTab === activeTab) return

    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('tab', nextTab)
    setSearchParams(nextParams)
  }

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
          <Crown className="w-5 h-5 text-purple-600" />
        </div>
        <div>
          <h1 className="text-2xl text-(--c-foreground)">Super Admin Dashboard</h1>
          <p className="text-sm text-(--c-muted-foreground)">
            Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}. You hold full system control.
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="w-full justify-start gap-1">
          <TabsTrigger value="overview" className="flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5" /> Overview
          </TabsTrigger>
          <TabsTrigger value="branding" className="flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" /> Branding Team
          </TabsTrigger>
          <TabsTrigger value="content" className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Content Team
          </TabsTrigger>
          <TabsTrigger value="outreach" className="flex items-center gap-1.5">
            <Megaphone className="w-3.5 h-3.5" /> Outreach Team
          </TabsTrigger>
          <TabsTrigger value="media" className="flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5" /> Media Crew
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5 pt-4">
          <div className="grid grid-cols-2 @3xl:grid-cols-3 @7xl:grid-cols-6 gap-3">
            {[
              { label: 'Total users',   value: stats.totalUsers,   icon: Users,     bg: 'bg-purple-50', color: 'text-purple-600' },
              { label: 'Total entries', value: stats.totalEntries, icon: FileText,  bg: 'bg-green-50',  color: 'text-green-600' },
              { label: 'Branding team', value: stats.branding,     icon: Palette,   bg: 'bg-pink-50',   color: 'text-pink-600' },
              { label: 'Content team',  value: stats.content,      icon: FileText,  bg: 'bg-blue-50',   color: 'text-blue-600' },
              { label: 'Outreach team', value: stats.outreach,     icon: Megaphone, bg: 'bg-orange-50', color: 'text-orange-600' },
              { label: 'Media Crew',    value: stats.media,        icon: Video,     bg: 'bg-emerald-50', color: 'text-emerald-600' },
            ].map(s => {
              const Icon = s.icon
              return (
                <div key={s.label} className="hub-card flex items-center gap-3 py-3">
                  <div className={`w-9 h-9 rounded-[12px] flex items-center justify-center ${s.bg} shrink-0`}>
                    <Icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <div>
                    <div className="text-2xl text-(--c-foreground) leading-none">{s.value}</div>
                    <div className="text-xs text-(--c-muted-foreground) mt-0.5">{s.label}</div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-5">
            <div className="hub-card">
              <h2 className="text-sm font-semibold text-(--c-foreground) mb-4">Team overview</h2>
              <div className="space-y-5">
                {[
                  { team: 'branding', label: 'Branding Team', bar: 'bg-pink-500',   count: stats.branding, link: '/branding/team' },
                  { team: 'content',  label: 'Content Team',  bar: 'bg-blue-500',   count: stats.content,  link: '/content/team' },
                  { team: 'outreach', label: 'Outreach Team', bar: 'bg-orange-500', count: stats.outreach, link: '/outreach/dashboard' },
                  { team: 'media',    label: 'Media Crew',    bar: 'bg-emerald-500',count: stats.media,    link: '/media' },
                ].map(t => (
                  <div key={t.team} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-(--c-foreground)">{t.label}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-(--c-muted-foreground)">{t.count} members</span>
                        <Link to={t.link} className="text-(--c-primary) hover:underline">View team</Link>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-(--c-muted) overflow-hidden">
                      <div className={`h-full rounded-full ${t.bar} transition-all duration-500`}
                        style={{ width: stats.totalUsers > 0 ? `${(t.count / stats.totalUsers) * 100}%` : '0%' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="hub-card">
              <h2 className="text-sm font-semibold text-(--c-foreground) mb-3">Quick actions</h2>
              {[
                { to: '/super-admin/users',    icon: Users,     label: 'Manage all users',    desc: 'Assign roles & teams' },
                { to: '/super-admin/settings', icon: Settings,  label: 'System settings',     desc: 'Configure the platform' },
                { to: '/outreach/dashboard',   icon: Megaphone, label: 'Outreach dashboard',  desc: 'Campaigns, pages, creators' },
                { to: '/browse',               icon: Search,    label: 'Browse all entries',  desc: 'Full knowledge base' },
                { to: '/admin/export',         icon: Database,  label: 'Export data',         desc: 'Download CSV/JSON' },
              ].map(({ to, icon: Icon, label, desc }) => (
                <Link key={to} to={to}
                  className="flex items-center gap-3 p-3 rounded-[12px] hover:bg-(--c-accent) transition-colors group">
                  <div className="w-8 h-8 rounded-[12px] bg-(--c-muted) flex items-center justify-center shrink-0 group-hover:bg-purple-50 transition-colors">
                    <Icon className="w-4 h-4 text-(--c-muted-foreground) group-hover:text-purple-600 transition-colors" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-(--c-foreground)">{label}</p>
                    <p className="text-xs text-(--c-muted-foreground)">{desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="hub-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-(--c-foreground)">Recent entries (all teams)</h2>
              <Link to="/browse" className="text-xs text-(--c-primary) hover:underline">Browse all</Link>
            </div>
            <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-x-8">
              {entries.slice(0, 8).map(e => (
                <div key={e.id} className="flex items-start justify-between gap-4 py-3 border-b border-(--c-border) last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-(--c-foreground) truncate">{e.title}</p>
                    <div className="flex gap-1.5 mt-1 flex-wrap">
                      <span className="hub-badge bg-(--c-primary)/10 text-(--c-primary)">{e.dept}</span>
                      <span className="hub-badge bg-(--c-primary)/5 text-(--c-primary)/70">{e.type}</span>
                    </div>
                  </div>
                  <span className="text-xs text-(--c-muted-foreground) shrink-0 pt-0.5">{e.entry_date}</span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="branding">
          <BrandingTeamContent allUsers={users} />
        </TabsContent>

        <TabsContent value="content">
          <ContentTeamContent allUsers={users} allEntries={entries} />
        </TabsContent>

        <TabsContent value="outreach">
          <OutreachTeamContent allUsers={users} />
        </TabsContent>

        <TabsContent value="media">
          <MediaTeamContent allUsers={users} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
