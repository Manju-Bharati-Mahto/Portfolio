import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { HOME, destination, pageFor, toAddress } from "../src/lib/browser.ts";
import { another } from "../src/lib/another.ts";
import { quotes } from "../src/config/quotes.ts";
import { photoWallpapers } from "../src/config/themes.ts";
import { portfolio } from "../src/config/portfolio.data.ts";
import { PAGE_SIZE, readSearch, runsOf, searchMine, searchUrl, shares, weave, webResults, type Result } from "../src/lib/search.ts";

test("address bar: text that is not an address is searched for, and arrives unchanged", async () => {
  await fc.assert(fc.property(fc.string({ unit: "grapheme", maxLength: 60 }), (typed) => {
    const to = destination(typed);
    const page = pageFor(to);
    if (toAddress(typed) === null) assert.deepEqual(page, { kind: "search", q: typed.trim(), tab: "all", page: 1 });
    assert.ok(to === HOME || new URL(to).protocol === "https:");
  }), { numRuns: 3000 });
  for (const q of ["cats", "what is rag", "node.js", "C++", "javascript:alert(1)", "100% & more?"]) assert.equal(pageFor(destination(q)).kind, "search", q);
  assert.equal(pageFor(destination("nerve")).kind, "demo");
  assert.equal(pageFor(destination("thrivex.live")).kind, "site");
  assert.equal(pageFor(destination("")).kind, "home");
});
test("search address: survives a round trip, and a page number typed by hand stays in range", async () => {
  await fc.assert(fc.property(fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim() !== ""), fc.constantFrom("all", "images", "mine"), fc.integer({ min: 1, max: 1000 }), (q, tab, page) => {
    assert.deepEqual(readSearch(new URL(searchUrl({ q, tab, page } as Parameters<typeof searchUrl>[0]))), { q: q.trim(), tab, page });
  }));
  for (const bad of ["-4", "0", "1.5", "x", "1e99", "Infinity"]) {
    const { page } = readSearch(new URL(`https://lookabout.demo/search?q=a&page=${bad}`));
    assert.ok(Number.isInteger(page) && page >= 1 && page <= 1000);
  }
});
test("pages: turning them shows every result of both sources once, in order", async () => {
  await fc.assert(fc.property(fc.integer({ min: 0, max: 80 }), fc.integer({ min: 1, max: 40 }), (web, pages) => {
    let [w, k] = [0, 0];
    for (let p = 1; p <= pages; p++) {
      const s = shares(web, p);
      assert.deepEqual([s.webFrom, s.wikiFrom], [w, k]);
      assert.equal(s.webTo - s.webFrom + s.wikiTo - s.wikiFrom, PAGE_SIZE);
      [w, k] = [s.webTo, s.wikiTo];
    }
    assert.ok(w <= web);
  }));
});
test("mixing: no result is lost or repeated", async () => {
  const list = (name: string) => fc.nat(12).map((n) => Array.from({ length: n }, (_, i): Result => ({ title: [{ text: `${name} ${i}`, bold: false }], url: `https://${name}.com/${i}`, text: [], inside: false })));
  await fc.assert(fc.property(list("wiki"), list("web"), fc.constantFrom("wiki", "other"), (a, b, q) => {
    const out = weave(a, b, q);
    assert.equal(out.length, a.length + b.length);
    assert.deepEqual(out.filter((r) => a.includes(r)), a);
    assert.deepEqual(out.filter((r) => b.includes(r)), b);
  }));
});
test("snippets: outside HTML becomes plain text with bold matches", async () => {
  assert.deepEqual(runsOf('<b>An</b> <span class="searchmatch">Owl</span> &amp; a &#039;fox&#039; &lt;b&gt;'), [{ text: "An ", bold: false }, { text: "Owl", bold: true }, { text: " & a 'fox' <b>", bold: false }]);
  await fc.assert(fc.property(fc.string(), (s) => runsOf(s).every((r) => typeof r.text === "string")));
});
test("web results: only web addresses, no copies, no Wikipedia twice, nothing adult", async () => {
  const row = (url: string, title = "A cat page") => ({ url, title: [{ value: title, is_bold: false }], extract: [] });
  const out = webResults([row("https://www.a.com/x/"), row("http://a.com/x"), row("javascript:alert(1)"), row("nonsense"), row("https://en.wikipedia.org/wiki/Cat"), row("https://b.com", "Free porn"), row("https://c.com", "")], "cat");
  assert.deepEqual(out.map((r) => r.url), ["https://www.a.com/x/", "https://c.com/"]);
  assert.equal(out[1].title[0].text, "c.com");
});
test("this portfolio: every project is found by its own name", async () => {
  for (const p of portfolio.projects) assert.ok(searchMine(p.name).slice(0, 2).some((m) => m.project === p.id), p.name);
  const me = searchMine(portfolio.name);
  assert.equal(me[0].app, "about");
  for (const p of portfolio.projects) assert.ok(me.some((m) => m.project === p.id));
  assert.ok(searchMine("python").some((m) => m.project === "nerve"));
  assert.ok(searchMine("C").every((m) => m.app === "skills"));
  assert.deepEqual(searchMine("zebra crossing"), []);
  assert.deepEqual(searchMine("  "), []);
});
test("quote: never the same one twice in a row, and every other one can come up", async () => {
  await fc.assert(fc.property(fc.integer({ min: 2, max: 50 }), fc.integer({ min: -2, max: 55 }), fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }), (n, last, r) => {
    const at = another(n, last, r);
    assert.ok(Number.isInteger(at) && at >= 0 && at < n && at !== last);
  }));
  for (let last = 0; last < 5; last++) assert.equal(new Set([0, 1, 2, 3].map((i) => another(5, last, i / 4))).size, 4);
  for (const q of quotes) assert.ok(photoWallpapers.some((w) => w.id === q.photo));
});
