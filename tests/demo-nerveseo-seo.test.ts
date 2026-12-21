import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import * as ai from "../src/lib/demos/nerveseo-ai-visibility-data.ts";
import { liveReport } from "../src/lib/demos/nerveseo-ai-visibility-live-report.ts";
import { botAccess, checkReadiness } from "../src/lib/demos/nerveseo-ai-visibility-readiness.ts";
import * as audit from "../src/lib/demos/nerveseo-backlinks-audit.ts";
import { getAudit, getLinkBuilding } from "../src/lib/demos/nerveseo-backlinks-data.ts";
import * as lb from "../src/lib/demos/nerveseo-backlinks-link-building.ts";
import { getBacklinkGap } from "../src/lib/demos/nerveseo-competitive-backlink-gap.ts";
import { getKeywordGap } from "../src/lib/demos/nerveseo-competitive-keyword-gap.ts";
import * as content from "../src/lib/demos/nerveseo-content-data.ts";
import { parseCsv } from "../src/lib/demos/nerveseo-csv.ts";
import * as data from "../src/lib/demos/nerveseo-data.ts";
import { domainLinkStats, keywordMetrics, serp } from "../src/lib/demos/nerveseo-engine.ts";
import { classifyQuery, rootDomain, safeUrl, toCsv } from "../src/lib/demos/nerveseo-format.ts";
import { clusterKeywords } from "../src/lib/demos/nerveseo-keywords-cluster.ts";
import * as lists from "../src/lib/demos/nerveseo-keywords-lists.ts";
import { getKeywordOverview } from "../src/lib/demos/nerveseo-keywords-overview.ts";
import * as local from "../src/lib/demos/nerveseo-local-data.ts";
import { auditDraft } from "../src/lib/demos/nerveseo-optimizer-agents-run.ts";
import { checkQuote, quoteCorpus } from "../src/lib/demos/nerveseo-optimizer-agents-verify.ts";
import { aiFix } from "../src/lib/demos/nerveseo-optimizer-ai.ts";
import { runCrawl } from "../src/lib/demos/nerveseo-optimizer-crawl-live.ts";
import { applyFix } from "../src/lib/demos/nerveseo-optimizer-fixes.ts";
import { optimizerState } from "../src/lib/demos/nerveseo-optimizer-seed.ts";
import * as opt from "../src/lib/demos/nerveseo-optimizer-store.ts";
import * as alerts from "../src/lib/demos/nerveseo-position-tracking-alerts.ts";
import * as track from "../src/lib/demos/nerveseo-position-tracking-data.ts";
import { ctrFor, keywordTraffic, keywordVisibility } from "../src/lib/demos/nerveseo-position-tracking-metrics.ts";
import { editProject, newProject } from "../src/lib/demos/nerveseo-projects.ts";
import { loadReportData } from "../src/lib/demos/nerveseo-reports-build.ts";
import * as reports from "../src/lib/demos/nerveseo-reports-data.ts";
import { marketOverview, personalVolatility } from "../src/lib/demos/nerveseo-sensor-data.ts";
import * as site from "../src/lib/demos/nerveseo-site-audit-data.ts";

const seed = data.seedSeo();
const riverside = data.getProject(seed, "riverside");
const drafts = optimizerState(seed);
const same = (a: unknown, b: unknown) => assert.equal(JSON.stringify(a), JSON.stringify(b));

test("Nerve Signal: the same question always gets the same numbers, in sensible ranges", async () => {
  await fc.assert(fc.property(fc.stringMatching(/^[a-z]{3,12}( [a-z]{3,10}){0,2}$/), fc.constantFrom("IN", "US", "GB"), (k, db) => {
    const m = keywordMetrics(k, db);
    same(m, keywordMetrics(k, db));
    assert.ok((m.volume ?? 0) >= 0 && (m.kd ?? 0) >= 0 && (m.kd ?? 0) <= 100);
    const rows = serp(k, db, { depth: 20 });
    assert.ok(rows.length <= 20 && rows.every((r, i) => r.position === i + 1));
  }), { numRuns: 40 });
  assert.ok(domainLinkStats("riversideuniversity.demo").authorityScore <= 100);
});

test("Nerve Signal: every name and address in the seed is invented", () => {
  const text = JSON.stringify({ ...seed, optimizer: drafts });
  for (const [, host] of text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) assert.match(host, /\.(demo|example)$|^schema\.org$|(^|\.)example\.(com|edu|org)$/, host);
  for (const [mail] of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) assert.match(mail, /\.(demo|example)$|@example\./, mail);
});

