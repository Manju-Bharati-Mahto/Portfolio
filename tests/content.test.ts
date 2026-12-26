import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import * as fc from "fast-check";
import { cleanContent, folderAt, MEDIA_PATH, mediaRefs, safeMedia, safeUrl, type SiteContent } from "../src/lib/content.ts";
import { blobSha } from "../src/lib/server/gitsha.ts";
import { seal, unseal } from "../src/lib/server/session.ts";
import { TOUR_LENGTH, tourSteps } from "../src/config/tour.ts";

const file = new URL("../content/site.json", import.meta.url);
const site = JSON.parse(readFileSync(file, "utf8"));

test("content/site.json is already clean, so saving it unchanged changes nothing", () => {
  assert.deepEqual(cleanContent(site), site);
});

test("the Media library starts with the folders the site promises", () => {
  const c = cleanContent(site);
  assert.deepEqual(c.media.folders.map((f) => f.id), ["hackathons", "communities", "me", "university-team", "certifications"]);
  assert.ok(folderAt(c.media, ["hackathons"])!.folders.length >= 3);
  assert.equal(folderAt(c.media, ["nowhere"]), undefined);
  // Every certification has a card (a group of badges may have one each), and every card says what it taught.
  const cards = folderAt(c.media, ["certifications"])!.photos;
  assert.ok(cards.length >= c.certifications.length);
  assert.ok(cards.every((x) => x.src && x.story.includes("What I learned")));
});

test("links only ever point at the web, an email or this site", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,hi", "//evil.example", "/../etc/passwd", "vbscript:x", " JAVASCRIPT:alert(1)"]) assert.equal(safeUrl(bad), "", bad);
  for (const good of ["https://github.com/x", "mailto:me@example.com", "/resume.pdf"]) assert.equal(safeUrl(good), good);
  assert.equal(safeMedia("media/books/cover-1a2b3c4d.jpg", "image"), "media/books/cover-1a2b3c4d.jpg");
  assert.equal(safeMedia("media/books/notes-1a2b3c4d.pdf", "image"), "", "a PDF is not a picture");
  assert.equal(safeMedia("media/../site.json", "image"), "");
  assert.equal(safeMedia("http://insecure.example/a.jpg", "image"), "");
});

const anything = fc.letrec((tie) => ({
  value: fc.oneof({ depthSize: "small" }, fc.string(), fc.double(), fc.boolean(), fc.constant(null), fc.array(tie("value"), { maxLength: 4 }), fc.dictionary(fc.string({ maxLength: 12 }), tie("value"), { maxKeys: 5 })),
})).value;

/** Content shaped like the real thing, with hostile values mixed in. */
const hostile = fc.record({
  name: fc.oneof(fc.string(), fc.constant("\u0000bad\u0007name")),
  siteUrl: fc.oneof(fc.webUrl(), fc.constant("javascript:alert(1)"), fc.string()),
  socials: fc.array(fc.record({ id: fc.oneof(fc.constant("dup"), fc.string()), url: fc.oneof(fc.webUrl(), fc.string()) }), { maxLength: 5 }),
  media: fc.record({
    folders: fc.array(fc.record({ id: fc.constant("same"), name: fc.string(), photos: fc.array(fc.record({ src: fc.oneof(fc.string(), fc.constant("media/a/b-1.jpg"), fc.constant("media/../x.jpg")), title: fc.string() }), { maxLength: 3 }) }), { maxLength: 3 }),
  }),
  books: fc.array(fc.record({ title: fc.string(), shelf: fc.string(), rating: fc.oneof(fc.double(), fc.integer()), file: fc.string() }), { maxLength: 4 }),
  extra: anything,
});

function walk(value: unknown, visit: (key: string, v: unknown) => void, key = "") {
  if (Array.isArray(value)) value.forEach((v) => walk(v, visit, key));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, visit, k);
  else visit(key, value);
}

