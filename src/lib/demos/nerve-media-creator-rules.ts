/** Creator Network: ranks, points, payouts and what each button does. Every action returns only the parts it changed. */
import type { Award, Competition, Creator, CreatorData, Cycle, Entry, EventStatus, Job, Money, OppStatus, Payout, Rate, Sub } from "./nerve-media-creator.ts";

type C = CreatorData;
type Part = Partial<CreatorData>;
/** Who pressed the button, and when ("2026-01-31T14:30") */
export interface Act { by: string; at: string }

/* ── Looking things up ─────────────────────────────────────────────────── */
export const addHours = (stamp: string, n: number) => new Date(Date.parse(`${stamp}:00Z`) + n * 3_600_000).toISOString().slice(0, 16);
export const hoursBetween = (from: string, to: string) => (Date.parse(`${to}:00Z`) - Date.parse(`${from}:00Z`)) / 3_600_000;
export const dayOfStamp = (stamp: string) => stamp.slice(0, 10);
export const creatorOf = (c: C, id: number) => c.creators.find((x) => x.id === id);
export const creatorName = (c: C, id: number) => creatorOf(c, id)?.name ?? "Someone";
export const teamName = (c: C, id: number | null | undefined) => c.teams.find((x) => x.id === id)?.name ?? null;
export const oppOf = (c: C, id: number) => c.opps.find((x) => x.id === id);
export const jobOpp = (c: C, j: Job) => oppOf(c, j.opp);
export const eventOf = (c: C, id: number) => c.events.find((x) => x.id === id);
export const subsOf = (c: C, job: number) => c.subs.filter((s) => s.job === job).sort((a, b) => b.version - a.version);
export const cycleOf = (c: C, id: number | null) => c.cycles.find((x) => x.id === id);
export const activeCycle = (c: C) => c.cycles.find((x) => x.status === "active");
export const cycleOn = (c: C, day: string) => c.cycles.find((x) => x.status !== "draft" && x.from <= day && x.to >= day);
export const filled = (c: C, opp: number) => c.jobs.filter((j) => j.opp === opp && !["declined", "cancelled"].includes(j.status)).length;
export const interestCount = (c: C, opp: number) => c.interests.filter((i) => i.opp === opp).length;
export const pendingReview = (c: C) => c.subs.filter((s) => s.status === "submitted");
export const overdueJobs = (c: C) => c.jobs.filter((j) => ["assigned", "accepted", "in_progress"].includes(j.status) && (jobOpp(c, j)?.due ?? "9") < c.today);
/** Why creators cannot see this requirement, or null when they can. The event has to be published first. */
export const hiddenBecause = (event: EventStatus, opp: OppStatus): { fix: "event" | "opp"; why: string } | null =>
  event !== "open" && event !== "closed" ? { fix: "event", why: event === "draft" ? "the event is still draft" : `the event is ${event}` } : opp !== "open" ? { fix: "opp", why: `this requirement is ${opp}` } : null;

/** GUARANTEE: equal totals share a place and the next one skips it: 50, 40, 40, 20 rank 1, 2, 2, 4. */
export const rank = <T,>(rows: T[], score: (row: T) => number): (T & { place: number })[] => {
  const sorted = [...rows].sort((a, b) => score(b) - score(a));
  return sorted.map((r) => ({ ...r, place: sorted.findIndex((x) => score(x) === score(r)) + 1 }));
};
export interface Place { creator: number; points: number; approved: number; place: number }
/** A cycle's leaderboard. Someone with no entries is not on it, and someone who left keeps their place. */
export const placesOf = (c: C, cycle: number): Place[] => {
  const totals = new Map<number, number>();
  for (const e of c.entries) if (e.cycle === cycle) totals.set(e.creator, (totals.get(e.creator) ?? 0) + e.points);
  const when = cycleOf(c, cycle);
  const ok = c.subs.filter((s) => s.status === "approved" && s.reviewed && when && dayOfStamp(s.reviewed) >= when.from && dayOfStamp(s.reviewed) <= when.to).map((s) => c.jobs.find((j) => j.id === s.job)?.creator);
  const rows = [...totals].map(([creator, points]) => ({ creator, points, approved: ok.filter((x) => x === creator).length })).sort((a, b) => creatorName(c, a.creator).localeCompare(creatorName(c, b.creator)));
  return rank(rows, (r) => r.points);
};
export const pointsOf = (c: C, creator: number) => c.entries.reduce((n, e) => n + (e.creator === creator ? e.points : 0), 0);

