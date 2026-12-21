import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { addDays } from "../src/lib/demos/dates.ts";
import * as m from "../src/lib/demos/nerve-media.ts";
import * as act from "../src/lib/demos/nerve-media-actions.ts";
import { dropRow, opensModule, seedAdmin } from "../src/lib/demos/nerve-media-admin.ts";
import { askNerve } from "../src/lib/demos/nerve-media-ai.ts";
import { cleared, reviewCast, seedCasting } from "../src/lib/demos/nerve-media-casting.ts";
import { conditions, delivMoves, delivStatus, nav, type DelivStatus } from "../src/lib/demos/nerve-media-config.ts";
import { seedCreator, type CreatorData } from "../src/lib/demos/nerve-media-creator.ts";
import * as cn from "../src/lib/demos/nerve-media-creator-rules.ts";
import * as stats from "../src/lib/demos/nerve-media-creator-stats.ts";
import { inspect, policyClash, resolveRepair, seedGear, verify } from "../src/lib/demos/nerve-media-gear.ts";
import { answered, clarify, convertAsk, dispatch, dispatchQueue, seedIntake } from "../src/lib/demos/nerve-media-intake.ts";
import { seedCore } from "../src/lib/demos/nerve-media-seed.ts";
import { reassign, reviewJob, seedSmc } from "../src/lib/demos/nerve-media-smc.ts";
import type { Deliverable, MediaCore } from "../src/lib/demos/nerve-media-types.ts";

const TODAY = "2026-03-10";
const ADMIN = 1, LEAD = 2, KABIR = 4;
const seed = () => { const core = seedCore(TODAY); return { ...core, intake: seedIntake(TODAY), gearing: seedGear(TODAY) }; };
const user = (d: MediaCore, id: number) => m.userOf(d, id);
const day = fc.integer({ min: 0, max: 1200 }).map((n) => addDays("2025-01-01", n));
const entry = (key: string) => nav.flatMap((g) => g.items).find((i) => i.key === key)!;

/* ── Who sees what ─────────────────────────────────────────────────────── */
test("menu: an admin opens everything, crew never get an admin or manager page", () => {
  const d = seed(), { defaults } = seedAdmin(TODAY);
  for (const g of nav) for (const i of g.items) assert.ok(opensModule(user(d, ADMIN), defaults, i), i.key);
  const crew = nav.flatMap((g) => g.items).filter((i) => opensModule(user(d, KABIR), defaults, i)).map((i) => i.key);
  for (const key of ["home", "my-day", "leave", "kra"]) assert.ok(crew.includes(key), key);
  assert.ok(!nav.find((g) => g.group === "Admin")!.items.some((i) => crew.includes(i.key)));
  assert.ok(!crew.includes("creator"));
});
test("menu: a module an admin ticks for one person opens for them only", () => {
  const d = seed(), { defaults } = seedAdmin(TODAY), k = user(d, KABIR);
  assert.ok(opensModule({ ...k, modules: ["creator"] }, defaults, entry("creator")));
  assert.ok(!opensModule({ ...k, modules: ["creator"] }, defaults, entry("leave")));
});
test("projects: crew only get the ones they are on", () => {
  const d = seed();
  for (const u of d.users.filter((x) => x.role === "employee")) for (const p of m.visibleProjects(d, u)) assert.ok(m.onProject(p, u.id));
  assert.equal(m.visibleProjects(d, user(d, ADMIN)).length, d.projects.length);
});
test("AI Assist: crew hear only about their own overdue work", () => {
  const d = seed(), mine = m.overdue(d).filter((x) => m.onDeliv(x, KABIR)).length;
  assert.equal(askNerve(d, user(d, KABIR), "What is overdue?").facts.length, Math.min(6, mine));
  assert.equal(askNerve(d, user(d, ADMIN), "What is overdue?").facts.length, Math.min(6, m.overdue(d).length));
});

