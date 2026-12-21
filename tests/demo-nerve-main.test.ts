import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { iso } from "../src/lib/demos/dates.ts";
import { UNKNOWN, askDocs, writeNewsletter } from "../src/lib/demos/nerve-main-docs.ts";
import { seedMain } from "../src/lib/demos/nerve-main-seed.ts";
import { budgetProblem, normalisePageHandle, parseCampaignSheet, parseInventorySheet, readCsv, toBudget } from "../src/lib/demos/nerve-main-sheet.ts";
import { VIDEO_STEPS, activityFeed, editorLog, searchWorkflow, stepVideo, workflowKpis, type VideoAction } from "../src/lib/demos/nerve-main-video.ts";

const TODAY = iso(new Date());
const data = seedMain(TODAY);
const day = fc.integer({ min: 0, max: 1500 }).map((n) => iso(new Date(2025, 0, 1 + n)));
const boss = { id: "u1", name: "Nandini Bose", role: "manager" as const };
const people = data.users.map((u) => ({ id: u.id, name: u.full_name }));

test("every link inside the seed points at something that exists, on any day", async () => {
  await fc.assert(fc.property(day, (today) => {
    const d = seedMain(today);
    for (const list of [d.users, d.entries, d.pages, d.creators, d.campaigns, d.posts, d.videos, d.events]) assert.equal(new Set(list.map((x) => x.id)).size, list.length);
    const pages = new Map(d.pages.map((p) => [p.id, p])), creators = new Map(d.creators.map((c) => [c.id, c])), users = new Set(d.users.map((u) => u.id));
    for (const c of d.campaigns) {
      assert.ok(c.startDate < c.endDate);
      for (const id of c.assignedPageIds) assert.equal(pages.get(id)?.portal, c.portal, `${c.name} uses a page of its own portal`);
      for (const id of c.assignedCreatorIds) assert.equal(creators.get(id)?.portal, c.portal, `${c.name} uses a creator of its own portal`);
    }
    for (const p of d.posts) assert.ok(p.date <= today, "nothing was posted in the future");
    for (const v of d.videos) { assert.ok(users.has(v.editorId)); for (const id of v.socialPageIds ?? []) assert.ok(pages.has(id)); }
    for (const e of d.events) if (e.assignedEditorId) assert.ok(users.has(e.assignedEditorId));
  }), { numRuns: 40 });
});

test("the seed uses invented addresses only", () => {
  const found = JSON.stringify(data).match(/[\w.]+@[\w.]+/g) ?? [];
  assert.ok(found.length > 20);
  for (const mail of found) assert.match(mail, /\.demo$/);
});

test("a video only moves along the allowed steps and each move leaves one line", async () => {
  await fc.assert(fc.property(fc.constantFrom(...data.videos), fc.array(fc.constantFrom(...(Object.keys(VIDEO_STEPS) as VideoAction[])), { maxLength: 12 }), (start, steps) => {
    let video = { ...start, socialPageIds: ["page-1"] };
    for (const step of steps) {
      const rule = VIDEO_STEPS[step];
      const go = () => stepVideo(video, step, boss, "2026-12-20T10:00:00.000Z", step === "schedule" ? "2026-12-24T10:00:00.000Z" : "Trim the intro");
      if (!rule.from.includes(video.status)) { assert.throws(go); continue; }
      const next = go();
      assert.equal(next.status, rule.to);
      assert.equal(next.activity.length, video.activity.length + 1);
      video = { ...next, socialPageIds: ["page-1"] };
    }
  }));
});

test("sending back needs a reason and approving needs a page", () => {
  const waiting = data.videos.find((v) => v.status === "under_review")!;
  assert.throws(() => stepVideo(waiting, "reject", boss, "2026-12-20T10:00:00.000Z", "  "), /reason/);
  assert.throws(() => stepVideo({ ...waiting, socialPageIds: [] }, "approve", boss, "2026-12-20T10:00:00.000Z"), /publishing page/);
});