/* ── Points ────────────────────────────────────────────────────────────── */
/** What approving this work is worth. With several rules and none chosen, nothing is assumed. */
export const presetFor = (c: C, sub: Sub): { rule: C["rules"][number] } | { reason: "ambiguous" | "none" } => {
  const job = c.jobs.find((j) => j.id === sub.job), active = c.rules.filter((r) => r.active);
  const rule = active.find((r) => r.id === (job && jobOpp(c, job)?.rule)) ?? (active.length === 1 ? active[0] : undefined);
  return rule ? { rule } : { reason: active.length ? "ambiguous" : "none" };
};
/** GUARANTEE: a badge is given once per creator (and per cycle). A revoked one can be earned again. */
export const earned = (c: C, creator: number, at: string): Award[] => {
  const approved = c.subs.filter((s) => s.status === "approved" && s.reviewed! <= at && c.jobs.find((j) => j.id === s.job)?.creator === creator).length;
  const points = c.entries.reduce((n, e) => n + (e.creator === creator && e.at <= at ? e.points : 0), 0);
  return c.achievements.filter((a) => a.active && a.value !== null && (a.criterion === "approved_content_count" ? approved >= a.value : a.criterion === "point_threshold" && points >= a.value))
    .filter((a) => !c.awards.some((w) => w.ach === a.id && w.creator === creator && !w.revoked)).map((a, i) => ({ id: c.next + i, ach: a.id, creator, cycle: null, comp: null, at, by: null, note: "" }));
};
/** GUARANTEE: only work that is waiting can be approved, and its points land in the active cycle, or wait for one. */
export const approve = (c: C, act: Act, id: number, points: number | null, note = ""): Part => {
  const s = c.subs.find((x) => x.id === id), job = s && c.jobs.find((j) => j.id === s.job), preset = s && presetFor(c, s);
  if (!s || !job || s.status !== "submitted") return {};
  const subs = c.subs.map((x) => (x.id === id ? { ...x, status: "approved" as const, reviewed: act.at, by: act.by } : x));
  const worth = preset && "rule" in preset ? points ?? preset.rule.points : 0, o = jobOpp(c, job);
  const entry: Entry[] = worth ? [{ id: c.next, creator: job.creator, points: worth, reason: `${o?.title}, ${eventOf(c, o?.event ?? 0)?.title}${note ? `. ${note}` : ""}`, rule: preset && "rule" in preset ? preset.rule.id : null, source: "approved_submission", cycle: activeCycle(c)?.id ?? null, at: act.at, by: act.by }] : [];
  const now = { ...c, subs, entries: [...c.entries, ...entry], next: c.next + 1 };
  const badges = earned(now, job.creator, act.at);
  return { subs, entries: now.entries, awards: [...c.awards, ...badges], next: now.next + badges.length };
};
export const sendBack = (c: C, act: Act, id: number, status: "changes_requested" | "rejected", comment: string): Part => ({ subs: c.subs.map((x) => (x.id === id && x.status === "submitted" ? { ...x, status, comment, reviewed: act.at, by: act.by } : x)) });
export const adjust = (c: C, act: Act, creator: number, points: number, reason: string, cycle: number | null): Part => {
  const now = { ...c, entries: [...c.entries, { id: c.next, creator, points, reason, rule: null, source: "manual" as const, cycle: cycle ?? activeCycle(c)?.id ?? null, at: act.at, by: act.by }], next: c.next + 1 };
  const badges = earned(now, creator, act.at);
  return { entries: now.entries, awards: [...c.awards, ...badges], next: now.next + badges.length };
};
/** A reversal is never reversed, and one line is reversed once. */
export const canReverse = (c: C, e: Entry) => e.source !== "reversal" && !c.entries.some((x) => x.reverses === e.id);
export const reverse = (c: C, act: Act, id: number, reason: string): Part => {
  const e = c.entries.find((x) => x.id === id);
  if (!e || !canReverse(c, e)) return {};
  // A closed cycle is never restated, so its correction goes into the one that is running
  const cycle = cycleOf(c, e.cycle)?.status === "active" || e.cycle === null ? e.cycle : activeCycle(c)?.id ?? null;
  return { entries: [...c.entries, { id: c.next, creator: e.creator, points: -e.points, reason, rule: e.rule, source: "reversal", cycle, at: act.at, by: act.by, reverses: id }], next: c.next + 1 };
};
export const cycleTotals = (c: C, id: number) => { const rows = placesOf(c, id); return { creators: rows.length, points: rows.reduce((n, r) => n + r.points, 0) }; };
const livePayouts = (c: C, cycle: number) => c.payouts.filter((p) => p.cycle === cycle && p.status !== "rejected" && p.status !== "voided");
/** What stops this cycle from moving on, or null */
export const cycleProblem = (c: C, id: number, to: Cycle["status"]): string | null => {
  const other = activeCycle(c);
  if (to === "active" && other && other.id !== id) return `${other.label} is already active. Close it first`;
  return to === "active" && livePayouts(c, id).length ? "This cycle has payouts, so it cannot be reopened" : null;
};
export const setCycle = (c: C, id: number, status: Cycle["status"]): Part => (cycleProblem(c, id, status) ? {} : { cycles: c.cycles.map((x) => (x.id === id ? { ...x, status } : x)) });
export const claimWaiting = (c: C, cycle: number): Part => ({ entries: c.entries.map((e) => (e.cycle === null ? { ...e, cycle } : e)) });

