import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { addDays } from "../src/lib/demos/dates.ts";
import * as fin from "../src/lib/demos/finclusion.ts";

const TODAY = "2026-03-10";
const day = fc.integer({ min: 0, max: 4000 }).map((n) => addDays("2024-01-01", n));

test("Finclusion: every month has spending, its categories add up, and nothing is in the future", async () => {
  await fc.assert(fc.property(day, (today) => {
    const d = fin.seedFinclusion(today);
    const months = [...fin.pastMonths(d, today, 6), fin.spending(d.transactions, d.custom, today.slice(0, 7))];
    for (const m of months) {
      assert.ok(m.total > 0);
      assert.equal(m.shares.reduce((n, s) => n + s.amount, 0), m.total);
      assert.ok(Math.abs(m.shares.reduce((n, s) => n + s.percent, 0) - 100) <= 4);
    }
    assert.deepEqual(months.slice(0, 6).map((m) => m.total), [7200, 8500, 9300, 8000, 9500, 11000]);
    assert.ok(d.transactions.every((t) => t.date <= today && t.amount > 0 && Number.isInteger(t.amount)));
    assert.equal(new Set(d.transactions.map((t) => t.id)).size, d.transactions.length);
  }), { numRuns: 200 });
});
test("Finclusion: reminder dates read the way people type them", async () => {
  await fc.assert(fc.property(day, fc.integer({ min: -150, max: 150 }), (today, n) => {
    const date = addDays(today, n);
    if (!date.endsWith("02-29")) assert.equal(fin.daysUntil(fin.dayMonth(date), today), n);
    assert.equal(fin.daysUntil(`${fin.dayMonth(date)} ${date.slice(0, 4)}`, today), n);
  }));
  for (const bad of ["31 Feb", "0 Mar", "x Mar", "12", "12 March", "12 Mar 26", ""]) assert.equal(fin.daysUntil(bad, TODAY), null, bad);
  assert.equal(fin.dueText(0), "Due today!");
  assert.equal(fin.dueText(5), "Due in 5 days");
  assert.equal(fin.dueText(6), "");
  assert.equal(fin.dueText(-1), "");
});
test("Finclusion: paying a reminder moves it to the history once", () => {
  const d = fin.seedFinclusion(TODAY);
  const paid = fin.payReminder(d, "r1", TODAY);
  assert.equal(paid.reminders.length, d.reminders.length - 1);
  assert.deepEqual([paid.paid[0].id, paid.paid[0].paidOn], ["r1", "10 Mar 2026"]);
  assert.equal(fin.payReminder(paid, "r1", TODAY), paid);
});
test("Finclusion: budgets, categories, the cart and short amounts", () => {
  assert.equal(fin.overBudget(1000, 1000), 0);
  assert.equal(fin.overBudget(1350, 1000), 35);
  assert.match(fin.categoryProblem(" Food ", []), /predefined/);
  assert.match(fin.categoryProblem("pets", [{ name: "pets", color: "#fff" }]), /custom/);
  assert.equal(fin.categoryProblem("Pets", []), "");
  assert.equal(fin.cartTotal([1, 5]), 1598);
  assert.deepEqual([950, 1000, 15240, 99_949, 99_950, 250_000].map(fin.short), ["950", "1.0k", "15.2k", "99.9k", "1.0L", "2.5L"]);
  assert.equal(fin.shiftMonth("2026-01", -1), "2025-12");
});