/* ── Deliverables ──────────────────────────────────────────────────────── */
const statuses = Object.keys(delivStatus) as DelivStatus[];
test("progress: always 0 to 100, and 100 only when everything counted is delivered", async () => {
  const one = seed().deliverables[0];
  const list = fc.array(fc.record({ status: fc.constantFrom(...statuses), weight: fc.integer({ min: 1, max: 10 }) }), { maxLength: 12 });
  await fc.assert(fc.property(list, (rows) => {
    const all: Deliverable[] = rows.map((r) => ({ ...one, ...r })), n = m.progressOf(all), live = all.filter((x) => x.status !== "not_required" && x.status !== "cancelled");
    assert.ok(n >= 0 && n <= 100);
    if (live.length && live.every((x) => x.status === "delivered")) assert.equal(n, 100);
    if (!live.length) assert.equal(n, 0);
  }));
});
test("review: nobody decides on work they are on, and only a pending version can be decided", () => {
  const d = seed();
  for (const x of d.deliverables) for (const u of d.users) {
    const after = act.reviewVersion(d, u, x.id, true);
    if (!after.deliverables) continue;
    assert.ok(!m.onDeliv(x, u.id) && m.latest(x)!.by !== u.id && u.role !== "employee");
    assert.equal(m.latest(x)!.status, "pending");
    assert.ok(after.notices!.some((n) => n.user === x.owner && !n.read));
    const done = { ...d, ...after };
    assert.deepEqual(act.reviewVersion(done, u, x.id, false), {}, "a second verdict does nothing");
  }
});
test("review: sent, sent back, sent again, approved", () => {
  let d = seed();
  const x = d.deliverables.find((v) => v.status === "in_progress" && v.owner !== ADMIN)!, start = x.versions.length;
  d = { ...d, ...act.submitVersion(d, user(d, x.owner), x.id, "https://drive.riverside.example/v", "") };
  d = { ...d, ...act.reviewVersion(d, user(d, ADMIN), x.id, false, "Trim the opening") };
  assert.equal(d.deliverables.find((v) => v.id === x.id)!.status, "changes_requested");
  d = { ...d, ...act.submitVersion(d, user(d, x.owner), x.id, "https://drive.riverside.example/v2", "") };
  d = { ...d, ...act.reviewVersion(d, user(d, ADMIN), x.id, true) };
  const now = d.deliverables.find((v) => v.id === x.id)!;
  assert.equal(now.versions.length, start + 2);
  assert.equal(now.status, "approved");
  assert.ok(delivMoves.approved.includes("delivered"));
});
test("project: a lead cannot close one with open work", () => {
  const d = seed();
  for (const p of d.projects) if (m.closeBlockers(d, p.id).length) assert.ok(!m.projectMoves(d, p, user(d, LEAD)).includes("completed"));
});

/* ── Daily reports, leave, figures ─────────────────────────────────────── */
const task = (minutes: number, status: "done" | "blocked" = "done") => ({ project: 1, deliverable: null, category: 1, text: "Edit", start: "10:00", minutes, status });
test("reports: one per person per day, however many tasks are logged", async () => {
  await fc.assert(fc.property(fc.array(fc.integer({ min: 15, max: 300 }), { minLength: 1, maxLength: 8 }), day, (list, on) => {
    let d = seed();
    for (const minutes of list) d = { ...d, ...act.saveTask(d, KABIR, task(minutes), on) };
    assert.equal(d.reports.filter((r) => r.user === KABIR && r.date === on).length, 1);
    assert.equal(new Set(d.tasks.map((t) => t.id)).size, d.tasks.length);
  }), { numRuns: 25 });
});
test("reports: too long, too short or blocked is flagged, the rest is not", () => {
  const rows = (list: ReturnType<typeof task>[]) => list.map((t, i) => ({ ...t, id: i, report: 1 }));
  assert.match(m.flagReason(rows([task(400), task(400)]))!, /12h/);
  assert.match(m.flagReason(rows([task(60)]))!, /Only/);
  assert.match(m.flagReason(rows([task(400, "blocked")]))!, /blocked/i);
  assert.equal(m.flagReason(rows([task(400)])), null);
});
test("reports: crew submit, the admin is told, returns it, and crew are told", () => {
  let d = seed();
  d = { ...d, ...act.saveTask(d, KABIR, task(400), addDays(TODAY, -40)) };
  const day0 = addDays(TODAY, -40);
  d = { ...d, notices: [], ...act.submitReport(d, KABIR, "", day0) };
  const r = m.reportFor(d, KABIR, day0)!;
  assert.ok(r.late && m.sentIn(r));
  assert.ok(d.notices.some((n) => n.user === ADMIN));
  d = { ...d, ...act.reviewReport(d, user(d, ADMIN), r.id, "returned", "Add the venue") };
  assert.equal(d.notices[0].user, KABIR);
  assert.ok(!m.sentIn(m.reportFor(d, KABIR, day0)));
});
test("leave: crew ask, the admin decides, the decision reaches crew, nobody decides their own", () => {
  let d = seed();
  const from = addDays(TODAY, 30), id = d.next;
  d = { ...d, ...act.askLeave(d, user(d, KABIR), { type: 1, from, to: from, day: "full", reason: "Family function", cover: 5, project: null }) };
  assert.ok(m.leaveQueue(d, user(d, ADMIN)).some((l) => l.id === id));
  assert.equal(m.leaveQueue(d, user(d, KABIR)).length, 0);
  assert.deepEqual(act.decideLeave(d, user(d, KABIR), id, true), {});
  d = { ...d, ...act.decideLeave(d, user(d, ADMIN), id, true) };
  assert.equal(m.leaveOn(d, KABIR, from)?.id, id);
  assert.deepEqual(new Set(d.notices.slice(0, 2).map((n) => n.user)), new Set([KABIR, 5]));
  assert.ok(!m.expectsReport(d, KABIR, from), "no report is due on approved leave");
});
test("figures: consistency and KRA stay within bounds, goals with no score add nothing", () => {
  const d = seed();
  for (const u of d.users) {
    const c = m.consistency(d, u.id);
    assert.ok(c >= 0 && c <= 100);
    const list = d.kras.filter((k) => k.user === u.id), t = m.kraTotals(d, list);
    if (list.length) assert.equal(t.weight, 100, u.name);
    assert.ok(t.score <= t.scored + 1e-9);
    assert.deepEqual(m.snapshots(d, u.id), m.snapshots(d, u.id));
  }
});

