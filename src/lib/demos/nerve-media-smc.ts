/** SMC Management: the student media coordinators, the institutes they cover and the work they send back. Everyone is invented. */
import { addDays } from "./dates.ts";
import { units } from "./nerve-media-config.ts";

export const smcStatus = {
  assigned: { l: "Assigned", c: "" }, accepted: { l: "Accepted", c: "sel" }, in_progress: { l: "In progress", c: "warn" }, submitted: { l: "Submitted", c: "ok" },
  reviewed: { l: "Reviewed", c: "ok" }, revision_required: { l: "Revision required", c: "bad" }, cancelled: { l: "Cancelled", c: "mut" },
};
export type SmcStatus = keyof typeof smcStatus;
export const smcLevels = { institute: "Institute", major_institute: "Major institute", university: "University" };
export type SmcLevel = keyof typeof smcLevels;

export interface SmcMember { id: number; name: string; email: string; phone: string; unit: number; title: string; joined: string; area: string; active: boolean; woman: boolean }
export interface SmcWork { drive: string; photos: string; note: string; nPhotos: number; nVideos: number; on: string; attempt: number }
export interface SmcJob {
  id: number; event: string; unit: number; member: number | null; date: string; start: string; end: string; venue: string; coverage: string; wanted: string; notes: string;
  priority: "high" | "normal" | "low"; deadline: string; level: SmcLevel; status: SmcStatus; by: string; work?: SmcWork; feedback?: string; reviewer?: string; escalated?: string;
}
export interface SmcEvent { id: number; what: string; by: string; on: string; about: string }
export interface SmcData { members: SmcMember[]; jobs: SmcJob[]; activity: SmcEvent[]; next: number }

export const institutes = units.filter((u) => u.id > 1).map((u) => ({ id: u.id, name: `Faculty of ${u.name}`, active: u.id !== 7 }));
export const instituteName = (id: number) => institutes.find((i) => i.id === id)?.name ?? "—";
const running: SmcStatus[] = ["assigned", "accepted", "in_progress"];
/** The work was never sent and its deadline has gone */
export const missed = (j: SmcJob, today: string) => running.includes(j.status) && !!j.deadline && j.deadline.slice(0, 10) < today;
export const needsAttention = (s: SmcData, today: string) => s.jobs.filter((j) => j.status === "revision_required" || missed(j, today) || (j.status === "assigned" && j.date <= today));
export const smcCounts = (s: SmcData, today: string) => {
  const n = (st: SmcStatus) => s.jobs.filter((j) => j.status === st).length, active = s.members.filter((m) => m.active);
  return {
    members: s.members.length, active: active.length, covered: new Set(active.map((m) => m.unit)).size, today: s.jobs.filter((j) => j.date === today && j.status !== "cancelled").length,
    unaccepted: n("assigned"), running: n("in_progress"), submitted: n("submitted"), revision: n("revision_required"), missed: s.jobs.filter((j) => missed(j, today)).length,
  };
};
export const memberRecord = (s: SmcData, id: number, today: string) => {
  const mine = s.jobs.filter((j) => j.member === id), n = (...st: SmcStatus[]) => mine.filter((j) => st.includes(j.status)).length;
  return { mine, total: mine.length, accepted: n("accepted", "in_progress", "submitted", "reviewed", "revision_required"), submitted: mine.filter((j) => j.work).length, reviewed: n("reviewed"), revision: n("revision_required"), missed: mine.filter((j) => missed(j, today)).length, late: mine.filter((j) => j.work && j.work.on > j.deadline).length };
};

