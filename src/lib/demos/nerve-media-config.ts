/** Nerve Media Ops: the lookups, status words and role rules every screen shares. No React here. */

export type Role = "admin" | "team_lead" | "employee" | "coordinator";
export const roleNames: Record<Role, string> = { admin: "Admin", team_lead: "Team Lead", employee: "Employee", coordinator: "Coordinator" };

/** One status: colour class, plain glyph for option lists, and the icon for pills. */
export interface Look {
  l: string;
  c: string;
  i: string;
  ico: string;
}
const look = (l: string, c: string, i: string, ico: string): Look => ({ l, c: `st-${c}`, i, ico });

export const projStatus = {
  proposed: look("Proposed", "neutral", "◌", "pending"),
  approved: look("Approved", "info", "✓", "check"),
  planning: look("Planning", "info", "◔", "clipboard"),
  in_production: look("In Production", "brand", "▶", "play"),
  in_review: look("In Review", "warn", "◎", "eye"),
  delivered: look("Ready to dispatch", "success", "⤴", "check"),
  completed: look("Completed", "success", "✔", "check"),
  archived: look("Archived", "neutral", "⛁", "archive"),
  on_hold: look("On Hold", "warn", "‖", "pause"),
  cancelled: look("Cancelled", "danger", "✕", "x"),
};
export type ProjStatus = keyof typeof projStatus;

export const delivStatus = {
  not_started: look("Not started", "neutral", "◌", "pending"),
  in_progress: look("In progress", "info", "▶", "play"),
  in_review: look("In review", "warn", "◎", "eye"),
  changes_requested: look("Changes requested", "danger", "↩", "undo"),
  approved: look("Approved", "brand", "✓", "check"),
  delivered: look("Delivered", "success", "✔", "check"),
  not_required: look("Not required", "neutral", "–", "ban"),
  cancelled: look("Cancelled", "danger", "✕", "x"),
};
export type DelivStatus = keyof typeof delivStatus;

export const reportStatus = {
  draft: look("Draft", "neutral", "✎", "edit"),
  submitted: look("Submitted", "info", "⤴", "send"),
  flagged: look("Flagged", "danger", "⚑", "flag"),
  returned: look("Returned", "warn", "↩", "undo"),
  approved: look("Approved", "success", "✔", "check"),
  auto_approved: look("Auto-approved", "success", "◷", "history"),
  edited: look("Edited · Pending Review", "warn", "✎", "edit"),
};
export type ReportStatus = Exclude<keyof typeof reportStatus, "edited">;

export const equipStatus = {
  available: look("Available", "success", "✓", "check"),
  checked_out: look("Checked Out", "info", "→", "send"),
  booked: look("Booked", "warn", "◷", "clock"),
  maintenance: look("Maintenance", "danger", "⚒", "wrench"),
  retired: look("Retired", "neutral", "⛔", "ban"),
  lost: look("Lost", "danger", "?", "alert"),
};
export type EquipStatus = keyof typeof equipStatus;

export const leaveStatus = {
  pending: look("Pending", "warn", "◔", "clock"),
  approved: look("Approved", "success", "✔", "check"),
  rejected: look("Rejected", "danger", "✕", "x"),
  cancelled: look("Cancelled", "neutral", "–", "x"),
};
export type LeaveStatus = keyof typeof leaveStatus;
export const dayTypes = { full: "Full day", half_morning: "Half day (Morning)", half_afternoon: "Half day (Afternoon)" };
export type DayType = keyof typeof dayTypes;

/** Which status a project may move to next. */
export const projMoves: Record<ProjStatus, ProjStatus[]> = {
  proposed: ["approved", "cancelled"],
  approved: ["planning", "in_production", "on_hold", "cancelled"],
  planning: ["in_production", "on_hold", "cancelled"],
  in_production: ["in_review", "delivered", "on_hold", "cancelled"],
  in_review: ["in_production", "delivered", "on_hold", "cancelled"],
  delivered: ["completed", "in_review"],
  completed: ["archived"],
  archived: ["completed"],
  on_hold: ["planning", "in_production", "cancelled"],
  cancelled: [],
};
export const delivMoves: Record<DelivStatus, DelivStatus[]> = {
  not_started: ["in_progress", "not_required", "cancelled"],
  in_progress: ["in_review", "not_required", "cancelled"],
  in_review: ["approved", "changes_requested", "cancelled"],
  changes_requested: ["in_progress", "in_review", "approved", "cancelled"],
  approved: ["delivered", "changes_requested"],
  delivered: [],
  not_required: ["not_started"],
  cancelled: ["not_started"],
};

