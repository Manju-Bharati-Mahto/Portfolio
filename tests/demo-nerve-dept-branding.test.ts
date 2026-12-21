import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { addDays, iso } from "../src/lib/demos/dates.ts";
import { addCategory, addRow, applyLeave, columnOf, dayReport, editScore, kraReport, moveCategory, moveProject, openReport, publishScore, reviewLeave, stepTimer, submitReport, submitters, typeInRow } from "../src/lib/demos/nerve-dept-branding.ts";
import { seedBranding } from "../src/lib/demos/nerve-dept-branding-seed.ts";
import { squares } from "../src/lib/demos/nerve-dept-branding-views.ts";

const NOW = new Date();
const TODAY = iso(NOW);
const data = seedBranding(NOW);
const day = fc.integer({ min: 0, max: 1500 }).map((n) => new Date(2025, 0, 1 + n, 15));

test("the seed is whole on any day: ids are unique and every link points at someone", async () => {
  await fc.assert(fc.property(day, (now) => {
    const d = seedBranding(now), users = new Set(d.users.map((u) => u.id)), rows = new Set(d.reports.flatMap((r) => r.rows.map((x) => x.id)));
    for (const list of [d.users, d.reports, d.projects, d.leaves, d.todos, d.comments]) assert.equal(new Set(list.map((x) => x.id)).size, list.length);
    for (const r of d.reports) { assert.ok(users.has(r.user_id)); assert.ok(r.report_date <= iso(now), "no report is dated in the future"); }
    for (const p of d.projects) for (const id of p.assigned_user_ids) assert.ok(users.has(id));
    for (const c of d.comments) assert.ok(rows.has(c.row_id));
    for (const u of d.users) assert.match(u.email, /@nerve\.demo$/);
  }), { numRuns: 25 });
});

test("the waffle always shows a hundred squares, and every value above zero gets one", async () => {
  await fc.assert(fc.property(fc.array(fc.float({ min: 0, max: 1000, noNaN: true }), { minLength: 1, maxLength: 12 }), (values) => {
    const counts = squares(values), total = values.reduce((a, b) => a + b, 0);
    if (total <= 0) return assert.ok(counts.every((c) => c === 0));
    assert.equal(counts.reduce((a, b) => a + b, 0), 100);
    values.forEach((v, i) => { if (v > 0 && values.filter((x) => x > 0).length <= 100) assert.ok(counts[i] >= 1); });
  }));
});

test("only one timer runs at a time, and a submitted report is locked", () => {
  const me = "u-rohan", fresh = { ...data, reports: data.reports.filter((r) => !(r.user_id === me && r.report_date === TODAY)) };
  let d = openReport(fresh, me, TODAY, NOW);
  const id = dayReport(d, me, TODAY)!.id;
  const fill = { type_of_work: "Social Media", sub_category: "Trend Post", specific_work: "Reel" };
  d = addRow(addRow(d, id, NOW, fill), id, NOW, { ...fill, specific_work: "Story" });
  const rows = dayReport(d, me, TODAY)!.rows.slice(-2);
  d = stepTimer(d, id, rows[0].id, "start", NOW);
  d = stepTimer(d, id, rows[1].id, "start", new Date(NOW.getTime() + 60_000));
  assert.equal(dayReport(d, me, TODAY)!.rows.filter((x) => x.stopwatch_status === "running").length, 1);
  assert.ok(dayReport(d, me, TODAY)!.rows.find((x) => x.id === rows[0].id) && dayReport(d, me, TODAY)!.rows.find((x) => x.id === rows[0].id)!.elapsed_seconds >= 60);
  d = submitReport(d, id, new Date(NOW.getTime() + 120_000));
  assert.equal(dayReport(d, me, TODAY)!.is_locked, true);
  assert.throws(() => typeInRow(d, id, rows[0].id, { specific_work: "Changed" }), /locked/);
});

test("the KRA final score is the composite less the total penalty, and a published month is shut", () => {
  const u = submitters(data)[0], [m, y] = [NOW.getMonth() + 1, NOW.getFullYear()];
  const full = Object.fromEntries(data.parameters.map((p) => [p.id, 4]));
  assert.throws(() => editScore(data, u.id, m, y, { scores: { [data.parameters[0].id]: 3 } }, NOW), /every parameter/);
  let d = editScore(data, u.id, m, y, { scores: full, manual_penalty_percent: 10 }, NOW);
  const r = kraReport(d, u, m, y, TODAY);
  assert.equal(r.total_penalty_percent, Math.min(100, r.penalty_percent + 10));
  assert.equal(r.composite_score_after_penalty, Math.round(r.composite_score! * (1 - r.total_penalty_percent / 100) * 10) / 10);
  d = editScore(d, u.id, m, y, { total_penalty_override: 0 }, NOW);
  assert.equal(kraReport(d, u, m, y, TODAY).composite_score_after_penalty, kraReport(d, u, m, y, TODAY).composite_score);
  d = publishScore(d, u.id, m, y, "u-tara", NOW);
  assert.throws(() => editScore(d, u.id, m, y, { manual_penalty_percent: 5 }, NOW), /published/);
});

test("leave: past days are refused, and the admin's decision reaches the request", () => {
  const at = (n: number, t: string) => `${addDays(TODAY, n)}T${t}`;
  assert.throws(() => applyLeave(data, "u-rohan", { start_at: at(-2, "09:00"), end_at: at(-2, "17:00"), reason: "Family" }, NOW), /today or later/);
  assert.throws(() => applyLeave(data, "u-rohan", { start_at: at(3, "17:00"), end_at: at(3, "09:00"), reason: "Family" }, NOW), /after start/);
  let d = applyLeave(data, "u-rohan", { start_at: at(3, "09:00"), end_at: at(3, "13:00"), reason: "Clinic visit" }, NOW);
  const mine = d.leaves.find((l) => l.user_id === "u-rohan" && l.leave_date === addDays(TODAY, 3))!;
  assert.equal(mine.half_day_period, "first");
  d = reviewLeave(d, mine.id, "approved", "u-tara", NOW);
  assert.equal(d.leaves.find((l) => l.id === mine.id)!.status, "approved");
});

test("moving categories and cards keeps every one of them", async () => {
  const d0 = addCategory(data, "Exhibition Stands", NOW);
  assert.ok(d0.categories.at(-1)!.sub_categories.some((s) => s.is_others));
  assert.throws(() => addCategory(d0, "exhibition stands ", NOW), /already exists/);
  await fc.assert(fc.property(fc.nat(d0.categories.length - 1), fc.nat(d0.categories.length - 1), (from, to) => {
    const after = moveCategory(d0, d0.categories[from].id, to);
    assert.deepEqual(after.categories.map((c) => c.id).sort(), d0.categories.map((c) => c.id).sort());
    assert.equal(after.categories[to].id, d0.categories[from].id);
  }));
  const p = data.projects[0];
  const done = moveProject(data, p.id, "delivered", "u-tara", NOW).projects.find((x) => x.id === p.id)!;
  assert.equal(columnOf(done), "delivered");
  assert.ok(done.assignments.every((a) => a.status === "completed"));
  const back = moveProject({ ...data, projects: [done] }, p.id, "inprogress", "u-tara", NOW).projects[0];
  assert.equal(back.status, "active");
  assert.ok(back.assignments.every((a) => a.status === "pending"));
});
