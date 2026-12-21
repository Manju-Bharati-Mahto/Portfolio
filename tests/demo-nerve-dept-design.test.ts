import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { addDays } from "../src/lib/demos/dates.ts";
import { seedDesign } from "../src/lib/demos/nerve-dept-design-seed.ts";
import { analyse, assignProject, blankRow, canOpen, completePart, editProject, elapsedToTimeTaken, findAssets, halfDay, hoursOf, kraReport, leaveProblem, liveSeconds, mark, pairs, removePerson, reportFor, rowHours, submitReport, tap, timeToHours, undoLeft } from "../src/lib/demos/nerve-dept-design.ts";

const TODAY = "2026-12-18";
const NOW = new Date(`${TODAY}T16:00:00`).getTime();
const ids = () => { let n = 0; return () => `t${++n}`; };

test("the starting data hangs together on any day, Sundays included", () => {
  for (const day of ["2026-12-20", "2026-12-01", "2027-03-01", "2026-06-30", TODAY]) {
    const d = seedDesign(day, new Date(`${day}T09:30:00`).getTime());
    const people = new Set(d.people.map((p) => p.id));
    const rowIds = new Set(d.reports.flatMap((r) => r.rows.map((x) => x.id)));
    assert.equal(rowIds.size, d.reports.flatMap((r) => r.rows).length);
    assert.equal(new Set(d.reports.map((r) => `${r.user_id} ${r.report_date}`)).size, d.reports.length, "one report per person per day");
    for (const r of d.reports) {
      assert.ok(people.has(r.user_id) && r.report_date <= day);
      if (r.is_locked) assert.ok(hoursOf(r.rows) > 4 && hoursOf(r.rows) < 9, `${r.user_id} ${r.report_date}`);
      for (const x of r.rows) {
        assert.ok(d.categories.find((c) => c.name === x.type_of_work)?.sub_categories.some((s) => s.name === x.sub_category), `${x.type_of_work} / ${x.sub_category}`);
        assert.ok(x.collaborative_colleagues.every((c) => people.has(c) && c !== r.user_id));
        if (x.carried_over_from_row_id) assert.ok(rowIds.has(x.carried_over_from_row_id));
      }
    }
    assert.ok(d.reports.some((r) => r.report_date === day && r.is_locked), "someone has sent today's report in");
    assert.ok(reportFor(d, "zoya", day)?.is_locked === false, "Zoya still has today's report to send");
    for (const p of d.projects) assert.equal(p.status === "completed", p.assignments.every((a) => a.status === "completed"), p.name);
  }
});

test("a time survives being written down and read back", async () => {
  await fc.assert(fc.property(fc.integer({ min: 0, max: 36_000 }), (s) => Math.abs(timeToHours(elapsedToTimeTaken(s)) * 3600 - s) < 60));
  assert.equal(timeToHours("1.5 hr"), 1.5);
  assert.equal(timeToHours("30 min"), 0.5);
  assert.equal(timeToHours(""), 0);
});

test("only one timer runs, and changing timers never loses time", async () => {
  await fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min: 0, max: 2 }), fc.constantFrom("start" as const, "pause" as const, "finish" as const), fc.integer({ min: 1, max: 500 })), { maxLength: 25 }), (steps) => {
    let rows = [0, 1, 2].map((i) => blankRow(String(i), i + 1));
    let now = NOW;
    for (const [i, action, wait] of steps) {
      const running = rows[i].stopwatch_status === "running";
      if (running === (action === "start") || rows[i].stopwatch_status === "finished") continue;
      const before = rows.reduce((s, r) => s + liveSeconds(r, now), 0);
      rows = tap(rows, String(i), action, now).rows;
      assert.ok(rows.filter((r) => r.stopwatch_status === "running").length <= 1);
      assert.equal(rows.reduce((s, r) => s + liveSeconds(r, now), 0), before);
      now += wait * 1000;
    }
  }));
});

test("sending a report locks it and carries paused work to the next working day", () => {
  const saturday = "2026-12-19";
  const d = seedDesign(saturday, new Date(`${saturday}T16:00:00`).getTime());
  const rows = reportFor(d, "zoya", saturday)!.rows;
  const open = rows.filter((r) => r.stopwatch_status === "paused").length;
  assert.ok(open > 0);
  const next = submitReport(d, "zoya", saturday, rows, NOW, ids());
  assert.ok(reportFor(next, "zoya", saturday)?.is_locked);
  const monday = reportFor(next, "zoya", "2026-12-21")!;
  assert.equal(monday.rows.length, open);
  assert.ok(monday.rows.every((r) => r.elapsed_seconds === 0 && r.carried_over_from_row_id));
});

test("an assigned project reaches each person's report and completes when all are done", () => {
  const d = seedDesign(TODAY, NOW);
  const project = { name: "Hack Day", type_of_work: "Print", sub_category: "Poster", specific_work: "Hack Day poster", assignees: ["zoya", "tanvi"], by: "arjun" };
  let next = assignProject(d, project, TODAY, TODAY, ids());
  const has = (user: string, day: string) => !!reportFor(next, user, day)?.rows.some((r) => r.specific_work === "Hack Day poster");
  assert.ok(has("zoya", TODAY));
  assert.ok(has("tanvi", addDays(TODAY, 1)) && !has("tanvi", TODAY), "Tanvi already sent today's report in");
  const { id } = next.projects[0];
  next = completePart(next, id, "zoya", TODAY);
  assert.equal(next.projects[0].status, "active");
  assert.equal(completePart(next, id, "tanvi", TODAY).projects[0].status, "completed");
});

