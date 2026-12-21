/** Nerve Media Ops: the rules every screen asks. All of it works on plain data, so tests can check it. */
import { addDays, daysBetween } from "./dates.ts";
import { caps, delivMoves, deliverableTypes, duties, equipCategories, projMoves, projectTypes, taskCategories, type Cap, type Condition, type DelivStatus, type ProjStatus } from "./nerve-media-config.ts";
import type { Deliverable, Gear, Kra, Leave, MediaCore, Move, Project, Report, Task, User } from "./nerve-media-types.ts";

type D = MediaCore;

/* ── Dates ─────────────────────────────────────────────────────────────── */
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const parts = (day: string) => day.split("-").map(Number) as [number, number, number];
export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
/** "9 Dec 26", the app's short date */
export const fmt = (day?: string | null) => { if (!day) return "—"; const [y, m, d] = parts(day); return `${d} ${MONTHS[m - 1]} ${String(y).slice(2)}`; };
export const shortDate = (day: string) => fmt(day).slice(0, -3);
export const fmtLong = (day: string) => { const [y, m, d] = parts(day); return `${DAYS[weekday(day)]}, ${d} ${MONTHS_LONG[m - 1]} ${y}`; };
export const monthOf = (day: string) => { const [y, m] = parts(day); return `${MONTHS[m - 1]} '${String(y).slice(2)}`; };
export const rel = (day: string, today: string) => {
  const n = daysBetween(today, day);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? `in ${n}d` : `${-n}d ago`;
};
/** Days of a month as calendar weeks, Sunday first, with the neighbours that fill the grid. */
export const monthGrid = (day: string): string[] => {
  const first = `${day.slice(0, 7)}-01`;
  const start = addDays(first, -weekday(first));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  return cells[35].slice(0, 7) === day.slice(0, 7) ? cells : cells.slice(0, 35);
};
export const addMonths = (day: string, n: number) => { const [y, m] = parts(day); const at = y * 12 + m - 1 + n; return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}-01`; };
/** 95 → "1h 35m" */
export const hm = (minutes: number) => { const h = Math.floor(minutes / 60), m = Math.round(minutes % 60); return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`; };
export const toMin = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toTime = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const between = (day: string, from: string, to: string) => day >= from && day <= to;

/* ── Looking things up ─────────────────────────────────────────────────── */
/** The academic year a day falls in, which turns over in July: "2026-27" */
export const academicYear = (day: string) => { const [y, m] = parts(day), from = m >= 7 ? y : y - 1; return `${from}-${String(from + 1).slice(2)}`; };
const nobody: User = { id: 0, name: "Someone", job: "", role: "employee", team: null, skills: [], duties: [], joined: "", active: false, granted: [] };
export const userOf = (d: D, id: number) => d.users.find((u) => u.id === id) ?? nobody;
/** "Kabir R.", as names appear in tight rows */
export const shortName = (name: string) => { const p = name.split(" "); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : name; };
export const projectOf = (d: D, id: number) => d.projects.find((p) => p.id === id);
export const typeOf = (id: number) => projectTypes.find((t) => t.id === id) ?? projectTypes[7];
export const dtypeOf = (id: number) => deliverableTypes.find((t) => t.id === id) ?? deliverableTypes[13];
export const taskCategory = (id: number) => taskCategories.find((t) => t.id === id) ?? taskCategories[7];
export const equipCategory = (id: number) => equipCategories.find((t) => t.id === id) ?? equipCategories[10];
export const teamOf = (d: D, user: number) => d.teams.find((t) => t.id === userOf(d, user).team);