/* ── Money ─────────────────────────────────────────────────────────────── */
const rateFor = (c: C, day: string) => c.rates.find((r) => r.active && r.from <= day && (!r.to || r.to >= day));
/** GUARANTEE: one live payout per creator and cycle, priced by the rate on the cycle's last day. Zero or less earns none. */
export const calculate = (c: C, cycle: number, by: string, at: string): Payout[] => {
  const when = cycleOf(c, cycle), rate = when && rateFor(c, when.to);
  if (!when || !rate || when.status !== "closed") return [];
  const has = new Set(livePayouts(c, cycle).map((p) => p.creator));
  const made = placesOf(c, cycle).filter((r) => r.points > 0 && !has.has(r.creator)).map((r): Payout => ({ id: c.next++, creator: r.creator, cycle, points: r.points, rateId: rate.id, rate: rate.rate, gross: Math.round(r.points * rate.rate * 100), status: "calculated", made: at, madeBy: by }));
  return made;
};
export const generate = (c: C, act: Act, cycle: number): Part => { const copy = { ...c }, made = calculate(copy, cycle, act.by, act.at); return { payouts: [...c.payouts, ...made], next: copy.next }; };
export const moneyOf = (c: C, payout: number) => c.money.filter((m) => m.payout === payout);
/** What the statement adds up to. Outstanding is simply the ledger's balance: zero means settled. */
export const statement = (c: C, p: Payout) => {
  const list = moneyOf(c, p.id), changes = list.filter((m) => m.kind === "adjustment" || (m.kind === "reversal" && list.find((x) => x.id === m.reverses)?.kind === "adjustment"));
  const adjustments = changes.reduce((n, m) => n + m.amount, 0);
  return { adjustments, net: p.gross + adjustments, paid: -list.reduce((n, m) => n + (m.kind === "payment" ? m.amount : 0), 0), outstanding: list.reduce((n, m) => n + m.amount, 0) };
};
export const balance = (c: C) => c.money.reduce((n, m) => n + m.amount, 0);
const setPayout = (c: C, id: number, more: Partial<Payout>) => c.payouts.map((p) => (p.id === id ? { ...p, ...more } : p));
const line = (c: C, act: Act, more: Pick<Money, "payout" | "kind" | "amount" | "text"> & Partial<Money>, n = 0): Money => ({ id: c.next + n, at: act.at, by: act.by, ...more });
/** Approving records what is owed. It pays nobody. */
export const approvePayout = (c: C, act: Act, id: number): Part => {
  const p = c.payouts.find((x) => x.id === id);
  return p?.status === "calculated" ? { payouts: setPayout(c, id, { status: "approved", decided: act.at, decidedBy: act.by }), money: [...c.money, line(c, act, { payout: id, kind: "payout", amount: p.gross, text: `${creatorName(c, p.creator)}, ${p.points} points` })], next: c.next + 1 } : {};
};
export const rejectPayout = (c: C, act: Act, id: number, reason: string): Part => (c.payouts.find((x) => x.id === id)?.status === "calculated" ? { payouts: setPayout(c, id, { status: "rejected", decided: act.at, decidedBy: act.by, reason }) } : {});
/** GUARANTEE: a payment settles the whole balance, so a paid payout owes nothing at that moment. */
export const payPayout = (c: C, act: Act, id: number, ref: string): Part => {
  const p = c.payouts.find((x) => x.id === id);
  return p?.status === "approved" ? { payouts: setPayout(c, id, { status: "paid", paid: act.at, paidBy: act.by, ref }), money: [...c.money, line(c, act, { payout: id, kind: "payment", amount: -statement(c, p).outstanding, text: "Payment sent", ref })], next: c.next + 1 } : {};
};
const openLines = (c: C, payout: number) => moneyOf(c, payout).filter((m) => m.kind !== "reversal" && !c.money.some((x) => x.reverses === m.id));
/** GUARANTEE: voiding leaves every line where it is and adds an opposite for each, so the balance is zero. */
export const voidPayout = (c: C, act: Act, id: number, reason: string): Part => {
  if (c.payouts.find((x) => x.id === id)?.status !== "approved") return {};
  const back = openLines(c, id).map((m, i) => line(c, act, { payout: id, kind: "reversal", amount: -m.amount, text: reason, reverses: m.id }, i));
  return { payouts: setPayout(c, id, { status: "voided", reason }), money: [...c.money, ...back], next: c.next + back.length };
};
export const adjustPayout = (c: C, act: Act, id: number, amount: number, reason: string): Part => ({ money: [...c.money, line(c, act, { payout: id, kind: "adjustment", amount, text: reason })], next: c.next + 1 });
export const canUndo = (c: C, m: Money) => m.kind === "adjustment" && !c.money.some((x) => x.reverses === m.id);
export const undoMoney = (c: C, act: Act, id: number, reason: string): Part => { const m = c.money.find((x) => x.id === id); return m && canUndo(c, m) ? { money: [...c.money, line(c, act, { payout: m.payout, kind: "reversal", amount: -m.amount, text: reason, reverses: id })], next: c.next + 1 } : {}; };
/** Two active rates may not cover the same day. */
export const rateClash = (c: C, r: Pick<Rate, "from" | "to">, skip = 0) => c.rates.find((x) => x.active && x.id !== skip && x.from <= (r.to ?? "9") && (x.to ?? "9") >= r.from);

