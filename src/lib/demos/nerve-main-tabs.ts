export type OutreachTabLevel = "view" | "edit";
export type OutreachTabGroup = "influencer" | "video";

export type ConfigurableOutreachRole = "admin" | "outreach_editor" | "outreach_publisher" | "outreach_state_user";

export interface OutreachTab {
  id: string;
  label: string;
  group: OutreachTabGroup;
  path: string;
  edit?: string;
  legacyCapability?: string;
  defaults: { view: ConfigurableOutreachRole[]; edit: ConfigurableOutreachRole[] };
  needsVideoRole?: boolean;
}

export const OUTREACH_TABS: readonly OutreachTab[] = [
  { id: "dashboard", label: "Dashboard", group: "influencer", path: "/outreach/dashboard", defaults: { view: [], edit: [] } },
  { id: "campaigns", label: "Campaigns", group: "influencer", path: "/outreach/campaigns",
    edit: "Create, edit and delete campaigns in their states, and add live posts to them",
    defaults: { view: [], edit: [] } },
  { id: "calendar", label: "Calendar", group: "influencer", path: "/outreach/calendar", defaults: { view: [], edit: [] } },
  { id: "analytics", label: "Analytics", group: "influencer", path: "/outreach/analytics", defaults: { view: [], edit: [] } },
  { id: "alerts", label: "Alerts", group: "influencer", path: "/outreach/alerts", defaults: { view: [], edit: [] } },
  { id: "states", label: "State", group: "influencer", path: "/outreach/states", defaults: { view: [], edit: [] } },
  { id: "pages", label: "All Pages", group: "influencer", path: "/outreach/pages",
    edit: "Edit page name, link, state, geography and inventory for pages in their states",
    defaults: { view: [], edit: [] } },
  { id: "creators", label: "Creators", group: "influencer", path: "/outreach/creators",
    edit: "Edit creators in their states", defaults: { view: [], edit: [] } },
  { id: "ai", label: "AI", group: "influencer", path: "/outreach/ai", defaults: { view: [], edit: [] } },
  { id: "meme", label: "Meme Pages", group: "influencer", path: "/outreach/meme",
    edit: "Run the Meme Pages portal in their states: campaigns, live posts, page and creator details",
    defaults: { view: [], edit: [] } },

  { id: "video_dashboard", label: "Video Dashboard", group: "video", path: "/outreach/video/dashboard",
    legacyCapability: "outreach:video_dashboard", needsVideoRole: true, defaults: { view: ["admin"], edit: [] } },
  { id: "users", label: "Users", group: "video", path: "/outreach/video/users",
    legacyCapability: "outreach:users", needsVideoRole: true, defaults: { view: ["admin"], edit: [] } },
  { id: "drive", label: "Google Drive", group: "video", path: "/outreach/video/drive",
    edit: "Connect, change or disconnect the outreach Google Drive",
    needsVideoRole: true, defaults: { view: ["admin"], edit: ["admin"] } },
  { id: "video_campaigns", label: "Video Campaigns", group: "video", path: "/outreach/video/campaigns",
    edit: "Create, edit and close video campaigns",
    legacyCapability: "outreach:campaigns", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor", "outreach_publisher"], edit: ["admin"] } },
  { id: "review", label: "Review Queue", group: "video", path: "/outreach/video/review",
    edit: "Approve videos or send them back", legacyCapability: "outreach:review", needsVideoRole: true,
    defaults: { view: ["admin"], edit: ["admin"] } },
  { id: "event_calendar", label: "Event Calendar", group: "video", path: "/outreach/video/calendar",
    edit: "Create events and assign them to editors and publishers",
    legacyCapability: "outreach:calendar", needsVideoRole: true, defaults: { view: ["admin"], edit: ["admin"] } },
  { id: "all_videos", label: "All Videos", group: "video", path: "/outreach/video/all",
    legacyCapability: "outreach:all_videos", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor", "outreach_publisher"], edit: [] } },
  { id: "queue", label: "Publishing Queue", group: "video", path: "/outreach/video/queue",
    edit: "Schedule approved videos and mark them published",
    legacyCapability: "outreach:queue", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_publisher"], edit: ["admin", "outreach_publisher"] } },
  { id: "published", label: "Published", group: "video", path: "/outreach/video/published",
    edit: "Add or change a published video's live links",
    legacyCapability: "outreach:published", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor", "outreach_publisher"], edit: ["admin", "outreach_publisher"] } },
  { id: "editor_log", label: "Editor Video Log", group: "video", path: "/outreach/video/editor-log",
    legacyCapability: "outreach:editor_log", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_publisher"], edit: [] } },
  { id: "activity", label: "Activity", group: "video", path: "/outreach/video/activity",
    legacyCapability: "outreach:activity", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor", "outreach_publisher"], edit: [] } },
  { id: "notifications", label: "Notifications", group: "video", path: "/outreach/video/notifications",
    legacyCapability: "outreach:notifications", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor", "outreach_publisher"], edit: [] } },

  { id: "my_videos", label: "My Videos", group: "video", path: "/outreach/video/my-videos",
    edit: "Upload videos, edit captions, submit for review and revise",
    legacyCapability: "outreach:my_videos", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor"], edit: ["admin", "outreach_editor"] } },
  { id: "scheduled", label: "Scheduled", group: "video", path: "/outreach/video/scheduled",
    legacyCapability: "outreach:scheduled", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_publisher"], edit: [] } },
  { id: "todo", label: "To-Do", group: "video", path: "/outreach/video/todo",
    edit: "Mark their assigned events complete", legacyCapability: "outreach:todo", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor"], edit: ["admin", "outreach_editor"] } },
  { id: "social_pages", label: "Social Pages", group: "video", path: "/outreach/video/social-pages",
    edit: "Edit a page's link, contact person and status", legacyCapability: "outreach:social_pages", needsVideoRole: true,
    defaults: { view: ["admin", "outreach_editor", "outreach_publisher"], edit: ["admin"] } },
];

const TAB_BY_ID = new Map<string, OutreachTab>(OUTREACH_TABS.map(t => [t.id, t]));

export function cleanTabLevels(
  levels: Record<string, string | null | undefined>,
  role: string,
): Record<string, OutreachTabLevel> {
  const out: Record<string, OutreachTabLevel> = {};
  for (const [id, raw] of Object.entries(levels)) {
    const tab = TAB_BY_ID.get(id);
    if (!tab || (raw !== "view" && raw !== "edit")) continue;
    if (tab.needsVideoRole && role === "outreach_state_user") continue;
    out[id] = raw === "edit" && tab.edit ? "edit" : "view";
  }
  return out;
}

export function defaultTabLevels(role: string, legacyCapabilities: readonly string[] = []): Record<string, OutreachTabLevel> {
  const out: Record<string, OutreachTabLevel> = {};
  for (const tab of OUTREACH_TABS) {
    const r = role as ConfigurableOutreachRole;
    if (tab.defaults.edit.includes(r)) out[tab.id] = "edit";
    else if (tab.defaults.view.includes(r)) out[tab.id] = "view";
    else if (tab.legacyCapability && legacyCapabilities.includes(tab.legacyCapability)) out[tab.id] = "view";
  }
  return cleanTabLevels(out, role);
}
