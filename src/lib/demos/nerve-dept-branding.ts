/**
 * The branding department's rules: who sees what, how a daily report turns into hours and board cards,
 * and how leave and KRA scores are worked out. Each edit takes the records and gives back changed ones,
 * or throws an Error whose message is shown to the person.
 */
import { addDays, iso } from "./dates.ts";
import { elapsedToTimeTaken, timeToHours, type AdminKraScore, type BoardStatus, type BrandingData, type BrandingDesign, type BrandingLeave, type BrandingProject, type DailyReport, type DailyReportRow, type Design, type KraReport, type Person, type ProjectPriority, type WorkCategory } from "./nerve-dept-branding-types.ts";

let next = 1;
export const freshId = (kind = "b") => `${kind}-x${next++}`;
const stamp = (d: Date) => d.toISOString();
const dayOf = (at: string) => iso(new Date(at));
const round1 = (n: number) => Math.round(n * 10) / 10;

/* ── People ─────────────────────────────────────────────────────────────── */

export const isAdmin = (u: Person) => u.role === "admin";
export const isLead = (u: Person) => u.role === "sub_admin" || u.role === "task_owner" || u.role === "task_manager";
export const isManager = (u: Person) => u.role === "brand_ops_manager" || u.role === "design_ops_manager";
export const can = (u: Person, capability: string) => isAdmin(u) || u.capabilities.includes(`branding:${capability}`);
/** People who are expected to file a report every working day */
export const filesReports = (u: Person) => u.role === "user" || isLead(u) || (!isAdmin(u) && can(u, "file_daily_report"));
export const submitters = (d: BrandingData) => d.users.filter(filesReports);
export const roleName = (role: Person["role"]) =>
  ({ admin: "Head", brand_ops_manager: "Brand Ops Mgr", design_ops_manager: "Design Ops Mgr", sub_admin: "Lead", task_owner: "Task Owner", task_manager: "Task Manager", inventory_manager: "Inventory Mgr", user: "Member" })[role];
export const nameOf = (d: BrandingData, id: string | null | undefined) => d.users.find((u) => u.id === id)?.full_name ?? "Former member";