test("Nerve Signal: projects keep their own domain and reject bad ones", () => {
  const p = newProject(seed.projects, "p9", { name: "Acorn Books", domain: "https://www.acornbooks.example/shop", competitors: ["rival.example"] });
  assert.equal(p.domain, "acornbooks.example");
  assert.equal(editProject(p, { name: "Acorn" }).name, "Acorn");
  assert.throws(() => newProject(seed.projects, "p9", { name: "Again", domain: riverside.domain }));
  assert.throws(() => newProject(seed.projects, "p9", { name: "Bad", domain: "not a domain" }));
  assert.ok(seed.projects.every((x) => data.projectSummaries(seed, x).length > 0));
});

test("Nerve Signal: addresses and searches are read the safe way", async () => {
  assert.equal(rootDomain("https://blog.acorn.example/a?b=1"), "acorn.example");
  assert.equal(classifyQuery("mba fees").kind, "keyword");
  assert.equal(classifyQuery("acorn.example").kind, "domain");
  await fc.assert(fc.property(fc.string(), (s) => {
    try { assert.match(String(safeUrl(s)), /^https?:/); } catch (e) { assert.match(String(e), /URL/); }
  }));
  for (const bad of ["javascript:alert(1)", "https://me:secret@acorn.example/", "ftp://acorn.example"]) assert.throws(() => safeUrl(bad));
});

test("Nerve Signal: a downloaded table reads back the same and cannot start a formula", () => {
  assert.deepEqual(parseCsv(toCsv([["a", 'say "hi", ok'], ["two\nlines", 3]])), [["a", 'say "hi", ok'], ["two\nlines", "3"]]);
  for (const bad of ["=1+1", "@sum(a1)", "+cmd"]) assert.doesNotMatch(parseCsv(toCsv([[bad]]))[0][0], /^[=@+]/);
});

test("Nerve Signal: a crawl replays the same, and a comparison explains every change", () => {
  const all = site.listCrawls(seed.siteAudit, "riverside");
  assert.ok(all.length > 1);
  const [now, before] = all;
  same(site.pageTable(seed.siteAudit, now.id), site.pageTable(seed.siteAudit, now.id));
  const diff = site.diffCrawls(seed.siteAudit, before.id, now.id);
  for (const d of diff.values()) assert.equal(d.added.filter((a) => d.fixed.some((f) => f.url === a.url && f.detail === a.detail)).length, 0);
  assert.ok(all.every((c) => c.health == null || (c.health >= 0 && c.health <= 100)));
  const gone = site.dropCrawl(seed.siteAudit, now.id);
  assert.equal(site.listCrawls(gone, "riverside").length, all.length - 1);
});

test("Nerve Signal: keyword lists hold each word once", () => {
  let d = lists.createList(seed.keywords, "l9", "  Open day  ", "IN");
  d = lists.addToList(d, "l9", ["Open Day", "open day", "campus tour"]).data;
  assert.equal(lists.listItems(d, "l9").length, 2);
  d = lists.removeFromList(d, "l9", ["campus tour"]).data;
  assert.equal(lists.listItems(d, "l9").length, 1);
  assert.ok(!lists.listLists(lists.deleteList(d, "l9")).some((l) => l.id === "l9"));
});

test("Nerve Signal: grouping never loses or repeats a keyword", () => {
  const items = ["mba fees", "mba admission", "mba eligibility", "bba course", "bba fees", "hostel fees"].map((keyword) => ({ keyword, volume: keywordMetrics(keyword, "IN").volume, kd: 30 }));
  for (const s of ["loose", "medium", "strict"] as const) {
    const words = clusterKeywords(items as Parameters<typeof clusterKeywords>[0], "IN", s).flatMap((c) => c.keywords.map((i) => i.keyword));
    assert.deepEqual([...words].sort(), items.map((i) => i.keyword).sort());
  }
});

test("Nerve Signal: a project about another subject is not put in the results", () => {
  const rows = getKeywordOverview("mba admission", "IN", ["planwise.example", "riversideuniversity.demo"]).serp;
  assert.ok(!rows.some((r) => r.domain === "planwise.example"));
});

test("Nerve Signal: a higher place never brings less traffic or visibility", () => {
  for (let p = 1; p < 100; p++) {
    assert.ok(ctrFor(p) >= ctrFor(p + 1));
    assert.ok(keywordVisibility(p) >= keywordVisibility(p + 1));
  }
  assert.equal(keywordVisibility(null), 0);
  assert.ok((keywordTraffic(1, 1000) ?? 0) <= 1000);
});

