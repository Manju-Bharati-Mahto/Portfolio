import { AppError, database } from "@/lib/demos/nerveseo-format";
import { auditDraft, progressAt } from "@/lib/demos/nerveseo-optimizer-agents-run";
import type { AgentRunView } from "@/lib/demos/nerveseo-optimizer-agents-types";
import { runFingerprint } from "@/lib/demos/nerveseo-optimizer-agents-verify";
import { aiBrief, aiFix, type AiProposal, aiReview } from "@/lib/demos/nerveseo-optimizer-ai";
import { STATUS_LABEL, summarize } from "@/lib/demos/nerveseo-optimizer-analyze";
import { briefToMarkdown, researchBrief } from "@/lib/demos/nerveseo-optimizer-brief";
import type { CrawlRecord } from "@/lib/demos/nerveseo-optimizer-crawl-types";
import { applyFix } from "@/lib/demos/nerveseo-optimizer-fixes";
import { checkLinks, checkLive, importPage, loadSitemap, researchInputOf, runResearch } from "@/lib/demos/nerveseo-optimizer-research";
import { optimizerState } from "@/lib/demos/nerveseo-optimizer-seed";
import * as store from "@/lib/demos/nerveseo-optimizer-store";
import type { Brief, Fix, Report, ReportSummary } from "@/lib/demos/nerveseo-optimizer-types";
import { uid } from "../../../session";
import { act, type ActionResult, edit, now } from "../store";

export type { AiProposal };
export type ScoreChange = { before: number | null; after: number | null; summary: ReportSummary; notes: string[]; status: string };

const state = () => optimizerState(now());
const write = (next: store.OptimizerState) => edit((d) => ({ ...d, optimizer: { state: next } }));
const at = () => new Date().toISOString();
const note = (text: string, kind: store.RevisionKind) => ({ id: uid(), note: text.slice(0, 300), kind });
const change = (before: number | null, report: Report, notes: string[] = []): ScoreChange => ({ before, after: report.overall, summary: summarize(report), notes, status: STATUS_LABEL[report.status] });
/** Research and AI answers take a moment in the real app. A short wait keeps the buttons' busy state visible. */
const later = async <T,>(ms: number, run: () => T): Promise<ActionResult<T>> => {
  await new Promise((r) => setTimeout(r, ms));
  return act(run);
};

export function createDraftAction(input: { keyword: string; title?: string; body?: string; url?: string; importUrl?: string; db?: string; competitors?: string[] }) {
  return act(() => {
    if (!input.keyword.trim()) throw new AppError("Enter the primary keyword.");
    const db = database(input.db ?? "US").code;
    const id = uid();
    const stamp = { id, at: at(), revision: uid() };
    const competitors = input.competitors?.length ? { competitors: input.competitors } : {};
    if (input.importUrl) {
      const page = importPage(input.importUrl, input.keyword);
      write(store.createDraft(state(), { keyword: input.keyword, title: input.title || page.title, metaDescription: page.metaDescription, url: input.url || page.url, slug: page.slug, body: page.body, meta: { db, canonical: page.canonical, robots: page.robots, ...competitors } }, stamp));
    } else write(store.createDraft(state(), { keyword: input.keyword, title: input.title ?? "", body: input.body ?? "", url: input.url ?? "", meta: { db, robots: "index, follow", ...competitors } }, stamp));
    return { id };
  });
}

/** Saving while somebody types: keeps the fields, scores again and folds the edits into one history entry. */
export const saveDraftAction = (draftId: string, patch: store.DraftPatch) =>
  act(() => {
    const when = at();
    const r = store.updateDraft(state(), draftId, patch, when);
    write(store.maybeEditRevision(r.state, draftId, r.report, { id: uid(), at: when }));
    return { updatedAt: when, summary: summarize(r.report) };
  });

export const updateSettingsAction = (draftId: string, patch: store.DraftPatch, text = "Updated article settings") =>
  act(() => {
    const before = store.getDraft(state(), draftId).score;
    const r = store.updateDraft(state(), draftId, patch, at(), note(text, "edit"));
    write(r.state);
    return change(before, r.report);
  });

export const applyFixAction = (draftId: string, fix: Fix, label: string) =>
  act(() => {
    const s = state();
    const draft = store.getDraft(s, draftId);
    const before = store.reportFor(s, draft).overall;
    const r = applyFix(store.inputOf(draft), fix);
    if (!r.changed) throw new AppError(r.notes[0] ?? "This fix no longer applies to the current draft.");
    const done = store.updateDraft(s, draftId, r.draft, at(), note(`Applied: ${label}`, "fix"));
    write(done.state);
    return change(before, done.report, r.notes);
  });

