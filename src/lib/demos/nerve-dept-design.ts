/** The Design department of the Nerve demo: its records and the rules they follow. Nothing here touches the page. */
import { addDays, daysBetween } from "./dates.ts";

export type Role = "admin" | "user" | "sub_admin" | "task_owner" | "task_manager";
export type Scores = Record<string, number>;
export type StopwatchStatus = "idle" | "running" | "paused" | "finished";

export interface Person {
  id: string; full_name: string; email: string; role: Role; department: string; phone: string;
  managed_by: string | null; joined: string; capabilities: string[]; avatar_url: string | null;
}
export interface WorkSubCategory { id: string; name: string; is_others: boolean }
export interface WorkCategory { id: string; name: string; sub_categories: WorkSubCategory[] }
export interface ReportRow {
  id: string; sr_no: number; type_of_work: string; sub_category: string; specific_work: string; time_taken: string;
  collaborative_colleagues: string[]; stopwatch_status: StopwatchStatus;
  /** Time tracked on this report's own day. Work carried over from an earlier day starts again from zero. */
  elapsed_seconds: number;
  stopwatch_started_at: string | null; carried_over_from_row_id: string | null; last_paused_at: string | null;
}
export interface DailyReport { id: string; user_id: string; report_date: string; is_locked: boolean; submitted_at: string | null; rows: ReportRow[] }
export interface ProjectAssignment { user_id: string; status: "pending" | "completed"; completed_at: string | null }
export interface DesignProject {
  id: string; name: string; description: string; deadline: string | null; status: "active" | "completed" | "on_hold";
  type_of_work: string; sub_category: string; specific_work: string; assigned_lead_id: string | null; created_by: string; created_on: string;
  assignments: ProjectAssignment[];
}
export interface DesignLeave {
  id: string; user_id: string;
  /** Local date and time, as a datetime field gives it: 2026-01-31T09:00 */
  start_at: string; end_at: string;
  reason: string; status: "pending" | "approved" | "rejected"; transfer_date: string | null; reviewed_by: string | null;
}
export interface KraParameter { id: string; name: string; description: string }
export interface SelfAppraisal { user_id: string; month: number; year: number; scores: Scores; submitted_at: string }
export interface PeerMarking { id: string; reviewer_id: string; reviewee_id: string; month: number; year: number; scores: Scores }
export interface AdminScore {
  user_id: string; month: number; year: number; scores: Scores | null; is_final_pushed: boolean;
  manual_penalty_percent: number; manual_penalty_reason: string; total_penalty_override: number | null; total_penalty_override_reason: string;
}
export interface DesignAsset {
  id: string; title: string; description: string; category: string; tags: string[];
  /** A picture drawn in code, or the visitor's own file while this page is open */
  art: string; image_url: string | null;
  uploader_id: string; created_at: string; votes: Record<string, "up" | "down">;
}
export interface RowComment { id: string; row_id: string; author_id: string; body: string; created_at: string }
export interface DesignData {
  people: Person[]; categories: WorkCategory[]; reports: DailyReport[]; projects: DesignProject[]; leaves: DesignLeave[];
  params: KraParameter[]; selfs: SelfAppraisal[]; peers: PeerMarking[]; scores: AdminScore[]; peerOpen: boolean; assets: DesignAsset[]; comments: RowComment[];
}

export const MAX_SCORE = 5;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const TIME_OPTIONS = ["30 min", "1 hr", "1.5 hr", "2 hr", "2.5 hr", "3 hr", "3.5 hr", "4 hr", "4.5 hr", "5 hr", "5.5 hr", "6 hr", "6.5 hr", "7 hr", "7.5 hr", "8 hr"];
export const CAPABILITIES: Record<string, { label: string; description: string; route: string; sidebarLabel: string }> = {
  "design:manage_categories": { label: "Manage categories", description: "Add, edit and delete the work categories members pick from in daily reports.", route: "/design/categories", sidebarLabel: "Manage Categories" },
  "design:view_team_dashboard": { label: "Design dashboard (all team reports)", description: "View the full team dashboard with charts, work analytics and top contributors.", route: "/design/dashboard", sidebarLabel: "Team Dashboard" },
  "design:assign_projects": { label: "Assign projects", description: "Create projects and assign work to designers. Each assignment adds a row to the designer's daily report.", route: "/design/projects", sidebarLabel: "Assign Projects" },
  "design:leave_calendar": { label: "Leave calendar", description: "View the team's leave calendar with everyone's submitted and approved leaves.", route: "/design/leave-calendar", sidebarLabel: "Leave Calendar" },
};
export const isLead = (role: Role) => role !== "admin" && role !== "user";
export const roleName = (role: Role) => ({ admin: "Admin", user: "Designer", sub_admin: "Team Lead", task_owner: "Task Owner", task_manager: "Task Manager" })[role];

