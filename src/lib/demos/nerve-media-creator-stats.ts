/** Creator Network figures. Everything is counted from the ledgers and submissions when asked, and nothing is stored. */
import { addDays, daysBetween } from "./dates.ts";
import type { CreatorData } from "./nerve-media-creator.ts";
import { activeCycle, balance, creatorName, creatorOf, dayOfStamp, eventOf, hoursBetween, jobOpp, overdueJobs, pendingReview, placesOf, statement, teamName } from "./nerve-media-creator-rules.ts";

type C = CreatorData;
export interface Span { from: string; to: string; label: string }
export type Range = "today" | "7d" | "30d" | "90d" | "cycle" | "previous_cycle" | "custom";
export const ranges: [Range, string][] = [["today", "Today"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["90d", "Last 90 days"], ["cycle", "Current cycle"], ["previous_cycle", "Previous cycle"], ["custom", "Custom range…"]];
const back = (c: C, n: number, label: string): Span => ({ from: addDays(c.today, 1 - n), to: c.today, label });
export const spanOf = (c: C, range: Range, from = "", to = ""): Span => {
  const now = activeCycle(c), old = [...c.cycles].filter((x) => x.status !== "draft" && x.id !== now?.id).sort((a, b) => b.from.localeCompare(a.from))[0];
  if (range === "cycle" && now) return { from: now.from, to: now.to < c.today ? now.to : c.today, label: now.label };
  if (range === "previous_cycle" && old) return { from: old.from, to: old.to, label: old.label };
  if (range === "custom" && from && to && from <= to) return { from, to, label: "Custom range" };
  return range === "today" ? back(c, 1, "Today") : range === "7d" ? back(c, 7, "Last 7 days") : range === "90d" ? back(c, 90, "Last 90 days") : back(c, 30, "Last 30 days");
};
/** The same number of days straight before */
export const before = (s: Span): Span => { const n = daysBetween(s.from, s.to) + 1; return { from: addDays(s.from, -n), to: addDays(s.from, -1), label: "" }; };
const within = (s: Span, stamp?: string) => !!stamp && dayOfStamp(stamp) >= s.from && dayOfStamp(stamp) <= s.to;
const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : null);
const mean = (list: number[]) => (list.length ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10 : null);
const median = (list: number[]) => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length ? Math.round((s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) * 10) / 10 : null; };
const who = (c: C, job: number) => c.jobs.find((j) => j.id === job)?.creator ?? 0;
type Only = (creator: number) => boolean;
const all: Only = () => true;