/* ── Who may do what ───────────────────────────────────────────────────── */
export const can = (me: User, cap: Cap): boolean => {
  const verdict: string = caps[cap][me.role];
  if (verdict === "-") return false;
  return me.duties.some((x) => duties[x].word === verdict) || ["A", "S", "T", "OWN"].includes(verdict);
};
/** The people whose work `me` looks after: everyone for an Admin, the team for a lead, only themselves otherwise. */
export const teamIds = (d: D, me: User): number[] => {
  const crew = d.users.filter((u) => u.active && u.role !== "admin");
  if (me.role === "admin") return crew.map((u) => u.id);
  if (me.role !== "team_lead") return [me.id];
  const own = d.teams.filter((t) => t.lead === me.id).map((t) => t.id);
  return crew.filter((u) => u.id === me.id || (u.team !== null && own.includes(u.team))).map((u) => u.id);
};
export const membersOf = (d: D, lead: number) => { const own = d.teams.filter((t) => t.lead === lead).map((t) => t.id); return d.users.filter((u) => u.active && u.id !== lead && u.team !== null && own.includes(u.team)).map((u) => u.id); };
export const onProject = (p: Project, user: number) => p.owner === user || p.crew.some((c) => c.user === user);
/** GUARANTEE: crew only get projects they are on. Admins, leads and the coordinator see every one. */
export const visibleProjects = (d: D, me: User) => (me.role === "employee" ? d.projects.filter((p) => onProject(p, me.id)) : d.projects);
const leads = (d: D, p: Project, me: User) => me.role === "team_lead" && d.teams.some((t) => t.id === p.team && t.lead === me.id);
export const runsProject = (d: D, p: Project, me: User) => me.role === "admin" || leads(d, p, me) || p.owner === me.id || p.pm === me.id;
export const reviews = (me: User) => me.role === "admin" || me.role === "team_lead";

/* ── Projects and deliverables ─────────────────────────────────────────── */
export const delivTeam = (x: Deliverable) => [x.owner, ...x.team.filter((id) => id !== x.owner)];
export const onDeliv = (x: Deliverable, user: number) => x.owner === user || x.team.includes(user);
export const latest = (x: Deliverable) => x.versions.at(-1);
const counts = (x: Deliverable) => x.status !== "not_required" && x.status !== "cancelled";
export const liveDeliverables = (d: D, project: number) => d.deliverables.filter((x) => x.project === project && counts(x));
const DONE: Record<DelivStatus, number> = { not_started: 0, in_progress: 0.35, in_review: 0.6, changes_requested: 0.5, approved: 0.85, delivered: 1, not_required: 0, cancelled: 0 };
/** GUARANTEE: 0 to 100, weighted by how big each deliverable is. Work marked not required does not count. */
export const progressOf = (list: Deliverable[]) => {
  const live = list.filter(counts);
  const total = live.reduce((n, x) => n + x.weight, 0);
  return total ? Math.round((live.reduce((n, x) => n + x.weight * DONE[x.status], 0) / total) * 100) : 0;
};
export const projectProgress = (d: D, project: number) => progressOf(d.deliverables.filter((x) => x.project === project));
export const stillOpen = (x: Deliverable) => !["delivered", "not_required", "cancelled"].includes(x.status);
export const overdue = (d: D) => d.deliverables.filter((x) => x.due < d.today && stillOpen(x));
export const activeStatuses: ProjStatus[] = ["planning", "in_production", "in_review", "approved"];
/** What stops a project from closing */
export const closeBlockers = (d: D, project: number) => liveDeliverables(d, project).filter((x) => x.status !== "delivered");
export const projectMoves = (d: D, p: Project, me: User): ProjStatus[] => {
  const runs = runsProject(d, p, me);
  return projMoves[p.status].filter((to) =>
    p.status === "proposed" && to === "approved" ? reviews(me)
      : to === "archived" ? me.role === "admin"
        : p.status === "archived" ? me.role === "admin"
          : to === "completed" ? runs && (me.role === "admin" || !closeBlockers(d, p.id).length)
            : runs);
};
export const canSubmit = (d: D, x: Deliverable, me: User) => {
  const p = projectOf(d, x.project);
  return ["not_started", "in_progress", "changes_requested"].includes(x.status) && (onDeliv(x, me.id) || me.role === "admin" || (!!p && leads(d, p, me)));
};
/** GUARANTEE: nobody reviews a deliverable they are on, or a version they sent in themselves. */
export const canReview = (x: Deliverable, me: User) => {
  const v = latest(x);
  return reviews(me) && !onDeliv(x, me.id) && !!v && v.by !== me.id && stillOpen(x);
};
/** Delivered needs an approved version first, unless the type is never reviewed (raw footage). */
export const canDeliver = (d: D, x: Deliverable, me: User) => {
  const p = projectOf(d, x.project);
  if (!(onDeliv(x, me.id) || me.role === "admin" || (!!p && leads(d, p, me)))) return false;
  const { exempt } = dtypeOf(x.type);
  return x.status === "in_progress" ? exempt : x.status === "approved" && (exempt || latest(x)?.status === "approved");
};
export const delivMovesFor = (d: D, x: Deliverable, me: User): DelivStatus[] => {
  const p = projectOf(d, x.project);
  const runs = !!p && runsProject(d, p, me);
  return delivMoves[x.status].filter((to) =>
    to === "in_review" ? canSubmit(d, x, me)
      : to === "approved" ? canReview(x, me) && latest(x)?.status === "pending"
        : to === "changes_requested" ? canReview(x, me)
          : to === "delivered" ? canDeliver(d, x, me)
            : to === "in_progress" ? runs || onDeliv(x, me.id)
              : runs);
};
export const waitingReviews = (d: D, me: User) => (reviews(me) ? d.deliverables : d.deliverables.filter((x) => onDeliv(x, me.id)))
  .filter((x) => x.status === "in_review" && latest(x)?.status === "pending")
  .sort((a, b) => latest(a)!.on.localeCompare(latest(b)!.on));