test("whatever arrives, cleaning never throws, is stable, and lets nothing unsafe through", async () => {
  await fc.assert(
    fc.property(fc.oneof(anything, hostile), (input) => {
      const once = cleanContent(input);
      assert.deepEqual(cleanContent(once), once, "cleaning twice changes nothing");
      assert.equal(typeof once.name, "string");
      assert.ok(!/[\u0000-\u001f]/.test(once.name));
      walk(once, (key, v) => {
        if (typeof v !== "string") return;
        if (/url$|^link$/i.test(key)) assert.ok(v === "" || /^(https?:|mailto:|\/(?!\/))/i.test(v), `${key}: ${v}`);
        if (["src", "cover", "file", "avatar"].includes(key)) assert.ok(v === "" || MEDIA_PATH.test(v) || v.startsWith("/") || v.startsWith("https://"), `${key}: ${v}`);
      });
      for (const list of [once.socials, once.media.folders, once.books]) {
        const ids = list.map((x) => x.id);
        assert.equal(new Set(ids).size, ids.length, "ids are unique");
      }
      for (const b of once.books) assert.ok(Number.isInteger(b.rating) && b.rating >= 0 && b.rating <= 5);
      for (const ref of mediaRefs(once)) assert.ok(MEDIA_PATH.test(ref) && !ref.includes(".."));
    }),
    { numRuns: 300 },
  );
});

test("mediaRefs finds every uploaded file, however deep", () => {
  const c = structuredClone(cleanContent(site)) as SiteContent;
  c.media.folders[0].folders[0].photos.push({ id: "p", src: "media/hackathons/x/stage-1.jpg", title: "", story: "" });
  c.books.push({ id: "b", shelf: "read", title: "T", author: "", about: "", review: "", rating: 0, cover: "media/books/t-1.jpg", file: "media/books/t-2.pdf" });
  assert.deepEqual([...mediaRefs(c)].sort(), ["media/books/t-1.jpg", "media/books/t-2.pdf", "media/hackathons/x/stage-1.jpg"]);
});

test("file versions match the ids git and GitHub give the same bytes", () => {
  const bytes = readFileSync(file);
  const git = execFileSync("git", ["hash-object", file.pathname], { encoding: "utf8" }).trim();
  assert.equal(blobSha(bytes), git);
});

test("a sign-in cookie only works unchanged, with the right key, before it expires", async () => {
  const secret = "s".repeat(40);
  const token = await seal({ login: "owner", exp: Date.now() + 60_000 }, secret);
  assert.deepEqual((await unseal(token, secret))?.login, "owner");
  assert.equal(await unseal(token, "t".repeat(40)), null, "another key");
  assert.equal(await unseal(token, secret, Date.now() + 120_000), null, "expired");
  const [payload, signature] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ login: "owner", exp: Date.now() + 9e12 })).toString("base64url");
  assert.equal(await unseal(`${forged}.${signature}`, secret), null, "a changed payload");
  assert.equal(await unseal(`${payload}.${signature}x`, secret), null, "a changed signature");
  await fc.assert(fc.asyncProperty(fc.string({ maxLength: 300 }), async (junk) => assert.equal(await unseal(junk, secret), null)), { numRuns: 200 });
});

test("the tour has as many steps as it says", () => {
  assert.equal(tourSteps().length, TOUR_LENGTH);
});

test("the résumé puts Parul University work first, then other projects, and the removed hackathons are gone", () => {
  const c = cleanContent(site);
  assert.equal(c.resume.experience[0].org, "Parul University");
  assert.ok(["Nerve", "Nerve Signal", "Curo"].every((n) => c.resume.experience[0].projects.some((p) => p.name === n)));
  assert.ok(c.resume.projects.some((p) => p.context.startsWith("Hackathon")));
  assert.ok(c.resume.education.length > 0);
  assert.doesNotMatch(JSON.stringify(c), /Launchpad|Solution Challenge|Upstox|Unstop/);
});

test("every skill points at projects that exist, and every project's skills show on it", () => {
  const c = cleanContent(site);
  const ids = new Set(c.projects.map((p) => p.id));
  assert.deepEqual(c.skills.map((g) => g.label), ["AI, Agents & Conversational Tech", "Languages & Databases", "Backend & Integrations", "Cloud & Deployment"]);
  for (const g of c.skills) for (const s of g.items) {
    assert.ok(s.projects.length > 0, `${s.name} is used somewhere`);
    for (const id of s.projects) assert.ok(ids.has(id), `${s.name}: no project "${id}"`);
  }
});
