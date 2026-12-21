import { AppError } from "./nerveseo-format.ts";
import { buildFindings, contentChecks } from "./nerveseo-optimizer-studio-checks.ts";
import { detectEnsemble, externalOriginality, factGuard, humanize, scoreArticulation } from "./nerveseo-optimizer-studio-rewrite.ts";
import type { StudioDoc, StudioDocSummary } from "./nerveseo-optimizer-studio-types.ts";
import type { OptimizerState } from "./nerveseo-optimizer-store.ts";

/** What can be done with a checked text. Each function takes the state and gives a new one back. */

const MAX_TEXT = 200_000;
const put = (s: OptimizerState, doc: StudioDoc): OptimizerState => ({ ...s, docs: s.docs.some((d) => d.id === doc.id) ? s.docs.map((d) => (d.id === doc.id ? doc : d)) : [...s.docs, doc] });
export const getDoc = (s: OptimizerState, id: string | null | undefined) => s.docs.find((d) => d.id === id) ?? null;
export const listDocs = (s: OptimizerState): StudioDocSummary[] =>
  [...s.docs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 100).map((d) => ({ id: d.id, title: d.title, status: d.status, updatedAt: d.updatedAt, label: d.detector?.label ?? null, words: d.detector?.metrics.words ?? 0 }));

/** Checks a text and saves it. The same text again updates the saved check. Changing a text clears its rewrite and approval. */
export function saveAnalysis(s: OptimizerState, input: { id?: string | null; title?: string; text: string }, stamp: { id: string; at: string }): { state: OptimizerState; doc: StudioDoc } {
  const text = input.text.trim();
  if (!text) throw new AppError("Paste some content first.");
  if (text.length > MAX_TEXT) throw new AppError("The text is too long (200,000 characters max).");
  const old = getDoc(s, input.id) ?? s.docs.find((d) => d.original === text) ?? null;
  const detector = detectEnsemble(text);
  const checks = contentChecks(text);
  const originality = externalOriginality(text, stamp.at);
  const keep = old && old.original === text ? old : null;
  const doc: StudioDoc = {
    id: old?.id ?? stamp.id,
    title: input.title?.trim().slice(0, 200) || text.split("\n")[0].replace(/^#+\s*/, "").slice(0, 80).trim() || "Untitled",
    original: text,
    humanized: keep?.humanized ?? null,
    instructions: keep?.instructions ?? "",
    detector,
    checks,
    originality,
    factGuard: keep?.factGuard ?? null,
    articulation: keep?.articulation ?? null,
    findings: buildFindings({ detector, checks, originality, factGuard: keep?.factGuard ?? undefined }),
    changes: keep?.changes ?? [],
    humanizeStatus: keep?.humanizeStatus ?? null,
    status: keep?.status ?? "draft",
    approvedBy: keep?.approvedBy ?? null,
    approvedAt: keep?.approvedAt ?? null,
    createdAt: old?.createdAt ?? stamp.at,
    updatedAt: stamp.at,
  };
  return { state: put(s, doc), doc };
}

const need = (s: OptimizerState, id: string) => {
  const doc = getDoc(s, id);
  if (!doc) throw new AppError("That document was not found.");
  return doc;
};

/** Rewrites the text, then compares facts and quality. A rewrite that fails either is kept, but withheld. */
export function humanizeDoc(s: OptimizerState, id: string, instructions: string, at: string): { state: OptimizerState; doc: StudioDoc } {
  const old = need(s, id);
  const { rewritten, changes } = humanize(old.original, instructions);
  const guard = factGuard(old.original, rewritten);
  const articulation = scoreArticulation(old.original, rewritten);
  const doc: StudioDoc = {
    ...old,
    humanized: rewritten,
    changes,
    instructions,
    factGuard: guard,
    articulation,
    humanizeStatus: guard.ok && articulation.pass ? "passed" : "blocked",
    // An approval belongs to one version, so a new rewrite has to be approved again
    status: "draft",
    approvedBy: null,
    approvedAt: null,
    findings: buildFindings({ detector: old.detector ?? undefined, checks: old.checks, originality: old.originality ?? undefined, factGuard: guard }),
    updatedAt: at,
  };
  return { state: put(s, doc), doc };
}

export function setApproval(s: OptimizerState, id: string, approve: boolean, by: string, at: string): OptimizerState {
  const doc = need(s, id);
  if (approve && doc.humanizeStatus !== "passed") throw new AppError("This rewrite was withheld by a fact/quality guard and can't be approved.");
  return put(s, { ...doc, status: approve ? "approved" : "draft", approvedBy: approve ? by : null, approvedAt: approve ? at : null, updatedAt: at });
}
export const deleteDoc = (s: OptimizerState, id: string): OptimizerState => ({ ...s, docs: s.docs.filter((d) => d.id !== id) });