export const production = (c: C, s: Span, only: Only = all) => {
  const sent = c.subs.filter((x) => within(s, x.sent) && only(who(c, x.job))), seen = c.subs.filter((x) => within(s, x.reviewed) && only(who(c, x.job))), done = c.jobs.filter((j) => within(s, j.completed) && only(j.creator)), approved = seen.filter((x) => x.status === "approved").length;
  return { active: new Set([...sent.map((x) => who(c, x.job)), ...done.map((j) => j.creator)]).size, completed: done.length, submissions: sent.length, reviewed: seen.length, approved, rate: pct(approved, seen.length), points: c.entries.reduce((n, e) => n + (within(s, e.at) && only(e.creator) ? e.points : 0), 0) };
};
/** GUARANTEE: every stage counts one assignment once, so no stage is larger than the one before it. */
export const funnel = (c: C, s: Span, only: Only = all) => {
  const jobs = c.jobs.filter((j) => within(s, j.made) && only(j.creator)), subs = (j: number) => c.subs.filter((x) => x.job === j);
  const completed = jobs.filter((j) => j.status === "completed"), submitted = completed.filter((j) => subs(j.id).length), approved = submitted.filter((j) => subs(j.id).some((x) => x.status === "approved"));
  return {
    assigned: jobs.length, accepted: jobs.filter((j) => j.accepted || j.status === "completed").length, completed: completed.length, submitted: submitted.length, approved: approved.length,
    completionRate: pct(completed.length, jobs.length), submissionRate: pct(submitted.length, completed.length), approvalRate: pct(approved.length, submitted.length), firstPass: pct(approved.filter((j) => subs(j.id).some((x) => x.version === 1 && x.status === "approved")).length, approved.length),
    changes: submitted.filter((j) => subs(j.id).some((x) => x.status === "changes_requested")).length, rejected: submitted.filter((j) => subs(j.id).some((x) => x.status === "rejected")).length,
  };
};
export const review = (c: C, s: Span, now: string, only: Only = all) => {
  const seen = c.subs.filter((x) => within(s, x.reviewed) && only(who(c, x.job))), hours = seen.map((x) => hoursBetween(x.sent, x.reviewed!)), waiting = pendingReview(c).filter((x) => only(who(c, x.job))), waits = waiting.map((x) => Math.max(0, hoursBetween(x.sent, now)));
  const later = c.subs.filter((x) => within(s, x.sent) && only(who(c, x.job)));
  return {
    reviewed: seen.length, median: median(hours), average: mean(hours), waiting: waiting.length, over24: waits.filter((h) => h > 24).length, oldest: waits.length ? Math.round(Math.max(...waits)) : null,
    toSubmit: mean(later.filter((x) => x.version === 1).flatMap((x) => { const j = c.jobs.find((y) => y.id === x.job); return j?.completed ? [hoursBetween(j.completed, x.sent)] : []; })),
    toResubmit: mean(later.filter((x) => x.version > 1).flatMap((x) => { const old = c.subs.find((y) => y.job === x.job && y.version === x.version - 1); return old?.reviewed ? [hoursBetween(old.reviewed, x.sent)] : []; })),
  };
};
export const money = (c: C, s: Span) => {
  const made = c.payouts.filter((p) => within(s, p.made) && p.status !== "rejected" && p.status !== "voided"), lines = c.money.filter((m) => within(s, m.at)), gross = made.reduce((n, p) => n + p.gross, 0), paid = -lines.reduce((n, m) => n + (m.kind === "payment" ? m.amount : 0), 0), approved = production(c, s).approved;
  return { gross, paid, adjustments: lines.reduce((n, m) => n + (m.kind === "adjustment" ? m.amount : 0), 0), outstanding: balance(c), each: approved ? Math.round(gross / approved) : null, eachPaid: approved ? Math.round(paid / approved) : null };
};
export const recognition = (c: C, s: Span, only: Only = all) => {
  const awards = c.awards.filter((a) => !a.revoked && within(s, a.at) && only(a.creator));
  return { achievements: awards.length, creators: new Set(awards.map((a) => a.creator)).size, crowns: c.crowns.filter((w) => within(s, w.at) && only(w.creator)).length, results: c.results.filter((r) => only(r.creator) && within(s, c.comps.find((k) => k.id === r.comp)?.finished)).length, most: c.achievements.map((a) => ({ a, times: awards.filter((w) => w.ach === a.id).length })).filter((x) => x.times).sort((a, b) => b.times - a.times).slice(0, 3) };
};
export interface Signal { level: "critical" | "attention" | "info"; kind: string; text: string }
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** Conditions that need somebody, never judgements about a person. */
export const signals = (c: C, now: string): Signal[] => {
  const r = review(c, spanOf(c, "30d"), now), late = overdueJobs(c).length, unsent = c.jobs.filter((j) => j.status === "completed" && j.completed && hoursBetween(j.completed, now) > 72 && !c.subs.some((s) => s.job === j.id)).length;
  const owed = c.payouts.filter((p) => p.status === "approved").length, waiting = c.entries.filter((e) => e.cycle === null).length, checks = c.payouts.filter((p) => p.status === "calculated").length, list: Signal[] = [];
  if (r.over24) list.push({ level: (r.oldest ?? 0) > 72 ? "critical" : "attention", kind: "review backlog", text: `${many(r.waiting, "submission")} waiting for a verdict, ${r.over24} for more than 24 hours` });
  if (late) list.push({ level: "attention", kind: "overdue assignments", text: `${many(late, "assignment")} past the deadline and not completed` });
  if (unsent) list.push({ level: "attention", kind: "completed not submitted", text: `${many(unsent, "completed assignment")} with nothing sent after 3 days` });
  if (checks) list.push({ level: "info", kind: "payout review", text: `${many(checks, "payout")} calculated and waiting to be approved` });
  if (owed) list.push({ level: "info", kind: "outstanding balance", text: `${many(owed, "approved payout")} not paid yet` });
  if (waiting) list.push({ level: "info", kind: "points without a cycle", text: `${many(waiting, "point entry").replace("entrys", "entries")} waiting for a cycle` });
  return list;
};
/** Records that disagree with themselves */
export const quality = (c: C) => {
  const free = c.subs.filter((s) => s.status === "approved" && !c.rules.some((r) => r.id === jobOpp(c, c.jobs.find((j) => j.id === s.job)!)?.rule)), shut = c.opps.filter((o) => o.status === "open" && ["completed", "cancelled", "archived"].includes(eventOf(c, o.event)?.status ?? ""));
  return [{ text: "Approved content whose requirement earns nothing", ids: free.map((x) => x.id) }, { text: "Requirements still open on a finished event", ids: shut.map((x) => x.id) }].filter((x) => x.ids.length);
};
const weeks = (s: Span) => Math.max(1, Math.ceil((daysBetween(s.from, s.to) + 1) / 7));
export const creatorRows = (c: C, s: Span) => c.creators.map((p) => {
  const only: Only = (id) => id === p.id, f = funnel(c, s, only), x = production(c, s, only);
  const active = new Set([...c.jobs.filter((j) => j.creator === p.id && within(s, j.completed)).map((j) => dayOfStamp(j.completed!)), ...c.subs.filter((y) => who(c, y.job) === p.id && within(s, y.sent)).map((y) => dayOfStamp(y.sent))].map((day) => Math.floor(daysBetween(s.from, day) / 7))).size;
  return { p, team: teamName(c, p.team), assigned: f.assigned, completed: x.completed, submissions: x.submissions, approved: x.approved, rate: x.rate, weeks: active, of: weeks(s), points: x.points };
}).sort((a, b) => b.approved - a.approved || b.points - a.points || a.p.name.localeCompare(b.p.name));
export const teamRows = (c: C, s: Span) => c.teams.filter((t) => t.active).map((t) => {
  const only: Only = (id) => creatorOf(c, id)?.team === t.id, x = production(c, s, only);
  return { t, members: c.creators.filter((p) => p.team === t.id && p.status !== "archived").length, assigned: funnel(c, s, only).assigned, ...x };
});
export const needRows = (c: C, s: Span) => c.opps.filter((o) => { const day = eventOf(c, o.event)?.date; return day && day >= s.from && day <= addDays(s.to, 14); }).map((o) => {
  const jobs = c.jobs.filter((j) => j.opp === o.id && j.status !== "cancelled"), done = jobs.filter((j) => j.status === "completed"), interested = c.interests.filter((i) => i.opp === o.id).length;
  return { o, event: eventOf(c, o.event)!, interested, assigned: jobs.length, completed: done.length, approved: done.filter((j) => c.subs.some((x) => x.job === j.id && x.status === "approved")).length, chosen: pct(jobs.length, interested), finished: pct(done.length, jobs.length), creators: jobs.map((j) => j.creator) };
});