/** Which addresses someone may open. Anything else sends them to their own start page. */
export function canOpen(person: Pick<Person, "role" | "capabilities">, path: string) {
  const { role, capabilities } = person;
  if (role === "admin") return ["/design/dashboard", "/design/kra", "/design/leaves", "/design/leave-calendar", "/design/categories", "/design/projects", "/design/browse", "/design/team", "/admin/export"].includes(path);
  if (path === "/design/user" || path === "/design/browse") return true;
  if (path === "/design/sub-admin" || path === "/design/team") return isLead(role);
  if (path === "/design/projects" && (role === "task_owner" || role === "task_manager")) return true;
  return capabilities.some((c) => CAPABILITIES[c]?.route === path);
}

/* ── Time ──────────────────────────────────────────────────────────────── */

export const round1 = (n: number) => Math.round(n * 10) / 10;
/** Reads both what the timer writes ("1h 5m") and what the duration list offers ("1.5 hr"). */
export function timeToHours(t: string): number {
  if (t === "30 min") return 0.5;
  const tracked = t.match(/^(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?$/);
  if (tracked && (tracked[1] || tracked[2] || tracked[3])) return Number(tracked[1] ?? 0) + Number(tracked[2] ?? 0) / 60 + Number(tracked[3] ?? 0) / 3600;
  return parseFloat(t.match(/^\d+(?:\.\d+)?/)?.[0] ?? "0");
}
const parts = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
};
export function formatElapsed(seconds: number) {
  const [h, m, s] = parts(seconds);
  return h ? `${h}h ${m}m ${s}s` : m ? `${m}m ${s}s` : `${s}s`;
}
export function elapsedToTimeTaken(seconds: number) {
  const [h, m, s] = parts(seconds);
  return [h && `${h}h`, m && `${m}m`, s && !h && `${s}s`].filter(Boolean).join(" ") || "0s";
}
/** The one way a row's hours are counted, so every page shows the same total. */
export const rowHours = (row: Pick<ReportRow, "elapsed_seconds" | "time_taken">) => (row.elapsed_seconds ? row.elapsed_seconds / 3600 : timeToHours(row.time_taken));
export const hoursOf = (rows: Pick<ReportRow, "elapsed_seconds" | "time_taken">[]) => rows.reduce((s, r) => s + rowHours(r), 0);

export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const monthStart = (day: string, back = 0) => {
  const [y, m] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - back, 1)).toISOString().slice(0, 10);
};
export const monthEnd = (day: string) => addDays(monthStart(day, -1), -1);
export const daysFrom = (from: string, to: string) => Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i));
/** Sunday is the only day off. */
export const workingDays = (from: string, to: string) => daysFrom(from, to).filter((d) => weekday(d) !== 0);

/* ── The stopwatch ─────────────────────────────────────────────────────── */

/** One stretch never counts for more than a long working day, in case a timer was left running. */
const LONGEST = 9 * 3600;
export function liveSeconds(row: Pick<ReportRow, "elapsed_seconds" | "stopwatch_started_at" | "stopwatch_status">, now: number) {
  if (row.stopwatch_status !== "running" || !row.stopwatch_started_at) return row.elapsed_seconds;
  return row.elapsed_seconds + Math.min(LONGEST, Math.max(0, Math.floor((now - Date.parse(row.stopwatch_started_at)) / 1000)));
}
const stop = (row: ReportRow, to: "paused" | "finished", now: number): ReportRow => {
  const seconds = liveSeconds(row, now);
  return { ...row, stopwatch_status: to, elapsed_seconds: seconds, stopwatch_started_at: null, last_paused_at: new Date(now).toISOString(), time_taken: elapsedToTimeTaken(seconds) };
};
/** Moves one row's timer. Only one runs at a time, so starting a row pauses any other. */
export function tap(rows: ReportRow[], id: string, action: "start" | "pause" | "finish", now: number): { rows: ReportRow[]; paused: ReportRow | null } {
  const paused = (action === "start" && rows.find((r) => r.id !== id && r.stopwatch_status === "running")) || null;
  return {
    paused,
    rows: rows.map((r) => {
      if (r === paused) return stop(r, "paused", now);
      if (r.id !== id) return r;
      if (action === "start") return { ...r, stopwatch_status: "running", stopwatch_started_at: new Date(now).toISOString(), last_paused_at: null };
      return stop(r, action === "pause" ? "paused" : "finished", now);
    }),
  };
}

