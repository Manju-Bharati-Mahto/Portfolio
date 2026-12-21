/** Nerve Media Ops: what each button does to the data. Every function returns only the parts it changed. */
import { addDays } from "./dates.ts";
import { deliverableTypes, type Condition, type DelivStatus, type Priority, type ProjStatus, type ReportStatus } from "./nerve-media-config.ts";
import { between, canReview, checkoutProblem, flagReason, fmt, holderOf, latest, leaveDays, plural, projectOf, reportFor, shortName, tasksOf, toTime, userOf, worse } from "./nerve-media.ts";
import type { Booking, Comment, Deliverable, Leave, MediaCore, Move, Notice, Project, Task, User } from "./nerve-media-types.ts";

type D = MediaCore;
type Part = Partial<MediaCore>;
export const clockNow = () => { const t = new Date(); return toTime(t.getHours() * 60 + t.getMinutes()); };

/** The person who decides for this one: their lead, or the Admin when they have none or are the lead. */
export const leadOf = (d: D, user: number) => { const t = d.teams.find((x) => x.id === userOf(d, user).team); return t && t.lead !== user ? t.lead : admins(d)[0]; };
export const admins = (d: D) => d.users.filter((u) => u.role === "admin" && u.active).map((u) => u.id);
/** GUARANTEE: each person gets a message once, and nobody is told about what they did themselves. */
export const tell = (d: D, by: number, to: number[], note: Pick<Notice, "title" | "body" | "icon" | "go">, from = d.next): Pick<MediaCore, "notices" | "next"> => {
  const people = [...new Set(to)].filter((id) => id !== by && id > 0);
  return { notices: [...people.map((user, i) => ({ ...note, id: from + i, user, date: d.today, time: clockNow(), read: false })), ...d.notices], next: from + people.length };
};

/* ── Daily reports ─────────────────────────────────────────────────────── */
export type TaskDraft = Omit<Task, "id" | "report"> & { id?: number };
/** GUARANTEE: one report per person per day. The first task of a day opens its draft. */
export const saveTask = (d: D, user: number, t: TaskDraft, day = d.today): Part => {
  if (t.id) return { tasks: d.tasks.map((x) => (x.id === t.id ? { ...x, ...t, id: x.id } : x)) };
  const open = reportFor(d, user, day);
  const report = open?.id ?? d.next;
  return {
    reports: open ? d.reports : [...d.reports, { id: report, user, date: day, status: "draft", late: false }],
    tasks: [...d.tasks, { ...t, id: d.next + 1, report }], next: d.next + 2,
  };
};
export const submitReport = (d: D, user: number, note = "", day = d.today): Part => {
  const r = reportFor(d, user, day);
  if (!r || !tasksOf(d, r.id).length) return {};
  const flag = flagReason(tasksOf(d, r.id)) ?? undefined, who = userOf(d, user).name;
  return {
    reports: d.reports.map((x) => (x.id === r.id ? { ...x, status: flag ? "flagged" : "submitted", late: day < d.today, flag, note, comment: undefined, edited: x.status === "returned" || x.edited } : x)),
    ...tell(d, user, [leadOf(d, user), ...admins(d)], { title: flag ? "Daily report flagged" : "Daily report submitted", body: flag ? `${who}: ${flag}.` : `${who} sent the report for ${fmt(day)}.`, icon: flag ? "flag" : "file", go: "/media/reports" }),
  };
};
export const reviewReport = (d: D, by: User, id: number, status: Extract<ReportStatus, "approved" | "returned" | "flagged">, comment = ""): Part => {
  const r = d.reports.find((x) => x.id === id);
  if (!r) return {};
  const words = { approved: "approved", returned: "returned", flagged: "flagged" }[status];
  return {
    reports: d.reports.map((x) => (x.id === id ? { ...x, status, comment: comment || (status === "approved" ? undefined : x.comment), flag: status === "approved" ? undefined : status === "flagged" ? comment || "Flagged by hand" : x.flag, edited: false } : x)),
    ...tell(d, by.id, [r.user], { title: `Daily report ${words}`, body: `${shortName(by.name)} ${words} your report for ${fmt(r.date)}${comment ? `: ${comment}` : "."}`, icon: status === "approved" ? "check" : status === "returned" ? "undo" : "flag", go: "/media/reports" }),
  };
};