export const priorities = ["urgent", "high", "normal", "low"] as const;
export type Priority = (typeof priorities)[number];

export interface Kind {
  id: number;
  name: string;
  icon: string;
  color?: string;
}
export const projectTypes = [
  { id: 1, name: "Annual University Event", color: "var(--cat-1)", icon: "★" },
  { id: 2, name: "Educational Tour", color: "var(--cat-2)", icon: "✈" },
  { id: 3, name: "Deputation", color: "var(--cat-3)", icon: "⚑" },
  { id: 4, name: "Branding Content", color: "var(--cat-4)", icon: "◆" },
  { id: 5, name: "Monthly Campaign", color: "var(--cat-5)", icon: "◈" },
  { id: 6, name: "Social Media", color: "var(--cat-6)", icon: "◍" },
  { id: 7, name: "Internal", color: "var(--cat-7)", icon: "⌂" },
  { id: 8, name: "Other", color: "var(--cat-8)", icon: "○" },
];
export const workTypes: Kind[] = [
  { id: 1, name: "General Task", icon: "◆" },
  { id: 2, name: "Shoot", icon: "◉" },
  { id: 3, name: "Drone Shoot", icon: "✈" },
  { id: 4, name: "Podcast Recording", icon: "♪" },
  { id: 5, name: "Editing", icon: "✂" },
  { id: 6, name: "Photography", icon: "▣" },
  { id: 7, name: "Videography", icon: "▶" },
  { id: 8, name: "Animation", icon: "◈" },
  { id: 9, name: "Meeting", icon: "☎" },
  { id: 10, name: "Script Writing", icon: "✎" },
];
export const units = ["University-wide", "Engineering", "Medicine", "Management", "Pharmacy", "Design", "Law", "Applied Sciences"].map((name, i) => ({
  id: i + 1,
  name: i ? `Faculty of ${name}` : name,
  short: name,
}));
export const taskCategories: Kind[] = [
  ["Shooting", "◉"], ["Editing", "✂"], ["Colour Grading", "◑"], ["Sound", "♪"], ["Animation", "✦"], ["Coordination", "☎"],
  ["Travel", "➤"], ["Meeting", "▤"], ["Upload / Backup", "⇪"], ["Review", "◎"], ["Equipment Prep", "▣"], ["Scripting", "✎"],
].map(([name, icon], i) => ({ id: i + 1, name, icon }));

export interface DelivType extends Kind {
  weight: number;
  unit: string;
  /** Delivered without a version review */
  exempt: boolean;
  due: number;
}
export const deliverableTypes: DelivType[] = (
  [
    ["Photos — Raw", "▦", 1, "photos", false, 2],
    ["Photos — Edited", "▩", 3, "photos", false, 5],
    ["Video — Raw", "▤", 1, "clips", true, 2],
    ["Video — Edited", "▶", 4, "videos", false, 10],
    ["Aftermovie", "✱", 8, "minutes", false, 12],
    ["Highlight Reel", "✧", 5, "minutes", false, 8],
    ["Reel / Short", "❙", 2, "reels", false, 5],
    ["Outreach Content", "✉", 2, "posts", false, 9],
    ["Continuous Recording", "⏺", 3, "hours", true, 3],
    ["Drone Footage", "✈", 3, "clips", false, 5],
    ["Album Design", "❐", 4, "spreads", false, 14],
    ["Story / Post", "◍", 1, "posts", false, 3],
    ["Raw Archive", "⛁", 1, "GB", true, 2],
    ["Other", "○", 1, "items", false, 5],
  ] as [string, string, number, string, boolean, number][]
).map(([name, icon, weight, unit, exempt, due], i) => ({ id: i + 1, name, icon, weight, unit, exempt, due }));

/** What a new project of each type starts with: [deliverable type, title, days after the end date] */
export const templates: Record<number, [number, string, number][]> = {
  1: [[2, "Edited Photos", 5], [5, "Aftermovie", 12], [6, "Highlight Reel", 8], [12, "Social Posts", 3], [13, "Raw Archive", 2]],
  2: [[2, "Edited Photos", 6], [6, "Highlight Reel", 10], [13, "Raw Archive", 3]],
  3: [[2, "Edited Photos", 4], [13, "Raw Archive", 2]],
  4: [[4, "Brand Film", 14], [7, "Cutdown Reels", 16]],
  5: [[7, "Campaign Reels", 10], [12, "Story Set", 7], [8, "Outreach Mailer", 9]],
  6: [[7, "Reels", 5]],
};