/* ── Daily reports ─────────────────────────────────────────────────────── */

type NewId = () => string;
export const blankRow = (id: string, sr_no: number): ReportRow => ({ id, sr_no, type_of_work: "", sub_category: "", specific_work: "", time_taken: "", collaborative_colleagues: [], stopwatch_status: "idle", elapsed_seconds: 0, stopwatch_started_at: null, carried_over_from_row_id: null, last_paused_at: null });
const reportOn = (data: DesignData, user: string, day: string) => data.reports.find((r) => r.user_id === user && r.report_date === day);
export const reportFor = reportOn;

export function saveRows(data: DesignData, user: string, day: string, rows: ReportRow[], newId: NewId): DesignData {
  const old = reportOn(data, user, day);
  if (old?.is_locked) return data;
  const numbered = rows.map((r, i) => ({ ...r, sr_no: i + 1 }));
  if (old) return { ...data, reports: data.reports.map((r) => (r === old ? { ...r, rows: numbered } : r)) };
  return { ...data, reports: [...data.reports, { id: newId(), user_id: user, report_date: day, is_locked: false, submitted_at: null, rows: numbered }] };
}
export const rowsReady = (rows: ReportRow[]) => rows.every((r) => r.type_of_work && r.sub_category && r.specific_work.trim());
export const nextWorkday = (day: string) => (weekday(addDays(day, 1)) === 0 ? addDays(day, 2) : addDays(day, 1));

/** Locks the day. A timer still running is paused first, and paused work opens the next working day's draft from zero. */
export function submitReport(data: DesignData, user: string, day: string, rows: ReportRow[], now: number, newId: NewId): DesignData {
  const done = rows.map((r) => (r.stopwatch_status === "running" ? stop(r, "paused", now) : r.time_taken ? r : { ...r, time_taken: elapsedToTimeTaken(r.elapsed_seconds) }));
  let next = saveRows(data, user, day, done, newId);
  next = { ...next, reports: next.reports.map((r) => (r.user_id === user && r.report_date === day ? { ...r, is_locked: true, submitted_at: new Date(now).toISOString() } : r)) };
  const open = done.filter((r) => r.stopwatch_status === "paused");
  if (!open.length) return next;
  const tomorrow = nextWorkday(day);
  const there = reportOn(next, user, tomorrow)?.rows ?? [];
  const carried = open.map((r) => ({ ...r, id: newId(), elapsed_seconds: 0, time_taken: "", last_paused_at: null, carried_over_from_row_id: r.id }));
  return saveRows(next, user, tomorrow, [...there, ...carried], newId);
}

/* ── Leave ─────────────────────────────────────────────────────────────── */

export const leaveDate = (l: DesignLeave) => l.start_at.slice(0, 10);
export const leaveDays = (l: DesignLeave) => daysFrom(l.start_at.slice(0, 10), l.end_at.slice(0, 10));
/** A morning is 9 to 1, an afternoon is 2 to 5. Anything else counts as a full day. */
export function halfDay(start: string, end: string): "first" | "second" | null {
  if (start.slice(0, 10) !== end.slice(0, 10)) return null;
  const hours = `${start.slice(11)}-${end.slice(11)}`;
  return hours === "09:00-13:00" ? "first" : hours === "14:00-17:00" ? "second" : null;
}
export function leaveProblem(leaves: DesignLeave[], user: string, start: string, end: string, reason: string, today: string) {
  if (!start || !end) return "Select both start and end date and time.";
  if (end <= start) return "End must be after start.";
  if (start.slice(0, 10) < today) return "Leave can't start in the past.";
  if (!reason.trim()) return "Please provide a reason.";
  const wanted = new Set(daysFrom(start.slice(0, 10), end.slice(0, 10)));
  const clash = leaves.find((l) => l.user_id === user && l.status !== "rejected" && leaveDays(l).some((d) => wanted.has(d)));
  return clash ? `You already have ${clash.status === "approved" ? "approved" : "pending"} leave on those dates.` : null;
}

/* ── Projects ──────────────────────────────────────────────────────────── */