/* ── Deliverables ──────────────────────────────────────────────────────── */
const COLUMN_FOR: Partial<Record<DelivStatus, DelivStatus>> = { not_started: "not_started", in_progress: "in_progress", changes_requested: "in_progress", in_review: "in_progress", approved: "approved", delivered: "approved" };
/** Cards tied to a deliverable follow it on boards that sync. */
const followCards = (d: D, id: number, status: DelivStatus) => d.cards.map((c) => {
  if (c.deliverable !== id) return c;
  const board = d.boards.find((b) => b.sync && b.columns.some((x) => x.id === c.column));
  const to = board?.columns.find((x) => x.maps === COLUMN_FOR[status]);
  return to ? { ...c, column: to.id } : c;
});
export const setDeliverable = (d: D, id: number, status: DelivStatus, also: Partial<Deliverable> = {}): Part => ({
  deliverables: d.deliverables.map((x) => (x.id === id ? { ...x, ...also, status, done: status === "delivered" ? d.today : undefined } : x)),
  cards: followCards(d, id, status),
});
export const submitVersion = (d: D, by: User, id: number, link: string, note: string): Part => {
  const x = d.deliverables.find((v) => v.id === id);
  if (!x) return {};
  const no = (latest(x)?.no ?? 0) + 1, p = projectOf(d, x.project);
  const lead = d.teams.find((t) => t.id === p?.team)?.lead;
  return {
    ...setDeliverable(d, id, "in_review", { versions: [...x.versions, { no, by: by.id, on: d.today, link, note, status: "pending" }] }),
    ...tell(d, by.id, [...(lead ? [lead] : []), ...admins(d)], { title: "Version ready for review", body: `“${x.title}” v${no} from ${by.name}.`, icon: "eye", go: "/media/pipeline" }),
  };
};
/** GUARANTEE: only a reviewer who is not on the work can decide, and only on the newest pending version. */
export const reviewVersion = (d: D, by: User, id: number, ok: boolean, comment = ""): Part => {
  const x = d.deliverables.find((v) => v.id === id), v = x && latest(x);
  if (!x || !v || v.status !== "pending" || !canReview(x, by)) return {};
  return {
    ...setDeliverable(d, id, ok ? "approved" : "changes_requested", { versions: x.versions.map((y) => (y.no === v.no ? { ...y, status: ok ? "approved" : "changes", reviewer: by.id, reviewed: d.today, comment: comment || undefined } : y)) }),
    ...tell(d, by.id, [x.owner, ...x.team, v.by], { title: ok ? "Version approved" : "Changes requested", body: ok ? `“${x.title}” v${v.no} is approved. Mark it delivered when it is handed over.` : `${shortName(by.name)} on “${x.title}”: ${comment}`, icon: ok ? "check" : "undo", go: "/media/my-day" }),
  };
};
export interface DelivDraft { type: number; title?: string; owner: number; due: string; priority: Priority; team?: number[]; planned?: string }
/** New deliverables, named after their type. A second one of the same type gets a number. */
export const addDeliverables = (d: D, by: number, project: number, drafts: DelivDraft[]): Part => {
  const taken = new Set(d.deliverables.filter((x) => x.project === project).map((x) => x.title.toLowerCase()));
  const made = drafts.map((x, i): Deliverable => {
    const kind = deliverableTypes.find((t) => t.id === x.type) ?? deliverableTypes[13];
    const base = x.title?.trim() || kind.name;
    let title = base;
    for (let n = 2; taken.has(title.toLowerCase()); n++) title = `${base} (${n})`;
    taken.add(title.toLowerCase());
    return { id: d.next + i, project, type: kind.id, title, owner: x.owner, team: x.team ?? [], status: "not_started", weight: kind.weight, due: x.due, planned: x.planned ?? d.today, versions: [], priority: x.priority };
  });
  return { deliverables: [...d.deliverables, ...made], ...tell(d, by, made.flatMap((x) => [x.owner, ...x.team]), { title: "New work assigned to you", body: `${made.map((x) => x.title).join(", ")} on ${projectOf(d, project)?.name ?? "a project"}.`, icon: "layers", go: "/media/my-day" }, d.next + made.length) };
};