export const equipCategories: (Kind & { pooled: boolean })[] = [
  ["Camera Body", "▣"], ["Lens", "◎"], ["Drone", "✈"], ["Gimbal", "⌇"], ["Light", "☀"], ["Microphone", "♪"],
  ["Audio Recorder", "▤"], ["Tripod / Support", "⋔"], ["Memory Card", "▭"], ["Battery", "▮"], ["Accessory", "⚙"],
].map(([name, icon], i) => ({ id: i + 1, name, icon, pooled: i > 7 }));

export const leaveTypes = ["Casual Leave", "Sick Leave", "Comp-off", "Earned Leave", "Unpaid Leave"].map((name, i) => ({ id: i + 1, name }));
export const conditions = ["excellent", "good", "fair", "poor"] as const;
export type Condition = (typeof conditions)[number];

/* ── Who may do what ──────────────────────────────────────────────────────
   A all, T their own team, S their own records, OWN the projects they own or run,
   - never, and a capital word for a duty someone can be given on top of their role. */
export const caps = {
  "report.view": { employee: "S", team_lead: "T", admin: "A", coordinator: "S" },
  "report.review": { employee: "-", team_lead: "T", admin: "A", coordinator: "-" },
  "project.approve": { employee: "-", team_lead: "A", admin: "A", coordinator: "-" },
  "project.status": { employee: "OWN", team_lead: "T", admin: "A", coordinator: "A" },
  "project.assign": { employee: "-", team_lead: "T", admin: "A", coordinator: "A" },
  "deliverable.approve": { employee: "-", team_lead: "A", admin: "A", coordinator: "-" },
  "boards.manage": { employee: "-", team_lead: "A", admin: "A", coordinator: "-" },
  "equipment.manage": { employee: "CUSTODIAN", team_lead: "-", admin: "A", coordinator: "-" },
  "equipment.analytics": { employee: "-", team_lead: "A", admin: "A", coordinator: "-" },
  "casting.view": { employee: "A", team_lead: "A", admin: "A", coordinator: "A" },
  "casting.manage": { employee: "CASTING", team_lead: "CASTING", admin: "A", coordinator: "CASTING" },
  "smc.manage": { employee: "SMC", team_lead: "SMC", admin: "A", coordinator: "SMC" },
  "leave.approve": { employee: "-", team_lead: "T", admin: "A", coordinator: "-" },
  "analytics.department": { employee: "-", team_lead: "T", admin: "A", coordinator: "A" },
  "admin.audit": { employee: "-", team_lead: "-", admin: "A", coordinator: "-" },
} satisfies Record<string, Record<Role, string>>;
export type Cap = keyof typeof caps;

export const duties = {
  equipment_custodian: { name: "Equipment Custodian", desc: "Handles the camera cupboard: damage reports, maintenance, disputes.", word: "CUSTODIAN" },
  report_reviewer: { name: "Report Reviewer", desc: "Receives flagged daily reports for their scope in addition to the Team Lead.", word: "REVIEWER" },
  casting_manager: { name: "Casting Manager", desc: "Maintains the casting library and answers casting requests.", word: "CASTING" },
  smc_manager: { name: "SMC Manager", desc: "Runs the network of student media coordinators.", word: "SMC" },
  kiosk_operator: { name: "Kiosk Operator", desc: "May reset a kiosk device and reprint QR labels.", word: "KIOSK" },
};
export type Duty = keyof typeof duties;

