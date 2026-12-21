/** Nerve Media Ops: what AI Assist reads out of the data. Only counts and lookups, so every line can be checked. */
import { addDays } from "./dates.ts";
import { bookingClash, employeeToday, equipCategory, fmt, heldBy, hm, lateBy, leaveQueue, minutesOf, onDeliv, overdue, overdueGear, pendingToday, performance, plural, projectOf, reviewQueue, similarity, stillOpen, tasksOf, teamIds, userOf, visibleProjects, waitingReviews } from "./nerve-media.ts";
import type { MediaCore, User } from "./nerve-media-types.ts";

type D = MediaCore;
export interface Answer { answer: string; facts: string[]; next: string[]; warnings: string[]; sources: string[] }

/** Only reads what `me` may already open: crew hear about their own work, an Admin about everyone's. */
export const askNerve = (d: D, me: User, question: string): Answer => {
  const q = question.toLowerCase(), crew = me.role === "employee", has = (re: RegExp) => re.test(q);
  const late = overdue(d).filter((x) => !crew || onDeliv(x, me.id)), title = (x: D["deliverables"][number]) => `${projectOf(d, x.project)?.name}: ${x.title}, due ${fmt(x.due)}${crew ? "" : ` (${userOf(d, x.owner).name})`}`;
  const out: Answer = { answer: "", facts: [], next: [], warnings: [], sources: [] };
  if (has(/overdue|late|behind|delay/)) {
    out.answer = late.length ? `${plural(late.length, "deliverable")} ${late.length === 1 ? "is" : "are"} past the due date.` : "Nothing is overdue right now.";
    out.facts = late.slice(0, 6).map(title); out.sources = ["Overdue deliverables"];
    if (late.length) out.next = [crew ? "Submit the oldest one first, or tell your lead what is blocking it." : "Open the pipeline and agree a new date, or hand the oldest one to someone who is free."];
  } else if (has(/leave|away|holiday/)) {
    const list = crew ? d.leaves.filter((l) => l.user === me.id && l.to >= d.today && l.status !== "cancelled") : leaveQueue(d, me), hol = d.holidays.find((h) => h.date >= d.today);
    out.answer = crew ? `You have ${plural(list.length, "leave request")} from today on.` : `${plural(list.length, "leave request")} ${list.length === 1 ? "waits" : "wait"} for your decision.`;
    out.facts = [...list.map((l) => `${crew ? l.status[0].toUpperCase() + l.status.slice(1) : userOf(d, l.user).name}: ${fmt(l.from)} to ${fmt(l.to)}`), ...(hol ? [`Next holiday: ${hol.name}, ${fmt(hol.date)}`] : [])]; out.sources = ["Leave"];
  } else if (has(/equipment|gear|camera|lens|kit|drone/)) {
    const held = heldBy(d, me.id), due = overdueGear(d);
    out.answer = crew ? `You hold ${plural(held.length, "item")}.` : `${plural(d.gear.filter((g) => g.status === "available").length, "item")} available, ${plural(due.length, "item")} overdue.`;
    out.facts = crew ? held.map((h) => `${h.gear.make} ${h.gear.model}, due ${fmt(h.move.due)}${lateBy(h.move, d.today) ? ` (${lateBy(h.move, d.today)} days late)` : ""}`) : due.map((x) => `${x.gear.make} ${x.gear.model}: ${x.days} days late with ${userOf(d, x.move.user).name}`); out.sources = ["Equipment"];
    if (!crew && due.length) out.next = ["Remind the holders from the Equipment page."];
  } else if (has(/report|hours|logged|week/)) {
    const ids = crew ? [me.id] : teamIds(d, me), from = addDays(d.today, -7), reports = d.reports.filter((r) => ids.includes(r.user) && r.date >= from && r.status !== "draft");
    out.answer = `${plural(reports.length, "report")} in the last 7 days, ${hm(reports.reduce((n, r) => n + minutesOf(tasksOf(d, r.id)), 0))} logged.`;
    out.facts = crew ? [] : [`${plural(reviewQueue(d, me).length, "report")} in the review queue`, `${plural(pendingToday(d, me).length, "person", "people")} yet to report today`]; out.sources = ["Daily reports"];
  } else if (has(/review|approve|waiting/)) {
    const list = waitingReviews(d, me);
    out.answer = `${plural(list.length, "version")} ${list.length === 1 ? "waits" : "wait"} for review.`; out.facts = list.slice(0, 6).map(title); out.sources = ["Production Pipeline"];
  } else if (has(/project/)) {
    const list = visibleProjects(d, me).filter((p) => ["planning", "in_production", "in_review"].includes(p.status));
    out.answer = `${plural(list.length, "project")} in progress.`; out.facts = list.slice(0, 6).map((p) => `${p.name}, until ${fmt(p.end)}`); out.sources = ["Projects"];
  } else if (has(/today|my day|do i have|next|schedule|hello|hi\b|morning/)) {
    const t = employeeToday(d, me.id);
    out.answer = t.list.length ? `You have ${plural(t.list.length, "thing")} on today and ${hm(t.mins)} logged.` : `Nothing is scheduled for you today. ${hm(t.mins)} logged so far.`;
    out.facts = t.list.map((a) => `${a.time ? `${a.time} ` : ""}${projectOf(d, a.project)?.name}: ${a.title}${a.logged ? " (logged)" : ""}`); out.sources = ["Your profile", "My Day"];
    if (t.left.length) out.next = [`Start with ${t.left[0].title}.`, ...(t.reported ? [] : ["Log each task as you finish it, then submit your report."])];
    if (late.length) out.warnings = [`${plural(late.length, "deliverable")} ${late.length === 1 ? "is" : "are"} overdue.`];
  } else {
    out.answer = "I can answer about today, overdue work, reviews, projects, daily reports, leave and equipment. Try “What is overdue?”";
  }
  return out;
};