/* ── What each button does ─────────────────────────────────────────────── */
const note = (s: SmcData, what: string, by: string, on: string, about: string): Pick<SmcData, "activity" | "next"> => ({ activity: [{ id: s.next, what, by, on, about }, ...s.activity], next: s.next + 1 });
const edit = (s: SmcData, id: number, x: Partial<SmcJob>) => s.jobs.map((j) => (j.id === id ? { ...j, ...x } : j));
export const saveMember = (s: SmcData, by: string, on: string, x: Omit<SmcMember, "id" | "woman">, id?: number): SmcData => {
  const log = note(s, id ? "SMC member edited" : "SMC member created", by, on, x.name);
  return { ...s, ...log, members: id ? s.members.map((m) => (m.id === id ? { ...m, ...x } : m)) : [...s.members, { ...x, id: s.next, woman: false }] };
};
export const toggleMember = (s: SmcData, by: string, on: string, id: number): SmcData => {
  const m = s.members.find((x) => x.id === id);
  return m ? { ...s, ...note(s, m.active ? "Member deactivated" : "Member activated", by, on, m.name), members: s.members.map((x) => (x.id === id ? { ...x, active: !x.active } : x)) } : s;
};
export const addJob = (s: SmcData, by: string, on: string, x: Omit<SmcJob, "id" | "status" | "by">): SmcData => ({ ...s, ...note(s, "Assignment created", by, on, x.event), jobs: [{ ...x, id: s.next, status: "assigned", by }, ...s.jobs] });
/** GUARANTEE: a new member starts from Assigned, and work somebody else sent does not come with it. */
export const reassign = (s: SmcData, by: string, on: string, id: number, member: number): SmcData => {
  const j = s.jobs.find((x) => x.id === id);
  if (!j || j.member === member || !s.members.some((m) => m.id === member && m.active)) return s;
  return { ...s, ...note(s, "Assignment reassigned", by, on, j.event), jobs: edit(s, id, { member, status: "assigned", work: undefined, feedback: undefined, reviewer: undefined }) };
};
export const escalate = (s: SmcData, by: string, on: string, id: number, why: string): SmcData => { const j = s.jobs.find((x) => x.id === id); return j ? { ...s, ...note(s, "Escalated to Central Media", by, on, j.event), jobs: edit(s, id, { escalated: why, level: "university" }) } : s; };
export const cancelJob = (s: SmcData, by: string, on: string, id: number): SmcData => { const j = s.jobs.find((x) => x.id === id); return j && j.status !== "reviewed" ? { ...s, ...note(s, "Assignment cancelled", by, on, j.event), jobs: edit(s, id, { status: "cancelled" }) } : s; };
/** GUARANTEE: only sent work can be reviewed, and a revision always says what should change. */
export const reviewJob = (s: SmcData, by: string, on: string, id: number, ok: boolean, feedback: string): SmcData => {
  const j = s.jobs.find((x) => x.id === id);
  if (!j?.work || (!ok && !feedback.trim())) return s;
  return { ...s, ...note(s, ok ? "Submission reviewed" : "Revision requested", by, on, j.event), jobs: edit(s, id, { status: ok ? "reviewed" : "revision_required", feedback: feedback.trim() || undefined, reviewer: by }) };
};

