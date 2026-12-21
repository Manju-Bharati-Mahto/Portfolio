import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import * as cx from "../src/lib/demos/nerveseo-cx.ts";
import { passages, words } from "../src/lib/demos/nerveseo-cx-listening-desk.ts";
import * as listen from "../src/lib/demos/nerveseo-cx-listening.ts";
import { PLAYBOOKS, seedCrisis } from "../src/lib/demos/nerveseo-cx-listening-seed.ts";
import { clickWindow, tally } from "../src/lib/demos/nerveseo-cx-publish.ts";
import { seedPublishing } from "../src/lib/demos/nerveseo-cx-publish-seed.ts";
import { findAccount } from "../src/config/demos.ts";
import { seedCore } from "../src/lib/demos/nerveseo-cx-seed.ts";

const NOW = Date.UTC(2026, 2, 10, 9, 30), LATER = new Date(NOW + 3_600_000).toISOString();
const core = seedCore(NOW);

test("CX Super Admin signs into the inbox as the sole brand owner", () => {
  const account = findAccount("nerveseo", "superadmin@nervesignal.demo", "demo1234");
  assert.equal(account?.start, "/cx/inbox");
  assert.deepEqual(core.agents.filter((a) => a.role === "owner").map((a) => a.email), [account?.email]);
});
const ids = () => { let n = 0; return () => `new-${++n}`; };
const STATUS = fc.constantFrom<cx.CrmStatus>("new", "open", "pending", "on_hold", "solved", "closed", "wip", "follow_up", "ignored", "reopened");

test("Nerve Signal CX: the sample records point at each other and hold only invented addresses", async () => {
  const has = (list: { id: string }[]) => new Set(list.map((x) => x.id));
  const agents = has(core.agents), contacts = has(core.contacts), channels = has(core.channels), tickets = has(core.tickets);
  assert.equal(tickets.size, core.tickets.length);
  for (const t of core.tickets) {
    assert.ok(contacts.has(t.contact_id) && channels.has(t.channel_id) && (!t.assignee_id || agents.has(t.assignee_id)), t.id);
    assert.equal(cx.isDone(t), t.resolved_at !== null, t.id);
    assert.ok(Date.parse(t.created_at) <= NOW && (!t.resolved_at || t.resolved_at >= t.created_at), t.id);
    assert.ok(core.messages.some((m) => m.ticket_id === t.id && m.direction === "in"), t.id);
  }
  for (const m of core.messages) assert.ok(tickets.has(m.ticket_id));
  const text = JSON.stringify([core, seedPublishing(NOW), seedCrisis(core, NOW)]);
  for (const [address] of text.matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g)) assert.match(address, /@(example\.com|[\w-]+\.(demo|example))$/);
  for (const [, host] of text.matchAll(/https?:\/\/([\w.-]+)/g)) assert.match(host, /(^|\.)(demo|example|example\.com)$/);
});

