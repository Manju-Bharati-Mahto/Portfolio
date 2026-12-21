/** Nerve Media Ops: what comes in (requests and their portals) and what goes out (dispatch). */
import { addDays, daysBetween } from "./dates.ts";
import { addProject, clockNow, type DelivDraft } from "./nerve-media-actions.ts";
import { templates, type Look, type Priority } from "./nerve-media-config.ts";
import { dtypeOf, latest, projectOf } from "./nerve-media.ts";
import type { Deliverable, MediaCore, User } from "./nerve-media-types.ts";

const look = (l: string, c: string, i: string, ico: string): Look => ({ l, c: `st-${c}`, i, ico });
export const askStatus = {
  new: look("New request", "info", "✦", "sparkles"),
  under_review: look("Under review", "warn", "◔", "eye"),
  needs_clarification: look("Needs clarification", "warn", "?", "help"),
  ready: look("Ready for conversion", "brand", "✓", "check"),
  converted: look("Converted", "success", "⤴", "check"),
  closed: look("Closed", "neutral", "⛁", "archive"),
  rejected: look("Rejected", "danger", "✕", "x"),
};
export type AskStatus = keyof typeof askStatus;

/** One request from a faculty or department, before it is a project. */
export interface Ask {
  id: number;
  code: string;
  event: string;
  institute: string;
  unit: number | null;
  contact: string;
  email: string;
  phone: string;
  venue: string;
  date: string;
  time: string;
  end: string;
  /** One line on what they want covered */
  requirement: string;
  /** Project type, when already known */
  type: number | null;
  priority: Priority;
  about: string;
  /** Deliverable types they hope for */
  wants: number[];
  /** Work types they asked for */
  needs: number[];
  meeting: boolean;
  vendor: boolean;
  budget: number | null;
  notes: string;
  status: AskStatus;
  source: "external" | "manual";
  portal: number | null;
  made: string;
  /** Someone has opened or answered it */
  touched: boolean;
  team: number | null;
  project: number | null;
  converted?: string;
}
export interface Portal { id: number; name: string; about: string; from: string; until: string; domain: string; on: boolean; made: string; by: number }
export interface FollowUp { id: number; ask: number; subject: string; remind: string; notes: string; open: boolean; by: number; made: string }
/** Proof that a deliverable left the building: who got it, when, and who sent it. */
export interface Sent { deliverable: number; state: "sent" | "archived"; to: string; subject: string; notes: string; by: number; on: string; time: string }
export interface IntakeData { asks: Ask[]; portals: Portal[]; follows: FollowUp[]; sent: Sent[] }
type D = MediaCore & { intake: IntakeData };

export const ASK_SLA = 2;
export const DISPATCH_SLA = 1;
export const openStates: AskStatus[] = ["new", "under_review", "needs_clarification", "ready"];
/** Nobody has touched a new request for two days. */
export const askLate = (a: Ask, today: string) => a.status === "new" && !a.touched && daysBetween(a.made, today) >= ASK_SLA;
export const portalState = (p: Portal, today: string): "Active" | "Deactivated" | "Expired" | "Not open yet" =>
  !p.on ? "Deactivated" : p.until && p.until < today ? "Expired" : p.from && p.from > today ? "Not open yet" : "Active";
/** What stops a request from being logged, or null. */
export const askProblem = (a: Pick<Ask, "event" | "date" | "end">): string | null => (!a.event.trim() ? "Event name is required" : a.date && a.end && a.end < a.date ? "The last day is before the first" : null);

export type AskDraft = Omit<Ask, "id" | "code" | "status" | "source" | "portal" | "made" | "touched" | "team" | "project" | "converted">;
export const saveAsk = (d: D, x: AskDraft, id?: number): Partial<D> => {
  if (id) return { intake: { ...d.intake, asks: d.intake.asks.map((a) => (a.id === id ? { ...a, ...x, touched: true } : a)) } };
  const no = Math.max(0, ...d.intake.asks.map((a) => Number(a.code.slice(-3)))) + 1;
  const made: Ask = { ...x, id: d.next, code: `REQ-26-${String(no).padStart(3, "0")}`, status: "new", source: "manual", portal: null, made: d.today, touched: false, team: null, project: null };
  return { intake: { ...d.intake, asks: [...d.intake.asks, made] }, next: d.next + 1 };
};
export const moveAsk = (d: D, id: number, status: AskStatus): Partial<D> => ({ intake: { ...d.intake, asks: d.intake.asks.map((a) => (a.id === id ? { ...a, status, touched: true } : a)) } });
/** GUARANTEE: a question to the requester always leaves a follow-up behind, so it cannot be forgotten. */
export const clarify = (d: D, by: number, id: number, subject: string, remind: string, notes: string): Partial<D> => ({
  intake: { ...moveAsk(d, id, "needs_clarification").intake!, follows: [...d.intake.follows, { id: d.next, ask: id, subject, remind, notes, open: true, by, made: d.today }] }, next: d.next + 1,
});
/** The requester answered: the follow-up closes and the request is ready. */
export const answered = (d: D, id: number): Partial<D> => ({ intake: { ...moveAsk(d, id, "ready").intake!, follows: d.intake.follows.map((f) => (f.ask === id ? { ...f, open: false } : f)) } });