/* ── Equipment ─────────────────────────────────────────────────────────── */
test("equipment: the seed agrees with itself, every item out is held by someone", () => {
  const d = seed();
  for (const g of d.gear) if (!g.pool) assert.equal(g.status === "checked_out", !!m.holderOf(d, g.id), g.tag);
});
test("equipment: late holders, repairs and unverified records block a checkout", () => {
  const d = seed(), free = d.gear.find((g) => g.status === "available" && g.verified && !m.bookingClash(d, g.id, TODAY, addDays(TODAY, 2)))!, due = addDays(TODAY, 2);
  assert.equal(m.checkoutProblem(d, free, KABIR, due), null);
  assert.ok(m.checkoutProblem(d, free, KABIR, addDays(TODAY, -1)));
  assert.ok(m.checkoutProblem(d, { ...free, status: "maintenance" }, KABIR, due));
  assert.ok(m.checkoutProblem({ ...d, ...verify(d, 1, free.id, "pending") }, { ...free, verified: false }, KABIR, due));
  const out = act.checkOut(d, [free.id], KABIR, TODAY, "desk", 8), week = { ...d, ...out.part, today: addDays(TODAY, m.BLOCK_AFTER) };
  const other = week.gear.find((g) => g.status === "available" && g.verified && g.id !== free.id)!;
  assert.match(m.checkoutProblem(week, other, KABIR, addDays(week.today, 1))!, /days late/);
  assert.equal(act.checkOut(week, [other.id], KABIR, addDays(week.today, 1), "desk", 8).refused.length, 1);
});
test("equipment: only a worse return opens a damage report", () => {
  const d = seed(), g = d.gear.find((x) => x.status === "available" && x.verified && !x.pool && !d.bookings.some((b) => b.item === x.id))!;
  for (const was of conditions) for (const now of conditions) {
    const start = { ...d, gear: d.gear.map((x) => (x.id === g.id ? { ...x, condition: was } : x)) }, out = { ...start, ...act.checkOut(start, [g.id], KABIR, TODAY, "kiosk", KABIR).part }, back = { ...out, ...act.checkIn(out, [g.id], now, "kiosk", KABIR) };
    const worse = conditions.indexOf(now) > conditions.indexOf(was);
    assert.equal(back.repairs.length - d.repairs.length, worse ? 1 : 0);
    assert.equal(back.gear.find((x) => x.id === g.id)!.status, worse ? "maintenance" : "available");
  }
});
test("equipment: no two live bookings of one item share a day", () => {
  const d = seed();
  for (const b of d.bookings.filter((x) => x.status === "reserved" || x.status === "active")) assert.equal(m.bookingClash(d, b.item, b.from, b.to, b.id), undefined);
});
test("equipment: a failed inspection sends the item to repair, resolving it brings it back", () => {
  const d = seed(), g = d.gear.find((x) => x.status === "available" && x.verified && !d.repairs.some((r) => r.item === x.id && !r.resolved))!;
  const bad = { ...d, ...inspect(d, 8, g.id, false, "poor", "Loose mount") }, r = bad.repairs.at(-1)!;
  assert.equal(bad.gear.find((x) => x.id === g.id)!.status, "maintenance");
  assert.equal({ ...bad, ...resolveRepair(bad, r.id, 900) }.gear.find((x) => x.id === g.id)!.status, "available");
  const p = d.gearing.policies.find((x) => x.active)!;
  assert.ok(policyClash(d.gearing.policies, { category: p.category, from: p.from, to: null }));
});

