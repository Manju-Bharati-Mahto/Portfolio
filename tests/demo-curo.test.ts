import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import * as map from "../src/lib/demos/curo-map.ts";
import * as rules from "../src/lib/demos/curo-rules.ts";
import * as curo from "../src/lib/demos/curo.ts";

const MIN = 60_000;
/** A Monday evening and a Monday late morning, so the starting rides fall on tomorrow and on today. */
const evening = new Date(2026, 2, 2, 18, 5).getTime();
const morning = new Date(2026, 2, 2, 11, 20).getTime();
const now = evening;
const seed = () => curo.seedCuro(now);
const aarti = (d: curo.CuroData) => curo.userOf(d, "aarti")!;
const ok = (o: rules.Outcome) => {
  assert.ok("data" in o, "problem" in o ? o.problem : "");
  return o.data;
};

test("Curo: every match goes the right way, that day, in time, passes nearby and has a seat", async () => {
  const d = seed();
  const query = fc.record({ zone: fc.constantFrom(...curo.baseZones.slice(1).map((z) => z.id)), direction: fc.constantFrom("toCampus" as const, "fromCampus" as const), time: fc.option(fc.integer({ min: 0, max: 1439 })), sameGender: fc.boolean(), day: fc.integer({ min: 0, max: 4 }).map((n) => curo.dayStart(now, n)) });
  await fc.assert(fc.property(query, (q) => {
    let last = 0;
    for (const r of rules.findRides(d, q, aarti(d))) {
      assert.equal(r.direction, q.direction);
      assert.equal(curo.dayStart(r.leaves), q.day);
      assert.ok(rules.canBook(r) && r.leaves >= last);
      last = r.leaves;
      assert.ok(map.offLine(r.line, curo.zoneOf(d, q.zone)!.at) <= curo.RULES.corridorKm);
      if (q.time !== null) assert.ok(curo.minuteOf(r.leaves) >= q.time && curo.minuteOf(r.leaves) - q.time <= 60);
      if (q.sameGender || r.sameGender) assert.equal(curo.userOf(d, r.driver)!.gender, "female");
    }
  }));
});
test("Curo: the passenger finds the driver's ride with the search Find opens on, at any time of day", () => {
  for (const t of [evening, morning, new Date(2026, 2, 2, 7, 0).getTime(), new Date(2026, 2, 2, 12, 59).getTime()]) {
    const d = curo.seedCuro(t);
    const found = rules.findRides(d, { day: curo.searchDay(t), direction: "toCampus", zone: "z_alkapuri", time: null, sameGender: false }, aarti(d));
    assert.ok(found.some((r) => r.driver === "priya"));
    assert.ok(found.every((r) => r.leaves > t));
  }
});
test("Curo: a ride is never oversold, whatever order requests are answered in", async () => {
  await fc.assert(fc.property(fc.integer({ min: 1, max: 4 }), fc.array(fc.tuple(fc.nat(9), fc.boolean()), { maxLength: 30 }), (seats, answers) => {
    const s = seed();
    const ride = "r_priya_am2";
    let d: curo.CuroData = { ...s, rides: s.rides.map((r) => (r.id === ride ? { ...r, seats } : r)), bookings: Array.from({ length: 10 }, (_, i) => ({ id: `${i}`, ride, passenger: `p${i}`, pickup: "z_gotri", asked: 0, status: "pending" as const, price: 0 })) };
    for (const [i, yes] of answers) {
      const out = yes ? rules.accept(d, `${i}`, now) : { data: rules.decline(d, `${i}`, now) };
      if ("data" in out) d = out.data;
      const r = curo.rideOf(d, ride)!;
      assert.ok(r.booked <= r.seats);
      assert.equal(r.booked, d.bookings.filter((b) => b.status === "accepted").length);
      assert.equal(r.status, r.booked === r.seats ? "full" : "open");
    }
  }));
});
test("Curo: five minutes between requests, and five minutes to cancel", () => {
  let d = ok(rules.requestSeat(seed(), { ride: "r_priya_am", passenger: "aarti", pickup: "z_alkapuri" }, now));
  const b = d.bookings.at(-1)!;
  assert.equal(ok(rules.requestSeat(d, { ride: "r_priya_am", passenger: "aarti", pickup: "z_alkapuri" }, now + MIN)), d, "the same ride again changes nothing");
  const early = rules.requestSeat(d, { ride: "r_rohan_am1", passenger: "aarti", pickup: "z_alkapuri" }, now + MIN);
  assert.ok("problem" in early && /~4 min/.test(early.problem));
  ok(rules.requestSeat(d, { ride: "r_rohan_am1", passenger: "aarti", pickup: "z_alkapuri" }, now + 5 * MIN));
  assert.equal(rules.cancelBooking(d, b.id, now + 5 * MIN), d, "the window has closed");
  d = rules.cancelBooking(ok(rules.accept(d, b.id, now)), b.id, now + 2 * MIN);
  assert.equal(d.bookings.at(-1)!.status, "cancelled");
  assert.equal(curo.rideOf(d, "r_priya_am")!.booked, 0);
  assert.equal(rules.strikesOf(d, "aarti", now), 0, "the ride is tomorrow, so no strike");
});
test("Curo: three late cancellations suspend an account, and strikes lapse after 30 days", () => {
  const t = new Date(2026, 2, 2, 7, 30).getTime();
  let d = curo.seedCuro(t);
  for (let i = 0; i < 3; i++) {
    assert.ok(!rules.isSuspended(d, "aarti", t));
    const at = t + i * 6 * MIN;
    d = ok(rules.requestSeat(d, { ride: "r_priya_am", passenger: "aarti", pickup: "z_alkapuri" }, at));
    d = rules.cancelBooking(d, d.bookings.at(-1)!.id, at + MIN);
  }
  assert.ok(rules.isSuspended(d, "aarti", t + 20 * MIN));
  assert.ok(!rules.isSuspended(d, "aarti", t + 31 * 1440 * MIN));
});
test("Curo: request, accept, drive, finish and rate reach both people, and points are paid once", () => {
  let d = ok(rules.requestSeat(seed(), { ride: "r_priya_am", passenger: "aarti", pickup: "z_alkapuri", note: " By the gate " }, now));
  assert.equal(d.bookings.at(-1)!.note, "By the gate");
  assert.equal(d.notices.filter((n) => n.user === "priya" && n.kind === "newJoinRequest").length, 2);
  d = rules.startTrip(ok(rules.accept(d, d.bookings.at(-1)!.id, now)), "r_priya_am", now);
  assert.equal(curo.rideOf(d, "r_priya_am")!.status, "inProgress");
  const half = rules.driverSpots(d, now + rules.DRIVE_MS / 2).find((s) => s.driver === "priya")!;
  assert.ok(map.offLine(curo.rideOf(d, "r_priya_am")!.line, half.at) < 1);
  const done = rules.finishTrip(d, "r_priya_am", now + rules.DRIVE_MS);
  assert.equal(curo.userOf(done, "priya")!.points, 500);
  assert.equal(aarti(done).points, 160);
  assert.equal(done.bookings.find((b) => b.id === "b1")!.status, "declined", "Leela was never answered");
  assert.equal(rules.finishTrip(done, "r_priya_am", now), done);
  const rated = rules.rate(done, "r_priya_am", "aarti", 5, "", now);
  assert.equal(rules.ratingOf(rated, "priya")!.count, 5);
  assert.equal(rules.rate(rated, "r_priya_am", "aarti", 1, "", now), rated);
});
test("Curo: taking a ride down frees and tells its passengers", () => {
  const d = rules.removeRide(seed(), "r_priya_am", now);
  assert.ok(!curo.rideOf(d, "r_priya_am"));
  assert.equal(d.bookings.find((b) => b.id === "b1")!.status, "cancelled");
  assert.ok(d.notices.some((n) => n.user === "leela" && n.title === "Ride cancelled"));
  const off = rules.cancelTrip(seed(), "r_priya_pm", now);
  assert.equal(off.bookings.find((b) => b.id === "b2")!.status, "cancelled");
});
test("Curo: the starting data is consistent", () => {
  for (const t of [evening, morning]) {
    const d = curo.seedCuro(t);
    for (const r of d.rides) {
      const v = curo.vehicleOf(d, r.driver)!;
      if (r.price !== null) assert.ok(r.price <= rules.priceCap(v, r.km), `${r.id} asks ${r.price}, the cap is ${rules.priceCap(v, r.km)}`);
      assert.equal(r.booked, d.bookings.filter((b) => b.ride === r.id && (b.status === "accepted" || b.status === "completed")).length, r.id);
      assert.ok([r.from, r.to].filter((z) => z === curo.CAMPUS).length === 1);
      if (r.status === "open" || r.status === "full") assert.equal(rules.clash(d, r.driver, r.direction, r.leaves, t, r.id), undefined, `${r.id} clashes`);
    }
    for (const b of d.bookings) assert.ok(curo.rideOf(d, b.ride) && curo.userOf(d, b.passenger) && curo.zoneOf(d, b.pickup));
    assert.ok(rules.nearby(rules.driverSpots(d, t, "aarti"), rules.deviceSpot(d, aarti(d))).length >= 3);
  }
});
test("Curo: roads join any two places without jumps", async () => {
  const any = fc.tuple(fc.double({ min: 22.24, max: 22.35, noNaN: true }), fc.double({ min: 73.13, max: 73.36, noNaN: true }));
  await fc.assert(fc.property(any, any, (a, b) => {
    const line = map.roadRoute(a, b);
    assert.ok(map.km(line[0], a) < 0.03 && map.km(line[line.length - 1], b) < 0.03);
    for (let i = 2; i < line.length - 1; i++) assert.ok(map.km(line[i - 1], line[i]) < 1.5);
    assert.ok(map.km(map.along(line, 1), b) < 0.03);
  }), { numRuns: 60 });
  await fc.assert(fc.property(any, (p) => map.km(map.unproject(map.project(p)), p) < 0.001));
});
test("Curo: wording", () => {
  assert.equal(curo.clock(0), "12:00 AM");
  assert.equal(curo.clock(725), "12:05 PM");
  assert.equal(curo.initials("Aarti Desai"), "AD");
  assert.equal(curo.ago(now - 90 * MIN, now), "1h ago");
  assert.deepEqual(rules.green(140), { trips: 7, co2: 14, litres: 14 / 2.31, trees: 14 * 0.022 });
});

test("Curo: the admin page counts what is there, and an announcement reaches everyone once", async () => {
  const d = seed();
  const o = rules.overview(d, now);
  assert.equal(o.suspended, d.users.filter((u) => rules.isSuspended(d, u.id, now)).length);
  assert.ok(o.suspended > 0 && o.active > 0 && o.completed > 0);
  assert.ok(o.demand.length <= 5 && o.demand.every((z, i) => curo.zoneOf(d, z.zone) && (i === 0 || o.demand[i - 1].staff >= z.staff)));
  await fc.assert(fc.property(fc.string(), (text) => {
    const next = rules.broadcast(d, text, now);
    if (!text.trim()) return assert.equal(next, d);
    for (const u of d.users) {
      const got = next.notices.filter((n) => n.user === u.id && n.title === "Announcement from Transport");
      assert.equal(got.length, 1);
      assert.ok(!got[0].read && got[0].body === text.trim());
    }
  }));
});