test("the video numbers agree with the lists they count", () => {
  const k = workflowKpis(data.videos, data.events, people);
  const count = (status: string) => searchWorkflow(data.videos, data.events, people, { status } as never).videos.length;
  assert.equal(k.totalVideos, data.videos.length);
  assert.equal(k.publishedVideos, count("published"));
  assert.equal(k.underReviewVideos, count("under_review"));
  assert.equal(k.uploadedVideos + k.underReviewVideos + k.approvedVideos + k.scheduledVideos + k.rejectedVideos + k.inRevisionVideos + k.publishedVideos, k.totalVideos);
  assert.equal(k.videosByEditor.reduce((n, row) => n + row.count, 0), k.totalVideos);
  assert.equal(activityFeed(data.videos, data.events).length, [...data.videos, ...data.events].reduce((n, x) => n + x.activity.length, 0));
  assert.ok(editorLog(data.videos, people));
});

test("search finds a video by its title and nothing for nonsense", () => {
  for (const v of data.videos) assert.ok(searchWorkflow(data.videos, data.events, people, { q: v.title }).videos.some((x) => x.id === v.id));
  assert.deepEqual(searchWorkflow(data.videos, data.events, people, { q: "zzqx" }), { videos: [], events: [] });
});

test("Ask AI only quotes its documents, names them, and says when it doesn't know", async () => {
  const said = new Set(data.docs.flatMap((d) => d.passages.map((p) => p.text)));
  for (const d of data.docs) for (const p of d.passages) {
    const reply = askDocs(data.docs, p.text);
    assert.ok(reply.sources.some((s) => s.filename === d.filename && s.page === p.page));
  }
  await fc.assert(fc.property(fc.string(), (q) => {
    const { answer, sources } = askDocs(data.docs, q);
    if (!sources.length) assert.equal(answer, UNKNOWN);
    else assert.ok([...said].some((text) => answer.includes(text)));
  }));
  assert.equal(askDocs(data.docs, "Who won the cricket world cup in 1983?").answer, UNKNOWN);
});

test("a newsletter holds every entry it was given and nothing when there are none", () => {
  const text = writeNewsletter(data.entries, "", "This month");
  for (const e of data.entries) assert.ok(text.includes(e.title));
  assert.equal(writeNewsletter([], "", "This month"), "");
});

test("CSV survives quotes, commas and line breaks", async () => {
  const cell = fc.string({ minLength: 1 }).filter((s) => s.trim() === s && !s.includes("\r"));
  await fc.assert(fc.property(fc.array(fc.tuple(cell, cell), { minLength: 1 }), (rows) => {
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    assert.deepEqual(readCsv(csv), rows);
  }));
});

test("import sheets are read into campaigns and pages", () => {
  const { campaigns } = parseCampaignSheet("Campaign name,Start date,State,Goal,Posts,Stories,Reels,Variant,Page,Live post links\nSpring Open Day,08/03/2027,Gujarat,Visits,6,4,4,Garden,surat.stories.demo,\n,,,,,,,Labs,river.city.now.demo,");
  assert.equal(campaigns.length, 1);
  assert.equal(campaigns[0].startDate, "2027-03-08");
  assert.deepEqual(campaigns[0].pages.map((p) => p.handle), ["surat.stories.demo", "river.city.now.demo"]);
  const { pages } = parseInventorySheet("Inventory,Posts Done,Social Media Pages\n,,Gujarat Social Media Pages\n12 P + 6 S,0,bhavnagar.breeze.demo");
  assert.equal(pages.length, 1);
});

test("budgets and page names are checked before they are saved", () => {
  assert.ok(budgetProblem("Posts", -1));
  assert.equal(budgetProblem("Posts", toBudget("12")), null);
  assert.equal(normalisePageHandle("instagram", "https://www.instagram.com/river.city.now.demo/").handle, "river.city.now.demo");
  assert.equal(normalisePageHandle("instagram", "not a handle!").ok, false);
});
