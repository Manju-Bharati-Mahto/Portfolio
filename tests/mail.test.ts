import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { LIMITS, gmailUrl, limiter, readMail } from "../src/lib/mail.ts";

const good = { from: "visitor@example.com", subject: "Hello", body: "Nice site.\nBye" };
test("mail: whatever arrives, only one address and no extra headers come out", async () => {
  const text = fc.oneof(fc.string({ unit: "binary" }), fc.constantFrom("a@b.co", "a@b.co, c@d.co", "a@b.co\r\nBcc: x@y.zz", "Name <a@b.co>", "Hi\r\nBcc: x@y.zz", "x".repeat(6000)));
  await fc.assert(fc.property(fc.oneof(fc.anything(), fc.record({ from: text, subject: text, body: text }), fc.record({ from: fc.constant("a@b.co"), subject: text, body: text })), (input) => {
    const m = readMail(input);
    if (!m) return;
    assert.ok(!/[\s,;<>]/.test(m.from) && m.from.split("@").length === 2);
    assert.ok(!/[\r\n\u2028\u2029]/.test(m.subject));
    assert.ok(m.subject && m.body && m.from.length <= LIMITS.from && m.subject.length <= LIMITS.subject && m.body.length <= LIMITS.body);
  }), { numRuns: 5000 });
  assert.deepEqual(readMail(good), good);
  assert.equal(readMail({ ...good, subject: "Hi\r\nBcc: x@y.zz" })?.subject, "Hi Bcc: x@y.zz");
  for (const from of ["", "me", "a@b", "a@b.co,c@d.co", "a b@c.co", "a@b..co"]) assert.equal(readMail({ ...good, from }), null, from);
});
test("gmail: the message arrives unchanged, whatever is in it", async () => {
  await fc.assert(fc.property(fc.string({ unit: "grapheme" }), fc.string({ unit: "grapheme" }), (subject, body) => {
    const url = new URL(gmailUrl("me@example.com", subject, body));
    assert.equal(url.host, "mail.google.com");
    assert.deepEqual(["to", "su", "body"].map((k) => url.searchParams.get(k)), ["me@example.com", subject, body]);
  }));
});
test("limit: never more than the maximum in any span, and people don't use up each other's", async () => {
  await fc.assert(fc.property(fc.array(fc.tuple(fc.constantFrom("a", "b"), fc.nat(400)), { maxLength: 80 }), (calls) => {
    const allow = limiter(3, 1000);
    const passed: Record<string, number[]> = { a: [], b: [] };
    let now = 0;
    for (const [who, wait] of calls) {
      now += wait;
      const recent = passed[who].filter((t) => now - t < 1000).length;
      assert.equal(allow(who, now), recent < 3);
      if (recent < 3) passed[who].push(now);
    }
  }));
});