/** Applies every fix that needs no decision, and scores again between the passes. */
export const applySafeFixesAction = (draftId: string) =>
  act(() => {
    let s = state();
    const first = store.reportFor(s, store.getDraft(s, draftId));
    let report = first;
    const applied: string[] = [];
    for (let pass = 0; pass < 3; pass++) {
      let cur = store.inputOf(store.getDraft(s, draftId));
      let changed = false;
      for (const o of report.findings.flatMap((f) => (f.fixes ?? []).filter((x) => x.safe && x.fix))) {
        const r = applyFix(cur, o.fix!);
        if (!r.changed) continue;
        cur = r.draft;
        changed = true;
        applied.push(o.label);
      }
      if (!changed) break;
      const next = store.updateDraft(s, draftId, cur, at());
      s = next.state;
      report = next.report;
    }
    if (!applied.length) throw new AppError("There are no safe fixes left to apply.");
    const r = store.addRevision(s, draftId, `Applied ${applied.length} safe fixes`, "fix", { id: uid(), at: at() });
    write(r.state);
    return { ...change(first.overall, r.report), applied };
  });

/** The AI version of a fix, to look at first. Nothing is changed yet. */
export const aiProposeAction = (draftId: string, feature: string, optionId: string) =>
  later(900, (): AiProposal => {
    const s = state();
    const draft = store.getDraft(s, draftId);
    const ai = store.reportFor(s, draft).findings.find((f) => f.feature === feature)?.fixes?.find((o) => o.id === optionId)?.ai;
    if (!ai) throw new AppError("That recommendation no longer applies. Refresh the page.");
    return aiFix(store.inputOf(draft), ai.task, ai.instruction, ai.target);
  });
export const aiRewriteSectionAction = (draftId: string, heading: string, instruction: string) =>
  later(900, (): AiProposal => {
    if (instruction.trim().length < 3) throw new AppError("Describe the change you want.");
    const task = heading === "__intro" ? "intro" : heading === "__conclusion" ? "conclusion" : "section";
    return aiFix(store.inputOf(store.getDraft(state(), draftId)), task, instruction.trim(), task === "section" ? heading : undefined);
  });

export const researchAction = (draftId: string, competitors?: string[]) =>
  later(1100, () => {
    let s = state();
    if (competitors) s = store.updateDraft(s, draftId, { meta: { competitors: competitors.filter(Boolean).slice(0, 10) } }, at()).state;
    const research = runResearch(researchInputOf(store.getDraft(s, draftId)));
    const read = research.competitors.filter((c) => !c.error).length;
    s = store.saveBundle(s, draftId, { research });
    write(store.addRevision(s, draftId, `SERP research: ${read} pages analyzed`, "research", { id: uid(), at: at() }).state);
    return { notes: research.notes, competitors: read };
  });

export const aiReviewAction = (draftId: string) =>
  later(1400, () => {
    const s = state();
    const draft = store.getDraft(s, draftId);
    const ai = aiReview(store.inputOf(draft), store.getBundle(s, draftId).research, store.reportFor(s, draft), at());
    const r = store.addRevision(store.saveBundle(s, draftId, { ai }), draftId, "Claude review", "research", { id: uid(), at: at() });
    write(r.state);
    return change(draft.score, r.report);
  });

export const checkLinksAction = (draftId: string) =>
  later(900, () => {
    const links = checkLinks(store.getDraft(state(), draftId));
    write(store.saveBundle(state(), draftId, { links }));
    return { checked: links.results.length, broken: links.results.filter((r) => r.error || (r.status ?? 0) >= 400).length };
  });
export const checkLiveAction = (draftId: string) =>
  later(800, () => {
    const live = checkLive(store.getDraft(state(), draftId));
    write(store.saveBundle(state(), draftId, { live }));
    return { status: live.status, error: live.error };
  });
export const loadSitemapAction = (draftId: string, url: string) =>
  later(700, () => {
    const pages = loadSitemap(url);
    write(store.updateDraft(state(), draftId, { meta: { sitePages: pages, sitemapUrl: url.trim() } }, at(), note(`Loaded ${pages.length} site pages from the sitemap`, "edit")).state);
    return { pages: pages.length };
  });

export const restoreRevisionAction = (draftId: string, revisionId: string) =>
  act(() => {
    const s = state();
    const before = store.getDraft(s, draftId).score;
    const r = store.updateDraft(s, draftId, store.revisionSnapshot(s, draftId, revisionId), at(), note("Restored an earlier revision", "restore"));
    write(r.state);
    return change(before, r.report);
  });
export const setChecklistAction = (draftId: string, key: string, value: boolean) =>
  act(() => {
    const draft = store.getDraft(state(), draftId);
    write(store.updateDraft(state(), draftId, { meta: { checklist: { ...(draft.meta.checklist ?? {}), [key]: value } } }, at()).state);
    return null;
  });