export type PersonInput = Pick<Person, "full_name" | "email" | "department" | "role" | "capabilities">;
const checkPerson = (d: BrandingData, input: PersonInput, except = "") => {
  if (!input.full_name.trim()) throw new Error("Name is required.");
  if (!/^\S+@\S+\.\S+$/.test(input.email.trim())) throw new Error("Enter a full email address.");
  if (d.users.some((u) => u.id !== except && u.email.toLowerCase() === input.email.trim().toLowerCase())) throw new Error("Someone already uses that email address.");
};
export function addMember(d: BrandingData, input: PersonInput, managedBy: string | null, now: Date): BrandingData {
  checkPerson(d, input);
  const u: Person = { ...input, full_name: input.full_name.trim(), email: input.email.trim(), id: freshId("u"), team: "branding", managed_by: managedBy, joined: iso(now), avatar_url: null, mobile: "" };
  return { ...d, users: [...d.users, u] };
}
export function updateMember(d: BrandingData, id: string, patch: Partial<Person>): BrandingData {
  const u = d.users.find((x) => x.id === id);
  if (!u) throw new Error("That person is no longer on the team.");
  checkPerson(d, { ...u, ...patch }, id);
  if (u.login && patch.role && patch.role !== u.role) throw new Error(`${u.full_name} is one of this demo's sign-ins, so the role stays as it is.`);
  if (patch.managed_by === id) throw new Error("Someone cannot report to themselves.");
  return { ...d, users: d.users.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
}
/** Takes a person off the team along with their own records. Projects stay, without them. */
export function removeMember(d: BrandingData, id: string): BrandingData {
  const u = d.users.find((x) => x.id === id);
  if (u?.login) throw new Error(`${u.full_name} is one of this demo's sign-ins, so the account stays.`);
  const rows = new Set(d.reports.filter((r) => r.user_id === id).flatMap((r) => r.rows.map((x) => x.id)));
  const others = <T extends { user_id: string }>(list: T[]) => list.filter((x) => x.user_id !== id);
  return {
    ...d,
    users: d.users.filter((x) => x.id !== id).map((x) => (x.managed_by === id ? { ...x, managed_by: null } : x)),
    reports: others(d.reports).map((r) => (r.rows.some((x) => x.collaborative_colleagues.includes(id)) ? { ...r, rows: r.rows.map((x) => ({ ...x, collaborative_colleagues: x.collaborative_colleagues.filter((c) => c !== id) })) } : r)),
    leaves: others(d.leaves), todos: others(d.todos), self: others(d.self), scores: others(d.scores), votes: others(d.votes),
    peer: d.peer.filter((p) => p.reviewer_id !== id && p.reviewee_id !== id),
    comments: d.comments.filter((c) => c.author_id !== id && !rows.has(c.row_id)),
    designs: d.designs.filter((x) => x.uploader_id !== id),
    projects: d.projects.map((p) => ({ ...p, assigned_lead_id: p.assigned_lead_id === id ? null : p.assigned_lead_id, assigned_user_ids: p.assigned_user_ids.filter((x) => x !== id), assignments: p.assignments.filter((a) => a.user_id !== id) })),
  };
}

/* ── Categories ─────────────────────────────────────────────────────────── */

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const named = (name: string) => { if (!name.trim()) throw new Error("Give it a name."); return name.trim(); };
export function addCategory(d: BrandingData, name: string, now: Date): BrandingData {
  const n = named(name);
  if (d.categories.some((c) => sameName(c.name, n))) throw new Error("A category with that name already exists.");
  const id = freshId("c");
  const cat: WorkCategory = { id, name: n, sort_order: d.categories.length, created_at: stamp(now), sub_categories: [{ id: freshId("s"), category_id: id, name: "Others", sort_order: 999, is_others: true, created_at: stamp(now) }] };
  return { ...d, categories: [...d.categories, cat] };
}
export function renameCategory(d: BrandingData, id: string, name: string): BrandingData {
  const n = named(name);
  if (d.categories.some((c) => c.id !== id && sameName(c.name, n))) throw new Error("A category with that name already exists.");
  return { ...d, categories: d.categories.map((c) => (c.id === id ? { ...c, name: n } : c)) };
}
export const removeCategory = (d: BrandingData, id: string): BrandingData => ({ ...d, categories: d.categories.filter((c) => c.id !== id) });
export function moveCategory(d: BrandingData, id: string, to: number): BrandingData {
  const list = [...d.categories], from = list.findIndex((c) => c.id === id);
  if (from < 0 || to < 0 || to >= list.length) return d;
  list.splice(to, 0, ...list.splice(from, 1));
  return { ...d, categories: list };
}
const editSubs = (d: BrandingData, catId: string, edit: (c: WorkCategory) => WorkCategory["sub_categories"]): BrandingData => ({ ...d, categories: d.categories.map((c) => (c.id === catId ? { ...c, sub_categories: edit(c) } : c)) });
export function addSub(d: BrandingData, catId: string, name: string, now: Date): BrandingData {
  const n = named(name);
  return editSubs(d, catId, (c) => {
    if (c.sub_categories.some((s) => sameName(s.name, n))) throw new Error("That sub-category is already in this category.");
    const sub = { id: freshId("s"), category_id: catId, name: n, sort_order: c.sub_categories.length, is_others: false, created_at: stamp(now) };
    return [...c.sub_categories.filter((s) => !s.is_others), sub, ...c.sub_categories.filter((s) => s.is_others)];
  });
}
export function renameSub(d: BrandingData, catId: string, id: string, name: string): BrandingData {
  const n = named(name);
  return editSubs(d, catId, (c) => {
    if (c.sub_categories.some((s) => s.id !== id && sameName(s.name, n))) throw new Error("That sub-category is already in this category.");
    return c.sub_categories.map((s) => (s.id === id ? { ...s, name: n } : s));
  });
}
export const removeSub = (d: BrandingData, catId: string, id: string) => editSubs(d, catId, (c) => c.sub_categories.filter((s) => s.id !== id || s.is_others));
/** How many report rows were filed under a category */
export const categoryUse = (d: BrandingData, name: string) => d.reports.reduce((n, r) => n + r.rows.filter((x) => x.type_of_work === name).length, 0);

/* ── Daily reports ──────────────────────────────────────────────────────── */

export const rowSeconds = (row: Pick<DailyReportRow, "elapsed_seconds" | "stopwatch_status" | "stopwatch_started_at">, now: number) =>
  row.elapsed_seconds + (row.stopwatch_status === "running" && row.stopwatch_started_at ? Math.max(0, Math.floor((now - Date.parse(row.stopwatch_started_at)) / 1000)) : 0);
/** Hours logged on a row: what the timer measured, or what was typed in */
export const rowHours = (row: Pick<DailyReportRow, "elapsed_seconds" | "time_taken">) => (row.elapsed_seconds > 0 ? row.elapsed_seconds / 3600 : timeToHours(row.time_taken));
export const reportHours = (r: DailyReport) => r.rows.reduce((n, row) => n + rowHours(row), 0);

export interface ReportFilter { userIds?: string[]; dateFrom?: string; dateTo?: string; typeOfWork?: string; subCategory?: string; lockedOnly?: boolean }
export function reportsFor(d: BrandingData, f: ReportFilter): DailyReport[] {
  const people = new Map(d.users.map((u) => [u.id, u]));
  const want = f.userIds?.length ? new Set(f.userIds) : null;
  const out: DailyReport[] = [];
  for (const r of d.reports) {
    if ((want && !want.has(r.user_id)) || (f.dateFrom && r.report_date < f.dateFrom) || (f.dateTo && r.report_date > f.dateTo) || (f.lockedOnly && !r.is_locked)) continue;
    if (f.typeOfWork && !r.rows.some((x) => x.type_of_work === f.typeOfWork && (!f.subCategory || x.sub_category === f.subCategory))) continue;
    const u = people.get(r.user_id);
    out.push({ ...r, user_name: u?.full_name, user_email: u?.email });
  }
  return out;
}
const blank = { type_of_work: "", sub_category: "", specific_work: "", time_taken: "", collaborative_colleagues: [] as string[], stopwatch_status: "idle" as const, elapsed_seconds: 0, stopwatch_started_at: null, carried_over_from_row_id: null, last_paused_at: null, project_id: null };
export const newRow = (reportId: string, sr: number, now: Date, fill: Partial<DailyReportRow> = {}): DailyReportRow => ({ ...blank, id: freshId("w"), report_id: reportId, sr_no: sr, created_at: stamp(now), ...fill });

/** The day's report, and the unfinished rows of the last one at the top when the day is new. */
export function openReport(d: BrandingData, userId: string, day: string, now: Date): BrandingData {
  if (d.reports.some((r) => r.user_id === userId && r.report_date === day)) return d;
  const last = d.reports.filter((r) => r.user_id === userId && r.report_date < day).sort((a, b) => b.report_date.localeCompare(a.report_date))[0];
  const id = freshId("r");
  const rows = (last?.rows ?? []).filter((x) => x.stopwatch_status === "paused")
    .map((x, i) => newRow(id, i + 1, now, { type_of_work: x.type_of_work, sub_category: x.sub_category, specific_work: x.specific_work, collaborative_colleagues: x.collaborative_colleagues, project_id: x.project_id, stopwatch_status: "paused", last_paused_at: x.last_paused_at, carried_over_from_row_id: x.id }));
  return { ...d, reports: [...d.reports, { id, user_id: userId, report_date: day, is_locked: false, submitted_at: null, created_at: stamp(now), rows }] };
}
export const dayReport = (d: BrandingData, userId: string, day: string) => d.reports.find((r) => r.user_id === userId && r.report_date === day);

const editRows = (d: BrandingData, reportId: string, edit: (rows: DailyReportRow[]) => DailyReportRow[]): BrandingData => {
  const r = d.reports.find((x) => x.id === reportId);
  if (!r) throw new Error("That report could not be found.");
  if (r.is_locked) throw new Error("This report is submitted and locked.");
  return { ...d, reports: d.reports.map((x) => (x.id === reportId ? { ...x, rows: edit(x.rows).map((row, i) => (row.sr_no === i + 1 ? row : { ...row, sr_no: i + 1 })) } : x)) };
};
/** The columns a timer moves a card through. A lead owns the other three. */
const timerColumn = (row: DailyReportRow): BoardStatus => (row.stopwatch_status === "running" ? "inprogress" : row.stopwatch_status === "finished" ? "review" : "notstarted");
const LEAD_COLUMNS: BoardStatus[] = ["changes", "approved", "delivered"];
export const LOGGED = "Logged from daily report";

/** Every filled row has a card on the board, and the timer moves that card. */
export function syncCards(d: BrandingData, reportId: string, now: Date): BrandingData {
  const r = d.reports.find((x) => x.id === reportId);
  if (!r) return d;
  const me = d.users.find((u) => u.id === r.user_id);
  let projects = d.projects;
  const rows = r.rows.map((row) => {
    if (!row.type_of_work || !row.specific_work.trim()) return row;
    let card = projects.find((p) => p.id === row.project_id);
    if (!card) card = projects.find((p) => p.assigned_user_ids.includes(r.user_id) && p.status !== "completed" && p.type_of_work === row.type_of_work && (sameName(p.specific_work, row.specific_work) || sameName(p.name, row.specific_work)));
    if (!card) {
      card = makeProject({ name: row.specific_work.trim(), description: LOGGED, type_of_work: row.type_of_work, sub_category: row.sub_category, specific_work: row.specific_work.trim(), assigned_user_ids: [r.user_id], assigned_lead_id: me?.managed_by ?? null }, r.user_id, now);
      projects = [card, ...projects];
    }
    const found = card, to = timerColumn(row);
    if (!LEAD_COLUMNS.includes(found.board_status) && found.status !== "completed" && found.board_status !== to && !(found.board_status !== "notstarted" && to === "notstarted"))
      projects = projects.map((p) => (p.id === found.id ? { ...p, board_status: to, board_moved_at: stamp(now), board_moved_by: r.user_id } : p));
    return row.project_id === found.id ? row : { ...row, project_id: found.id };
  });
  return { ...d, projects, reports: d.reports.map((x) => (x.id === reportId ? { ...x, rows } : x)) };
}
export const typeInRow = (d: BrandingData, reportId: string, rowId: string, patch: Partial<DailyReportRow>) =>
  editRows(d, reportId, (rows) => rows.map((r) => (r.id === rowId ? { ...r, ...patch, ...(patch.type_of_work !== undefined && patch.type_of_work !== r.type_of_work ? { sub_category: "" } : {}) } : r)));
export const addRow = (d: BrandingData, reportId: string, now: Date, fill?: Partial<DailyReportRow>) => editRows(d, reportId, (rows) => [...rows, newRow(reportId, rows.length + 1, now, fill)]);
export function removeRow(d: BrandingData, reportId: string, rowId: string): BrandingData {
  const row = d.reports.find((r) => r.id === reportId)?.rows.find((x) => x.id === rowId);
  const after = editRows(d, reportId, (rows) => rows.filter((r) => r.id !== rowId));
  // A card that only existed because of this row goes with it
  const used = new Set(after.reports.flatMap((r) => r.rows.map((x) => x.project_id)));
  return { ...after, comments: after.comments.filter((c) => c.row_id !== rowId), projects: after.projects.filter((p) => p.id !== row?.project_id || p.description !== LOGGED || p.board_status !== "notstarted" || used.has(p.id)) };
}
export type TimerStep = "start" | "pause" | "finish";
const settle = (r: DailyReportRow, status: "paused" | "finished", now: Date, limit = Infinity): DailyReportRow => {
  const seconds = r.elapsed_seconds + Math.min(limit, rowSeconds(r, now.getTime()) - r.elapsed_seconds);
  return { ...r, stopwatch_status: status, elapsed_seconds: seconds, stopwatch_started_at: null, last_paused_at: status === "paused" ? stamp(now) : r.last_paused_at, time_taken: elapsedToTimeTaken(seconds) };
};
/** One timer runs at a time: starting one pauses the other. */
export function stepTimer(d: BrandingData, reportId: string, rowId: string, step: TimerStep, now: Date): BrandingData {
  const after = editRows(d, reportId, (rows) => rows.map((r) => {
    if (r.id !== rowId) return step === "start" && r.stopwatch_status === "running" ? settle(r, "paused", now) : r;
    if (r.stopwatch_status === "finished") throw new Error("This row is already finished.");
    if (step === "start") {
      if (!r.type_of_work || !r.sub_category || !r.specific_work.trim()) throw new Error("Fill in the type, sub-category and specific work first.");
      return r.stopwatch_status === "running" ? r : { ...r, stopwatch_status: "running", stopwatch_started_at: stamp(now) };
    }
    return settle(r, step === "pause" ? "paused" : "finished", now);
  }));
  return syncCards(after, reportId, now);
}
const NINE_HOURS = 9 * 3600;
export function submitReport(d: BrandingData, reportId: string, now: Date): BrandingData {
  const r = d.reports.find((x) => x.id === reportId);
  if (!r || !r.rows.length) throw new Error("Add at least one row before submitting.");
  if (r.rows.some((x) => !x.type_of_work || !x.sub_category || !x.specific_work.trim())) throw new Error("Please fill type, sub-category and description for every row.");
  const after = syncCards(editRows(d, reportId, (rows) => rows.map((x) => (x.stopwatch_status === "running" ? settle(x, "paused", now, NINE_HOURS) : { ...x, time_taken: x.time_taken || elapsedToTimeTaken(x.elapsed_seconds) }))), reportId, now);
  return { ...after, reports: after.reports.map((x) => (x.id === reportId ? { ...x, is_locked: true, submitted_at: stamp(now) } : x)) };
}

export interface Analytics {
  typeHours: Record<string, number>;
  subCatHours: Record<string, Record<string, number>>;
  typeProjects: Record<string, number>;
  subCatProjects: Record<string, Record<string, number>>;
  collaboratorMap: Record<string, { hours: number; count: number }>;
  totalReports: number;
}
export function analyticsFor(d: BrandingData, userId: string, dateFrom: string, dateTo: string): Analytics {
  const out: Analytics = { typeHours: {}, subCatHours: {}, typeProjects: {}, subCatProjects: {}, collaboratorMap: {}, totalReports: 0 };
  for (const r of reportsFor(d, { userIds: [userId], dateFrom, dateTo })) {
    out.totalReports++;
    for (const row of r.rows) {
      const type = row.type_of_work || "Others", sub = row.sub_category || "Others", h = rowHours(row), done = row.stopwatch_status === "finished" ? 1 : 0;
      out.typeHours[type] = (out.typeHours[type] ?? 0) + h;
      out.typeProjects[type] = (out.typeProjects[type] ?? 0) + done;
      (out.subCatHours[type] ??= {})[sub] = (out.subCatHours[type][sub] ?? 0) + h;
      (out.subCatProjects[type] ??= {})[sub] = (out.subCatProjects[type][sub] ?? 0) + done;
      for (const c of row.collaborative_colleagues) {
        const name = nameOf(d, c), had = out.collaboratorMap[name] ?? { hours: 0, count: 0 };
        out.collaboratorMap[name] = { hours: had.hours + h, count: had.count + 1 };
      }
    }
  }
  return out;
}

/* ── Projects and the board ─────────────────────────────────────────────── */

export type ProjectInput = Partial<Pick<BrandingProject, "description" | "deadline" | "type_of_work" | "sub_category" | "specific_work" | "assigned_lead_id" | "board_status" | "priority" | "status" | "assigned_user_ids">> & { name: string };
export function makeProject(input: ProjectInput, by: string, now: Date): BrandingProject {
  const ids = input.assigned_user_ids ?? [];
  const board = input.board_status ?? "notstarted", done = board === "delivered" || input.status === "completed";
  return {
    id: freshId("p"), name: named(input.name), description: input.description ?? "", deadline: input.deadline || null, status: done ? "completed" : (input.status ?? "active"),
    type_of_work: input.type_of_work ?? "", sub_category: input.sub_category ?? "", specific_work: input.specific_work ?? "", assigned_lead_id: input.assigned_lead_id || null,
    board_status: done ? "delivered" : board, priority: input.priority ?? "medium", board_moved_at: null, board_moved_by: null, created_by: by, created_at: stamp(now),
    assigned_user_ids: ids, assignments: ids.map((user_id) => ({ user_id, status: done ? "completed" : "pending", completed_at: done ? stamp(now) : null, assigned_at: stamp(now) })),
  };
}
export const addProject = (d: BrandingData, input: ProjectInput, by: string, now: Date): BrandingData => ({ ...d, projects: [makeProject(input, by, now), ...d.projects] });
/** Creates the project and puts a waiting row into each person's report for the work date. */
export function assignProject(d: BrandingData, input: ProjectInput, workDate: string, by: string, now: Date): BrandingData {
  const p = makeProject(input, by, now);
  let after: BrandingData = { ...d, projects: [p, ...d.projects] };
  for (const userId of p.assigned_user_ids) {
    after = openReport(after, userId, workDate, now);
    const r = dayReport(after, userId, workDate)!;
    const same = r.rows.find((x) => x.type_of_work === p.type_of_work && x.sub_category === p.sub_category && sameName(x.specific_work, p.specific_work));
    if (same) after = { ...after, reports: after.reports.map((x) => (x.id === r.id ? { ...x, rows: x.rows.map((y) => (y.id === same.id ? { ...y, project_id: p.id } : y)) } : x)) };
    // A report that is already submitted stays shut. The work waits on the board instead.
    else if (!r.is_locked) after = addRow(after, r.id, now, { type_of_work: p.type_of_work, sub_category: p.sub_category, specific_work: p.specific_work, project_id: p.id });
  }
  return after;
}
const patchProject = (d: BrandingData, id: string, edit: (p: BrandingProject) => BrandingProject): BrandingData => ({ ...d, projects: d.projects.map((p) => (p.id === id ? edit(p) : p)) });
export function updateProject(d: BrandingData, id: string, input: ProjectInput, by: string, now: Date): BrandingData {
  const name = named(input.name);
  return patchProject(d, id, (p) => {
    const ids = input.assigned_user_ids ?? p.assigned_user_ids;
    const moved = { ...p, ...input, name, deadline: input.deadline || null, assigned_user_ids: ids, assignments: ids.map((u) => p.assignments.find((a) => a.user_id === u) ?? { user_id: u, status: "pending" as const, completed_at: null, assigned_at: stamp(now) }) };
    if (input.status === "completed" && p.status !== "completed") return toColumn(moved, "delivered", by, now);
    if (input.status && input.status !== "completed" && p.status === "completed") return { ...toColumn(moved, "inprogress", by, now), status: input.status };
    return moved;
  });
}
function toColumn(p: BrandingProject, to: BoardStatus, by: string, now: Date): BrandingProject {
  const was = columnOf(p);
  const done = to === "delivered";
  return {
    ...p, board_status: to, status: done ? "completed" : "active", board_moved_at: stamp(now), board_moved_by: by,
    assignments: p.assignments.map((a) => (done ? { ...a, status: "completed", completed_at: a.completed_at ?? stamp(now) } : was === "delivered" ? { ...a, status: "pending", completed_at: null } : a)),
  };
}
export const moveProject = (d: BrandingData, id: string, to: BoardStatus, by: string, now: Date) => patchProject(d, id, (p) => (columnOf(p) === to ? p : toColumn(p, to, by, now)));
export const setPriority = (d: BrandingData, id: string, priority: ProjectPriority) => patchProject(d, id, (p) => ({ ...p, priority }));
/** Signs off one person's part. The project is delivered once everyone has. */
export const completeMine = (d: BrandingData, id: string, userId: string, now: Date) => patchProject(d, id, (p) => {
  const assignments = p.assignments.map((a) => (a.user_id === userId ? { ...a, status: "completed" as const, completed_at: a.completed_at ?? stamp(now) } : a));
  if (!assignments.length && p.created_by === userId) return toColumn(p, "delivered", userId, now);
  return assignments.every((a) => a.status === "completed") ? toColumn({ ...p, assignments }, "delivered", userId, now) : { ...p, assignments };
});
export const removeProjects = (d: BrandingData, ids: string[]): BrandingData => ({ ...d, projects: d.projects.filter((p) => !ids.includes(p.id)), reports: d.reports.map((r) => (r.rows.some((x) => x.project_id && ids.includes(x.project_id)) ? { ...r, rows: r.rows.map((x) => (x.project_id && ids.includes(x.project_id) ? { ...x, project_id: null } : x)) } : r)) });
export function columnOf(p: BrandingProject): BoardStatus {
  if (p.board_status !== "notstarted") return p.board_status;
  if (p.status === "completed") return "delivered";
  if (p.status === "on_hold") return "changes";
  return p.assignments.some((a) => a.status === "completed") ? "inprogress" : "notstarted";
}
/** The admin sees every project. Others see the ones they work on, supervise or started, or all of them with the board switched on. */
export const projectsFor = (d: BrandingData, me: Person, all = false) =>
  isAdmin(me) || all ? d.projects : d.projects.filter((p) => p.assigned_user_ids.includes(me.id) || p.assigned_lead_id === me.id || p.created_by === me.id);
export const myStatus = (p: BrandingProject, userId: string | undefined) => {
  const mine = p.assignments.find((a) => a.user_id === userId);
  return (mine ? mine.status === "completed" : p.status === "completed") ? "completed" : "pending";
};
export function leadProjects(d: BrandingData, leadId: string, list = d.projects) {
  const team = new Set(d.users.filter((u) => u.managed_by === leadId).map((u) => u.id));
  return list.filter((p) => p.assigned_lead_id === leadId || p.created_by === leadId || p.assigned_user_ids.some((id) => team.has(id)));
}
/** Hours logged on a project, by person */
export function projectHours(p: BrandingProject, reports: DailyReport[]) {
  const out = new Map<string, { hours: number; last: string }>();
  for (const r of reports) for (const row of r.rows) {
    if (row.project_id !== p.id) continue;
    const had = out.get(r.user_id);
    out.set(r.user_id, { hours: (had?.hours ?? 0) + rowHours(row), last: had && had.last > r.report_date ? had.last : r.report_date });
  }
  return out;
}

/* ── Leave ──────────────────────────────────────────────────────────────── */

export const leaveEnd = (l: Pick<BrandingLeave, "leave_date" | "end_at">) => { const end = l.end_at.slice(0, 10); return end > l.leave_date ? end : l.leave_date; };
/** 9 to 1 is the first half of the day and 2 to 5 the second. */
export function halfDay(start: string, end: string): BrandingLeave["half_day_period"] {
  if (start.slice(0, 10) !== end.slice(0, 10)) return null;
  const a = start.slice(11, 16), b = end.slice(11, 16);
  return a >= "09:00" && b <= "13:00" ? "first" : a >= "13:00" && b <= "18:00" ? "second" : null;
}
export function applyLeave(d: BrandingData, userId: string, input: { start_at: string; end_at: string; reason: string; transfer_date?: string | null }, now: Date): BrandingData {
  const { start_at, end_at } = input, day = start_at.slice(0, 10);
  if (!start_at || !end_at) throw new Error("Select both start and end date and time.");
  if (end_at <= start_at) throw new Error("End must be after start.");
  if (day < iso(now)) throw new Error("Leave can only be applied for today or later.");
  if (!input.reason.trim()) throw new Error("Please give a reason.");
  const half = halfDay(start_at, end_at);
  const had = d.leaves.find((l) => l.user_id === userId && l.leave_date === day);
  const leave: BrandingLeave = { id: had?.id ?? freshId("l"), user_id: userId, leave_date: day, start_at, end_at, is_half_day: !!half, half_day_period: half, reason: input.reason.trim(), status: "pending", transfer_date: input.transfer_date || null, reviewed_by: null, reviewed_at: null, created_at: stamp(now) };
  return { ...d, leaves: had ? d.leaves.map((l) => (l.id === had.id ? leave : l)) : [leave, ...d.leaves] };
}
export function cancelLeave(d: BrandingData, id: string, userId: string): BrandingData {
  const l = d.leaves.find((x) => x.id === id);
  if (!l || l.user_id !== userId) throw new Error("That request could not be found.");
  if (l.status !== "pending") throw new Error("Only a request that is still waiting can be cancelled.");
  return { ...d, leaves: d.leaves.filter((x) => x.id !== id) };
}
export const reviewLeave = (d: BrandingData, id: string, status: "approved" | "rejected", by: string, now: Date): BrandingData => ({ ...d, leaves: d.leaves.map((l) => (l.id === id ? { ...l, status, reviewed_by: by, reviewed_at: stamp(now) } : l)) });
export const setTransfer = (d: BrandingData, id: string, day: string | null): BrandingData => ({ ...d, leaves: d.leaves.map((l) => (l.id === id ? { ...l, transfer_date: day } : l)) });
export const leavesFor = (d: BrandingData, status?: BrandingLeave["status"]) => d.leaves.filter((l) => !status || l.status === status).map((l) => { const u = d.users.find((x) => x.id === l.user_id); return { ...l, user_name: u?.full_name, user_email: u?.email }; }).sort((a, b) => (a.start_at < b.start_at ? 1 : -1));
export const onLeave = (d: BrandingData, userId: string, day: string) => d.leaves.find((l) => l.user_id === userId && l.status === "approved" && l.leave_date <= day && leaveEnd(l) >= day);

/* ── KRA ────────────────────────────────────────────────────────────────── */

const inMonth = <T extends { month: number; year: number }>(x: T, month: number, year: number) => x.month === month && x.year === year;
const isSunday = (day: string) => new Date(`${day}T12:00:00`).getDay() === 0;
export const monthSpan = (month: number, year: number) => ({ from: iso(new Date(year, month - 1, 1)), to: iso(new Date(year, month, 0)) });

/** Working days a report was due on, Monday to Saturday. Full leave takes off a day and half leave half a day. */
export function attendance(d: BrandingData, u: Person, month: number, year: number, today: string) {
  const span = monthSpan(month, year);
  const from = u.joined > span.from ? u.joined : span.from;
  // Today is not missed until it is over
  const last = addDays(today, -1) < span.to ? addDays(today, -1) : span.to;
  let expected = 0, submitted = 0;
  const filed = new Set(d.reports.filter((r) => r.user_id === u.id && r.is_locked).map((r) => r.report_date));
  if (filed.has(today) && today >= span.from && today <= span.to) { submitted++; expected++; }
  for (let day = from; day <= last; day = addDays(day, 1)) {
    if (isSunday(day)) continue;
    const leave = onLeave(d, u.id, day);
    if (leave && !leave.is_half_day && !filed.has(day)) continue;
    expected += leave?.is_half_day && !filed.has(day) ? 0.5 : 1;
    if (filed.has(day)) submitted++;
  }
  return { from, expected, submitted, missed: Math.max(0, Math.ceil(expected - submitted)) };
}
const meanOf = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
export function kraReport(d: BrandingData, u: Person, month: number, year: number, today: string): KraReport {
  const self = d.self.find((x) => x.user_id === u.id && inMonth(x, month, year)) ?? null;
  const admin = d.scores.find((x) => x.user_id === u.id && inMonth(x, month, year)) ?? null;
  const marks = d.peer.filter((x) => x.reviewee_id === u.id && inMonth(x, month, year));
  const peer: Record<string, number> = {};
  const parts: number[] = [];
  for (const p of d.parameters) {
    const given = marks.map((m) => m.scores[p.id]).filter((v) => v !== undefined);
    if (given.length) peer[p.id] = round1(meanOf(given));
    const have = [self?.scores[p.id], peer[p.id], admin?.scores[p.id]].filter((v): v is number => v !== undefined);
    if (have.length) parts.push(meanOf(have));
  }
  const a = attendance(d, u, month, year, today);
  const auto = Math.min(100, a.missed), manual = admin?.manual_penalty_percent ?? 0, override = admin?.total_penalty_override ?? null;
  const total = override ?? Math.min(100, auto + manual);
  const composite = parts.length ? round1(meanOf(parts)) : null;
  return {
    user_id: u.id, user_name: u.full_name, month, year, self_appraisal: self, peer_average: peer, peer_count: marks.length, admin_score: admin, composite_score: composite,
    team_joined_at: u.joined, kra_window_start: a.from, expected_report_days: a.expected, submitted_report_days: a.submitted, missed_report_days: a.missed,
    penalty_percent: auto, manual_penalty_percent: manual, manual_penalty_reason: admin?.manual_penalty_reason ?? "", total_penalty_override: override, total_penalty_override_reason: admin?.total_penalty_override_reason ?? "",
    total_penalty_percent: total, composite_score_after_penalty: composite === null ? null : round1(composite * (1 - total / 100)), is_final_pushed: admin?.is_final_pushed ?? false,
  };
}
const fullScores = (d: BrandingData, scores: Record<string, number>) => {
  if (d.parameters.some((p) => !(scores[p.id] >= 1 && scores[p.id] <= p.max_score))) throw new Error("Pick a level for every parameter first.");
};
const published = (d: BrandingData, userId: string, month: number, year: number) => {
  if (d.scores.some((x) => x.user_id === userId && inMonth(x, month, year) && x.is_final_pushed)) throw new Error("This month's KRA is published and locked.");
};
export function saveSelf(d: BrandingData, userId: string, month: number, year: number, scores: Record<string, number>, now: Date): BrandingData {
  fullScores(d, scores);
  published(d, userId, month, year);
  if (d.self.some((x) => x.user_id === userId && inMonth(x, month, year))) throw new Error("You have already submitted this month's self-appraisal.");
  return { ...d, self: [...d.self, { id: freshId("sa"), user_id: userId, month, year, scores, submitted_at: stamp(now) }] };
}
export function savePeer(d: BrandingData, reviewer: string, reviewee: string, month: number, year: number, scores: Record<string, number>, now: Date): BrandingData {
  if (!d.peerOn) throw new Error("Peer marking is switched off at the moment.");
  if (reviewer === reviewee) throw new Error("You cannot mark yourself here.");
  fullScores(d, scores);
  if (d.peer.some((x) => x.reviewer_id === reviewer && x.reviewee_id === reviewee && inMonth(x, month, year))) throw new Error("You have already marked this colleague for the month.");
  published(d, reviewee, month, year);
  return { ...d, peer: [...d.peer, { id: freshId("pm"), reviewer_id: reviewer, reviewee_id: reviewee, month, year, scores, submitted_at: stamp(now) }] };
}
/** Changes the admin's side of one person's month, starting it if needed. A published month is shut. */
export function editScore(d: BrandingData, userId: string, month: number, year: number, patch: Partial<AdminKraScore>, now: Date): BrandingData {
  published(d, userId, month, year);
  if (patch.scores) fullScores(d, patch.scores);
  for (const pct of [patch.manual_penalty_percent, patch.total_penalty_override]) if (pct != null && !(pct >= 0 && pct <= 100)) throw new Error("A penalty is between 0 and 100.");
  const had = d.scores.find((x) => x.user_id === userId && inMonth(x, month, year));
  const base: AdminKraScore = had ?? { id: freshId("as"), user_id: userId, month, year, scores: {}, is_final_pushed: false, pushed_at: null, pushed_by: null, updated_at: stamp(now), manual_penalty_percent: 0, manual_penalty_reason: "", total_penalty_override: null, total_penalty_override_reason: "" };
  const score = { ...base, ...patch, updated_at: stamp(now) };
  return { ...d, scores: had ? d.scores.map((x) => (x.id === had.id ? score : x)) : [...d.scores, score] };
}
export function publishScore(d: BrandingData, userId: string, month: number, year: number, by: string, now: Date): BrandingData {
  const had = d.scores.find((x) => x.user_id === userId && inMonth(x, month, year));
  if (!had || d.parameters.some((p) => had.scores[p.id] === undefined)) throw new Error("Save the admin score before the final push.");
  return editScore(d, userId, month, year, { is_final_pushed: true, pushed_at: stamp(now), pushed_by: by }, now);
}

/* ── Gallery ────────────────────────────────────────────────────────────── */

export interface DesignFilter { search?: string; category?: string; uploaderId?: string; dateFrom?: string; dateTo?: string }
export function designsFor(d: BrandingData, me: string, f: DesignFilter = {}): BrandingDesign[] {
  const q = (f.search ?? "").trim().toLowerCase();
  return d.designs.map((x) => {
    const votes = d.votes.filter((v) => v.design_id === x.id);
    return { ...x, uploader_name: nameOf(d, x.uploader_id), upvotes: votes.filter((v) => v.type === "up").length, downvotes: votes.filter((v) => v.type === "down").length, user_vote: votes.find((v) => v.user_id === me)?.type ?? null };
  }).filter((x) => (!f.category || x.category === f.category) && (!f.uploaderId || x.uploader_id === f.uploaderId) && (!f.dateFrom || dayOf(x.created_at) >= f.dateFrom) && (!f.dateTo || dayOf(x.created_at) <= f.dateTo)
    && (!q || [x.title, x.description, x.category, x.uploader_name, ...x.tags].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}
export const vote = (d: BrandingData, design: string, user: string, type: "up" | "down" | null, now: Date): BrandingData => {
  const rest = d.votes.filter((v) => v.design_id !== design || v.user_id !== user);
  return { ...d, votes: type ? [...rest, { design_id: design, user_id: user, type, at: stamp(now) }] : rest };
};
export const addDesign = (d: BrandingData, input: Omit<Design, "id" | "created_at">, now: Date): BrandingData => ({ ...d, designs: [{ ...input, title: named(input.title), id: freshId("d"), created_at: stamp(now) }, ...d.designs] });
const ONE_HOUR = 3_600_000;
export const deleteWindow = (createdAt: string, now: number) => Math.max(0, ONE_HOUR - (now - Date.parse(createdAt)));
export function removeDesign(d: BrandingData, id: string, me: Person, now: Date): BrandingData {
  const x = d.designs.find((y) => y.id === id);
  if (!isAdmin(me) && (x?.uploader_id !== me.id || !deleteWindow(x.created_at, now.getTime()))) throw new Error("You can delete your own upload within an hour. After that, ask an admin.");
  return { ...d, designs: d.designs.filter((y) => y.id !== id), votes: d.votes.filter((v) => v.design_id !== id) };
}

/* ── To-dos and comments ────────────────────────────────────────────────── */

export const addTodo = (d: BrandingData, userId: string, title: string, due: string | null, now: Date): BrandingData => ({ ...d, todos: [{ id: freshId("t"), user_id: userId, title: named(title), completed: false, due_date: due, created_at: stamp(now), completed_at: null }, ...d.todos] });
export const toggleTodo = (d: BrandingData, id: string, done: boolean, now: Date): BrandingData => ({ ...d, todos: d.todos.map((t) => (t.id === id ? { ...t, completed: done, completed_at: done ? stamp(now) : null } : t)) });
export const removeTodo = (d: BrandingData, id: string): BrandingData => ({ ...d, todos: d.todos.filter((t) => t.id !== id) });
export function addComment(d: BrandingData, rowId: string, author: Person, body: string, now: Date): BrandingData {
  if (!body.trim()) throw new Error("Write something first.");
  return { ...d, comments: [...d.comments, { id: freshId("cm"), row_id: rowId, author_id: author.id, author_name: author.full_name, body: body.trim(), created_at: stamp(now), updated_at: stamp(now) }] };
}
export const removeComment = (d: BrandingData, id: string, author: string): BrandingData => ({ ...d, comments: d.comments.filter((c) => c.id !== id || c.author_id !== author) });
export const markRead = (d: BrandingData, userId: string, ids: string[]): BrandingData => ({ ...d, read: { ...d.read, [userId]: [...new Set([...(d.read[userId] ?? []), ...ids])] } });