/* ── Days, reports and leave ───────────────────────────────────────────── */
export const isHoliday = (d: D, day: string) => d.holidays.find((h) => h.date === day);
export const leaveOn = (d: D, user: number, day: string) => d.leaves.find((l) => l.user === user && l.status === "approved" && between(day, l.from, l.to));
/** Monday to Saturday, not on a holiday, not on leave */
export const expectsReport = (d: D, user: number, day: string) => weekday(day) !== 0 && !isHoliday(d, day) && !leaveOn(d, user, day);
export const reportFor = (d: D, user: number, day: string) => d.reports.find((r) => r.user === user && r.date === day);
export const tasksOf = (d: D, report: number) => d.tasks.filter((t) => t.report === report);
export const minutesOf = (list: Task[]) => list.reduce((n, t) => n + t.minutes, 0);
export const sentIn = (r?: Report) => !!r && r.status !== "draft" && r.status !== "returned";
export const visibleReports = (d: D, me: User) => { const ids = teamIds(d, me); return d.reports.filter((r) => ids.includes(r.user) && (r.user !== me.id || me.role === "employee") && r.status !== "draft"); };
export const reviewQueue = (d: D, me: User) => visibleReports(d, me).filter((r) => r.status === "flagged" || r.status === "returned" || (r.edited && r.status === "submitted"));
/** Why a report is held for a person to read, or null if it can approve itself after 48 hours. */
export const flagReason = (list: Task[]): string | null => {
  const total = minutesOf(list);
  if (total > 12 * 60) return `${hm(total)} logged in one day, above the 12h limit`;
  if (list.some((t) => t.status === "blocked")) return "A blocked task was reported";
  return total < 4 * 60 ? `Only ${hm(total)} logged` : null;
};
export const pendingToday = (d: D, me: User) => teamIds(d, me).filter((id) => id !== me.id && expectsReport(d, id, d.today) && !sentIn(reportFor(d, id, d.today)));
/** Share of expected days reported on time. Leave, Sundays and holidays never count against anyone. */
export const consistency = (d: D, user: number, days = 30) => {
  let expected = 0, got = 0;
  // Days before the first report on file are not missing, the data starts there
  const first = d.reports.reduce((a, r) => (r.date < a ? r.date : a), d.today);
  for (let i = days; i > 0; i--) {
    const day = addDays(d.today, -i);
    if (day < first || !expectsReport(d, user, day)) continue;
    expected++;
    const r = reportFor(d, user, day);
    if (r && r.status !== "draft" && !r.late) got++;
  }
  return expected ? Math.round((got / expected) * 100) : 100;
};
export const hoursOf = (d: D, user: number, from: string, to: string) => { const ids = new Set(d.reports.filter((r) => r.user === user && between(r.date, from, to)).map((r) => r.id)); return minutesOf(d.tasks.filter((t) => ids.has(t.report))) / 60; };
export const projectHours = (d: D, project: number) => minutesOf(d.tasks.filter((t) => t.project === project)) / 60;
export const presence = (d: D, user: number, day = d.today) => {
  const l = leaveOn(d, user, day);
  if (l) return l.day === "full" ? "leave" : "half_day";
  const s = d.shoots.find((x) => x.date === day && x.status !== "cancelled" && x.crew.includes(user));
  return s ? (projectOf(d, s.project)?.type === 2 ? "tour" : "shoot") : "present";
};
export const presenceLook = {
  present: { l: "Present", c: "presence-present", color: "var(--success)" },
  shoot: { l: "On shoot", c: "presence-shoot", color: "var(--info)" },
  leave: { l: "On leave", c: "presence-leave", color: "var(--warn)" },
  half_day: { l: "Half day", c: "presence-leave", color: "var(--cat-2)" },
  tour: { l: "On tour", c: "presence-tour", color: "var(--cat-2)" },
};
/** GUARANTEE: an approver only gets requests that are theirs to decide, and never their own. */
export const leaveQueue = (d: D, me: User) => { const ids = teamIds(d, me); return can(me, "leave.approve") ? d.leaves.filter((l) => l.status === "pending" && l.user !== me.id && ids.includes(l.user)) : []; };
export const leaveDays = (l: Pick<Leave, "from" | "to" | "day">) => (l.day === "full" ? daysBetween(l.from, l.to) + 1 : 0.5);
/** What a leave request would collide with: shoots they are on, deadlines they own, team mates already away. */
export const leaveClashes = (d: D, l: Pick<Leave, "user" | "from" | "to">) => ({
  shoots: d.shoots.filter((s) => s.status === "planned" && s.crew.includes(l.user) && between(s.date, l.from, l.to)),
  due: d.deliverables.filter((x) => x.owner === l.user && stillOpen(x) && between(x.due, l.from, l.to)),
  away: d.leaves.filter((o) => o.status === "approved" && o.user !== l.user && userOf(d, o.user).team === userOf(d, l.user).team && o.from <= l.to && o.to >= l.from),
});
/** Why these dates cannot be asked for, or null if they can. */
export const leaveProblem = (d: D, l: Pick<Leave, "user" | "from" | "to" | "reason">): string | null => {
  if (!l.from || !l.to) return "Pick both dates";
  if (l.to < l.from) return "The last day is before the first";
  if (l.from < addDays(d.today, -7)) return "Leave can be recorded up to a week back";
  if (!l.reason.trim()) return "Add a short reason";
  return d.leaves.some((o) => o.user === l.user && (o.status === "pending" || o.status === "approved") && o.from <= l.to && o.to >= l.from) ? "You already have leave on some of these days" : null;
};