export interface NewProject { name: string; description?: string; deadline?: string; type_of_work: string; sub_category: string; specific_work: string; assignees: string[]; lead?: string; by: string }
export function addProject(data: DesignData, p: NewProject, today: string, newId: NewId): DesignData {
  const project: DesignProject = {
    id: newId(), name: p.name.trim(), description: p.description?.trim() ?? "", deadline: p.deadline || null, status: "active", type_of_work: p.type_of_work, sub_category: p.sub_category, specific_work: p.specific_work.trim(),
    assigned_lead_id: p.lead || null, created_by: p.by, created_on: today, assignments: p.assignees.map((user_id) => ({ user_id, status: "pending", completed_at: null })),
  };
  return { ...data, projects: [project, ...data.projects] };
}
/** Each person gets a row in that day's report. Someone who already sent it in gets the row on the next working day. */
export function assignProject(data: DesignData, p: NewProject, workDate: string, today: string, newId: NewId): DesignData {
  return p.assignees.reduce((d, user) => {
    const day = reportOn(d, user, workDate)?.is_locked ? nextWorkday(workDate) : workDate;
    const rows = (reportOn(d, user, day)?.rows ?? []).filter((r) => r.type_of_work || r.specific_work);
    return saveRows(d, user, day, [...rows, { ...blankRow(newId(), 0), type_of_work: p.type_of_work, sub_category: p.sub_category, specific_work: p.specific_work.trim() }], newId);
  }, addProject(data, p, today, newId));
}
/** Someone finishes their part. The project is complete once everyone has. */
export function completePart(data: DesignData, projectId: string, user: string, today: string): DesignData {
  return {
    ...data,
    projects: data.projects.map((p) => {
      if (p.id !== projectId) return p;
      const assignments = p.assignments.map((a) => (a.user_id === user ? { ...a, status: "completed" as const, completed_at: today } : a));
      return { ...p, assignments, status: assignments.length && assignments.every((a) => a.status === "completed") ? "completed" : p.status };
    }),
  };
}
export const myPart = (p: DesignProject, user: string) => p.assignments.find((a) => a.user_id === user)?.status ?? (p.status === "completed" ? "completed" : "pending");
/** Saves the project form. A completed project has every part done, and reopening one puts its parts back to pending. */
export function editProject(data: DesignData, id: string, form: Pick<DesignProject, "name" | "description" | "deadline" | "status"> & { assignees: string[] }, today: string): DesignData {
  const { assignees, ...fields } = form;
  return {
    ...data,
    projects: data.projects.map((p) => {
      if (p.id !== id) return p;
      const reopened = p.status === "completed" && form.status !== "completed";
      const assignments = assignees.map((user_id): ProjectAssignment => {
        const old = p.assignments.find((a) => a.user_id === user_id);
        if (form.status === "completed") return old?.status === "completed" ? old : { user_id, status: "completed", completed_at: today };
        return old && !reopened ? old : { user_id, status: "pending", completed_at: null };
      });
      return { ...p, ...fields, name: form.name.trim(), description: form.description.trim(), deadline: form.deadline || null, assignments };
    }),
  };
}
/** Deletes someone's account with their reports, leave and scores, so team totals still add up. Their gallery work stays. */
export function removePerson(data: DesignData, id: string): DesignData {
  const gone = new Set(data.reports.filter((r) => r.user_id === id).flatMap((r) => r.rows.map((w) => w.id)));
  const keep = (x: { user_id: string }) => x.user_id !== id;
  return {
    ...data,
    people: data.people.filter((p) => p.id !== id).map((p) => (p.managed_by === id ? { ...p, managed_by: null } : p)),
    reports: data.reports.filter(keep), leaves: data.leaves.filter(keep), selfs: data.selfs.filter(keep), scores: data.scores.filter(keep),
    peers: data.peers.filter((m) => m.reviewer_id !== id && m.reviewee_id !== id), comments: data.comments.filter((c) => !gone.has(c.row_id)),
    projects: data.projects.map((p) => ({ ...p, assigned_lead_id: p.assigned_lead_id === id ? null : p.assigned_lead_id, assignments: p.assignments.filter(keep) })),
  };
}
/** A report row belongs to a project when it names the project or the piece of work it asked for. */
export const isProjectRow = (p: DesignProject, row: ReportRow) => {
  const work = row.specific_work.trim().toLowerCase();
  return !!work && (work === p.name.toLowerCase() || work === p.specific_work.toLowerCase());
};

/* ── Numbers ───────────────────────────────────────────────────────────── */