/* ── Projects ──────────────────────────────────────────────────────────── */
export type ProjectDraft = Pick<Project, "name" | "type" | "priority" | "unit" | "start" | "end" | "about" | "team" | "owner"> & { crew: number[] };
export const addProject = (d: D, by: User, x: ProjectDraft, drafts: DelivDraft[]): Part => {
  const id = d.next, last = d.projects.map((p) => Number(p.code.slice(-3)) || 0);
  // Crew may start their own work, but a lead has to approve it first
  const project: Project = { id, code: `MC-2627-${Math.max(100, ...last) + 1}`, name: x.name.trim(), type: x.type, status: by.role === "employee" ? "proposed" : "planning", priority: x.priority, unit: x.unit, owner: x.owner, team: x.team, start: x.start, end: x.end, about: x.about.trim(), crew: [...new Set([x.owner, ...x.crew, ...drafts.map((y) => y.owner)])].filter(Boolean).map((user) => ({ user, as: "Crew" })), pm: x.owner };
  const next: D = { ...d, projects: [...d.projects, project], next: id + 1 };
  const made = { ...next, ...addDeliverables(next, by.id, id, drafts) };
  const asks = by.role === "employee" ? [leadOf(d, by.id), ...admins(d)] : [x.owner];
  return { projects: made.projects, deliverables: made.deliverables, ...tell(made, by.id, asks, { title: by.role === "employee" ? "Project waiting for approval" : "New project for your team", body: `${project.name}, ${fmt(x.start)} to ${fmt(x.end)}.`, icon: "folder", go: `/media/projects/${id}` }) };
};
export const moveProject = (d: D, by: User, id: number, status: ProjStatus): Part => {
  const p = projectOf(d, id);
  return p ? { projects: d.projects.map((x) => (x.id === id ? { ...x, status } : x)), ...tell(d, by.id, [p.owner], { title: "Project status changed", body: `${p.name} moved on by ${shortName(by.name)}.`, icon: "folder", go: `/media/projects/${id}` }) } : {};
};

/* ── Equipment ─────────────────────────────────────────────────────────── */
type Via = Move["via"];
/** Takes the items that can go out. Anything blocked is left where it is and named in `refused`. */
export const checkOut = (d: D, items: number[], user: number, due: string, via: Via, by: number): { part: Part; refused: string[] } => {
  const refused: string[] = [], made: Move[] = [];
  for (const item of items) {
    const g = d.gear.find((x) => x.id === item);
    const problem = g ? checkoutProblem(d, g, user, due) : "Unknown item";
    if (problem) refused.push(problem);
    else made.push({ id: d.next + made.length, item, user, action: "check_out", at: d.today, time: clockNow(), due, condition: g!.condition, via, by });
  }
  const took = new Set(made.map((m) => m.item));
  return { refused, part: {
    moves: [...d.moves, ...made], next: d.next + made.length,
    gear: d.gear.map((g) => (took.has(g.id) && !g.pool ? { ...g, status: "checked_out" } : g)),
    bookings: d.bookings.map((b) => (took.has(b.item) && b.user === user && b.status === "reserved" && b.from <= due ? { ...b, status: "active" } : b)),
  } };
};
/** GUARANTEE: an item that comes back worse than it left opens a damage report and goes to maintenance. */
export const checkIn = (d: D, items: number[], condition: Condition, via: Via, by: number, note = ""): Part => {
  const out = items.flatMap((item) => { const m = holderOf(d, item); return m ? [m] : []; });
  const back = out.map((m, i): Move => ({ id: d.next + i, item: m.item, user: m.user, action: "check_in", at: d.today, time: clockNow(), condition, via, by }));
  const hurt = out.filter((m) => worse(condition, m.condition));
  const ids = new Set(out.map((m) => m.item)), bad = new Set(hurt.map((m) => m.item));
  const reports = hurt.map((m, i) => ({ id: d.next + back.length + i, item: m.item, kind: "damage_report" as const, text: note || `Came back ${condition}, went out ${m.condition}.`, vendor: "", cost: 0, by, opened: d.today }));
  const keeper = d.users.filter((u) => u.duties.includes("equipment_custodian")).map((u) => u.id);
  return {
    moves: [...d.moves, ...back], repairs: [...d.repairs, ...reports],
    gear: d.gear.map((g) => (ids.has(g.id) ? { ...g, condition, status: g.pool ? g.status : bad.has(g.id) ? "maintenance" : d.bookings.some((b) => b.item === g.id && b.status === "reserved" && between(d.today, b.from, b.to)) ? "booked" : "available" } : g)),
    bookings: d.bookings.map((b) => (ids.has(b.item) && b.status === "active" ? { ...b, status: "completed" } : b)),
    ...tell(d, by, hurt.length ? [...keeper, ...admins(d)] : [], { title: "Damage report opened", body: `${plural(hurt.length, "item")} came back in worse condition.`, icon: "wrench", go: "/media/equipment?tab=maintenance" }, d.next + back.length + reports.length),
  };
};
export const reportDamage = (d: D, item: number, by: User, text: string): Part => {
  const g = d.gear.find((x) => x.id === item);
  const keeper = d.users.filter((u) => u.duties.includes("equipment_custodian")).map((u) => u.id);
  return {
    repairs: [...d.repairs, { id: d.next, item, kind: "damage_report", text, vendor: "", cost: 0, by: by.id, opened: d.today }],
    gear: d.gear.map((x) => (x.id === item && x.status !== "checked_out" ? { ...x, status: "maintenance" } : x)),
    ...tell(d, by.id, [...keeper, ...admins(d)], { title: "Damage reported", body: `${g?.make} ${g?.model}: ${text}`, icon: "wrench", go: "/media/equipment?tab=maintenance" }, d.next + 1),
  };
};
export const book = (d: D, items: number[], x: Omit<Booking, "id" | "item" | "status">): Part => ({
  bookings: [...d.bookings, ...items.map((item, i): Booking => ({ ...x, id: d.next + i, item, status: "reserved" }))],
  gear: d.gear.map((g) => (items.includes(g.id) && g.status === "available" && between(d.today, x.from, x.to) ? { ...g, status: "booked" } : g)),
  next: d.next + items.length,
});
export const dropBooking = (d: D, id: number): Part => {
  const b = d.bookings.find((x) => x.id === id);
  return { bookings: d.bookings.map((x) => (x.id === id ? { ...x, status: "cancelled" } : x)), gear: d.gear.map((g) => (g.id === b?.item && g.status === "booked" ? { ...g, status: "available" } : g)) };
};