/* ── Events and work ───────────────────────────────────────────────────── */
export interface NeedDraft { title: string; kind: string; need: number; due: string; about?: string }
export const addEvent = (c: C, x: Pick<C["events"][number], "title" | "date" | "venue" | "about">, needs: NeedDraft[]): Part => {
  const id = c.next;
  return { events: [{ ...x, id, unit: "", status: "draft" }, ...c.events], opps: [...c.opps, ...needs.map((n, i) => needOf(c, id, n, id + 1 + i))], next: id + 1 + needs.length };
};
const needOf = (c: C, event: number, n: NeedDraft, id: number): C["opps"][number] => ({ id, event, title: n.title, kind: n.kind, need: n.need, due: n.due || null, about: n.about ?? "", rule: null, status: "draft", made: c.today });
export const addNeed = (c: C, event: number, n: NeedDraft): Part => ({ opps: [...c.opps, needOf(c, event, n, c.next)], next: c.next + 1 });
/** GUARANTEE: an interest is answered once, so it makes at most one assignment. */
export const selectCreator = (c: C, act: Act, interest: number): Part => {
  const i = c.interests.find((x) => x.id === interest);
  return i?.status === "interested" ? { interests: c.interests.map((x) => (x.id === interest ? { ...x, status: "selected" } : x)), jobs: [...c.jobs, { id: c.next, opp: i.opp, creator: i.creator, status: "assigned", made: act.at }], next: c.next + 1 } : {};
};

