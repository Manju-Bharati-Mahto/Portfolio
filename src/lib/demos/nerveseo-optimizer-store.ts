import { analyze, summarize } from "./nerveseo-optimizer-analyze.ts";
import type { AgentRunView } from "./nerveseo-optimizer-agents-types.ts";
import type { OtherDraft } from "./nerveseo-optimizer-context.ts";
import type { CrawlListItem, CrawlRecord } from "./nerveseo-optimizer-crawl-types.ts";
import type { StudioDoc } from "./nerveseo-optimizer-studio-types.ts";
import { AppError, normalizeKeyword } from "./nerveseo-format.ts";
import { aiFresh } from "./nerveseo-optimizer-hash.ts";
import type { Brief, Draft, DraftInput, DraftMeta, Report, ReportSummary, ResearchBundle } from "./nerveseo-optimizer-types.ts";

/** Drafts, change history, research, briefs, agent runs, crawls and checked texts, with the rules for changing them. */

export const MAX_BODY = 200_000;
export const MAX_DRAFTS = 500;
export const MAX_REVISIONS = 200;
const MAX_BRIEFS = 100;
const MAX_RUNS = 20;
export const MAX_CRAWLS = 20;
const EDIT_WINDOW = 10 * 60_000;

export type RevisionKind = "create" | "edit" | "fix" | "restore" | "publish" | "research";
export type Revision = { id: string; note: string; kind: RevisionKind; score: number | null; summary: Partial<ReportSummary>; createdAt: string };
type SavedRevision = Revision & { draftId: string; snapshot: DraftInput };
export type BriefRow = { id: string; keyword: string; db: string; brief: Brief; draftId: string | null; createdAt: string };
export type DraftPatch = Partial<Omit<DraftInput, "meta">> & { meta?: Partial<DraftMeta> };
export type StoredDraft = Draft & { summary: Partial<ReportSummary> };
export type DraftListItem = { id: string; title: string; keyword: string; status: Draft["status"]; score: number | null; baselineScore: number | null; summary: Partial<ReportSummary>; updatedAt: string; words: number };

export interface OptimizerState {
  drafts: StoredDraft[];
  bundles: Record<string, ResearchBundle>;
  revisions: SavedRevision[];
  briefs: BriefRow[];
  runs: AgentRunView[];
  crawls: CrawlRecord[];
  docs: StudioDoc[];
}
export const emptyState = (): OptimizerState => ({ drafts: [], bundles: {}, revisions: [], briefs: [], runs: [], crawls: [], docs: [] });

const NO_BUNDLE: ResearchBundle = { research: null, ai: null, links: null, live: null };
/** Newest first. Two records of the same moment keep the order they were added in, last one first. */
const newest = <T,>(rows: T[], at: (r: T) => string) => rows.map((r, i) => ({ r, i })).sort((a, b) => at(b.r).localeCompare(at(a.r)) || b.i - a.i).map((x) => x.r);

export const inputOf = (d: DraftInput): DraftInput => ({ title: d.title, keyword: d.keyword, keywords: d.keywords, metaDescription: d.metaDescription, slug: d.slug, url: d.url, body: d.body, meta: d.meta });

export function getDraft(s: OptimizerState, id: string): StoredDraft {
  const d = s.drafts.find((x) => x.id === id);
  if (!d) throw new AppError("Draft not found.");
  return d;
}
export const draftsByDate = (s: OptimizerState) => newest(s.drafts, (d) => d.updatedAt);
export const listDrafts = (s: OptimizerState): DraftListItem[] =>
  draftsByDate(s).map((d) => ({ id: d.id, title: d.title, keyword: d.keyword, status: d.status, score: d.score, baselineScore: d.baselineScore, summary: d.summary, updatedAt: d.updatedAt, words: d.body.trim() ? d.body.trim().split(/\s+/).length : 0 }));
export const otherDrafts = (s: OptimizerState, exceptId: string): OtherDraft[] => draftsByDate(s).filter((d) => d.id !== exceptId).slice(0, 300).map(({ id, title, keyword, slug, url }) => ({ id, title, keyword, slug, url }));
export const getBundle = (s: OptimizerState, id: string): ResearchBundle => s.bundles[id] ?? NO_BUNDLE;
export const saveBundle = (s: OptimizerState, id: string, patch: Partial<ResearchBundle>): OptimizerState => ({ ...s, bundles: { ...s.bundles, [id]: { ...getBundle(s, id), ...patch } } });

/** Scores a draft with its research and the other drafts. An AI review of an older text is left out. */
export function reportFor(s: OptimizerState, draft: Draft, at = new Date()): Report {
  const b = getBundle(s, draft.id);
  return analyze(inputOf(draft), { ...b, ai: aiFresh(b.ai, draft.body) ? b.ai : null, others: otherDrafts(s, draft.id), now: at });
}