test("leave: half days, clashes and the past", () => {
  const d = seedDesign(TODAY, NOW);
  assert.equal(halfDay("2026-12-18T09:00", "2026-12-18T13:00"), "first");
  assert.equal(halfDay("2026-12-18T09:00", "2026-12-19T13:00"), null);
  const on = (n: number, reason = "Trip") => leaveProblem(d.leaves, "zoya", `${addDays(TODAY, n)}T09:00`, `${addDays(TODAY, n)}T18:00`, reason, TODAY);
  assert.match(on(9)!, /already have pending/);
  assert.match(on(-1)!, /past/);
  assert.match(on(3, " ")!, /reason/);
  assert.equal(on(3), null);
});

test("KRA: approved leave is not a missed day, an override replaces the penalty, and a published month is final", () => {
  const d = seedDesign(TODAY, NOW);
  for (const p of d.people.filter((x) => x.role !== "admin")) {
    const k = kraReport(d, p.id, 11, 2026, TODAY);
    if (k.composite !== null) assert.ok(k.final! <= k.composite && k.composite <= 5);
    assert.equal(k.missed, Math.max(0, k.expected - k.submitted));
  }
  const expected = (leaves: typeof d.leaves) => kraReport({ ...d, leaves }, "dev", 12, 2026, TODAY).expected;
  const leave = { ...d.leaves[0], id: "x", user_id: "dev", start_at: "2026-12-04T09:00", end_at: "2026-12-07T18:00" };
  assert.equal(expected([]) - expected([leave]), 3, "Friday to Monday, without the Sunday");
  assert.equal(expected([]) - expected([{ ...leave, status: "pending" }]), 0);
  const scored = mark(d, "ishaan", 12, 2026, { total_penalty_override: 50 });
  const k = kraReport(scored, "ishaan", 12, 2026, TODAY);
  assert.equal(k.total, 50);
  const pushed = mark(scored, "ishaan", 12, 2026, { is_final_pushed: true });
  assert.ok(mark(pushed, "ishaan", 12, 2026, { total_penalty_override: 0 }) === pushed);
});

test("totals agree however they are added up", () => {
  const d = seedDesign(TODAY, NOW);
  const a = analyse(d.reports);
  const near = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-6, `${x} and ${y}`);
  const sum = (list: number[]) => list.reduce((x, y) => x + y, 0);
  near(sum(Object.values(a.typeHours)), sum(d.reports.map((r) => hoursOf(r.rows))));
  for (const [type, subs] of Object.entries(a.subCatHours)) near(sum(Object.values(subs)), a.typeHours[type]);
  near(sum(pairs(d.reports, new Set(d.people.map((p) => p.id))).map((p) => p.hours)), sum(d.reports.flatMap((r) => r.rows).map((r) => rowHours(r) * r.collaborative_colleagues.length)));
});

test("gallery filters combine, and an upload can be undone for an hour", () => {
  const d = seedDesign(TODAY, NOW);
  const none = { search: "", category: "", uploader: "", from: "", to: "" };
  assert.equal(findAssets(d, none).length, d.assets.length);
  const found = findAssets(d, { ...none, search: "POSTER", uploader: "nandini" });
  assert.ok(found.length && found.every((a) => a.uploader_id === "nandini"));
  const fresh = findAssets(d, none)[0];
  assert.equal(Math.round(undoLeft(fresh, NOW) / 60_000), 46);
  assert.equal(undoLeft(fresh, NOW + 3_600_000), 0);
});

test("each person only opens their own pages", () => {
  const d = seedDesign(TODAY, NOW);
  const person = (id: string) => d.people.find((p) => p.id === id)!;
  assert.ok(canOpen(person("arjun"), "/design/kra") && !canOpen(person("arjun"), "/design/user"));
  assert.ok(canOpen(person("zoya"), "/design/user") && !canOpen(person("zoya"), "/design/kra") && !canOpen(person("zoya"), "/design/team"));
  assert.ok(canOpen({ ...person("zoya"), capabilities: ["design:leave_calendar"] }, "/design/leave-calendar"));
});

test("editing a project keeps its parts in step with its status", () => {
  const d = seedDesign(TODAY, NOW);
  const p = d.projects.find((x) => x.status === "active" && x.assignments.some((a) => a.status === "pending"))!;
  const form = { name: p.name, description: "", deadline: null, assignees: p.assignments.map((a) => a.user_id) };
  const done = editProject(d, p.id, { ...form, status: "completed" }, TODAY);
  assert.ok(done.projects.find((x) => x.id === p.id)!.assignments.every((a) => a.status === "completed"));
  const again = editProject(done, p.id, { ...form, status: "active" }, TODAY);
  assert.ok(again.projects.find((x) => x.id === p.id)!.assignments.every((a) => a.status === "pending"));
});

test("removing someone leaves nothing pointing at their reports", () => {
  const d = removePerson(seedDesign(TODAY, NOW), "meher");
  const rows = new Set(d.reports.flatMap((r) => r.rows.map((w) => w.id)));
  assert.ok(!d.people.some((p) => p.id === "meher" || p.managed_by === "meher"));
  assert.ok(!d.reports.some((r) => r.user_id === "meher") && d.comments.every((c) => rows.has(c.row_id)));
  assert.ok(!d.projects.some((p) => p.assigned_lead_id === "meher" || p.assignments.some((a) => a.user_id === "meher")));
});