test("Nerve Signal: tracked keywords, tags and checks stay in step", () => {
  const before = track.listKeywords(seed.positionTracking, "riverside").length;
  const { data: more, added } = track.addKeywords(seed.positionTracking, "riverside", [{ keyword: "Night Classes Pune", tags: ["evening"] }, { keyword: "night classes pune", tags: [] }]);
  assert.equal(added, 1);
  const row = track.listKeywords(more, "riverside").find((k) => k.keyword === "night classes pune")!;
  assert.equal(track.listKeywords(more, "riverside").length, before + 1);
  assert.ok(track.listTags(more, "riverside").some((t) => t.name === "evening"));
  assert.equal(track.listKeywords(track.removeKeywords(more, "riverside", [row.id]), "riverside").length, before);
  assert.equal(track.getCampaign(track.deleteCampaign(more, "riverside"), "riverside"), null);
});

test("Nerve Signal: an alert rule can be switched off and removed", () => {
  const rule = alerts.listRules(seed)[0];
  assert.equal(alerts.listRules(alerts.setRuleEnabled(seed, rule.id, false)).find((r) => r.id === rule.id)!.enabled, false);
  assert.ok(!alerts.listRules(alerts.deleteRule(seed, rule.id)).some((r) => r.id === rule.id));
});

test("Nerve Signal: the draft score stays in range and a blocked draft is never ready", () => {
  for (const d of drafts.drafts) {
    const r = opt.reportFor(drafts, d);
    assert.ok(r.overall == null || (r.overall >= 0 && r.overall <= 100));
    if (r.blockers.length) assert.notEqual(r.status, "ready");
  }
});

test("Nerve Signal: a suggested section is added to the text, and a draft can be copied and deleted", () => {
  const draft = drafts.drafts[0];
  const proposal = aiFix(opt.inputOf(draft), "section", "Write a section about the campus", "Campus life");
  const done = applyFix(opt.inputOf(draft), proposal.options[0].fix!);
  assert.ok(done.changed && done.draft.body.length > draft.body.length);
  assert.equal(done.draft.title, draft.title);
  const copy = opt.duplicateDraft(drafts, draft.id, { id: "copy", at: new Date().toISOString(), revision: "rev" });
  assert.equal(copy.drafts.length, drafts.drafts.length + 1);
  assert.equal(opt.deleteDraft(copy, "copy").drafts.length, drafts.drafts.length);
});

test("Nerve Signal: the agents may only quote what the article says", () => {
  const draft = drafts.drafts[0];
  const run = auditDraft(opt.inputOf(draft), opt.reportFor(drafts, draft), opt.getBundle(drafts, draft.id), { id: "run9", draftId: draft.id }, new Date());
  assert.equal(run.draftId, draft.id);
  const corpus = quoteCorpus(opt.inputOf(draft));
  assert.equal(checkQuote(corpus, "this sentence is not anywhere in the article").result, "fabricated");
});

test("Nerve Signal: the live crawler stops at its page limit", () => {
  const c = runCrawl("c9", "riversideonline.demo", 10, new Date(), 20);
  assert.ok(c.pages.length > 0 && c.pages.length <= 10);
  assert.equal(new Set(c.pages.map((p) => p.url)).size, c.pages.length);
});

test("Nerve Signal: an idea marked as done leaves the open list", () => {
  const run = content.latestRun(seed, "riverside")!;
  const row = content.runResults(seed, riverside, run).find((r) => content.openIdeas(seed, r).length)!;
  const idea = content.openIdeas(seed, row)[0];
  const next = content.setIdeaDone(seed, row.target_id, idea.id, true);
  assert.equal(content.openIdeas(next, row).length, content.openIdeas(seed, row).length - 1);
  same(content.setIdeaDone(next, row.target_id, idea.id, false).content, seed.content);
});

test("Nerve Signal: gap reports count each item in its own group", () => {
  const three = ["coursenest.example", "learnwell.example", "openlecture.example"];
  const gap = getKeywordGap(three, "US", "organic");
  assert.equal(new Set(gap.rows.map((r) => r.keyword)).size, gap.rows.length);
  const links = getBacklinkGap(three);
  assert.equal(new Set(links.rows.map((r) => r.domain)).size, links.rows.length);
});

test("Nerve Signal: a disavowed domain is in the file, and taking it back removes it", () => {
  const a = getAudit(seed, "riverside");
  const row = audit.listAuditDomains(riverside, a).find((r) => !r.list)!;
  const { next, count } = audit.setDomainsList(a, [row.domain], "disavow");
  assert.equal(count, 1);
  const listed = audit.listAuditDomains(riverside, next).filter((r) => r.list === "disavow");
  assert.match(audit.disavowText(riverside.domain, listed), new RegExp(`^domain:${row.domain.replace(/\./g, "\\.")}$`, "m"));
  const back = audit.setDomainsList(next, [row.domain], null).next;
  assert.ok(!audit.listAuditDomains(riverside, back).some((r) => r.domain === row.domain && r.list === "disavow"));
});