export const digest = (d: D, me: User) => {
  const ids = teamIds(d, me), from = addDays(d.today, -7), week = d.reports.filter((r) => ids.includes(r.user) && r.date >= from && r.status !== "draft"), shown = d.deliverables.filter((x) => me.role !== "employee" || onDeliv(x, me.id));
  return {
    reports: week.length, attention: week.filter((r) => r.status === "flagged" || r.status === "returned").length,
    over: week.filter((r) => minutesOf(tasksOf(d, r.id)) > 12 * 60).map((r) => `${userOf(d, r.user).name} logged ${hm(minutesOf(tasksOf(d, r.id)))} on ${fmt(r.date)}`),
    stalls: shown.filter((x) => stillOpen(x) && x.due < addDays(d.today, -2)).slice(0, 4).map((x) => `${projectOf(d, x.project)?.name}: ${x.title} has not moved and is past ${fmt(x.due)}`),
    blocked: week.flatMap((r) => tasksOf(d, r.id).filter((t) => t.status === "blocked").map((t) => `${userOf(d, r.user).name}: ${t.blocker || t.text}`)).slice(0, 4),
    good: ids.map((id) => ({ id, n: performance(d, id, from).done })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => `${userOf(d, x.id).name} delivered ${x.n}`),
  };
};
export const THRESHOLD = 0.45;
export const duplicates = (d: D, me: User) => {
  const list = visibleProjects(d, me).filter((p) => !["archived", "cancelled"].includes(p.status));
  return list.flatMap((a, i) => list.slice(i + 1).flatMap((b) => { const score = similarity(a.name, b.name); return score >= THRESHOLD ? [{ a: a.name, b: b.name, score: score.toFixed(2), why: ["similar name", ...(a.type === b.type ? ["same type"] : []), ...(a.unit === b.unit ? ["same unit"] : [])] }] : []; }));
};
/** Kinds of gear with more bookings in the next two weeks than items to give out. */
export const shortfalls = (d: D) => [...new Set(d.gear.map((g) => g.category))].flatMap((c) => {
  const items = d.gear.filter((g) => g.category === c && g.verified && !["retired", "lost", "maintenance"].includes(g.status)), ids = d.gear.filter((g) => g.category === c).map((g) => g.id), to = addDays(d.today, 14);
  const n = d.bookings.filter((b) => ids.includes(b.item) && b.status === "reserved" && b.from <= to).length, busy = ids.filter((id) => bookingClash(d, id, d.today, to)).length;
  return n > items.length || (busy && busy === items.length) ? [{ name: equipCategory(c).name, bookings: n, items: items.length, short: Math.max(1, n - items.length) }] : [];
});