/** GUARANTEE: a request makes at most one project. The team's lead owns it, and the type's template sets its deliverables. */
export const convertAsk = (d: D, by: User, id: number, x: { type: number; team: number | null; start: string; end: string }): Partial<D> => {
  const a = d.intake.asks.find((v) => v.id === id);
  if (!a || a.project || a.status === "converted") return {};
  const lead = d.teams.find((t) => t.id === x.team)?.lead ?? by.id, project = d.next;
  const drafts: DelivDraft[] = (templates[x.type] ?? []).map(([type, title, after]) => ({ type, title, owner: lead, due: addDays(x.end, after), priority: a.priority, planned: x.start }));
  const made = addProject(d, by, { name: a.event, type: x.type, priority: a.priority, unit: a.unit ?? 1, start: x.start, end: x.end, about: a.about || a.requirement, team: x.team, owner: lead, crew: [] }, drafts);
  return { ...made, intake: { ...d.intake, asks: d.intake.asks.map((v) => (v.id === id ? { ...v, status: "converted", touched: true, converted: d.today, project, team: x.team, type: x.type } : v)), follows: d.intake.follows.map((f) => (f.ask === id ? { ...f, open: false } : f)) } };
};

/* ── Dispatch ──────────────────────────────────────────────────────────── */
export const sentOf = (d: D, deliverable: number) => d.intake.sent.find((s) => s.deliverable === deliverable);
export const waitingSince = (x: Deliverable) => latest(x)?.reviewed ?? x.done ?? "";
export const waited = (x: Deliverable, today: string) => (waitingSince(x) ? daysBetween(waitingSince(x), today) : 0);
/** GUARANTEE: only work a reviewer stands behind can go out, once. Raw footage needs no review, only to be delivered. Oldest first. */
export const dispatchQueue = (d: D): Deliverable[] => {
  const gone = new Set(d.intake.sent.map((s) => s.deliverable));
  return d.deliverables.filter((x) => !gone.has(x.id) && projectOf(d, x.project)?.status !== "cancelled"
    && (dtypeOf(x.type).exempt ? x.status === "delivered" : (x.status === "approved" || x.status === "delivered") && latest(x)?.status === "approved"))
    .sort((a, b) => waitingSince(a).localeCompare(waitingSince(b)));
};
export const dispatch = (d: D, by: number, deliverable: number, x: { to: string; subject: string; notes: string }): Partial<D> =>
  x.to.trim() && dispatchQueue(d).some((v) => v.id === deliverable)
    ? { intake: { ...d.intake, sent: [...d.intake.sent, { deliverable, state: "sent", to: x.to.trim(), subject: x.subject, notes: x.notes.trim(), by, on: d.today, time: clockNow() }] } } : {};
export const archiveSent = (d: D, deliverable: number): Partial<D> => ({ intake: { ...d.intake, sent: d.intake.sent.map((s) => (s.deliverable === deliverable ? { ...s, state: "archived" } : s)) } });