/** Publishing is refused while a blocker remains. */
export const publishAction = (draftId: string) =>
  act(() => {
    const s = state();
    const draft = store.getDraft(s, draftId);
    const report = store.reportFor(s, draft);
    if (report.blockers.length) throw new AppError(`Resolve ${report.blockers.length} publication blocker${report.blockers.length === 1 ? "" : "s"} first: ${report.blockers[0].message}`);
    const today = at().slice(0, 10);
    const dated = store.updateDraft(s, draftId, { meta: { publishedAt: draft.meta.publishedAt || today, modifiedAt: today } }, at()).state;
    write(store.addRevision(store.setStatus(dated, draftId, "published", at()), draftId, `Published (score ${report.overall ?? "n/a"}/10, ${STATUS_LABEL[report.status].toLowerCase()})`, "publish", { id: uid(), at: at() }).state);
    return { status: "published" };
  });
export const unpublishAction = (draftId: string) =>
  act(() => {
    write(store.addRevision(store.setStatus(state(), draftId, "draft", at()), draftId, "Moved back to draft", "edit", { id: uid(), at: at() }).state);
    return null;
  });
export const deleteDraftAction = (draftId: string) => act(() => (write(store.deleteDraft(state(), draftId)), null));
export const duplicateDraftAction = (draftId: string) =>
  act(() => {
    const id = uid();
    write(store.duplicateDraft(state(), draftId, { id, at: at(), revision: uid() }));
    return { id };
  });

/* ── Briefs ── */

export const generateBriefAction = (input: { keyword: string; db?: string; competitors?: string[]; audience?: string; useAi?: boolean }) =>
  later(1200, (): { id: string; brief: Brief } => {
    if (!input.keyword.trim()) throw new AppError("Enter a keyword or topic.");
    const db = database(input.db ?? "US").code;
    const research = runResearch({ keyword: input.keyword, db, competitors: input.competitors });
    const brief = input.useAi ? aiBrief(input.keyword.trim(), db, research, input.audience) : researchBrief(input.keyword.trim(), db, research);
    const id = uid();
    write(store.saveBrief(state(), { id, keyword: brief.keyword, db, brief, draftId: null, createdAt: at() }));
    return { id, brief };
  });
export const draftFromBriefAction = (briefId: string) =>
  act(() => {
    const b = store.getBrief(state(), briefId);
    const id = uid();
    const s = store.createDraft(state(), { keyword: b.keyword, title: b.brief.titleIdeas[0] ?? "", metaDescription: b.brief.metaDescription, body: briefToMarkdown(b.brief), brief: b.brief, meta: { db: b.db, funnel: b.brief.funnel, robots: "index, follow" } }, { id, at: at(), revision: uid() });
    write(store.linkBrief(s, briefId, id));
    return { id };
  });

/* ── Agent audit ── */

const STAGES_TOTAL = 52;
/** Works through the grid in small steps and writes the result at the end. Cancelling or deleting the draft stops it. */
function workOn(runId: string, done: number) {
  setTimeout(() => {
    const s = state();
    const run = s.runs.find((r) => r.id === runId);
    if (!run || !store.isActive(run)) return;
    if (done < STAGES_TOTAL) {
      write(store.putRun(s, { ...run, status: "running", startedAt: run.startedAt ?? at(), progress: progressAt(done) }));
      return workOn(runId, done + 4);
    }
    const draft = store.getDraft(s, run.draftId);
    const result = auditDraft(store.inputOf(draft), store.reportFor(s, draft), store.getBundle(s, draft.id), { id: runId, draftId: draft.id }, new Date(run.createdAt));
    write(store.putRun(s, { ...result, finishedAt: at() }));
  }, done ? 420 : 700);
}
export const startAgentAuditAction = (draftId: string) =>
  act(() => {
    const s = state();
    const draft = store.getDraft(s, draftId);
    const running = s.runs.find((r) => r.draftId === draftId && store.isActive(r));
    if (running) return { runId: running.id, existing: true };
    if (!draft.body.trim()) throw new AppError("The draft is empty: write or paste the article first.");
    const run: AgentRunView = { id: uid(), draftId, jobId: null, status: "queued", fingerprint: runFingerprint(store.inputOf(draft), store.getBundle(s, draftId)), progress: { ...progressAt(0), message: "Waiting for a worker" }, items: [], summary: null, error: null, createdAt: at(), startedAt: null, finishedAt: null };
    write(store.putRun(s, run));
    workOn(run.id, 0);
    return { runId: run.id, existing: false };
  });
export const cancelAgentAuditAction = (runId: string) =>
  act(() => {
    const run = state().runs.find((r) => r.id === runId);
    if (!run) throw new AppError("Run not found.");
    if (store.isActive(run)) write(store.putRun(state(), { ...run, status: "cancelled", finishedAt: at() }));
    return null;
  });

/* ── Live crawler ── */

export const saveCrawlAction = (crawl: CrawlRecord) => act(() => (write(store.saveCrawl(state(), crawl)), null));
export const deleteCrawlAction = (id: string) => act(() => (write(store.deleteCrawl(state(), id)), null));
export const openCrawl = (id: string) => state().crawls.find((c) => c.id === id) ?? null;