export function seedSmc(today: string): SmcData {
  const at = (n: number) => addDays(today, n), LEAD = "Gauri Deshpande";
  const members = (
    [["Ritika Solanki", 2, "Workshops and labs", 1], ["Mihir Talati", 2, "Student clubs", 0], ["Sneha Kurup", 3, "Camps and outreach", 1], ["Aryan Bakshi", 4, "Seminars and summits", 0], ["Diya Ahluwalia", 5, "Lab visits", 1],
      ["Kunal Barua", 6, "Exhibitions", 0], ["Nandini Rego", 8, "Field tours", 1], ["Parth Gokhale", 4, "Student activities", 0]] as [string, number, string, number][]
  ).map(([name, unit, area, woman], i): SmcMember => ({ id: 201 + i, name, unit, area, woman: !!woman, active: i !== 7, title: "SMC Member", email: `${name.toLowerCase().replace(" ", ".")}@riverside.example`, phone: `+91 00000 1${String(i).padStart(4, "0")}`, joined: at(-300 + i * 31) }));
  const work = (day: number, time: string, n: number, v: number, text: string, attempt = 1): SmcWork => ({ drive: "https://drive.example/smc/set", photos: "", note: text, nPhotos: n, nVideos: v, on: `${at(day)}T${time}`, attempt });
  const rows: [string, number, number | null, number, string, string, string, string, SmcStatus, Partial<SmcJob>?][] = [
    ["Robotics Club Demo Day", 2, 201, 0, "10:00", "13:00", "Innovation Lab", "Photography + short clips", "accepted", { priority: "high" }],
    ["Guest Lecture: Soil and Water", 8, 207, 0, "11:30", "13:00", "Seminar Hall 2", "Photography", "assigned"],
    ["Case Study Contest", 4, 204, 0, "14:00", "17:00", "Block C Auditorium", "Photography + 1 reel", "in_progress"],
    ["Poster Exhibition", 6, 206, -1, "09:30", "16:00", "Studio Block", "Photography", "submitted", { work: work(-1, "18:20", 64, 5, "The last folder has the jury round.") }],
    ["First Aid Workshop", 3, 203, -2, "10:00", "12:30", "Skills Lab", "Photography + short clips", "submitted", { work: work(-2, "15:40", 48, 3, "") }],
    ["Circuit Design Finals", 2, 202, -3, "09:00", "17:00", "Electronics Lab", "Photography + 1 reel", "revision_required", { work: work(-3, "19:05", 31, 1, "Reel is in the second folder."), feedback: "Please add wide shots of the audience and the prize table.", reviewer: LEAD }],
    ["Tablet Press Demonstration", 5, 205, -4, "11:00", "12:00", "Formulation Lab", "Photography", "assigned", { priority: "high" }],
    ["Startup Pitch Evening", 4, 204, -6, "17:00", "20:00", "Amphitheatre", "Photography + 2 reels", "reviewed", { work: work(-6, "22:10", 92, 8, "Both reels are captioned.", 2), reviewer: LEAD, feedback: "Strong set. Thank you." }],
    ["Blood Donation Drive", 3, 203, -9, "09:00", "15:00", "Community Hall", "Photography", "reviewed", { work: work(-8, "11:00", 70, 0, ""), reviewer: LEAD }],
    ["Design Jury Week", 6, 206, -12, "10:00", "17:00", "Studio Block", "Photography", "reviewed", { work: work(-12, "20:30", 110, 6, ""), reviewer: "Meera Kapoor" }],
    ["Alumni Meet, Engineering", 2, 201, 3, "16:00", "20:00", "Central Lawn", "Photography + short clips", "accepted", { level: "major_institute" }],
    ["Herbal Garden Inauguration", 5, 205, 5, "10:30", "12:00", "Herbal Garden", "Photography", "assigned"],
    ["Finance Quiz Final", 4, 204, 8, "11:00", "13:00", "Block C Auditorium", "Photography", "assigned"],
    ["Field Tour Briefing", 8, 207, -5, "15:00", "16:00", "Seminar Hall 1", "Photography", "cancelled"],
  ];
  const jobs = rows.map(([event, unit, member, day, start, end, venue, coverage, status, more], i): SmcJob => ({ id: i + 1, event, unit, member, date: at(day), start, end, venue, coverage, status, wanted: "40 edited photos", notes: "", priority: "normal", deadline: `${at(day + 1)}T18:00`, level: "institute", by: LEAD, ...more }));
  const name = (id: number) => members.find((m) => m.id === id)!.name;
  const activity = (
    [["Submission received", name(206), -1, "18:20", "Poster Exhibition"], ["Revision requested", LEAD, -2, "10:15", "Circuit Design Finals"], ["Submission received", name(203), -2, "15:40", "First Aid Workshop"], ["Assignment accepted", name(201), -2, "09:12", "Robotics Club Demo Day"],
      ["Assignment created", LEAD, -3, "16:45", "Finance Quiz Final"], ["Assignment cancelled", LEAD, -5, "12:00", "Field Tour Briefing"], ["Submission reviewed", LEAD, -5, "11:30", "Startup Pitch Evening"], ["Work resubmitted", name(204), -5, "09:40", "Startup Pitch Evening"], ["Member deactivated", "Meera Kapoor", -11, "14:05", "Parth Gokhale"]] as [string, string, number, string, string][]
  ).sort((a, b) => b[2] - a[2] || b[3].localeCompare(a[3])).map(([what, by, day, time, about], i): SmcEvent => ({ id: 900 - i, what, by, on: `${at(day)}T${time}`, about }));
  return { members, jobs, activity, next: 1000 };
}