/* ── The menu ──────────────────────────────────────────────────────────── */
export type Badge = "dispatch" | "pipeline" | "reports" | "casting" | "equipment" | "leave";
export interface NavEntry {
  /** Route under /media, and the module's key */
  key: string;
  icon: string;
  label: string;
  /** Shorter name and icon for the phone's bottom bar */
  short?: string;
  mobileIcon?: string;
  /** Shortcut letter after G */
  letter?: string;
  tag?: string;
  badge?: Badge;
  roles?: Role[];
  minRole?: "team_lead" | "admin";
  cap?: Cap;
  /** Never comes with a role: an Admin hands it out */
  optIn?: boolean;
}
export const nav: { group: string; items: NavEntry[] }[] = [
  { group: "Main", items: [
    { key: "home", icon: "home", label: "Home", letter: "h" },
    { key: "my-day", icon: "myday", label: "My Day", letter: "m", tag: "Today" },
  ] },
  { group: "SMC Network", items: [{ key: "smc", icon: "users", label: "SMC Management", short: "SMC", mobileIcon: "megaphone", cap: "smc.manage" }] },
  { group: "Operations", items: [
    { key: "requests", icon: "file", label: "Request Intake", short: "Requests", mobileIcon: "inbox", roles: ["coordinator", "admin"] },
    { key: "dispatch", icon: "flow", label: "Dispatch", mobileIcon: "send", roles: ["coordinator", "admin"], badge: "dispatch" },
  ] },
  { group: "Production", items: [
    { key: "projects", icon: "folder", label: "Projects", letter: "p" },
    { key: "pipeline", icon: "flow", label: "Production Pipeline", short: "Pipeline", badge: "pipeline" },
    { key: "reports", icon: "file", label: "Daily Reports", short: "Reports", mobileIcon: "clipboard", letter: "r", badge: "reports" },
    { key: "boards", icon: "board", label: "Production Board", short: "Boards", cap: "boards.manage" },
  ] },
  { group: "Casting", items: [
    { key: "casting", icon: "users", label: "Casting Preview", short: "Casting", mobileIcon: "clapper", cap: "casting.view" },
    { key: "casting-admin", icon: "layers", label: "Casting Management", short: "Casting mgmt", cap: "casting.manage", badge: "casting" },
  ] },
  { group: "Assets", items: [
    { key: "library", icon: "layers", label: "Media Library", short: "Library", mobileIcon: "gallery", letter: "l" },
    { key: "equipment", icon: "camera", label: "Equipment", letter: "e", badge: "equipment" },
  ] },
  { group: "Planning", items: [
    { key: "calendar", icon: "calendar", label: "Calendar", letter: "c" },
    { key: "team", icon: "users", label: "Team", letter: "t", minRole: "team_lead" },
    { key: "leave", icon: "umbrella", label: "Leave", badge: "leave" },
  ] },
  { group: "Insight", items: [
    { key: "analytics", icon: "chart", label: "Analytics", letter: "a", cap: "analytics.department" },
    { key: "kra", icon: "target", label: "KRA" },
    { key: "performance", icon: "trend", label: "Performance" },
    { key: "ai", icon: "sparkles", label: "AI Assist", short: "AI" },
  ] },
  { group: "Creator Network", items: [{ key: "creator", icon: "sparkles", label: "Creator Network", optIn: true }] },
  { group: "System", items: [{ key: "tv", icon: "grid", label: "TV Display Board", short: "TV board", mobileIcon: "tv", optIn: true }] },
  { group: "Admin", items: [
    { key: "admin/settings", icon: "settings", label: "Settings", minRole: "admin" },
    { key: "admin/automations", icon: "zap", label: "Automations", minRole: "admin" },
    { key: "admin/audit", icon: "shield", label: "Audit Logs", short: "Audit", cap: "admin.audit" },
    { key: "admin/users", icon: "users", label: "Users & Roles", short: "Users", mobileIcon: "usercog", minRole: "admin" },
    { key: "admin/whatsapp", icon: "smartphone", label: "WhatsApp", minRole: "admin" },
  ] },
];
const rank: Record<Role, number> = { employee: 0, coordinator: 0, team_lead: 1, admin: 2 };

/** GUARANTEE: a role only ever sees menu items its role, duties or an Admin's grant allow. Admins see everything. */
export const navShows = (item: NavEntry, role: Role, held: readonly Duty[] = [], granted: readonly string[] = []): boolean => {
  if (role === "admin" || granted.includes(item.key)) return true;
  if (item.optIn) return false;
  if (item.roles) return item.roles.includes(role);
  if (item.minRole && rank[role] < rank[item.minRole]) return false;
  if (!item.cap) return true;
  const verdict: string = caps[item.cap][role];
  return /^[A-Z]{3,}$/.test(verdict) && verdict !== "OWN" ? held.some((h) => duties[h].word === verdict) : verdict !== "-";
};
/** The menu entry a route belongs to: the longest key it is, or sits under. */
export const navOwner = (path: string): NavEntry | undefined => {
  const at = path.split("?")[0].replace(/^\/media\/?/, "");
  const all = nav.flatMap((g) => g.items);
  return all.filter((i) => at === i.key || at.startsWith(`${i.key}/`)).sort((a, b) => b.key.length - a.key.length)[0]
    // Every other Admin page is one of Settings' own sections
    ?? (at === "admin" || at.startsWith("admin/") ? all.find((i) => i.key === "admin/settings") : undefined);
};
/** The phone's bottom bar: the four pages each role opens most. */
export const phoneBar: Record<Role, { log?: boolean; keys: string[] }> = {
  admin: { keys: ["home", "projects", "reports", "leave"] },
  team_lead: { keys: ["home", "projects", "reports", "leave"] },
  coordinator: { keys: ["my-day", "requests", "dispatch", "projects"] },
  employee: { log: true, keys: ["my-day", "projects", "equipment"] },
};