/* ── Today's assignments ───────────────────────────────────────────────── */
export interface Assignment {
  key: string;
  project: number;
  deliverable: number | null;
  shoot: number | null;
  title: string;
  icon: string;
  label: string;
  priority: Deliverable["priority"];
  time: string;
  due: string;
  logged: boolean;
}
export const assignments = (d: D, user: number): Assignment[] => {
  const r = reportFor(d, user, d.today);
  const done = r ? tasksOf(d, r.id) : [];
  const shoots = d.shoots.filter((s) => s.date === d.today && s.status !== "cancelled" && s.crew.includes(user)).map((s): Assignment => ({
    key: `s${s.id}`, project: s.project, deliverable: null, shoot: s.id, title: s.title, icon: "◉", label: "Shoot", priority: "high",
    time: `${s.call}–${s.end}`, due: s.date, logged: done.some((t) => t.project === s.project && !t.deliverable),
  }));
  const work = d.deliverables.filter((x) => onDeliv(x, user) && ["not_started", "in_progress", "changes_requested"].includes(x.status) && x.planned <= d.today).map((x): Assignment => ({
    key: `d${x.id}`, project: x.project, deliverable: x.id, shoot: null, title: x.title, icon: dtypeOf(x.type).icon, label: dtypeOf(x.type).name, priority: x.priority,
    time: "", due: x.due, logged: done.some((t) => t.deliverable === x.id),
  }));
  return [...shoots, ...work];
};
/** Share of today's work that has something logged on it; with nothing scheduled, share of an 8 hour day. */
export const dayProgress = (d: D, user: number) => {
  const list = assignments(d, user), done = list.filter((a) => a.logged).length;
  const r = reportFor(d, user, d.today), mins = r ? minutesOf(tasksOf(d, r.id)) : 0;
  return { pct: list.length ? Math.round((done / list.length) * 100) : Math.min(100, Math.round((mins / 480) * 100)), done, total: list.length, mins };
};
export const employeeToday = (d: D, user: number) => {
  const list = assignments(d, user), r = reportFor(d, user, d.today), tasks = r ? tasksOf(d, r.id) : [];
  const own = d.deliverables.filter((x) => x.owner === user);
  const reported = sentIn(r), away = !!leaveOn(d, user, d.today);
  const left = list.filter((a) => !a.logged);
  return {
    user, report: r, tasks, list, left, mins: minutesOf(tasks), reported, expects: expectsReport(d, user, d.today),
    blocked: tasks.filter((t) => t.status === "blocked"),
    inReview: own.filter((x) => x.status === "in_review").length,
    changes: own.filter((x) => x.status === "changes_requested").length,
    approved: own.filter((x) => x.status === "approved" || x.status === "delivered").length,
    status: (away ? "leave" : reported ? "reported" : tasks.length ? "working" : list.length ? "idle" : "offline") as "leave" | "reported" | "working" | "idle" | "offline",
  };
};