export interface Analytics {
  typeHours: Record<string, number>; subCatHours: Record<string, Record<string, number>>; subCatProjects: Record<string, Record<string, number>>;
  collaborators: Record<string, { hours: number; count: number }>; submitted: number;
}
export const inRange = (reports: DailyReport[], from: string, to: string, user?: string) => reports.filter((r) => r.report_date >= from && r.report_date <= to && (!user || r.user_id === user));
export function analyse(reports: DailyReport[]): Analytics {
  const a: Analytics = { typeHours: {}, subCatHours: {}, subCatProjects: {}, collaborators: {}, submitted: reports.filter((r) => r.is_locked).length };
  for (const row of reports.flatMap((r) => r.rows)) {
    if (!row.type_of_work) continue;
    const h = rowHours(row);
    a.typeHours[row.type_of_work] = (a.typeHours[row.type_of_work] ?? 0) + h;
    const subs = (a.subCatHours[row.type_of_work] ??= {});
    subs[row.sub_category] = (subs[row.sub_category] ?? 0) + h;
    if (row.stopwatch_status === "finished") {
      const done = (a.subCatProjects[row.type_of_work] ??= {});
      done[row.sub_category] = (done[row.sub_category] ?? 0) + 1;
    }
    for (const id of row.collaborative_colleagues) {
      const c = (a.collaborators[id] ??= { hours: 0, count: 0 });
      c.hours += h;
      c.count += 1;
    }
  }
  return a;
}
/** What the rule-based "insights" card says about a period. */
export function insights(a: Analytics, month: boolean): string[] {
  const entries = Object.entries(a.typeHours).sort((x, y) => y[1] - x[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (!total) return ["No data for the selected period. Start submitting daily reports to see insights."];
  const out: string[] = [];
  if (entries[0][1] / total > 0.6) out.push(`${Math.round((entries[0][1] / total) * 100)}% of your time is on "${entries[0][0]}". Consider spreading your work across more areas.`);
  if (!Object.keys(a.collaborators).length) out.push("No collaboration logged this period. Working with colleagues can improve the result.");
  if (a.submitted < 5 && month) out.push(`Only ${a.submitted} report${a.submitted === 1 ? "" : "s"} submitted this month. Regular daily reporting helps track your progress.`);
  return out.length ? out : ["Great work! Your time is well balanced across several categories."];
}

export type Span = "week" | "month" | "6months" | "custom";
/** The days a chart covers. A week runs Sunday to Saturday, as on the real dashboard. */
export function spanRange(span: Span, today: string, from = "", to = ""): [string, string] | null {
  if (span === "week") return [addDays(today, -weekday(today)), addDays(today, 6 - weekday(today))];
  if (span === "month") return [monthStart(today), today];
  if (span === "6months") return [monthStart(today, 5), today];
  return from && to && from <= to && daysBetween(from, to) < 366 ? [from, to] : null;
}
export interface Bucket { label: string; from: string; to: string }
export function buckets(span: Span, [from, to]: [string, string]): Bucket[] {
  if (span === "6months") return Array.from({ length: 6 }, (_, i) => { const d = monthStart(to, 5 - i); return { label: MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3), from: d, to: monthEnd(d) }; });
  return daysFrom(from, to).map((d) => ({ label: span === "week" ? "SMTWTFS"[weekday(d)] : String(Number(d.slice(8))), from: d, to: d }));
}

export interface Pair { a: string; b: string; hours: number; sessions: number; projects: string[] }
/** Hours each two people shared. A with B and B with A are one pair. */
export function pairs(reports: DailyReport[], ids: Set<string>): Pair[] {
  const map = new Map<string, Pair>();
  for (const rep of reports) for (const row of rep.rows) for (const other of row.collaborative_colleagues) {
    if (other === rep.user_id || !ids.has(other) || !ids.has(rep.user_id)) continue;
    const [a, b] = [rep.user_id, other].sort();
    const pair = map.get(`${a} ${b}`) ?? { a, b, hours: 0, sessions: 0, projects: [] };
    pair.hours += rowHours(row);
    pair.sessions += 1;
    const work = row.specific_work || row.type_of_work;
    if (!pair.projects.includes(work)) pair.projects.push(work);
    map.set(`${a} ${b}`, pair);
  }
  return [...map.values()].filter((p) => p.hours > 0).sort((x, y) => y.hours - x.hours);
}

/* ── KRA ───────────────────────────────────────────────────────────────── */

export function average(scores: Scores | null | undefined, params: KraParameter[]): number | null {
  const vals = params.map((p) => scores?.[p.id]).filter((v): v is number => v !== undefined);
  return vals.length ? round1(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}
export interface KraReport {
  self: SelfAppraisal | null; peers: PeerMarking[]; peerAverage: Scores; admin: AdminScore | null; composite: number | null;
  windowStart: string; expected: number; submitted: number; missed: number; auto: number; manual: number; override: number | null; total: number; final: number | null; published: boolean;
}
export const inPeriod = (month: number, year: number) => (x: { month: number; year: number }) => x.month === month && x.year === year;
/** Everything about one person's month. One missed working day costs 1%, and approved leave is never a missed day. */
export function kraReport(data: DesignData, user: string, month: number, year: number, today: string): KraReport {
  const now = inPeriod(month, year);
  const self = data.selfs.find((s) => s.user_id === user && now(s)) ?? null;
  const peers = data.peers.filter((p) => p.reviewee_id === user && now(p));
  const admin = data.scores.find((s) => s.user_id === user && now(s)) ?? null;
  const peerAverage: Scores = {};
  for (const p of data.params) {
    const got = peers.map((m) => m.scores[p.id]).filter((v) => v !== undefined);
    if (got.length) peerAverage[p.id] = got.reduce((a, b) => a + b, 0) / got.length;
  }
  const marks = data.params.flatMap((p) => {
    const got = [self?.scores[p.id], peerAverage[p.id], admin?.scores?.[p.id]].filter((v): v is number => v !== undefined);
    return got.length ? [got.reduce((a, b) => a + b, 0) / got.length] : [];
  });
  const composite = marks.length ? round1(marks.reduce((a, b) => a + b, 0) / marks.length) : null;

  const first = `${year}-${String(month).padStart(2, "0")}-01`;
  const joined = data.people.find((p) => p.id === user)?.joined ?? first;
  const windowStart = joined > first ? joined : first;
  const end = monthEnd(first) < today ? monthEnd(first) : today;
  const expectedDays = new Set(workingDays(windowStart, end));
  let expected = expectedDays.size;
  for (const l of data.leaves) {
    if (l.user_id !== user || l.status !== "approved") continue;
    const part = halfDay(l.start_at, l.end_at) ? 0.5 : 1;
    for (const d of leaveDays(l)) if (expectedDays.has(d)) expected -= part;
  }
  expected = Math.max(0, expected);
  const submitted = data.reports.filter((r) => r.user_id === user && r.is_locked && r.report_date >= windowStart && r.report_date <= end).length;
  const missed = Math.max(0, round1(expected - submitted));
  const auto = Math.min(100, missed);
  const manual = admin?.manual_penalty_percent ?? 0;
  const override = admin?.total_penalty_override ?? null;
  const total = override ?? Math.min(100, round1(auto + manual));
  return { self, peers, peerAverage, admin, composite, windowStart, expected, submitted, missed, auto, manual, override, total, final: composite === null ? null : round1(composite * (1 - total / 100)), published: admin?.is_final_pushed ?? false };
}
/** Changes one person's marks for a month. A published month never changes again. */
export function mark(data: DesignData, user: string, month: number, year: number, patch: Partial<AdminScore>): DesignData {
  const old = data.scores.find((s) => s.user_id === user && inPeriod(month, year)(s));
  if (old?.is_final_pushed) return data;
  const base: AdminScore = old ?? { user_id: user, month, year, scores: null, is_final_pushed: false, manual_penalty_percent: 0, manual_penalty_reason: "", total_penalty_override: null, total_penalty_override_reason: "" };
  return { ...data, scores: [...data.scores.filter((s) => s !== old), { ...base, ...patch }] };
}

/* ── Gallery ───────────────────────────────────────────────────────────── */

export interface AssetFilter { search: string; category: string; uploader: string; from: string; to: string }
export function findAssets(data: DesignData, f: AssetFilter): DesignAsset[] {
  const q = f.search.trim().toLowerCase();
  return data.assets
    .filter((a) => (!q || [a.title, a.description, a.category, ...a.tags].some((t) => t.toLowerCase().includes(q))) && (!f.category || a.category === f.category) && (!f.uploader || a.uploader_id === f.uploader) && (!f.from || a.created_at.slice(0, 10) >= f.from) && (!f.to || a.created_at.slice(0, 10) <= f.to))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export const tally = (a: DesignAsset, kind: "up" | "down") => Object.values(a.votes).filter((v) => v === kind).length;
/** A designer can take back their own upload for an hour. */
export const undoLeft = (a: DesignAsset, now: number) => Math.max(0, 3_600_000 - (now - Date.parse(a.created_at)));

export const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