/* ── The assistant ─────────────────────────────────────────────────────── */
export interface Answer { question: string; answer: string; facts: string[]; advice: string[]; sources: string[] }
/** Answers from the network's own figures. It never awards, approves or pays anything. */
export const ask = (c: C, question: string, now: string): Answer => {
  const q = question.toLowerCase(), month = spanOf(c, "30d"), p = production(c, month), r = review(c, month, now), s = signals(c, now), say = (answer: string, facts: string[], sources: string[], advice: string[] = []): Answer => ({ question, answer, facts, advice, sources });
  if (/backlog|review|verdict/.test(q)) { const list = pendingReview(c); return say(list.length ? `${many(list.length, "submission")} ${list.length === 1 ? "is" : "are"} waiting for a verdict. The longest has waited ${Math.round((r.oldest ?? 0) / 24)} days.` : "Nothing is waiting for review.", list.slice(0, 5).map((x) => `${creatorName(c, who(c, x.job))}: ${jobOpp(c, c.jobs.find((j) => j.id === x.job)!)?.title}, sent ${dayOfStamp(x.sent)}`), ["review queue", "submissions"], list.length ? ["Start with the oldest one, since its creator cannot continue until it is reviewed."] : []); }
  if (/team/.test(q)) { const rows = teamRows(c, month).sort((a, b) => b.completed - a.completed); return say(rows.length ? `${rows[0].t.name} completed the most in the last 30 days, with ${many(rows[0].completed, "assignment")}.` : "No team has any activity yet.", rows.map((x) => `${x.t.name}: ${x.completed} completed, ${x.approved} approved, ${x.points} points`), ["team analytics"]); }
  if (/opportunit|convert|requirement/.test(q)) { const rows = needRows(c, month).filter((x) => x.assigned).sort((a, b) => b.approved / b.assigned - a.approved / a.assigned); return say(rows.length ? `${rows[0].o.title} at ${rows[0].event.title} converts best: ${rows[0].approved} of ${rows[0].assigned} assignments ended in approved content.` : "No requirement has assignments in the last 30 days.", rows.slice(0, 5).map((x) => `${x.o.title}, ${x.event.title}: ${x.approved} of ${x.assigned} approved`), ["content analytics"]); }
  if (/signal|attention|wrong|risk/.test(q)) return say(s.length ? `${many(s.length, "condition")} ${s.length === 1 ? "is" : "are"} above the threshold.` : "Nothing needs attention right now.", s.map((x) => x.text), ["operational signals"], s.length ? ["Clear the review backlog first. It holds up points and payouts after it."] : []);
  if (/point|leader|rank|cycle/.test(q)) { const k = activeCycle(c), rows = k ? placesOf(c, k.id) : []; return say(rows.length ? `${creatorName(c, rows[0].creator)} leads ${k!.label} with ${rows[0].points} points.` : "No cycle is running with points in it.", rows.slice(0, 5).map((x) => `${x.place}. ${creatorName(c, x.creator)}: ${x.points} points`), ["leaderboard"]); }
  if (/payout|paid|money|owe|outstanding/.test(q)) { const open = c.payouts.filter((x) => x.status === "approved"); return say(`₹${(balance(c) / 100).toLocaleString("en-IN")} is outstanding across ${many(open.length, "approved payout")}.`, open.map((x) => `${creatorName(c, x.creator)}: ₹${(statement(c, x).outstanding / 100).toLocaleString("en-IN")}`), ["financial ledger"]); }
  if (/summar|today|overview|network|status/.test(q)) return say(`In the last 30 days ${many(p.active, "creator")} produced work, ${p.approved} pieces were approved and ${p.points} points were earned. ${r.waiting} submissions are waiting for review.`, [`Approval rate: ${p.rate ?? 0}%`, `Overdue assignments: ${overdueJobs(c).length}`, `Open events: ${c.events.filter((e) => e.status === "open").length}`], ["network summary", "review queue"], s.length ? [s[0].text] : []);
  return say("This demo answers questions about the network summary, the review backlog, teams, opportunities, signals, the leaderboard and payouts. Try one of those.", [], []);
};
