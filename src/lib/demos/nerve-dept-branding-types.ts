/** What the branding department keeps, and how it writes hours down. */
export interface WorkSubCategory {
  id: string;
  category_id: string;
  name: string;
  sort_order: number;
  is_others: boolean;
  created_at: string;
}
export interface WorkCategory {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
  sub_categories: WorkSubCategory[];
}
export type StopwatchStatus = "idle" | "running" | "paused" | "finished";
export interface DailyReportRow {
  id: string;
  report_id: string;
  sr_no: number;
  type_of_work: string;
  sub_category: string;
  specific_work: string;
  time_taken: string;
  collaborative_colleagues: string[];
  created_at: string;
  stopwatch_status: StopwatchStatus;
  elapsed_seconds: number;
  stopwatch_started_at: string | null;
  carried_over_from_row_id: string | null;
  last_paused_at: string | null;
  project_id?: string | null;
}
export interface DraftRow {
  _key: string;
  sr_no: number;
  type_of_work: string;
  sub_category: string;
  specific_work: string;
  time_taken: string;
  collaborative_colleagues: string[];
  stopwatch_status: StopwatchStatus;
  elapsed_seconds: number;
  stopwatch_started_at: string | null;
  carried_over_from_row_id: string | null;
  last_paused_at: string | null;
  project_id?: string | null;
}
export interface DailyReport {
  id: string;
  user_id: string;
  report_date: string;
  is_locked: boolean;
  submitted_at: string | null;
  created_at: string;
  rows: DailyReportRow[];
  user_name?: string;
  user_email?: string;
}
export interface KraParameter {
  id: string;
  name: string;
  description: string;
  max_score: number;
  sort_order: number;
}
export interface SelfAppraisal {
  id: string;
  user_id: string;
  month: number;
  year: number;
  scores: Record<string, number>;
  submitted_at: string;
}
export interface PeerMarking {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  month: number;
  year: number;
  scores: Record<string, number>;
  submitted_at: string;
  reviewer_name?: string;
  reviewee_name?: string;
}
export interface AdminKraScore {
  id: string;
  user_id: string;
  month: number;
  year: number;
  scores: Record<string, number>;
  is_final_pushed: boolean;
  pushed_at: string | null;
  pushed_by: string | null;
  updated_at: string;
  manual_penalty_percent: number;
  manual_penalty_reason: string;
  total_penalty_override: number | null;
  total_penalty_override_reason: string;
}
export interface KraReport {
  user_id: string;
  user_name: string;
  month: number;
  year: number;
  self_appraisal: SelfAppraisal | null;
  peer_average: Record<string, number>;
  peer_count: number;
  admin_score: AdminKraScore | null;
  composite_score: number | null;
  team_joined_at: string | null;
  kra_window_start: string;
  expected_report_days: number;
  submitted_report_days: number;
  missed_report_days: number;
  penalty_percent: number;
  manual_penalty_percent: number;
  manual_penalty_reason: string;
  total_penalty_override: number | null;
  total_penalty_override_reason: string;
  total_penalty_percent: number;
  composite_score_after_penalty: number | null;
  is_final_pushed: boolean;
}
export interface BrandingDesign {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  image_url: string;
  uploader_id: string;
  uploader_name: string;
  created_at: string;
  upvotes: number;
  downvotes: number;
  user_vote: "up" | "down" | null;
}
export interface DesignVoter {
  user_id: string;
  user_name: string;
  vote_type: "up" | "down";
  voted_at: string;
}
export interface ProjectAssignment {
  user_id: string;
  status: "pending" | "completed";
  completed_at: string | null;
  assigned_at?: string | null;
}
export interface BrandingProject {
  id: string;
  name: string;
  description: string;
  deadline: string | null;
  status: "active" | "completed" | "on_hold";
  type_of_work: string;
  sub_category: string;
  specific_work: string;
  assigned_lead_id: string | null;
  board_status: BoardStatus;
  priority: ProjectPriority;
  board_moved_at?: string | null;
  board_moved_by?: string | null;
  created_by: string;
  created_at: string;
  assigned_user_ids: string[];
  assignments: ProjectAssignment[];
}
export type BoardStatus = "notstarted" | "inprogress" | "review" | "changes" | "approved" | "delivered";
export type ProjectPriority = "high" | "medium" | "low";
export interface ReportRowComment {
  id: string;
  row_id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
  updated_at: string;
}
export type HalfDayPeriod = "first" | "second";
export interface BrandingLeave {
  id: string;
  user_id: string;
  leave_date: string;
  start_at: string;
  end_at: string;
  is_half_day: boolean;
  half_day_period: HalfDayPeriod | null;
  reason: string;
  status: "pending" | "approved" | "rejected";
  transfer_date: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  user_name?: string;
  user_email?: string;
}
export function timeToHours(t: string): number {
  if (!t)
    return 0;
  if (t === "30 min")
    return 0.5;
  const composite = t.match(/^(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?$/);
  if (composite && (composite[1] || composite[2] || composite[3])) {
    const h = composite[1] ? parseInt(composite[1], 10) : 0;
    const m = composite[2] ? parseInt(composite[2], 10) : 0;
    const s = composite[3] ? parseInt(composite[3], 10) : 0;
    return h + m / 60 + s / 3600;
  }
  const m = t.match(/^(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0)
    return `${h}h ${m}m ${sec}s`;
  if (m > 0)
    return `${m}m ${sec}s`;
  return `${sec}s`;
}
export function elapsedToTimeTaken(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s === 0)
    return "0s";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (h > 0)
    parts.push(`${h}h`);
  if (m > 0)
    parts.push(`${m}m`);
  if (sec > 0 && h === 0)
    parts.push(`${sec}s`);
  return parts.join(" ");
}
export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export interface BrandingTodo {
  id: string;
  user_id: string;
  title: string;
  completed: boolean;
  due_date: string | null;
  created_at: string;
  completed_at: string | null;
}

export type BrandRole = "admin" | "brand_ops_manager" | "design_ops_manager" | "sub_admin" | "task_owner" | "task_manager" | "inventory_manager" | "user";
export interface Person {
  id: string;
  full_name: string;
  email: string;
  department: string;
  role: BrandRole;
  team: "branding";
  managed_by: string | null;
  joined: string;
  avatar_url: string | null;
  mobile: string;
  capabilities: string[];
  /** The demo sign-in this person uses. Never changes, even when the address does. */
  login?: string;
}
export type Design = Omit<BrandingDesign, "uploader_name" | "upvotes" | "downvotes" | "user_vote">;
export interface Vote { design_id: string; user_id: string; type: "up" | "down"; at: string }
export interface BrandingData {
  users: Person[];
  categories: WorkCategory[];
  reports: DailyReport[];
  projects: BrandingProject[];
  leaves: BrandingLeave[];
  todos: BrandingTodo[];
  comments: ReportRowComment[];
  parameters: KraParameter[];
  self: SelfAppraisal[];
  peer: PeerMarking[];
  scores: AdminKraScore[];
  peerOn: boolean;
  designs: Design[];
  votes: Vote[];
  /** Notifications each person has read, by person */
  read: Record<string, string[]>;
}
export interface Capability { key: string; label: string; description: string; route: string; sidebarLabel: string }
export const CAPABILITIES: Capability[] = [
  { key: "branding:manage_categories", label: "Manage categories", description: "Add, edit and delete the work categories members pick from in daily reports.", route: "/branding/categories", sidebarLabel: "Manage Categories" },
  { key: "branding:view_team_dashboard", label: "Branding dashboard (all team reports)", description: "See the whole team's daily reports with charts, work analytics and top contributors.", route: "/branding/dashboard", sidebarLabel: "Team Dashboard" },
  { key: "branding:assign_projects", label: "Assign projects", description: "Create projects and assign work to designers. Each assignment adds a row to the designer's daily report.", route: "/branding/projects", sidebarLabel: "Assign Projects" },
  { key: "branding:leave_calendar", label: "Leave calendar", description: "See everyone's submitted and approved leave on one calendar.", route: "/branding/leave-calendar", sidebarLabel: "Leave Calendar" },
  { key: "branding:view_kanban", label: "Kanban board (team project progress)", description: "See every lead's board and each project's progress. View only: the branding admin and leads move cards.", route: "/branding/team", sidebarLabel: "Kanban Board" },
  { key: "branding:file_daily_report", label: "Daily reporting (file own report)", description: "File a daily report with the timer, like a member. Useful for managers and leads who also do the work.", route: "/branding/my-report", sidebarLabel: "My Daily Report" },
];
export const OPS_CAPABILITIES: Capability[] = ([
  ["dashboard", "Dashboard", "Frames available and deployed, overdue returns and pending work."],
  ["frame_inventory", "Frame Inventory", "The full register of frames, with search by size, status or institute."],
  ["in_use", "In Use Frames", "Every deployed frame with its institute, location and dates."],
  ["allocate", "Allocate / Move", "Send a frame to an institute for an event."],
  ["frame_return", "Frame Return", "Receive a frame back into store and record its condition."],
  ["requests", "Branding Requests", "Raise and track branding needs from institutes."],
  ["quotations", "Quotations", "Record vendor quotations against a request."],
  ["approvals", "Approvals", "Approve or reject quotations."],
  ["work_orders", "Work Orders", "Issue work orders from approved quotations and follow them to completion."],
  ["vendor_visits", "Vendor Visits", "Check vendors in and out on site."],
  ["completion", "Work Completion", "Add before, during and after photos and verify finished work."],
  ["material_delivery", "Material Delivery", "Track printed material from the vendor to the institute."],
  ["vendors", "Vendors", "Manage the vendor list."],
  ["institutes", "Institutes", "Manage the list of institutes."],
  ["reports", "Reports", "Inventory totals by size and institute."],
  ["activity", "Activity Log", "Every Brand Operations action, who did it and when."],
] as const).map(([key, label, description]) => ({ key: `brandops:${key}`, label, description, route: `/branding/ops/${key.replaceAll("_", "-")}`, sidebarLabel: label }));