/* ── Equipment ─────────────────────────────────────────────────────────── */
/** From this many days late, a holder cannot take anything else. */
export const BLOCK_AFTER = 7;
/** Who has an item now: its latest move, if that was a check-out. */
export const holderOf = (d: D, item: number): Move | null => { const last = d.moves.filter((m) => m.item === item).at(-1); return last?.action === "check_out" ? last : null; };
export const heldBy = (d: D, user: number) => d.gear.flatMap((g) => { const m = holderOf(d, g.id); return m?.user === user ? [{ gear: g, move: m }] : []; });
export const lateBy = (m: Move | null, today: string) => (m?.due ? Math.max(0, daysBetween(m.due, today)) : 0);
export const overdueGear = (d: D) => d.gear.flatMap((gear) => { const move = holderOf(d, gear.id), days = lateBy(move, d.today); return move && days ? [{ gear, move, days }] : []; });
/** Two bookings of one item may never share a day. */
export const bookingClash = (d: D, item: number, from: string, to: string, skip = 0) => d.bookings.find((b) => b.item === item && b.id !== skip && (b.status === "reserved" || b.status === "active") && b.from <= to && b.to >= from);
/** Why this person cannot take this item now, or null if they can. */
export const checkoutProblem = (d: D, gear: Gear, user: number, due: string): string | null => {
  if (gear.status === "maintenance") return `${gear.tag} is under maintenance`;
  if (gear.status === "retired" || gear.status === "lost") return `${gear.tag} is ${gear.status}`;
  if (holderOf(d, gear.id) && !gear.pool) return `${gear.tag} is already checked out`;
  if (!gear.verified) return `${gear.tag} is waiting for verification`;
  const late = Math.max(0, ...heldBy(d, user).map((h) => lateBy(h.move, d.today)));
  if (late >= BLOCK_AFTER) return `${userOf(d, user).name} is ${late} days late with other gear. Return it first`;
  if (due < d.today) return "The return date is in the past";
  const clash = bookingClash(d, gear.id, d.today, due);
  return clash && clash.user !== user ? `Reserved by ${userOf(d, clash.user).name} from ${fmt(clash.from)}` : null;
};
export const worse = (now: Condition, before: Condition) => ["excellent", "good", "fair", "poor"].indexOf(now) > ["excellent", "good", "fair", "poor"].indexOf(before);
export const gearSummary = (d: D) => {
  const live = d.gear.filter((g) => g.verified && g.status !== "retired");
  return { total: live.length, available: live.filter((g) => g.status === "available").length, out: live.filter((g) => g.status === "checked_out").length, booked: live.filter((g) => g.status === "booked").length, maintenance: live.filter((g) => g.status === "maintenance").length, value: live.reduce((n, g) => n + g.cost, 0), overdue: overdueGear(d).length };
};