/* ── Leave ─────────────────────────────────────────────────────────────── */
export const askLeave = (d: D, by: User, x: Omit<Leave, "id" | "user" | "status" | "asked">, edit?: number): Part => {
  const span = `${fmt(x.from)}${x.to === x.from ? "" : ` to ${fmt(x.to)}`}`;
  return {
    leaves: edit ? d.leaves.map((l) => (l.id === edit ? { ...l, ...x } : l)) : [...d.leaves, { ...x, id: d.next, user: by.id, status: "pending", asked: d.today }],
    ...tell(d, by.id, [leadOf(d, by.id), ...admins(d)], { title: edit ? "Leave request changed" : "Leave request", body: `${by.name}, ${span} (${plural(leaveDays(x), "day")}).`, icon: "umbrella", go: "/media/leave" }, d.next + 1),
  };
};
export const decideLeave = (d: D, by: User, id: number, ok: boolean, remark = ""): Part => {
  const l = d.leaves.find((x) => x.id === id);
  if (!l || l.user === by.id) return {};
  return {
    leaves: d.leaves.map((x) => (x.id === id ? { ...x, status: ok ? "approved" : "rejected", decidedBy: by.id, remark } : x)),
    ...tell(d, by.id, [l.user, ...(ok && l.cover ? [l.cover] : [])], { title: ok ? "Leave approved" : "Leave rejected", body: `${fmt(l.from)}${l.to === l.from ? "" : ` to ${fmt(l.to)}`}, decided by ${by.name}.${remark ? ` ${remark}` : ""}`, icon: "umbrella", go: "/media/leave" }),
  };
};

/* ── Boards and comments ───────────────────────────────────────────────── */
export const moveCard = (d: D, id: number, column: number): Part => {
  const card = d.cards.find((c) => c.id === id);
  const board = d.boards.find((b) => b.columns.some((c) => c.id === column)), maps = board?.columns.find((c) => c.id === column)?.maps;
  const cards = d.cards.map((c) => (c.id === id ? { ...c, column } : c));
  const x = card?.deliverable ? d.deliverables.find((v) => v.id === card.deliverable) : undefined;
  // A board never approves work by itself: only starting it and putting it back come from a move
  if (!x || !board?.sync || !maps || maps === "approved" || x.status === maps || !["not_started", "in_progress"].includes(x.status)) return { cards };
  return { cards, deliverables: d.deliverables.map((v) => (v.id === x.id ? { ...v, status: maps } : v)) };
};
export const addComment = (d: D, by: number, on: Comment["on"], target: number, text: string): Part => ({ comments: [...d.comments, { id: d.next, on, target, user: by, date: d.today, time: clockNow(), text: text.trim() }], next: d.next + 1 });
/** Days an event runs, longest first day to last */
export const dayOf = (p: Pick<Project, "start" | "end">, day: string) => (between(day, p.start, p.end) ? { n: Math.round((Date.parse(day) - Date.parse(p.start)) / 86_400_000) + 1, total: Math.round((Date.parse(p.end) - Date.parse(p.start)) / 86_400_000) + 1 } : null);
export const weekFrom = (day: string) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