test("Nerve Signal: link building keeps each link once and checks it", () => {
  const s = getLinkBuilding(seed, "riverside");
  const more = lb.addLink(s, riverside, "link9", { sourceUrl: "https://learnwell.example/blog/open-day" });
  assert.equal(more.links.length, s.links.length + 1);
  assert.throws(() => lb.addLink(more, riverside, "link10", { sourceUrl: "https://learnwell.example/blog/open-day" }));
  assert.throws(() => lb.addLink(s, riverside, "link11", { sourceUrl: "not a link" }));
  assert.equal(lb.removeLink(lb.recordCheck(more, "link9", riverside.domain), "link9").links.length, s.links.length);
});

test("Nerve Signal: a map scan covers the whole grid and keeps its settings in range", () => {
  const profile = local.getProfile(seed, "riverside")!;
  const scan = local.newScan(seed, riverside, profile, "s9", { keywords: ["university near me"], grid: 5, radiusKm: 3 });
  const grid = local.scanGrid(riverside, profile, scan);
  same(grid, local.scanGrid(riverside, profile, scan));
  assert.equal(grid[0].cells.length, 25);
  assert.ok(grid[0].cells.every((c) => c.rank == null || (c.rank >= 1 && c.rank <= 20)));
  assert.throws(() => local.checkSettings({ keywords: [], grid: 5, radiusKm: 3 }));
  const kept = local.listScans(seed, "riverside");
  assert.equal(local.listScans(local.removeScan(seed, "riverside", kept[0].id), "riverside").length, kept.length - 1);
});

test("Nerve Signal: AI answers are repeatable and each question is tracked once", () => {
  const ctx = ai.aiContextFor(seed, riverside);
  const prompts = ai.listPrompts(seed, "riverside");
  same(ai.collectAnswers(ctx, ["best university in pune"], ["chatgpt"], 3, "x", "2026-01-01T00:00:00Z"), ai.collectAnswers(ctx, ["best university in pune"], ["chatgpt"], 3, "x", "2026-01-01T00:00:00Z"));
  assert.deepEqual(ai.freshPrompts(prompts, [`  ${prompts[0].prompt.toUpperCase()}? `]), []);
  const r = liveReport(ctx, prompts, ai.liveResults(seed, "riverside"));
  assert.ok(r);
  assert.ok(ai.latestAiVisibility(seed, riverside));
});

test("Nerve Signal: robots.txt rules decide which AI crawlers may read the site", () => {
  const access = botAccess("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /");
  assert.equal(access.filter((b) => b.status === "blocked").length, 1);
  assert.ok(botAccess(null).every((b) => b.status === "allowed"));
  same(checkReadiness(riverside.domain), checkReadiness(riverside.domain));
});

test("Nerve Signal: disconnecting Google clears every project, and connecting brings it back empty", () => {
  const off = local.disconnectGoogle(seed);
  assert.equal(data.linkedGoogleProjects(off), 0);
  assert.ok(local.connectGoogle(off));
});

test("Nerve Signal: volatility stays between 0 and 10", () => {
  for (const device of ["desktop", "mobile"] as const) {
    const m = marketOverview("IN", device);
    same(m, marketOverview("IN", device));
    assert.ok(m.series.length >= 30 && m.series.every((d) => d.score >= 0 && d.score <= 10));
  }
  assert.ok(personalVolatility(seed));
});

test("Nerve Signal: reports can be built, copied and deleted, and all four kinds open", () => {
  const all = reports.listReports(seed.reports, seed.projects);
  assert.equal(new Set(all.map((r) => r.template)).size, 4);
  for (const r of all) assert.ok(loadReportData(seed, r));
  const { template, title, subject, db, project_id, sections, branding } = all[0];
  const input = { template, title, subject, db, project_id, competitors: [], sections, branding };
  const more = reports.addReport(seed.reports, seed.projects, "r9", { ...input, title: "Spring review" });
  assert.equal(reports.findReport(more, seed.projects, "r9")!.title, "Spring review");
  assert.equal(reports.copyReport(more, "r9", "r10").saved.length, all.length + 2);
  assert.equal(reports.removeReport(more, "r9").saved.length, all.length);
  assert.throws(() => reports.addReport(seed.reports, seed.projects, "r9", { ...input, sections: [] }));
});

test("Nerve Signal: schedules and notices", () => {
  const s = data.projectSchedules(seed, "riverside")[0];
  const off = data.putSchedule(seed, { project_id: s.project_id, kind: s.kind, enabled: false });
  assert.equal(data.projectSchedules(off, "riverside").length, data.projectSchedules(seed, "riverside").length);
  assert.equal(data.scheduleCounts(off).enabled, data.scheduleCounts(seed).enabled - Number(s.enabled));
});