/* ── What the demo starts with ─────────────────────────────────────────── */
export const seedIntake = (today: string): IntakeData => {
  const at = (n: number) => addDays(today, n);
  const asks = (
    [
      // event, unit, contact, venue, date, time, end, requirement, type, priority, wants, needs, status, portal, made
      ["Robotics Cup Finals", 2, "Imran Sheikh", "Innovation Lab", 16, "10:00", 17, "Two days of finals with a live scoreboard", 1, "high", [2, 6, 12], [2, 5], "new", 1, 0],
      ["White Coat Ceremony", 3, "Dr. Lata Menon", "Main Auditorium", 11, "09:30", 11, "Stage photos and a short film for families", 1, "urgent", [2, 6], [6, 7], "new", 1, -3],
      ["Startup Pitch Evening", 4, "Faizan Rizvi", "City Convention Hall", 19, "17:00", 19, "Single camera recording and portraits", 4, "normal", [4, 2], [7], "under_review", 2, -2],
      ["Moot Court Final", 7, "Sunita Rawal", "Seminar Hall", 9, "", 9, "Record both rounds in full", null, "normal", [9], [2], "needs_clarification", 1, -4],
      ["Green Chemistry Workshop", 5, "Dr. Omar Siddiqui", "Pharmacy Block", 14, "11:00", 15, "Half-day photos and quote cards", 6, "low", [2, 12], [6], "needs_clarification", null, -6],
      ["Scholars’ Induction", 1, "Reema Dutta", "Open Lawn, Stage A", 24, "08:30", 25, "Full coverage with a highlight reel", 1, "high", [2, 5, 6, 12], [2, 3, 5], "ready", 1, -5],
      ["Textile Showcase", 6, "Kaveri Mathew", "Studio A", 29, "15:00", 30, "Lookbook stills, twenty pieces", 4, "normal", [2, 11], [6], "ready", null, -7],
      ["Leadership Summit Coverage", 4, "Harish Vyas", "City Convention Hall", 6, "09:00", 7, "Photos only, one day", 3, "low", [2], [6], "converted", 1, -12, 9, -9],
      ["Pharmacy Lab Walkthrough", 5, "Dr. Omar Siddiqui", "Pharmacy Block", 2, "10:00", 16, "A guided film of the new lab", 4, "normal", [4], [7, 5], "converted", null, -20, 8, -18],
      ["Geology Field Tour", 8, "Pooja Nambiar", "Base Camp One", 4, "06:30", 11, "One photographer and a drone", 2, "normal", [2, 6], [3, 6], "converted", 2, -25, 3, -21],
      ["Hostel Garden Opening", 1, "Ajay Solanki", "North Hostel", -8, "16:00", -8, "A few photos for the notice board", null, "low", [2], [6], "closed", 1, -16],
      ["Private Birthday Film", 1, "Walk-in", "Off campus", -2, "", -2, "Not a university event", null, "low", [], [7], "rejected", 1, -10],
    ] as [string, number, string, string, number, string, number, string, number | null, Priority, number[], number[], AskStatus, number | null, number, number?, number?][]
  ).map(([event, unit, contact, venue, date, time, end, requirement, type, priority, wants, needs, status, portal, made, project, converted], i): Ask => ({
    id: i + 1, code: `REQ-26-${String(i + 31).padStart(3, "0")}`, event, institute: ["Riverside University", "School of Engineering", "Medical College", "School of Business", "College of Pharmacy", "School of Design", "School of Law", "School of Sciences"][unit - 1],
    unit, contact, email: `${contact.replace(/^Dr\. /, "").toLowerCase().replace(/[^a-z]+/g, ".")}@riverside.example`, phone: "", venue, date: at(date), time, end: at(end), requirement, type, priority,
    about: i === 0 ? "Sixteen teams over two days. The organisers want the final bout on the big screen while it is recorded." : i === 5 ? "First-year scholars and their parents, about six hundred people. The vice-chancellor speaks at nine." : "",
    wants, needs, meeting: i === 1 || i === 5, vendor: i === 0, budget: i === 0 ? 45000 : null, notes: i === 4 ? "They may move it by a week if the visiting lecturer is delayed." : "", status, source: portal ? "external" : "manual", portal,
    made: at(made), touched: status !== "new", team: project ? (project === 8 ? 1 : 2) : null, project: project ?? null, ...(converted === undefined ? {} : { converted: at(converted) }),
  }));
  const gone: [number, string, number, number, string][] = [
    [7, "techfest.office@riverside.example", 15, 0, "sent"], [36, "admissions@riverside.example", 15, -15, "sent"], [10, "archive@riverside.example", 15, -20, "sent"],
    [20, "sports.office@riverside.example", 15, -9, "sent"], [23, "alumni@riverside.example", 1, -8, "sent"], [25, "alumni@riverside.example", 15, -5, "sent"], [35, "dean.office@riverside.example", 15, -3, "sent"], [37, "sports.office@riverside.example", 15, -18, "sent"],
    [28, "student.affairs@riverside.example", 1, -68, "archived"], [29, "student.affairs@riverside.example", 15, -60, "archived"], [30, "student.affairs@riverside.example", 15, -61, "archived"],
    [31, "outreach@riverside.example", 15, -55, "archived"], [32, "outreach@riverside.example", 15, -43, "archived"], [33, "design.faculty@riverside.example", 1, -124, "archived"],
  ];
  return {
    asks,
    portals: [
      { id: 1, name: "University Media Request Portal", about: "For every faculty and department event that needs photo or video cover.", from: "", until: "", domain: "riverside.example", on: true, made: at(-80), by: 15 },
      { id: 2, name: "Winter Events Call", about: "One place for winter term events, open until the term ends.", from: at(-40), until: at(30), domain: "riverside.example", on: true, made: at(-42), by: 15 },
      { id: 3, name: "Orientation Requests", about: "", from: at(-120), until: at(-70), domain: "riverside.example", on: true, made: at(-121), by: 1 },
    ],
    follows: [
      { id: 1, ask: 4, subject: "Confirm the start time and whether both rounds are in one hall", remind: at(-1), notes: "", open: true, by: 15, made: at(-3) },
      { id: 2, ask: 5, subject: "Is the visiting lecturer fixed for the first day?", remind: at(2), notes: "Try the department office if there is no reply.", open: true, by: 15, made: at(-2) },
    ],
    sent: gone.map(([deliverable, to, by, day, state], i) => ({ deliverable, to, by, on: at(day), time: `${String(10 + (i % 7))}:${i % 2 ? "40" : "15"}`, state: state as Sent["state"], subject: "", notes: i === 0 ? "They want the stage set first." : "" })),
  };
};