/* ── Intake, dispatch, casting, SMC, admin lists ───────────────────────── */
test("intake: a request becomes one project with its type's deliverables", () => {
  let d = seed();
  const a = d.intake.asks.find((x) => x.status === "new")!;
  d = { ...d, ...clarify(d, ADMIN, a.id, "Which hall?", TODAY, "") };
  assert.ok(d.intake.follows.some((f) => f.ask === a.id && f.open));
  d = { ...d, ...answered(d, a.id) };
  assert.ok(!d.intake.follows.some((f) => f.ask === a.id && f.open));
  const before = d.projects.length;
  d = { ...d, ...convertAsk(d, user(d, ADMIN), a.id, { type: 1, team: 1, start: TODAY, end: TODAY }) };
  assert.equal(d.projects.length, before + 1);
  assert.ok(m.liveDeliverables(d, d.projects.at(-1)!.id).length);
  assert.deepEqual(convertAsk(d, user(d, ADMIN), a.id, { type: 1, team: 1, start: TODAY, end: TODAY }), {});
});
test("dispatch: only approved work goes out, and only once", () => {
  const d = seed(), x = dispatchQueue(d)[0], to = { to: "events@riverside.example", subject: "", notes: "" };
  assert.ok(x);
  const gone = { ...d, ...dispatch(d, ADMIN, x.id, to) };
  assert.ok(!dispatchQueue(gone).some((v) => v.id === x.id));
  assert.deepEqual(dispatch(gone, ADMIN, x.id, to), {});
  const open = d.deliverables.find((v) => v.status === "in_progress")!;
  assert.deepEqual(dispatch(d, ADMIN, open.id, to), {});
});
test("casting: the preview holds nobody without consent", () => {
  const c = seedCasting(TODAY);
  assert.ok(cleared(c).length && cleared(c).every((r) => r.consent === "confirmed" && !r.archived));
  const q = c.requests.find((r) => r.outside && !r.record)!, yes = reviewCast(c, q.id, "approved", ADMIN, TODAY, "10:00");
  assert.equal(yes.records.length, c.records.length + 1);
  assert.equal(reviewCast(yes, q.id, "approved", ADMIN, TODAY, "10:01").records.length, yes.records.length);
});
test("SMC: a new member starts clean, and a revision needs a reason", () => {
  const s = seedSmc(TODAY), j = s.jobs.find((x) => x.work)!, to = s.members.find((x) => x.active && x.id !== j.member)!;
  const moved = reassign(s, "Meera Kapoor", TODAY, j.id, to.id).jobs.find((x) => x.id === j.id)!;
  assert.deepEqual([moved.status, moved.work, moved.member], ["assigned", undefined, to.id]);
  assert.equal(reviewJob(s, "Meera Kapoor", TODAY, j.id, false, " "), s);
});
test("admin lists: a row in use cannot be deleted", () => {
  const a = seedAdmin(TODAY);
  for (const l of a.lists) for (const r of l.rows) assert.equal(dropRow(a, l.key, r.id).lists.find((x) => x.key === l.key)!.rows.length, l.rows.length - (r.used > 0 ? 0 : 1));
});

