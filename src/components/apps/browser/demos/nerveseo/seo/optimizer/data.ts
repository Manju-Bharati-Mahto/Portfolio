import type { SeoData } from "@/lib/demos/nerveseo-data";
import { AGENT_PLAN } from "@/lib/demos/nerveseo-optimizer-agents-run";
import type { VerifiedScore } from "@/lib/demos/nerveseo-optimizer-agents-types";
import { isStale, runFingerprint } from "@/lib/demos/nerveseo-optimizer-agents-verify";
import { aiFresh } from "@/lib/demos/nerveseo-optimizer-hash";
import { optimizerState } from "@/lib/demos/nerveseo-optimizer-seed";
import { draftsByDate, getBundle, inputOf, latestDoneRun, latestRun, listDrafts, listRevisions, otherDrafts, reportFor } from "@/lib/demos/nerveseo-optimizer-store";
import type { Draft, Report, ResearchBundle } from "@/lib/demos/nerveseo-optimizer-types";

/** What an optimizer page needs: the drafts, the open one (?doc= or the latest), its research and its report. */
export function loadOptimizer(data: SeoData, sp: Record<string, string | undefined>, opts: { revisions?: boolean } = {}) {
  const s = optimizerState(data);
  const drafts = listDrafts(s);
  const wanted = sp.doc ?? null;
  const draft = s.drafts.find((d) => d.id === wanted) ?? draftsByDate(s)[0] ?? null;
  const flags = { aiOn: true, serpOn: true };
  if (!draft) return { drafts, draft: null, bundle: null, report: null, revisions: [], others: [], aiStale: false, missing: !!wanted, ...flags };
  const bundle = getBundle(s, draft.id);
  return {
    drafts,
    draft,
    bundle,
    report: reportFor(s, draft),
    revisions: opts.revisions ? listRevisions(s, draft.id) : [],
    others: otherDrafts(s, draft.id),
    aiStale: !!bundle.ai && !aiFresh(bundle.ai, draft.body),
    missing: !!wanted && wanted !== draft.id,
    ...flags,
  };
}
export type OptimizerData = ReturnType<typeof loadOptimizer>;

/** The agent audit of a draft: the latest run, the latest finished one and whether that one is out of date. */
export function loadAgentAudit(data: SeoData, draft: Draft, bundle: ResearchBundle, report: Report) {
  const s = optimizerState(data);
  const latest = latestRun(s, draft.id);
  const lastDone = latestDoneRun(s, draft.id);
  const stale = !!lastDone && isStale(lastDone.fingerprint, runFingerprint(inputOf(draft), bundle), lastDone.summary ? { run: lastDone.summary.engine, current: report } : undefined);
  return { latest, lastDone, stale, plan: AGENT_PLAN };
}
export type AgentAuditData = ReturnType<typeof loadAgentAudit>;

/** What the score card shows as "agent-verified". Null when there is no finished run. */
export function verifiedScore(a: AgentAuditData): VerifiedScore | null {
  const run = a.lastDone;
  if (!run?.summary) return null;
  return { final: run.summary.final, engineOverall: run.summary.engine.overall, confidence: run.summary.confidence, finishedAt: run.finishedAt ?? run.createdAt, stale: a.stale };
}
