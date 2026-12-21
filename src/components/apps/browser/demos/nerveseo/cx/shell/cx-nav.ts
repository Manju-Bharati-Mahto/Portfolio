import {
  BarChart3,
  GitCompare,
  History,
  BellRing,
  BookOpen,
  Bookmark,
  Bot,
  CalendarDays,
  ChartPie,
  ClipboardCheck,
  Clock,
  Code2,
  Columns3,
  Contact,
  Ear,
  FlaskConical,
  Gauge,
  Images,
  LayoutGrid,
  Layers,
  Link2,
  ListOrdered,
  MessageSquareHeart,
  MonitorPlay,
  PenSquare,
  PlugZap,
  Send,
  Settings,
  ShieldCheck,
  Siren,
  SquareCheckBig,
  Tag,
  Tags,
  ToggleRight,
  Upload,
  UserCog,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";
export type NavItem = { href: string; label: string; icon: LucideIcon; description: string; badge?: string; defaultHidden?: boolean };
export type NavGroup = { id: string; label: string; items: NavItem[] };

export type CxTab = "monitor" | "analytics" | "publish" | "dashboard";
export type CxNavItem = NavItem & {
  match?: string[];

  isDefault?: boolean;

  exact?: boolean;
};
export type CxNavGroup = Omit<NavGroup, "items"> & { tab: CxTab; items: CxNavItem[] };

export const CX_TABS: { id: CxTab; label: string; href: string }[] = [
  { id: "monitor", label: "Monitor", href: "/cx/inbox" },
  { id: "analytics", label: "Social Analytics", href: "/cx/analytics" },
  { id: "publish", label: "Publish", href: "/cx/publishing" },
  { id: "dashboard", label: "Dashboard", href: "/cx/dashboards" },
];

const under = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

export function cxTabFor(pathname: string): CxTab {
  if (under(pathname, "/cx/analytics")) return "analytics";
  if (under(pathname, "/cx/publishing")) return "publish";
  if (under(pathname, "/cx/dashboards")) return "dashboard";
  return "monitor";
}

export const CX_NAV: CxNavGroup[] = [

  {
    tab: "monitor",
    id: "monitor-tickets",
    label: "Omni-Channel Tickets",
    items: [
      { href: "/cx/inbox", label: "Tickets", icon: Tag, description: "Omnichannel conversations as tickets with SLAs.", match: ["/cx/ticket"] },
      { href: "/cx/inbox/queued", label: "Queued Tickets", icon: Clock, description: "Tickets waiting in the assignment queue." },
      { href: "/cx/bookmarks", label: "Bookmarks", icon: Bookmark, description: "Messages you saved for later." },
    ],
  },
  {
    tab: "monitor",
    id: "monitor-listening",
    label: "Listening",
    items: [
      { href: "/cx/listening/platforms", label: "Social Listening", icon: Ear, description: "Mentions per platform: volume, sentiment, authors and the feed." },
      { href: "/cx/crisis", label: "Crisis", icon: Siren, description: "Spike detection, crisis rooms, escalations and playbooks." },
      { href: "/cx/command/streams", label: "Streams", icon: Columns3, description: "Boards of filtered live stream columns." },
    ],
  },
  {
    tab: "monitor",
    id: "monitor-setup",
    label: "Setup",
    items: [

      { href: "/cx/settings", label: "Settings", icon: Settings, description: "Omni-channel setup, topics, users, quality, surveys, clusters, apps and admin.", match: ["/cx/listening/topics"] },
      { href: "/cx/activity", label: "Tool activity", icon: History, description: "Everything everyone did in the tool, with time stamps (Super Admin and Admins)." },
      { href: "/cx/ab-testing", label: "A/B Testing", icon: ToggleRight, description: "Compare post or reply variants and pick the winner." },
    ],
  },
  {
    tab: "monitor",
    id: "monitor-reports",
    label: "Reports",
    items: [

      { href: "/cx/reports", label: "Reports", icon: ChartPie, description: "Share of voice, sentiment, ticketing, CSAT and more." },
    ],
  },
  {
    tab: "monitor",
    id: "monitor-tasks",
    label: "Tasks",
    items: [
      { href: "/cx/tasks?view=mine", label: "My Tasks", icon: SquareCheckBig, description: "Tasks assigned to you.", isDefault: true },
      { href: "/cx/tasks?view=all", label: "All Tasks", icon: CalendarDays, description: "Every task in this brand." },
    ],
  },
  {
    tab: "monitor",
    id: "monitor-more",
    label: "More",
    items: [
      { href: "/cx/command", label: "Command Center", icon: MonitorPlay, description: "Full-screen live wall of mentions and KPIs.", defaultHidden: true },
      { href: "/cx/contacts", label: "Contacts", icon: Contact, description: "Unified customer profiles and history.", defaultHidden: true },
      { href: "/cx/knowledge", label: "Knowledge base", icon: BookOpen, description: "Articles for agents and AI answers.", defaultHidden: true },
      { href: "/cx/ask", label: "Ask AI", icon: Bot, description: "Questions about your CX metrics in plain language.", defaultHidden: true },
    ],
  },

  {
    tab: "analytics",
    id: "analytics-overview",
    label: "Social Analytics",
    items: [
      { href: "/cx/analytics/brand", label: "Summary", icon: Gauge, description: "Every analysed profile per network: open a profile's dashboard or compare.", isDefault: true },
      { href: "/cx/analytics", label: "Overview", icon: Gauge, description: "Performance of your own channels, best time to post and link clicks." },
    ],
  },
  {
    tab: "analytics",
    id: "analytics-instagram",
    label: "Instagram",
    items: [
      { href: "/cx/analytics/instagram", label: "Instagram analytics", icon: BarChart3, description: "Every Instagram account: posts, reels, stories, reach, views and followers.", match: ["/cx/analytics/instagram/"] },
      { href: "/cx/analytics/instagram/compare", label: "Instagram Comparison", icon: GitCompare, description: "Your Instagram accounts and competitors side by side." },
    ],
  },
  {
    tab: "analytics",
    id: "analytics-linkedin",
    label: "LinkedIn",
    items: [
      { href: "/cx/analytics/linkedin", label: "LinkedIn analytics", icon: BarChart3, description: "Every LinkedIn page: posts, impressions, clicks, page views and followers.", match: ["/cx/analytics/linkedin/"] },
      { href: "/cx/analytics/linkedin/compare", label: "LinkedIn Comparison", icon: GitCompare, description: "Your LinkedIn pages side by side." },
    ],
  },
  {
    tab: "analytics",
    id: "analytics-facebook",
    label: "Facebook",
    items: [
      { href: "/cx/analytics/facebook", label: "Facebook insights", icon: BarChart3, description: "Every Facebook Page: posts, views, viewers, engagement and followers.", match: ["/cx/analytics/facebook/"] },
      { href: "/cx/analytics/facebook/compare", label: "Facebook Comparison", icon: GitCompare, description: "Your Facebook Pages side by side." },
    ],
  },
  {
    tab: "analytics",
    id: "analytics-youtube",
    label: "YouTube",
    items: [
      { href: "/cx/analytics/youtube", label: "YouTube analytics", icon: BarChart3, description: "Every YouTube channel: videos, views, watch time and subscribers.", match: ["/cx/analytics/youtube/"] },
      { href: "/cx/analytics/youtube/compare", label: "YouTube Comparison", icon: GitCompare, description: "Your YouTube channels side by side." },
    ],
  },
  {
    tab: "analytics",
    id: "analytics-period",
    label: "Period",
    items: [
      { href: "/cx/analytics?days=7", label: "Last 7 days", icon: CalendarDays, description: "Social analytics for the last 7 days." },
      { href: "/cx/analytics?days=30", label: "Last 30 days", icon: CalendarDays, description: "Social analytics for the last 30 days." },
      { href: "/cx/analytics?days=90", label: "Last 90 days", icon: CalendarDays, description: "Social analytics for the last 90 days." },
    ],
  },

  {
    tab: "publish",
    id: "publish-posts",
    label: "Publish",
    items: [
      { href: "/cx/publishing", label: "Scheduled Posts", icon: Send, description: "Compose, approve and schedule posts.", isDefault: true },
      { href: "/cx/publishing/calendar", label: "Calendar", icon: CalendarDays, description: "Scheduled and published posts by date." },
      { href: "/cx/publishing/assets", label: "Assets", icon: Images, description: "Media library for posts." },
      { href: "/cx/ab-testing", label: "A/B Testing", icon: FlaskConical, description: "Compare post variants and pick the winner." },
    ],
  },
  {
    tab: "publish",
    id: "publish-more",
    label: "Manage",
    items: [
      { href: "/cx/publishing?tab=approvals", label: "Approvals", icon: ClipboardCheck, description: "Posts waiting for approval." },
      { href: "/cx/publishing?tab=links", label: "Short links", icon: Link2, description: "Tracked short links and their clicks." },
      { href: "/cx/publishing?tab=settings", label: "Channels & roles", icon: Settings, description: "Publishing channels and approval roles." },
      { href: "/cx/compose", label: "Compose Message", icon: PenSquare, description: "Write a message or post.", defaultHidden: true },
    ],
  },

  {
    tab: "dashboard",
    id: "dashboard-main",
    label: "Dashboards",
    items: [{ href: "/cx/dashboards", label: "All dashboards", icon: LayoutGrid, description: "Custom BI dashboards across all CX data." }],
  },
];

export type SectionItem = { href: string; label: string; match?: string[]; isDefault?: boolean; exact?: boolean; badge?: string };
export type SectionGroup = { label?: string; items: SectionItem[];  collapsed?: boolean };
export type SectionPanelData = { title: string; groups: SectionGroup[] };

export const CX_SETTINGS_PANEL: SectionPanelData = {
  title: "Settings",
  groups: [
    {
      items: [
        { href: "/cx/settings/group", label: "Group Details" },
        { href: "/cx/settings/channels", label: "Omni-Channel Setup" },
        { href: "/cx/settings/topics", label: "Topics" },
        { href: "/cx/settings/users", label: "Users" },
        { href: "/cx/settings/quality", label: "Quality" },
        { href: "/cx/settings/surveys", label: "Surveys" },
        { href: "/cx/settings/clusters", label: "Clusters", match: ["/cx/settings/profile-groups"] },
        { href: "/cx/settings/social-profiles", label: "More Social Profiles" },
        { href: "/cx/settings/linkedin-people", label: "LinkedIn People" },
        { href: "/cx/settings/integrations", label: "Integrated Apps" },
        { href: "/cx/settings/apps", label: "All Apps" },
        {
          href: "/cx/settings/admin",
          label: "Admin",
          match: ["/cx/settings/team", "/cx/settings/automation", "/cx/settings/fields", "/cx/settings/queue", "/cx/settings/roles", "/cx/settings/alerts", "/cx/settings/api", "/cx/settings/import"],
        },
      ],
    },
  ],
};

export const CX_REPORTS_PANEL: SectionPanelData = {
  title: "Reports",
  groups: [
    {
      label: "Social Listening",
      items: [
        { href: "/cx/reports/share-of-voice", label: "Share of Voice" },
        { href: "/cx/reports/sentiment", label: "Sentiment Analysis" },
        { href: "/cx/reports/emotions", label: "Emotion Analysis" },
        { href: "/cx/reports/media-type", label: "Media Type Analysis" },
        { href: "/cx/reports/twitter", label: "Twitter Report" },
        { href: "/cx/reports/instagram", label: "Instagram Report" },
        { href: "/cx/reports/classifications", label: "Classifications" },
      ],
    },
    {
      label: "Community Engagement",
      items: [
        { href: "/cx/reports/tasks?view=all", label: "All Task Report", isDefault: true },
        { href: "/cx/reports/tasks?view=mine", label: "My Task Report" },
        { href: "/cx/reports/csat", label: "CSAT Report" },
        { href: "/cx/reports/ticketing", label: "Ticketing Report" },
        { href: "/cx/reports/queuing", label: "Queuing Report" },
        { href: "/cx/reports/my-dashboard", label: "My Dashboard" },
      ],
    },
    {
      label: "Calls Analytics",
      collapsed: true,
      items: [
        { href: "/cx/reports/calls?tab=overview", label: "Overview", isDefault: true },
        { href: "/cx/reports/calls?tab=agent-performance", label: "Agent Performance" },
        { href: "/cx/reports/calls?tab=live-status", label: "Agent Live Status" },
        { href: "/cx/reports/calls?tab=agentwise", label: "Agentwise Report" },
      ],
    },
  ],
};

type Matchable = { href: string; match?: string[]; isDefault?: boolean; exact?: boolean };

export function matchScore(pathname: string, search: URLSearchParams, item: Matchable): number {
  const [path, qs] = item.href.split("?");
  const prefixes = [path, ...(item.match ?? [])].filter((p, i) => p === pathname || (!(i === 0 && item.exact) && pathname.startsWith(`${p}/`)));
  if (!prefixes.length) return -1;
  let score = Math.max(...prefixes.map((p) => p.length)) * 100;
  for (const [k, v] of new URLSearchParams(qs ?? "")) {
    const cur = search.get(k);
    if (cur === v) score += 10;
    else if (cur == null && item.isDefault) score += 1;
    else return -1;
  }
  return score;
}

export function pickActive<T extends Matchable>(pathname: string, search: URLSearchParams, items: T[]): string | undefined {
  let best: T | undefined;
  let bestScore = -1;
  for (const it of items) {
    const s = matchScore(pathname, search, it);
    if (s > bestScore) {
      best = it;
      bestScore = s;
    }
  }
  return best?.href;
}

export function keepParams(href: string, search: URLSearchParams, keep: string[] = ["brand"]): string {
  if (!href.startsWith("/cx")) return href;
  const [path, qs] = href.split("?");
  const params = new URLSearchParams(qs ?? "");
  for (const k of keep) {
    const v = search.get(k);
    if (v && !params.has(k)) params.set(k, v);
  }
  const out = params.toString();
  return out ? `${path}?${out}` : path;
}

export type SettingsItem = { href: string; label: string; icon: LucideIcon; description: string;  pending?: boolean };
export type SettingsSection = { id: string; label: string; items: SettingsItem[] };

export const CX_SETTINGS: SettingsSection[] = [
  {
    id: "channels",
    label: "Channels & routing",
    items: [
      { href: "/cx/settings/channels", label: "Omni-Channel Setup", icon: PlugZap, description: "Connect email, chat, social and review channels." },
      { href: "/cx/settings/queue", label: "Queue & assignment", icon: ListOrdered, description: "Assignment types, agent status and breaks." },
      { href: "/cx/settings/automation", label: "Automation", icon: Workflow, description: "Routing, auto-tagging and canned responses." },
    ],
  },
  {
    id: "team",
    label: "Team & access",
    items: [
      { href: "/cx/settings/team", label: "Team & SLAs", icon: Users, description: "Agents, teams, business hours and SLA policies." },
      { href: "/cx/settings/roles", label: "Roles & permissions", icon: ShieldCheck, description: "Custom roles, permissions and audit log." },
      { href: "/cx/settings/clusters", label: "Clusters", icon: Users, description: "Group profiles and topics for routing, filters and reports." },
      { href: "/cx/settings/quality", label: "Quality", icon: ClipboardCheck, description: "Score agent conversations, scorecards and coaching." },
      { href: "/cx/settings/surveys", label: "Surveys", icon: MessageSquareHeart, description: "CSAT and NPS surveys and their results." },
      { href: "/cx/profile", label: "My profile", icon: UserCog, description: "Your agent profile, signature and notifications." },
    ],
  },
  {
    id: "data",
    label: "Tickets & data",
    items: [
      { href: "/cx/settings/fields", label: "Fields & classification", icon: Tags, description: "Classification tree, additional info and custom fields." },
      { href: "/cx/settings/import", label: "Data import", icon: Upload, description: "Import tickets and contacts from files.", pending: true },
      { href: "/cx/settings/api", label: "API & webhooks", icon: Code2, description: "REST API tokens and outbound webhooks." },
    ],
  },
  {
    id: "listening",
    label: "Listening",
    items: [
      { href: "/cx/settings/topics", label: "Topics & competitors", icon: Layers, description: "Keywords, exclusions, sources and competitors to track." },
      { href: "/cx/settings/alerts", label: "Alerts", icon: BellRing, description: "Keyword and volume alerts by email, Slack or Telegram." },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [
      { href: "/cx/plan", label: "Plan & usage", icon: BarChart3, description: "Seats, channels and usage against your plan." },
      { href: "/settings", label: "Account & sign-in", icon: UserCog, description: "Name, password, API keys and integrations." },
    ],
  },
];

const TAB_LABEL: Record<CxTab, string> = { monitor: "Monitor", analytics: "Social analytics", publish: "Publish", dashboard: "Dashboard" };

export const CX_SEARCH: { href: string; label: string; description: string; group: string }[] = [
  { href: "/cx/notifications", label: "Notifications", description: "Your CX notifications, assignments and mentions", group: "CX" },
  ...CX_NAV.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, description: i.description, group: g.id === "monitor-more" ? "CX" : `${TAB_LABEL[g.tab]} · ${g.label}` }))),
  ...CX_REPORTS_PANEL.groups.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, description: `${g.label} report`, group: "Reports" }))),
  ...CX_SETTINGS_PANEL.groups.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, description: "Settings", group: "Settings" }))),
  ...CX_SETTINGS.flatMap((s) => s.items.filter((i) => !i.pending).map((i) => ({ href: i.href, label: i.label, description: i.description, group: "Settings" }))),
].filter((v, i, a) => a.findIndex((x) => x.href === v.href) === i);

export function cxTabPages(tab: CxTab): { href: string; label: string; group: string }[] {
  const seen = new Set<string>();
  return CX_NAV.filter((g) => g.tab === tab).flatMap((g) => g.items.filter((i) => !seen.has(i.href) && seen.add(i.href) && i.href !== "/cx/activity").map((i) => ({ href: i.href, label: i.label, group: g.label })));
}

export const CX_ALL_PAGES = CX_NAV.flatMap((g) => g.items.map((i) => ({ href: i.href, match: i.match, exact: i.exact })));