/* ── Changes. Each takes the state and gives a new one back. ── */

type Stamp = { id: string; at: string };
const putDraft = (s: OptimizerState, d: StoredDraft): OptimizerState => ({ ...s, drafts: s.drafts.map((x) => (x.id === d.id ? d : x)) });
const scored = (d: StoredDraft, r: Report): StoredDraft => ({ ...d, score: r.overall, baselineScore: d.baselineScore ?? r.overall, summary: summarize(r) });

function checkPatch(p: DraftPatch) {
  if ((p.body?.length ?? 0) > MAX_BODY) throw new AppError("The draft is too long (200,000 characters max).");
  if ((p.title?.length ?? 0) > 300) throw new AppError("The title is too long (300 characters max).");
  if ((p.keyword?.length ?? 0) > 120) throw new AppError("The keyword is too long (120 characters max).");
  if ((p.metaDescription?.length ?? 0) > 400) throw new AppError("The meta description is too long (400 characters max).");
  if ((p.keywords?.length ?? 0) > 10) throw new AppError("Add up to 10 secondary keywords.");
  if ((p.meta?.schema?.length ?? 0) > 60_000) throw new AppError("The JSON-LD is too long (60,000 characters max).");
}

export function addRevision(s: OptimizerState, draftId: string, note: string, kind: RevisionKind, stamp: Stamp, given?: Report): { state: OptimizerState; report: Report } {
  const draft = getDraft(s, draftId);
  const report = given ?? reportFor(s, draft, new Date(stamp.at));
  const rev: SavedRevision = { id: stamp.id, draftId, note: note.slice(0, 300), kind, score: report.overall, summary: summarize(report), createdAt: stamp.at, snapshot: inputOf(draft) };
  const own = [...s.revisions.filter((r) => r.draftId === draftId), rev].slice(-MAX_REVISIONS);
  return { state: { ...putDraft(s, scored(draft, report)), revisions: [...s.revisions.filter((r) => r.draftId !== draftId), ...own] }, report };
}

/** The change history, oldest first. */
export const listRevisions = (s: OptimizerState, draftId: string): Revision[] => s.revisions.filter((r) => r.draftId === draftId).map(({ id, note, kind, score, summary, createdAt }) => ({ id, note, kind, score, summary, createdAt }));
export function revisionSnapshot(s: OptimizerState, draftId: string, revisionId: string): DraftInput {
  const r = s.revisions.find((x) => x.id === revisionId && x.draftId === draftId);
  if (!r) throw new AppError("Revision not found.");
  return r.snapshot;
}

export function createDraft(s: OptimizerState, input: DraftPatch & { brief?: Brief | null }, stamp: Stamp & { revision: string }): OptimizerState {
  if (s.drafts.length >= MAX_DRAFTS) throw new AppError(`You can keep up to ${MAX_DRAFTS} drafts. Delete some first.`);
  checkPatch(input);
  const draft: StoredDraft = {
    id: stamp.id,
    title: input.title?.trim() ?? "",
    keyword: normalizeKeyword(input.keyword ?? ""),
    keywords: input.keywords ?? [],
    metaDescription: input.metaDescription ?? "",
    slug: input.slug ?? "",
    url: input.url ?? "",
    body: input.body ?? "",
    meta: { ...(input.meta ?? {}), ...(input.brief ? { brief: input.brief } : {}) },
    status: "draft",
    score: null,
    baselineScore: null,
    summary: {},
    createdAt: stamp.at,
    updatedAt: stamp.at,
    publishedAt: null,
  };
  return addRevision({ ...s, drafts: [...s.drafts, draft] }, draft.id, "Draft created", "create", { id: stamp.revision, at: stamp.at }).state;
}

/** Saves fields and scores the draft again. With a note the change also goes into the history. */
export function updateDraft(s: OptimizerState, id: string, p: DraftPatch, at: string, revision?: { id: string; note: string; kind: RevisionKind }): { state: OptimizerState; report: Report } {
  checkPatch(p);
  const cur = getDraft(s, id);
  const next: StoredDraft = {
    ...cur,
    title: p.title ?? cur.title,
    keyword: p.keyword !== undefined ? normalizeKeyword(p.keyword) : cur.keyword,
    keywords: p.keywords ?? cur.keywords,
    metaDescription: p.metaDescription ?? cur.metaDescription,
    slug: p.slug ?? cur.slug,
    url: p.url ?? cur.url,
    body: p.body ?? cur.body,
    meta: p.meta ? { ...cur.meta, ...p.meta } : cur.meta,
    updatedAt: at,
  };
  const state = putDraft(s, next);
  const report = reportFor(state, next, new Date(at));
  if (revision) return { state: addRevision(state, id, revision.note, revision.kind, { id: revision.id, at }, report).state, report };
  return { state: putDraft(state, scored(next, report)), report };
}