/* ── People ────────────────────────────────────────────────────────────── */
/** A lead who leaves the team, the role or the network stops leading. */
export const editCreator = (c: C, id: number, x: Partial<Creator>): Part => {
  const creators = c.creators.map((p) => (p.id === id ? { ...p, ...x } : p)), p = creators.find((y) => y.id === id)!;
  return { creators, teams: c.teams.map((t) => (t.lead === id && (p.team !== t.id || p.role === "creator" || p.status !== "active") ? { ...t, lead: null } : t)) };
};
/** Saving a team puts its lead in it and makes an ordinary creator a Team Lead. */
export const saveTeam = (c: C, x: Pick<C["teams"][number], "name" | "lead" | "active">, id?: number): Part => {
  const team = id ?? c.next;
  return {
    teams: id ? c.teams.map((t) => (t.id === id ? { ...t, ...x } : t.lead === x.lead ? { ...t, lead: null } : t)) : [...c.teams.map((t) => (x.lead && t.lead === x.lead ? { ...t, lead: null } : t)), { ...x, id: team }],
    creators: c.creators.map((p) => (p.id === x.lead ? { ...p, team, role: p.role === "creator" ? "team_lead" : p.role } : p)), next: c.next + 1,
  };
};

/* ── Recognition ───────────────────────────────────────────────────────── */
/** GUARANTEE: a tie at the top gives two winners, and running it again adds nobody. */
export const finaliseCycle = (c: C, act: Act, cycle: number): Part => {
  if (cycleOf(c, cycle)?.status !== "closed" || c.crowns.some((w) => w.cycle === cycle)) return {};
  const rows = placesOf(c, cycle), top = rows.filter((r) => r.place === 1);
  const badges = c.achievements.filter((a) => a.active && (a.criterion === "creator_of_cycle" || a.criterion === "cycle_rank")).flatMap((a) => rows.filter((r) => r.place <= (a.value ?? 1)).map((r) => ({ ach: a.id, creator: r.creator })));
  return {
    crowns: [...top.map((r, i) => ({ id: c.next + i, cycle, creator: r.creator, rank: 1, points: r.points, at: act.at, by: act.by })), ...c.crowns],
    awards: [...c.awards, ...badges.map((b, i): Award => ({ ...b, id: c.next + top.length + i, cycle, comp: null, at: act.at, by: null, note: "" }))], next: c.next + top.length + badges.length,
  };
};
export const scoresOf = (c: C, comp: number) => c.entrants.filter((e) => e.comp === comp).map((e) => ({ ...e, score: c.scores.reduce((n, s) => n + (s.comp === comp && s.creator === e.creator ? s.score : 0), 0) }));
export const setComp = (c: C, id: number, more: Partial<Competition>): Part => ({ comps: c.comps.map((x) => (x.id === id ? { ...x, ...more } : x)) });
/** GUARANTEE: results keep the places as they stand now, leave out anyone disqualified, and never touch points. */
export const completeComp = (c: C, act: Act, id: number): Part => {
  if (c.comps.find((x) => x.id === id)?.status !== "active") return {};
  const rows = rank(scoresOf(c, id).filter((e) => e.status === "registered"), (e) => e.score);
  const badges = c.achievements.filter((a) => a.active && a.criterion === "competition_result").flatMap((a) => rows.filter((r) => r.place <= (a.value ?? 1)).map((r) => ({ ach: a.id, creator: r.creator })));
  return {
    ...setComp(c, id, { status: "completed", finished: act.at }), results: [...c.results, ...rows.map((r) => ({ comp: id, creator: r.creator, place: r.place, score: r.score }))],
    awards: [...c.awards, ...badges.map((b, i): Award => ({ ...b, id: c.next + i, cycle: null, comp: id, at: act.at, by: null, note: "" }))], next: c.next + badges.length,
  };
};