/* ── KRA and performance ───────────────────────────────────────────────── */
export const performance = (d: D, user: number, from: string, to = d.today) => {
  const done = d.deliverables.filter((x) => x.owner === user && x.status === "delivered" && x.done && between(x.done, from, to));
  const hours = hoursOf(d, user, from, to);
  const onTime = done.length ? Math.round((done.filter((x) => x.done! <= x.due).length / done.length) * 100) : 100;
  const weighted = done.reduce((n, x) => n + x.weight, 0);
  return { done: done.length, weighted, hours, onTime, score: Math.round(weighted * 4 + hours) };
};
/** How full someone's plate is: the last week's hours, open work, projects and the shoots of the next two weeks. Over 100 is too much. */
export const workload = (d: D, user: number) => {
  const hours = hoursOf(d, user, addDays(d.today, -6), d.today), projects = d.projects.filter((p) => activeStatuses.includes(p.status) && onProject(p, user)).length;
  const open = d.deliverables.filter((x) => x.owner === user && stillOpen(x)).length, shoots = d.shoots.filter((s) => s.status !== "cancelled" && s.crew.includes(user) && between(s.date, d.today, addDays(d.today, 14))).length;
  const load = Math.round((hours / 48) * 40 + open * 4 + projects * 3 + shoots * 3);
  return { hours, projects, open, shoots, load, over: load > 100 };
};
/** The figure the app works out by itself for a goal, out of 100. Null when a person has to judge it. */
export const kraAuto = (d: D, k: Kra): number | null => {
  if (!k.auto) return null;
  if (k.auto === "consistency") return consistency(d, k.user, 30);
  if (k.auto === "on_time") return performance(d, k.user, d.cycle.from).onTime;
  if (k.auto === "team") { const ids = membersOf(d, k.user); return ids.length ? Math.round(ids.reduce((n, id) => n + consistency(d, id, 30), 0) / ids.length) : 100; }
  const target = Number(k.target.match(/\d+/)?.[0] ?? 1);
  return Math.min(100, Math.round((performance(d, k.user, d.cycle.from).done / target) * 100));
};
/** How far a goal got, out of 100. Null until it is measured or its manager has scored it. */
export const kraAchieved = (d: D, k: Kra): number | null => (k.auto ? kraAuto(d, k) : k.lead ?? null);
/** GUARANTEE: the score is weight times achievement, and goals nobody has scored yet add nothing. */
export const kraTotals = (d: D, list: Kra[]) => {
  const rows = list.map((k) => ({ weight: k.weight, got: kraAchieved(d, k) }));
  return { weight: rows.reduce((n, r) => n + r.weight, 0), scored: rows.reduce((n, r) => n + (r.got === null ? 0 : r.weight), 0), score: rows.reduce((n, r) => n + (r.weight * (r.got ?? 0)) / 100, 0) };
};

export interface Snapshot { month: string; hours: number; tasks: number; done: number; weighted: number; onTime: number; consistency: number; projects: number; open: boolean }
/** Twelve months of figures, oldest first. Months the daily reports cover are counted; older ones are invented, and always the same for one person. */
export const snapshots = (d: D, user: number): Snapshot[] => {
  const first = d.reports.reduce((m, r) => (r.date < m ? r.date : m), d.today);
  return Array.from({ length: 12 }, (_, i): Snapshot => {
    const from = addMonths(d.today, i - 11), open = i === 11, to = open ? d.today : addDays(addMonths(from, 1), -1);
    if (from >= first || open) {
      const reports = d.reports.filter((r) => r.user === user && between(r.date, from, to) && r.status !== "draft"), ids = new Set(reports.map((r) => r.id)), tasks = d.tasks.filter((t) => ids.has(t.report)), p = performance(d, user, from, to);
      let due = 0, got = 0;
      for (let day = from; day <= to; day = addDays(day, 1)) if (day < d.today && expectsReport(d, user, day)) { due++; if (reports.some((r) => r.date === day && !r.late)) got++; }
      return { month: from, hours: Math.round(minutesOf(tasks) / 60), tasks: tasks.length, done: p.done, weighted: p.weighted, onTime: p.onTime, consistency: due ? Math.round((got / due) * 100) : 100, projects: new Set(tasks.map((t) => t.project)).size, open };
    }
    const swing = (n: number, low: number, high: number) => low + (Math.floor(Math.abs(Math.sin(user * 12.9 + i * 78.2 + n * 37.7) * 43758)) % (high - low + 1));
    const done = swing(1, 2, 7);
    return { month: from, hours: swing(2, 118, 172), tasks: swing(3, 34, 62), done, weighted: done * 3 + swing(4, 0, 5), onTime: swing(5, 74, 100), consistency: swing(6, 80, 100), projects: swing(7, 3, 7), open };
  });
};
/** What someone is usually called on for: the role they hold on most projects. */
export const capacityOf = (d: D, user: number) => {
  const n = new Map<string, number>();
  for (const p of d.projects) for (const c of p.crew) if (c.user === user) n.set(c.as, (n.get(c.as) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
};
/** Word overlap between two project names and notes, 0 to 1. Used to warn about the same event entered twice. */
export const similarity = (a: string, b: string) => {
  const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !["the", "and", "for", "with"].includes(w)));
  const x = words(a), y = words(b);
  const both = [...x].filter((w) => y.has(w)).length;
  const all = x.size + y.size - both;
  return all ? both / all : 0;
};
