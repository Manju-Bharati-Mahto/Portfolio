import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { iso } from "../src/lib/demos/dates.ts";
import type { OpsData } from "../src/lib/demos/nerve-dept-ops.ts";
import * as act from "../src/lib/demos/nerve-dept-ops-rules.ts";
import { seedOps } from "../src/lib/demos/nerve-dept-ops-seed.ts";
import { activityRows, allocationRows, deliveryRows, frameRows, kpis, orderRows, outstanding, quoteRows, readyForOrder, sizeBreakdown, visitRows } from "../src/lib/demos/nerve-dept-ops-views.ts";

const NOW = new Date(2026, 5, 15, 11, 0), TODAY = iso(NOW);
const seed = seedOps(NOW);
let made = 0;
const ctx: act.Ctx = { at: NOW.toISOString(), by: "Naina Fernandes", id: () => `t${++made}` };
const by = <T extends { reference: string }>(list: T[], reference: string) => list.find((x) => x.reference === reference) ?? assert.fail(`no ${reference}`);
const go = (d: OpsData, ...changes: act.Change[]) => changes.reduce((x, change) => change(x, ctx), d);
const refused = (d: OpsData, change: act.Change, why: RegExp) => {
  const before = structuredClone(d);
  assert.throws(() => change(d, ctx), (e) => e instanceof act.OpsError && why.test(e.message));
  assert.deepEqual(d, before, "a refused change alters nothing");
};

test("the starting records agree with each other at any moment they are opened", async () => {
  await fc.assert(fc.property(fc.integer({ min: 0, max: 2_000_000 }), (minutes) => {
    const now = new Date(2025, 0, 1, 0, minutes), d = seedOps(now);
    assert.deepEqual(act.stockProblems(d), []);
    for (const list of [d.requests, d.quotations, d.workOrders, d.deliveries]) assert.equal(new Set(list.map((x) => x.reference)).size, list.length);
    for (const a of d.activity) assert.ok(a.created_at <= now.toISOString(), `${a.action} is in the future`);
    const k = kpis(d, iso(now));
    assert.ok(k.overdue && k.openQuotations && k.vendorsOnSite && k.deliveriesReady && readyForOrder(d).length, "every page opens with something to do");
  }), { numRuns: 40 });
  const text = JSON.stringify(seed);
  assert.doesNotMatch(text, /parul/i);
  for (const [email] of text.matchAll(/[\w.]+@[\w.]+/g)) assert.match(email, /@nerve\.demo$/);
});

test("no order of adding, allocating, returning and removing frames can break the stock", async () => {
  const frame = fc.nat({ max: seed.frames.length + 3 }), office = fc.constantFrom(...seed.institutes.map((i) => i.id));
  const step = fc.oneof(
    fc.record({ kind: fc.constant("out" as const), frame, office }),
    fc.record({ kind: fc.constant("back" as const), frame }),
    fc.record({ kind: fc.constant("retire" as const), frame }),
    fc.record({ kind: fc.constant("add" as const), frame }),
    fc.record({ kind: fc.constant("drop" as const), office }),
  );
  await fc.assert(fc.property(fc.array(step, { maxLength: 60 }), (steps) => {
    let d = seed;
    for (const s of steps) {
      const f = "frame" in s ? d.frames[s.frame % d.frames.length] : d.frames[0];
      const change = s.kind === "out" ? act.allocateFrame({ frame_id: f.id, institute_id: s.office, location: "Foyer", event: "", from_date: TODAY, until_date: TODAY })
        : s.kind === "back" ? act.returnFrame(f.id, { condition: "", location: "", remarks: "" })
        : s.kind === "retire" ? act.retireFrame(f.id)
        : s.kind === "add" ? act.addFrame({ asset_id: "", size: f.size, location: "", condition: "" }) : act.removeInstitute(s.office);
      const before = kpis(d, TODAY), wasFree = act.whyNotAllocate(d, f.id) === null;
      let next: OpsData;
      try { next = change(d, ctx); } catch (e) { assert.ok(e instanceof act.OpsError); if (s.kind === "out") assert.ok(!wasFree || !d.institutes.some((i) => i.id === s.office), "a free frame can always go out"); continue; }
      const after = kpis(next, TODAY);
      if (s.kind === "out") { assert.ok(wasFree, "only a frame in store can go out"); assert.equal(after.available, before.available - 1); assert.equal(after.inUse, before.inUse + 1); }
      if (s.kind === "back") assert.equal(after.available, before.available + 1);
      assert.deepEqual(act.stockProblems(next), []);
      assert.ok(after.available >= 0 && after.available + after.inUse === after.totalFrames);
      assert.equal(after.inUse, allocationRows(next, true).length);
      for (const size of sizeBreakdown(next)) assert.ok(size.available >= 0 && size.available + size.in_use === size.total);
      assert.equal(next.activity.length, d.activity.length + 1, "every change is in the log");
      d = next;
    }
  }), { numRuns: 150 });
});

