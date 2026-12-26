import assert from "node:assert/strict";
import { test } from "node:test";
import { portfolio } from "../src/config/portfolio.data.ts";

test("every project has a brief a recruiter can read in about twenty seconds", () => {
  for (const p of portfolio.projects) {
    const { did, highlights, tech } = p.brief;
    assert.ok(did.length >= 20 && did.length <= 160, `${p.id}: what I did is ${did.length} characters`);
    assert.ok(highlights.length >= 2 && highlights.length <= 4, `${p.id}: ${highlights.length} highlights`);
    for (const h of highlights) assert.ok(h.length >= 15 && h.length <= 140, `${p.id}: "${h}" is ${h.length} characters`);
    assert.ok(tech.length >= 4 && tech.length <= 17, `${p.id}: ${tech.length} tags`);
    assert.equal(new Set(tech.map((t) => t.toLowerCase())).size, tech.length, `${p.id}: a tag is repeated`);
    for (const t of tech) assert.ok(t.trim() === t && t.length > 0 && t.length <= 28, `${p.id}: tag "${t}"`);
  }
});

test("a brief never repeats the folder's one-line tagline as its first sentence", () => {
  for (const p of portfolio.projects) assert.notEqual(p.brief.did, p.tagline, p.id);
});