test("Nerve Signal CX: a ticket has a finish time exactly when it is solved or closed, whatever happens to it", async () => {
  await fc.assert(fc.property(fc.constantFrom(...core.tickets), fc.array(fc.record({ status: STATUS, assignee_id: fc.constantFrom(null, "u-dev", "u-nisha"), addTags: fc.array(fc.constantFrom("fees", "hostel")), removeTags: fc.array(fc.constantFrom("fees", "design")) }, { requiredKeys: [] }), { maxLength: 8 }), (t, patches) => {
    let now = t;
    for (const p of patches) {
      const before = now;
      now = cx.patchTicket(now, p, LATER);
      assert.equal(cx.isDone(now), now.resolved_at !== null);
      if (cx.isDone(now) && p.status) assert.equal(now.queued_at, null);
      if (cx.isDone(before) && p.status && !cx.isDone(now)) assert.equal(now.reopens, before.reopens + 1);
      assert.equal(new Set(now.tags).size, now.tags.length);
      for (const tag of p.removeTags ?? []) assert.ok(!now.tags.includes(tag));
    }
  }));
});
test("Nerve Signal CX: a reply stops the first reply clock once and moves only its own ticket", async () => {
  await fc.assert(fc.property(fc.constantFrom(...core.tickets), fc.option(STATUS, { nil: null }), (t, status) => {
    const message: cx.CxMessage = { id: "m-new", ticket_id: t.id, direction: "out", author_name: "Sana Qureshi", author_user_id: core.me, body: "Hello", attachments: [], created_at: LATER };
    const next = cx.addReply(core, message, status), after = next.tickets.find((x) => x.id === t.id)!;
    assert.equal(next.messages.length, core.messages.length + 1);
    assert.equal(after.first_response_at, t.first_response_at ?? LATER);
    assert.equal(after.queued_at, null);
    assert.ok(next.tickets.every((x, i) => x.id === t.id || x === core.tickets[i]));
    assert.ok(next.tasks.every((k) => k.ticket_id !== t.id || k.source !== "handoff" || k.completed_at));
  }));
});
test("Nerve Signal CX: more than half of the models must agree on a mood, or a person has to look", async () => {
  const mood = fc.constantFrom<cx.Mood>("positive", "neutral", "negative");
  await fc.assert(fc.property(fc.array(mood, { minLength: 1, maxLength: 5 }), (moods) => {
    const r = cx.agreed(moods.map((m, i) => ({ model: `Model ${i}`, mood: m })));
    const most = Math.max(...moods.map((m) => moods.filter((x) => x === m).length));
    assert.equal(r.sure, most > moods.length / 2);
    if (r.sure) assert.equal(moods.filter((x) => x === r.mood).length, most);
    else assert.equal(r.mood, "neutral");
  }));
});