test("a frame that is out, removed or wrongly dated is refused", async () => {
  const free = frameRows(seed, { status: "available" })[0], out = frameRows(seed, { status: "in_use" })[0];
  const ask = { frame_id: free.id, institute_id: "eng", location: "Foyer", event: "", from_date: TODAY, until_date: TODAY };
  refused(seed, act.allocateFrame({ ...ask, frame_id: out.id }), /already deployed/);
  refused(seed, act.allocateFrame({ ...ask, until_date: "2020-01-01" }), /cannot be before/);
  refused(go(seed, act.retireFrame(free.id)), act.allocateFrame(ask), /removed from inventory/);
  refused(go(seed, act.allocateFrame(ask)), act.allocateFrame({ ...ask, institute_id: "law" }), /already deployed/);
  refused(seed, act.retireFrame(out.id), /Receive it back/);
  refused(seed, act.returnFrame(free.id, { condition: "", location: "", remarks: "" }), /not currently deployed/);
  refused(seed, act.addFrame({ ...free, asset_id: free.asset_id.toLowerCase() }), /already exists/);
});

test("one requirement goes from quotations to a closed work order, and every list follows", async () => {
  const form = { institute_id: "law", required_date: TODAY, work_type: "Banner", size: "6x3 ft", location: "Gate", description: "Debate final banner", quantity: 1, priority: "normal" as const };
  const price = (vendor_id: string, amount: number) => ({ vendor_id, amount, quote_date: TODAY, notes: "" });
  let d = go(seed, act.addQuotationWithRequest(form, price("konark", 9000)));
  const request = d.requests[0].id, status = () => d.requests.find((r) => r.id === request)?.status;
  d = go(d, act.addQuotation(request, price("lotus", 8000)), act.addQuotation(request, price("shore", 8500)));
  assert.equal(status(), "quoted");
  assert.equal(outstanding(d).find((r) => r.id === request)?.quote_count, 3);
  refused(d, act.addWorkOrder(request, TODAY, ""), /no approved quotation/);

  const [third, winner, first] = d.quotations;
  d = go(d, act.decideQuotation(winner.id, "approved", "Lowest quote"));
  assert.deepEqual(quoteRows(d).filter((q) => q.request_id === request).map((q) => q.status), ["rejected", "approved", "rejected"]);
  refused(d, act.decideQuotation(first.id, "approved", ""), /already been rejected/);
  refused(d, act.editQuotation(winner.id, price("lotus", 1)), /locked/);
  refused(d, act.removeQuotation(winner.id, ""), /can't be removed/);
  // A quotation that arrives afterwards can't become a second approval
  const late = go(d, act.addQuotation(request, price("pixel", 100)));
  refused(late, act.decideQuotation(late.quotations[0].id, "approved", ""), /Only one can be approved/);

  assert.ok(readyForOrder(d).some((r) => r.id === request));
  d = go(d, act.addWorkOrder(request, TODAY, "Print and hang"));
  const order = d.workOrders[0];
  assert.deepEqual([order.vendor_id, orderRows(d, {})[0].amount, status()], ["lotus", 8000, "in_progress"]);
  assert.ok(!readyForOrder(d).some((r) => r.id === request));
  refused(d, act.addWorkOrder(request, TODAY, ""), /already exists/);
  refused(d, act.removeRequest(request, ""), /open work order/);
  refused(d, act.moveWorkOrder(order.id, "closed"), /can't move straight/);

  d = go(d, act.checkIn(order.id));
  assert.equal(visitRows(d)[0].order.reference, order.reference);
  assert.equal(d.workOrders[0].status, "checked_in");
  refused(d, act.checkIn(order.id), /already checked in/);
  d = go(d, act.moveWorkOrder(order.id, "in_progress"), act.moveWorkOrder(order.id, "completed"));
  assert.equal(status(), "completed");
  refused(d, act.moveWorkOrder(order.id, "verified"), /at least one photo/);
  d = go(d, act.addPhotos(order.id, "after", [{ src: "", name: "gate.jpg" }]), act.moveWorkOrder(order.id, "verified"));
  refused(d, act.moveWorkOrder(order.id, "closed"), /still checked in/);
  d = go(d, act.checkOut(order.id), act.moveWorkOrder(order.id, "closed"));
  assert.equal(status(), "closed");
  assert.equal(kpis(d, TODAY).activeWorkOrders, kpis(seed, TODAY).activeWorkOrders);
  assert.ok(third.reference > winner.reference);
  // Creating the requirement with its quotation writes two lines, everything else one
  assert.equal(d.activity.length - seed.activity.length, 13);
  assert.equal(activityRows(d, { q: order.reference, module: "", from: TODAY, to: TODAY }).length, 8);
});

test("a quotation keeps its earlier versions, and removing the last one puts the requirement back", async () => {
  const request = by(seed.requests, "REQ-0013").id;
  let d = go(seed, act.addQuotation(request, { vendor_id: "shore", amount: 500, quote_date: TODAY, notes: "" }));
  const id = d.quotations[0].id;
  assert.equal(go(d, act.editQuotation(id, { vendor_id: "shore", amount: 500, quote_date: TODAY, notes: "" })), d, "nothing changed, nothing recorded");
  d = go(d, act.editQuotation(id, { vendor_id: "pixel", amount: 450, quote_date: TODAY, notes: "" }));
  assert.deepEqual([d.quotations[0].amount, d.quotations[0].revision, d.quotations[0].revisions[0].amount], [450, 2, 500]);
  d = go(d, act.removeQuotation(id, "Withdrew"));
  assert.equal(by(d.requests, "REQ-0013").status, "pending");
  assert.ok(!quoteRows(d).some((q) => q.id === id) && quoteRows(d, { removed: true }).some((q) => q.id === id));
});

test("deliveries are received, then told, then collected, and used names can't be deleted", async () => {
  const d = go(seed, act.addDelivery({ institute_id: "law", material_type: "Flyer", description: "Debate flyers", quantity: 200, vendor_id: null, expected_date: null, remarks: "", images: [] }));
  const { id } = d.deliveries[0];
  refused(d, act.collectDelivery(id, ""), /can't be collected/);
  refused(d, act.notifyDelivery(id), /received before/);
  const end = go(d, act.receiveDelivery(id), act.notifyDelivery(id), act.collectDelivery(id, "Ira"));
  assert.deepEqual([deliveryRows(end)[0].status, deliveryRows(end)[0].collected_by], ["collected", "Ira"]);
  refused(end, act.receiveDelivery(id), /already been received/);
  refused(seed, act.removeVendor("konark"), /can't be deleted/);
  refused(seed, act.removeInstitute(frameRows(seed, { status: "in_use" })[0].institute_id ?? ""), /still holds/);
});
