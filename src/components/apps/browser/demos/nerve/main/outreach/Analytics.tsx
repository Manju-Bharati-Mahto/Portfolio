"use client"
import { usePortalState } from '../portal'
import { BarChart3, Layers, TrendingUp, Award, FileText, Send } from 'lucide-react'
import { PagesPerformance, CampaignsCompare, BestPosts } from './AnalyticsRanks'
import { CampaignTrend, InventoryHeatmap } from './AnalyticsCharts'

type Tab = 'pages' | 'campaigns' | 'posts' | 'trend' | 'inventory'

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'pages',     label: 'By page',           icon: FileText },
  { id: 'campaigns', label: 'Best campaigns',    icon: Send },
  { id: 'posts',     label: 'Best posts',        icon: Award },
  { id: 'trend',     label: 'Campaign trend',    icon: TrendingUp },
  { id: 'inventory', label: 'Inventory heatmap', icon: Layers },
]

export default function OutreachAnalytics() {
  const [tab, setTab] = usePortalState<Tab>('outreach.analytics.tab', 'inventory')

  return (
    <div className="animate-fade-in space-y-5">

      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h1 className="text-2xl text-(--c-foreground)">Analytics</h1>
          <p className="text-sm text-(--c-muted-foreground)">Performance, comparisons, and inventory consumption.</p>
        </div>
      </div>

      <div className="flex border-b border-(--c-border) overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-2 whitespace-nowrap ${tab === t.id
                ? 'border-orange-600 text-orange-700'
                : 'border-transparent text-(--c-muted-foreground) hover:text-(--c-foreground)'}`}>
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          )
        })}
      </div>

      {tab === 'pages'     && <PagesPerformance />}
      {tab === 'campaigns' && <CampaignsCompare />}
      {tab === 'posts'     && <BestPosts />}
      {tab === 'trend'     && <CampaignTrend />}
      {tab === 'inventory' && <InventoryHeatmap />}

    </div>
  )
}
