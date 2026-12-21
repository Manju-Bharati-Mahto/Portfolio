import { Activity, BarChart3, Bell, Bot, Bug, ClipboardCheck, FileCheck2, FolderKanban, Gauge, Globe, LayoutDashboard, LineChart, Link2, ListTree, MapPinned, Network, Radar, ScanText, Search, Settings, ShieldAlert, Sparkles, Swords, Target, TrendingUp, Unlink, Wand2, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; short?: string; icon: LucideIcon; description: string; badge?: string; defaultHidden?: boolean };
export type NavGroup = { id: string; label: string; items: NavItem[]; section?: string };
export type NavSection = { id: string; label: string; collapsed?: boolean };

export const NAV_SECTIONS: NavSection[] = [
  { id: "research", label: "Research" },
  { id: "optimize", label: "Optimize" },
  { id: "links", label: "Links" },
  { id: "local", label: "Local", collapsed: true },
  { id: "monitor", label: "Monitor" },
];

export const navSectionPanel = (id: string) => `seo-nav.${id}`;

export const NAV_HOME_GROUP = "seo-home";

export const NAV: NavGroup[] = [
  {
    id: NAV_HOME_GROUP,
    label: "",
    items: [
      { href: "/dashboard", label: "Home", icon: LayoutDashboard, description: "Search anything and see your projects at a glance." },
      { href: "/projects", label: "Projects", icon: FolderKanban, description: "Set up and monitor your sites." },
      { href: "/optimizer", label: "Pre-Publish Optimizer", short: "Optimizer", icon: ClipboardCheck, description: "Audit, score and fix a draft before publishing: intent, quality, topical coverage, E-E-A-T, schema, content briefs.", badge: "New" },
    ],
  },
  {
    id: "seo-competitors",
    section: "research",
    label: "Competitors",
    items: [
      { href: "/domain-overview", label: "Domain Overview", icon: Globe, description: "Authority, organic and paid traffic, backlinks and competitors for any domain." },
      { href: "/organic-research", label: "Organic Research", icon: TrendingUp, description: "Keywords, positions, pages and competitors in organic search." },
      { href: "/keyword-gap", label: "Keyword Gap", icon: Swords, description: "Compare keyword profiles of up to 5 domains." },
    ],
  },
  {
    id: "seo-keywords",
    section: "research",
    label: "Keywords",
    items: [
      { href: "/keyword-overview", label: "Keyword Overview", icon: Search, description: "Volume, difficulty, intent, trend and SERP for a keyword." },
      { href: "/keyword-magic-tool", label: "Keyword Magic Tool", icon: Wand2, description: "Thousands of keyword ideas grouped by topic." },
      { href: "/keyword-strategy", label: "Keyword Strategy Builder", short: "Keyword Strategy", icon: ListTree, description: "Keyword lists, clustering and pillar-page planning." },
      { href: "/topic-research", label: "Topic Research", icon: Sparkles, description: "Content ideas, headlines and questions for a topic." },
    ],
  },
  {
    id: "seo-technical",
    section: "optimize",
    label: "Technical",
    items: [
      { href: "/site-audit", label: "Site Audit", icon: Gauge, description: "Crawl your site and fix 100+ technical issues." },
      { href: "/on-page-checker", label: "On Page SEO Checker", short: "On Page SEO", icon: FileCheck2, description: "Page-level optimization ideas for live pages from top-10 rivals." },
    ],
  },
  {
    id: "seo-content",
    section: "optimize",
    label: "Content",
    items: [
      { href: "/ai-detector", label: "AI Detector & Humanizer", short: "AI Detector", icon: ScanText, description: "Flag AI-style, copied or thin writing, check AI-search readiness, and rewrite for clarity and natural tone while keeping every fact.", badge: "New" },
    ],
  },
  {
    id: "seo-links",
    section: "links",
    label: "",
    items: [
      { href: "/backlink-analytics", label: "Backlink Analytics", icon: Link2, description: "Backlinks, referring domains, anchors and link velocity." },
      { href: "/backlink-gap", label: "Backlink Gap", icon: Unlink, description: "Find domains that link to competitors but not to you." },
      { href: "/backlink-audit", label: "Backlink Audit", icon: ShieldAlert, description: "Find toxic links and build a disavow file." },
      { href: "/link-building", label: "Link Building Tool", icon: Network, description: "Prospects, outreach pipeline and acquired links." },
    ],
  },
  {
    id: "seo-local",
    section: "local",
    label: "",
    items: [
      { href: "/local/map-rank-tracker", label: "Map Rank Tracker", icon: MapPinned, description: "Local pack rankings on a geo-grid." },
    ],
  },
  {
    id: "seo-rankings",
    section: "monitor",
    label: "Rankings & visibility",
    items: [
      { href: "/position-tracking", label: "Position Tracking", icon: Target, description: "Daily rankings, visibility and share of voice." },
      { href: "/organic-traffic-insights", label: "Organic Traffic Insights", short: "Traffic Insights", icon: LineChart, description: "Your Search Console and GA4 data by landing page and query." },
      { href: "/ai-visibility", label: "AI Visibility", icon: Bot, description: "Brand mentions and citations in AI answers.", badge: "New" },
      { href: "/sensor", label: "SERP Sensor", icon: Radar, description: "Google SERP volatility by category.", defaultHidden: true },
    ],
  },
  {
    id: "seo-reports",
    section: "monitor",
    label: "Reports",
    items: [
      { href: "/reports", label: "My Reports", icon: BarChart3, description: "Build and export PDF reports." },
      { href: "/activity", label: "Activity", icon: Activity, description: "Background jobs and data usage.", defaultHidden: true },
    ],
  },
];

const sectionLabel = (id?: string) => NAV_SECTIONS.find((s) => s.id === id)?.label ?? "";

export function navGroupTitle(g: Pick<NavGroup, "label" | "section">) {
  const s = sectionLabel(g.section);
  return s && g.label ? `${s} · ${g.label}` : s || g.label;
}

export const ALL_TOOLS = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: navGroupTitle(g) })));
export const toolByHref = (href: string) => ALL_TOOLS.find((t) => href === t.href || href.startsWith(`${t.href}/`));

export const POPULAR_TOOLS = ["/optimizer", "/domain-overview", "/keyword-overview", "/keyword-magic-tool", "/site-audit", "/position-tracking", "/backlink-analytics"]
  .map((h) => ALL_TOOLS.find((t) => t.href === h))
  .filter((t): t is (typeof ALL_TOOLS)[number] => !!t);

export const SEARCH_ONLY: { href: string; label: string; icon: LucideIcon; description: string; group: string }[] = [
  { href: "/alerts", label: "Alerts", icon: Bell, description: "Ranking, audit and mention alerts and alert rules.", group: "Account" },
  { href: "/settings", label: "Settings", icon: Settings, description: "Account, API connections, integrations and team.", group: "Account" },
  { href: "/optimizer/crawler", label: "Live crawler", icon: Bug, description: "Watch a spider crawl your website live and flag every SEO issue it finds.", group: "Optimize" },
];