/** Typing does not make an entry at every save: edits within ten minutes stay one "Edited the draft". */
export function maybeEditRevision(s: OptimizerState, draftId: string, report: Report, stamp: Stamp): OptimizerState {
  const last = s.revisions.filter((r) => r.draftId === draftId).at(-1);
  if (last?.kind === "edit" && Date.parse(stamp.at) - Date.parse(last.createdAt) < EDIT_WINDOW) {
    const snapshot = inputOf(getDraft(s, draftId));
    return { ...s, revisions: s.revisions.map((r) => (r.id === last.id ? { ...r, snapshot, score: report.overall, summary: summarize(report), createdAt: stamp.at } : r)) };
  }
  return addRevision(s, draftId, "Edited the draft", "edit", stamp, report).state;
}

export function deleteDraft(s: OptimizerState, id: string): OptimizerState {
  getDraft(s, id);
  const bundles = Object.fromEntries(Object.entries(s.bundles).filter(([k]) => k !== id));
  return { ...s, drafts: s.drafts.filter((d) => d.id !== id), bundles, revisions: s.revisions.filter((r) => r.draftId !== id), runs: s.runs.filter((r) => r.draftId !== id), briefs: s.briefs.map((b) => (b.draftId === id ? { ...b, draftId: null } : b)) };
}
export function duplicateDraft(s: OptimizerState, id: string, stamp: Stamp & { revision: string }): OptimizerState {
  const d = getDraft(s, id);
  return createDraft(s, { ...inputOf(d), title: `${d.title || "Untitled"} (copy)`.slice(0, 300) }, stamp);
}
export const setStatus = (s: OptimizerState, id: string, status: Draft["status"], at: string): OptimizerState => putDraft(s, { ...getDraft(s, id), status, publishedAt: status === "published" ? at : null, updatedAt: at });

/* ── Briefs ── */

export const saveBrief = (s: OptimizerState, row: BriefRow): OptimizerState => ({ ...s, briefs: newest([...s.briefs, row], (b) => b.createdAt).slice(0, MAX_BRIEFS).reverse() });
export const listBriefs = (s: OptimizerState) => newest(s.briefs, (b) => b.createdAt).slice(0, 50);
export function getBrief(s: OptimizerState, id: string): BriefRow {
  const b = s.briefs.find((x) => x.id === id);
  if (!b) throw new AppError("Brief not found.");
  return b;
}
export const linkBrief = (s: OptimizerState, id: string, draftId: string): OptimizerState => ({ ...s, briefs: s.briefs.map((b) => (b.id === id ? { ...b, draftId } : b)) });

/* ── Agent runs ── */

export const putRun = (s: OptimizerState, run: AgentRunView): OptimizerState => {
  const own = [...s.runs.filter((r) => r.draftId === run.draftId && r.id !== run.id), run].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-MAX_RUNS);
  return { ...s, runs: [...s.runs.filter((r) => r.draftId !== run.draftId), ...own] };
};
export const latestRun = (s: OptimizerState, draftId: string): AgentRunView | null => newest(s.runs.filter((r) => r.draftId === draftId), (r) => r.createdAt)[0] ?? null;
export const latestDoneRun = (s: OptimizerState, draftId: string): AgentRunView | null => newest(s.runs.filter((r) => r.draftId === draftId && r.status === "done"), (r) => r.createdAt)[0] ?? null;
export const isActive = (r: AgentRunView | null) => !!r && (r.status === "queued" || r.status === "running");

/* ── Crawls ── */

export const saveCrawl = (s: OptimizerState, c: CrawlRecord): OptimizerState => ({ ...s, crawls: newest([...s.crawls.filter((x) => x.id !== c.id), c], (x) => x.createdAt).slice(0, MAX_CRAWLS).reverse() });
export const listCrawls = (s: OptimizerState): CrawlListItem[] =>
  newest(s.crawls, (c) => c.createdAt).map((c) => ({ id: c.id, startUrl: c.startUrl, domain: c.domain, status: c.status, createdAt: c.createdAt, finishedAt: c.finishedAt, pages: c.summary?.pages ?? 0, flags: c.summary?.flags ?? 0, avgScore: c.summary?.avgScore ?? null }));
export const deleteCrawl = (s: OptimizerState, id: string): OptimizerState => ({ ...s, crawls: s.crawls.filter((c) => c.id !== id) });
