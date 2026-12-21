import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { demoIds, demos, demoUrl, findAccount } from "../src/config/demos.ts";
import { HOME, goTo, pageFor, pretty, step, swap, toAddress, type Trail } from "../src/lib/browser.ts";

test("address: only the home page or https can come out, whatever is typed", async () => {
  const nasty = fc.constantFrom("javascript:alert(1)", " JavaScript:alert(1)", "java\nscript:alert(1)", "data:text/html,x", "file:///etc/passwd", "blob:https://a.com/1", "vbscript:x", "ftp://a.com", "https://user:pass@a.com");
  await fc.assert(fc.property(fc.oneof(fc.string(), fc.webUrl(), nasty), (typed) => {
    const a = toAddress(typed);
    assert.ok(a === null || a === HOME || new URL(a).protocol === "https:");
  }), { numRuns: 3000 });
  await fc.assert(fc.property(nasty, (typed) => assert.equal(toAddress(typed), null)));
});
test("address: everyday typing works", async () => {
  assert.equal(toAddress(""), HOME);
  assert.equal(toAddress("goa.paruluniversity.ac.in"), "https://goa.paruluniversity.ac.in/");
  assert.equal(toAddress("http://thrivex.live/about"), "https://thrivex.live/about");
  assert.equal(toAddress("example.com:8443/x"), "https://example.com:8443/x");
  assert.equal(toAddress("Nerve"), "https://nerve.demo/");
  assert.equal(toAddress("what is rag"), null);
  assert.equal(pretty("https://thrivex.live/"), "thrivex.live");
});
test("pages: demos, live sites, refusing sites and this site itself are told apart", async () => {
  for (const id of demoIds) assert.deepEqual(pageFor(demoUrl(id, "/x")), { kind: "demo", demo: id, path: "/x" });
  assert.equal(pageFor("https://thrivex.live").kind, "site");
  assert.equal(pageFor("https://nerve.paruluniversity.ac.in").kind, "outside");
  assert.equal(pageFor("https://www.linkedin.com/in/x").kind, "outside");
  assert.equal(pageFor("https://notgithub.com").kind, "site");
  assert.equal(pageFor("https://me.dev/a", "me.dev").kind, "error");
  assert.equal(pageFor("https://nope.demo").kind, "error");
});
test("history: the pointer is always on a real stop, and back undoes a visit", async () => {
  const act = fc.oneof(fc.constant("back"), fc.constant("forward"), fc.webUrl(), fc.webUrl().map((u) => `swap ${u}`));
  await fc.assert(fc.property(fc.array(act, { maxLength: 120 }), (acts) => {
    let t: Trail = { stops: [HOME], at: 0 };
    for (const a of acts) {
      const before = t;
      t = a === "back" ? step(t, -1) : a === "forward" ? step(t, 1) : a.startsWith("swap ") ? swap(t, a.slice(5)) : goTo(t, a);
      assert.ok(t.at >= 0 && t.at < t.stops.length && t.stops.length <= 50);
      if (a.startsWith("http") && before.stops[before.at] !== a) assert.equal(step(t, -1).stops[step(t, -1).at], before.stops[before.at]);
    }
  }));
});
test("demo logins: each works in its own demo only, and no demo address is a real domain", async () => {
  for (const id of demoIds) {
    assert.ok(demos[id].host.endsWith(".demo"));
    for (const a of demos[id].accounts) {
      assert.equal(findAccount(id, ` ${a.email.toUpperCase()} `, a.password), a);
      assert.equal(findAccount(id, a.email, `${a.password} `), undefined);
      for (const other of demoIds) if (other !== id) assert.equal(findAccount(other, a.email, a.password), undefined);
    }
  }
});

test("Nerve offers the requested workspaces", async () => {
  assert.deepEqual(demos.nerve.accounts.map(a => [a.role,a.start]), [
    ["Super Admin","/super-admin/overview"],
    ["Brand User","/branding/dashboard"],
    ["Media Admin","/media/home"],
    ["Outreach Manager","/outreach/dashboard"],
    ["Content Lead","/content/dashboard"],
    ["Branding Admin","/branding/dashboard"],
    ["Branding Member","/branding/user"],
    ["Brand Operations","/branding/ops/dashboard"],
    ["Design Admin","/design/dashboard"],
    ["Designer","/design/user"],
    ["Content Head","/content/desk"],
    ["Content Writer","/content/desk/my-work"],
  ]);
});