test("Nerve Signal CX: a higher count never gives a lower z-score, and a quiet topic does not alarm", async () => {
  await fc.assert(fc.property(fc.array(fc.nat(60), { minLength: 1, maxLength: 20 }), fc.nat(90), fc.nat(90), (baseline, a, b) => {
    const [low, high] = [Math.min(a, b), Math.max(a, b)].map((v) => listen.zScore(v, baseline).z);
    assert.ok(low <= high && Number.isFinite(low));
  }));
  assert.ok(listen.zScore(1, [0, 0, 0, 0]).z < 3);
});
test("Nerve Signal CX: every post of the period lands in exactly one window", async () => {
  await fc.assert(fc.property(fc.array(fc.record({ hours: fc.integer({ min: 0, max: 400 }), negative: fc.boolean() })), fc.integer({ min: 1, max: 48 }), fc.integer({ min: 1, max: 14 }), (rows, size, windows) => {
    const said = rows.map((r) => ({ at: new Date(NOW - r.hours * 3_600_000).toISOString(), negative: r.negative })), out = listen.bucketize(said, NOW, size, windows);
    assert.equal(out.length, windows + 1);
    assert.equal(out.reduce((s, b) => s + b.total, 0), rows.filter((r) => r.hours < size * (windows + 1)).length);
    assert.ok(out.every((b) => b.negative <= b.total));
  }));
});
test("Nerve Signal CX: running detection again updates the open event instead of adding another", async () => {
  const playbooks = PLAYBOOKS.map((p) => ({ ...p, created_at: LATER })), newId = ids();
  const one = listen.detect(core, [], playbooks, listen.DEFAULT_CRISIS, NOW, newId);
  assert.ok(one.events.length > 0, "the hostel story is found");
  const two = listen.detect(core, one.events, playbooks, listen.DEFAULT_CRISIS, NOW, newId);
  assert.equal(two.events.length, one.events.length);
  assert.equal(two.alerts.length, 0);
  const closed = one.events.map((e) => listen.patchEvent(e, { status: "resolved" }, "Sana Qureshi", LATER, newId));
  assert.ok(closed.every((e) => e.resolved_at === LATER));
  assert.equal(listen.detect(core, closed, playbooks, listen.DEFAULT_CRISIS, NOW, newId).events.length, closed.length * 2);
});
test("Nerve Signal CX: a playbook is attached once and its steps can be ticked and unticked", async () => {
  const [event] = seedCrisis(core, NOW).events, book = { ...PLAYBOOKS[0], id: "pb-test", created_at: LATER };
  const once = listen.attachPlaybook(event, book, "Sana Qureshi", LATER, "x1");
  assert.equal(listen.attachPlaybook(once, book, "Sana Qureshi", LATER, "x2"), once);
  const step = book.steps[0].id, done = listen.tickStep(once, book.id, step, true, "Sana Qureshi", LATER, "x3"), item = (e: typeof done) => e.checklists.find((c) => c.playbook_id === book.id)!.items[0];
  assert.deepEqual([item(done).done, item(done).by, done.notes.length], [true, "Sana Qureshi", once.notes.length + 1]);
  const undone = listen.tickStep(done, book.id, step, false, "Sana Qureshi", LATER, "x4");
  assert.deepEqual([item(undone).done, item(undone).by, undone.notes.length], [false, null, done.notes.length]);
});
test("Nerve Signal CX: the risk score stays between 0 and 100", async () => {
  await fc.assert(fc.property(fc.double({ min: -5, max: 50, noNaN: true }), fc.nat(500), fc.nat(500), fc.option(fc.nat(5_000_000), { nil: null }), (volumeZ, a, b, reach) => {
    const { score } = listen.riskScore({ volumeZ, negative: Math.min(a, b), mentions: Math.max(a, b), reach });
    assert.ok(Number.isInteger(score) && score >= 0 && score <= 100);
  }));
});
test("Nerve Signal CX: a mention becomes one ticket, however often it is asked for", async () => {
  const m = core.mentions.find((x) => !x.ticket_id)!, newId = ids(), first = listen.ticketFromMention(core, m.id, LATER, true, newId)!;
  assert.equal(first.existing, false);
  assert.equal(first.data.tickets.length, core.tickets.length + 1);
  assert.ok(core.tickets.every((t) => t.number < first.number));
  const again = listen.ticketFromMention(first.data, m.id, LATER, true, newId)!;
  assert.deepEqual([again.existing, again.ticketId, again.data.tickets.length], [true, first.ticketId, first.data.tickets.length]);
});

test("Nerve Signal CX: link clicks are counted by day and compared with the days before", async () => {
  const clicks = seedPublishing(NOW).clicks;
  await fc.assert(fc.property(fc.integer({ min: 1, max: 60 }), (days) => {
    const w = clickWindow(clicks, days, NOW);
    assert.equal(w.series.length, days);
    assert.equal(w.series.reduce((s, d) => s + d.clicks, 0), w.current.length);
    assert.equal(w.series.reduce((s, d) => s + d.prev, 0), w.previous.length);
  }), { numRuns: 40 });
  await fc.assert(fc.property(fc.array(fc.constantFrom("a", "b", "c", null)), (list) => {
    const out = tally(list, (x) => x);
    assert.equal(out.reduce((s, x) => s + x.n, 0), list.length);
    assert.ok(out.every((x, i) => !i || x.n <= out[i - 1].n));
  }));
});
test("Nerve Signal CX: long articles are cut into parts without losing a word", async () => {
  await fc.assert(fc.property(fc.array(fc.string({ minLength: 1, maxLength: 900 }).filter((x) => x.trim().length > 0), { maxLength: 8 }), (parts) => {
    const text = parts.join("\n\n"), bare = (s: string) => s.replace(/\s+/g, "");
    assert.equal(bare(passages(text).join("")), bare(text));
  }));
  assert.deepEqual(words("How do I pay the hostel fees?"), words("pay hostel fees"));
});