/* ── Creator Network ───────────────────────────────────────────────────── */
const who = { by: "Meera Kapoor", at: `${TODAY}T12:00` };
const plus = (c: CreatorData, part: Partial<CreatorData>): CreatorData => ({ ...c, ...part });
test("creators: equal points share a place and the next one skips it", async () => {
  assert.deepEqual(cn.rank([50, 40, 40, 20], (x) => x).length, 4);
  await fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 9 })), (list) => {
    for (const r of cn.rank(list.map((n) => ({ n })), (x) => x.n)) assert.equal(r.place, 1 + list.filter((n) => n > r.n).length);
  }));
});
test("creators: an approval awards once, a reversal takes it back once", () => {
  const c = seedCreator(TODAY), s = cn.pendingReview(c).find((x) => "rule" in cn.presetFor(c, x))!, creator = c.jobs.find((j) => j.id === s.job)!.creator, was = cn.pointsOf(c, creator);
  const yes = plus(c, cn.approve(c, who, s.id, 25)), line = yes.entries.at(-1)!;
  assert.equal(cn.pointsOf(yes, creator), was + 25);
  assert.deepEqual(cn.approve(yes, who, s.id, 25), {});
  const back = plus(yes, cn.reverse(yes, who, line.id, "Wrong rule"));
  assert.equal(cn.pointsOf(back, creator), was);
  assert.deepEqual(cn.reverse(back, who, line.id, "Again"), {});
  assert.deepEqual(cn.reverse(back, who, back.entries.at(-1)!.id, "Undo the undo"), {});
});
test("creators: a paid payout owes nothing, a voided one balances to zero", async () => {
  const c = seedCreator(TODAY), p = c.payouts.find((x) => x.status === "calculated")!;
  await fc.assert(fc.property(fc.array(fc.integer({ min: -5000, max: 5000 }).filter((n) => n !== 0), { maxLength: 5 }), (extra) => {
    let on = plus(c, cn.approvePayout(c, who, p.id));
    for (const n of extra) on = plus(on, cn.adjustPayout(on, who, p.id, n, "Correction"));
    const total = p.gross + extra.reduce((a, b) => a + b, 0), due = (x: CreatorData) => cn.statement(x, p).outstanding;
    assert.equal(due(on), total);
    assert.equal(due(plus(on, cn.payPayout(on, who, p.id, "UTR 1"))), 0);
    assert.equal(due(plus(on, cn.voidPayout(on, who, p.id, "Redo"))), 0);
  }));
  assert.deepEqual(cn.payPayout(c, who, p.id, "UTR 1"), {}, "nothing is paid before it is approved");
});
test("creators: calculating or finalising a cycle twice changes nothing", () => {
  let c = seedCreator(TODAY);
  const id = cn.activeCycle(c)!.id;
  c = plus(c, cn.setCycle(c, id, "closed"));
  c = plus(c, cn.finaliseCycle(c, who, id));
  c = plus(c, cn.generate(c, who, id));
  assert.ok(c.crowns.some((w) => w.cycle === id) && c.payouts.some((p) => p.cycle === id));
  assert.equal(cn.generate(c, who, id).payouts!.length, c.payouts.length);
  assert.deepEqual(cn.finaliseCycle(c, who, id), {});
  assert.match(cn.cycleProblem(c, id, "active")!, /payouts/);
});
test("creators: an interest makes one assignment, and a finished competition leaves points alone", () => {
  const c = seedCreator(TODAY), i = c.interests.find((x) => x.status === "interested")!, one = plus(c, cn.selectCreator(c, who, i.id));
  assert.equal(one.jobs.length, c.jobs.length + 1);
  assert.deepEqual(cn.selectCreator(one, who, i.id), {});
  const k = c.comps.find((x) => x.status === "active")!, done = cn.completeComp(c, who, k.id);
  assert.ok(done.results!.length > c.results.length && !done.entries);
});
test("creators: the funnel only narrows, and rates stay within 0 to 100", () => {
  const c = seedCreator(TODAY);
  for (const [r] of stats.ranges) {
    const s = stats.spanOf(c, r), f = stats.funnel(c, s), steps = [f.assigned, f.accepted, f.completed, f.submitted, f.approved];
    assert.ok(s.from <= s.to);
    steps.slice(1).forEach((n, i) => assert.ok(n <= steps[i], `${r}: ${steps}`));
    const rate = stats.production(c, s).rate;
    assert.ok(rate === null || (rate >= 0 && rate <= 100));
  }
  const now = `${TODAY}T12:00`;
  assert.match(stats.ask(c, "What is the review backlog?", now).answer, new RegExp(`^${cn.pendingReview(c).length} `));
});
