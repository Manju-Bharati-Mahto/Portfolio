import { aggregate, recommendable, STATUS_LABEL } from "./nerveseo-optimizer-analyze.ts";
import { statusOf } from "./nerveseo-optimizer-checks-util.ts";
import { CATEGORIES, CHECKS, featureById } from "./nerveseo-optimizer-features.ts";
import { hash, unit } from "./nerveseo-engine-random.ts";
import { agreementOf, applyScores, articleText, checkQuotes, confidenceOf, consensus, quoteCorpus, runFingerprint } from "./nerveseo-optimizer-agents-verify.ts";
import { type AgentPlan, type AgentRunView, type CallRecord, type Confidence, type DecisionRow, emptyGrid, type ItemDef, type ItemId, type ItemResult, ITEMS, type LedgerRow, type RunProgress, type StageId, type StageRecord, STAGES } from "./nerveseo-optimizer-agents-types.ts";
import { parseDraft } from "./nerveseo-optimizer-parse.ts";
import type { DraftInput, Finding, Report, ResearchBundle } from "./nerveseo-optimizer-types.ts";

/**
 * The agent audit. In the real app four AI agents read the draft. Here their opinions are made up from the
 * draft (always the same for the same text), and then go through the real rules: quotes are checked against
 * the draft, a score moves only when two agents agree and never by more than 0.25.
 */
export const AGENT_PLAN: AgentPlan = { configured: true, providers: ["Anthropic", "Google Gemini"], minCalls: 23, maxCalls: 45, independentReviewer: true };
const ANALYST = { provider: "anthropic", providerLabel: "Anthropic", model: "Claude Opus" };
const REVIEWER = { provider: "gemini", providerLabel: "Google Gemini", model: "Gemini Pro" };

const r2 = (v: number) => Math.round(v * 100) / 100;
const nameOf = (f: string) => featureById(f)?.name ?? f;

/** Passages of the draft an agent could point at, so that its quotes are really there. */
function quotesOf(draft: DraftInput) {
  const doc = parseDraft(draft.body);
  const out = [...doc.paragraphs.map((p) => p.text.split(/(?<=[.!?])\s+/)[0]), ...doc.headings.map((h) => h.text)].filter((t) => t.length >= 12 && t.length <= 160);
  return out.length ? out : [draft.title || draft.keyword || "the draft"];
}

const call = (role: StageId, key: string, size: number): CallRecord => {
  const who = role === "reviewer" ? REVIEWER : ANALYST;
  return { role, ...who, latencyMs: 2400 + (hash(`ms:${key}`) % 6200), attempts: unit(`try:${key}`) < 0.06 ? 2 : 1, inputTokens: Math.round(size / 3.6) + 900, outputTokens: 260 + (hash(`out:${key}`) % 700), ok: true, error: null };
};
const stage = (at: number, seconds: number, patch: Partial<StageRecord>): StageRecord => ({ status: "done", startedAt: new Date(at).toISOString(), finishedAt: new Date(at + seconds * 1000).toISOString(), calls: [], input: {}, output: null, notes: [], error: null, ...patch });

function ledgerRow(f: Finding, draft: DraftInput, corpus: string, pool: string[]): LedgerRow {
  const key = `${f.feature}:${draft.body.length}:${draft.title}`;
  const def = featureById(f.feature)!;
  const none = { analyst: null, analystVerdict: null, analystReason: "", analystQuotes: [], reviewerDecision: null, reviewer: null, reviewerReason: "", reviewerQuotes: [], tieBreak: null, tieBreakReason: "" } as const;
  const base = { feature: f.feature, name: def.name, priority: def.priority, engine: f.score, engineStatus: f.status };
  if (f.score == null) return { ...base, ...none, analystQuotes: [], reviewerQuotes: [], outcome: "not-measured", final: null, finalStatus: f.status };
  const roll = unit(`verdict:${key}`);
  const quote = pool[hash(`quote:${key}`) % pool.length];
  // About one check in seven is questioned, and one in twelve of the rest is not agreed by the reviewer.
  const differs = roll < 0.15 && f.score > 0.1 && f.score < 0.95;
  const shift = (unit(`shift:${key}`) < 0.5 ? -1 : 1) * (0.1 + unit(`size:${key}`) * 0.12);
  const a = r2(Math.max(0, Math.min(1, differs ? f.score + shift : f.score)));
  const invented = differs && unit(`made:${key}`) < 0.12;
  const analystQuotes = checkQuotes(corpus, [invented ? "a sentence that is not part of this draft" : quote]);
  const rejects = unit(`reject:${key}`) < (differs ? 0.3 : 0.03);
  const rev = r2(Math.max(0, Math.min(1, a + (unit(`rev:${key}`) - 0.5) * 0.1)));
  const reviewerQuotes = checkQuotes(corpus, [pool[hash(`rq:${key}`) % pool.length]]);
  const { final, outcome } = consensus({ engine: f.score, analyst: { score: a, verdict: differs ? "disagree" : "agree", quotes: analystQuotes }, reviewer: { decision: rejects ? "reject" : "accept", score: rev, quotes: reviewerQuotes } });
  return {
    ...base,
    analyst: a,
    analystVerdict: differs ? "disagree" : "agree",
    analystReason: differs ? `${shift > 0 ? "The passage does more for the reader than the measurement gives credit for" : "The passage meets the rule on paper but leaves the reader with a question"}. ${f.summary}` : `The measurement matches the text. ${f.summary}`,
    analystQuotes,
    reviewerDecision: rejects ? "reject" : "accept",
    reviewer: rev,
    reviewerReason: rejects ? "The quoted passage does not support a different score." : differs ? "The quote is in the draft and the argument holds." : "Agreed. Nothing in the draft speaks against it.",
    reviewerQuotes,
    tieBreak: null,
    tieBreakReason: "",
    outcome,
    final,
    finalStatus: final == null ? f.status : statusOf(final),
  };
}

const CLASSES: Partial<Record<ItemId, { labels: [string, string]; inClass: (f: Finding) => boolean; rule: string }>> = {
  critical: { labels: ["critical", "not-critical"], inClass: (f) => f.severity === "critical", rule: "A check is critical when it carries a publication blocker or when a critical-priority check fails." },
  high: { labels: ["high", "not-high"], inClass: (f) => f.severity === "high", rule: "A check is high priority when a high-priority check fails or a critical-priority check only reaches “improve”." },
  passed: { labels: ["passed", "not-passed"], inClass: (f) => f.status === "pass", rule: "A check passes when its score is 0.80 or more." },
};

export function auditDraft(draft: DraftInput, report: Report, bundle: ResearchBundle, ids: { id: string; draftId: string }, startedAt: Date): AgentRunView {
  const corpus = quoteCorpus(draft);
  const pool = quotesOf(draft);
  const size = articleText(draft).length;
  const t0 = startedAt.getTime();
  const rows = new Map<string, LedgerRow>();
  for (const f of report.findings) if (featureById(f.feature)) rows.set(f.feature, ledgerRow(f, draft, corpus, pool));
  const findings = applyScores(report.findings, new Map([...rows].map(([k, v]) => [k, v.final])));
  const engine = aggregate(report.findings);
  const final = aggregate(findings);
  const calls: CallRecord[] = [];
  const log = (role: StageId, item: ItemId) => {
    const c = call(role, `${item}:${role}:${size}`, size);
    calls.push(c);
    return c;
  };
  const draftRef = { articleChars: size, truncated: false };

  const item = (def: ItemDef, i: number): ItemResult => {
    const at = t0 + i * 5500;
    const asked = !["overall", "status", "top"].includes(def.id) || def.id === "overall";
    const own = def.category ? CHECKS.filter((c) => c.category === def.category).flatMap((c) => rows.get(c.id) ?? []) : [];
    const cls = CLASSES[def.id];
    const decided: DecisionRow[] = cls
      ? findings.filter((f) => f.status !== "na" && (cls.inClass(f) || cls.inClass(report.findings.find((x) => x.feature === f.feature)!))).map((f) => {
          const label = cls.labels[cls.inClass(f) ? 0 : 1];
          const said = cls.labels[cls.inClass(report.findings.find((x) => x.feature === f.feature)!) ? 0 : 1];
          return { feature: f.feature, name: nameOf(f.feature), final: label, analyst: said, analystReason: f.blocker ?? f.summary, analystQuotes: checkQuotes(corpus, [pool[hash(`d:${f.feature}`) % pool.length]]), reviewerDecision: "accept" as const, reviewerReason: "The rule gives the same answer.", consensus: true, matches: said === label };
        })
      : [];
    const top = recommendable(findings);
    const before = recommendable(report.findings)[0]?.feature ?? null;
    const cat = (a: typeof engine) => a.categories.find((c) => c.id === def.category)?.score ?? null;
    const value = (a: typeof engine, t: string | null) =>
      def.id === "overall" ? a.overall : def.id === "critical" ? a.counts.critical : def.id === "high" ? a.counts.high : def.id === "passed" ? a.counts.passed : def.id === "status" ? a.status : def.id === "top" ? t : cat(a);
    const e = value(engine, before);
    const f = value(final, top[0]?.feature ?? null);
    const delta = typeof e === "number" && typeof f === "number" ? r2(f - e) : null;
    const agreement = own.length ? agreementOf(own.map((x) => x.outcome)) : decided.length ? r2(decided.filter((d) => d.matches).length / decided.length) : def.category ? null : 1;
    const dropped = own.filter((x) => x.outcome === "dropped").length;
    const confidence: Confidence = confidenceOf(agreement, { dropped });
    const adjusted = own.filter((x) => x.outcome === "adjusted");
    const label = CATEGORIES.find((c) => c.id === def.category)?.label ?? def.label;
    const rationale =
      def.id === "status"
        ? final.status === engine.status
          ? `The draft stays “${STATUS_LABEL[final.status]}”: ${final.blockers.length ? `${final.blockers.length} publication blocker${final.blockers.length === 1 ? "" : "s"} remain${final.blockers.length === 1 ? "s" : ""}` : `the verified overall score is ${final.overall ?? "n/a"} and there are ${final.counts.critical} critical issues`}.`
          : `The verified scores change the status from “${STATUS_LABEL[engine.status]}” to “${STATUS_LABEL[final.status]}”.`
        : def.id === "top"
          ? top[0] ? `${nameOf(top[0].feature)} gives the largest gain of the verified issues. ${top[0].how ?? top[0].blocker ?? ""}` : "No open issue is left to recommend."
          : cls
            ? `${cls.rule} After the review ${f} check${f === 1 ? "" : "s"} fall in this group${delta ? ` (${e} before)` : ", the same as the engine counted"}.`
            : adjusted.length
              ? `${label}: the agents moved ${adjusted.length} check${adjusted.length === 1 ? "" : "s"} (${adjusted.map((x) => x.name).slice(0, 3).join(", ")}) with quotes from the draft. The rest of the measurements were confirmed.`
              : own.some((x) => x.engine != null) ? `${label}: the agents confirmed the engine's measurements. Nothing was moved.` : "No check in this category could be measured yet. Run SERP research first.";
    const measured = own.filter((x) => x.engine != null);
    const skipped = asked && def.category && !measured.length;
    const ai = def.kind === "score" || def.kind === "count";
    const stages: ItemResult["stages"] = {
      analyst: stage(at, 6, { status: skipped ? "skipped" : "done", calls: ai && !skipped ? [log("analyst", def.id)] : [], input: { draft: draftRef, checks: measured.map((x) => x.name) }, output: measured.length ? { assessments: measured.map((x) => ({ check: x.name, verdict: x.analystVerdict, score: x.analyst })) } : decided.length ? { decisions: decided.map((d) => ({ check: d.name, answer: d.analyst })) } : { value: e }, notes: ai ? [] : ["Worked out by rule from the verified checks."] }),
      reviewer: stage(at + 6000, 5, { status: skipped ? "skipped" : "done", calls: ai && !skipped ? [log("reviewer", def.id)] : [], input: { claims: measured.length || decided.length }, output: measured.length ? { reviews: measured.map((x) => ({ check: x.name, decision: x.reviewerDecision, score: x.reviewer })) } : { accepted: decided.length }, notes: [] }),
      verifier: stage(at + 11000, 1, { input: { rule: "Two agents within 0.15, quotes found in the draft, at most 0.25 from the engine" }, output: { agreement, confirmed: own.filter((x) => x.outcome === "confirmed").length, adjusted: adjusted.length, dropped }, notes: dropped ? [`${dropped} claim${dropped === 1 ? "" : "s"} dropped: the quote is not in the draft.`] : [] }),
      finalizer: stage(at + 12000, 3, { calls: def.id === "overall" || def.id === "top" ? [log("finalizer", def.id)] : [], input: { weights: "engine" }, output: { engine: e, verified: f }, notes: [] }),
    };
    return { id: def.id, label: def.label, kind: def.kind, engine: e, final: f, delta, changed: e !== f, confidence, agreement, rationale, rationaleSource: def.id === "overall" || def.id === "top" ? "ai" : "rule", text: def.id === "top" ? (top[0]?.how ?? top[0]?.blocker ?? "") : undefined, ledger: own.length ? own : undefined, decisions: decided.length ? decided : undefined, stages };
  };
  const items = ITEMS.map(item);
  const all = [...rows.values()];
  const agreement = agreementOf(all.map((x) => x.outcome));
  const dropped = all.filter((x) => x.outcome === "dropped").length;
  const sum = (k: "inputTokens" | "outputTokens") => calls.reduce((n, c) => n + (c[k] ?? 0), 0);
  const durationMs = Math.round(calls.reduce((n, c) => n + c.latencyMs, 0) / 4) + 9000;
  const finishedAt = new Date(t0 + durationMs).toISOString();
  return {
    ...ids,
    jobId: null,
    status: "done",
    fingerprint: runFingerprint(draft, bundle),
    progress: progressAt(ITEMS.length * 4),
    items,
    summary: { engine, final, agreement: agreement == null ? null : r2(agreement), confidence: confidenceOf(agreement, { dropped }), adjustedChecks: all.filter((x) => x.outcome === "adjusted").length, droppedClaims: dropped, calls: calls.length, failedCalls: 0, providers: AGENT_PLAN.providers, independentReviewer: true, inputTokens: sum("inputTokens"), outputTokens: sum("outputTokens"), durationMs, warnings: report.counts.na ? [`${report.counts.na} checks could not be measured, so the agents left them out.`] : [] },
    error: null,
    createdAt: startedAt.toISOString(),
    startedAt: startedAt.toISOString(),
    finishedAt,
  };
}

/** The progress grid after a number of finished stages. Four outputs are worked on at the same time. */
export function progressAt(done: number): RunProgress {
  const grid = emptyGrid();
  const order = ITEMS.flatMap((_, i) => (i % 4 ? [] : STAGES.flatMap((s) => ITEMS.slice(i, i + 4).map((it) => [it, s] as const))));
  order.forEach(([it, s], i) => {
    if (i < done) grid[it.id][s.id] = "done";
    else if (i < done + 4) grid[it.id][s.id] = "running";
  });
  const next = order[Math.min(done, order.length - 1)];
  return { grid, done: Math.min(done, order.length), total: order.length, message: done >= order.length ? "Finished" : `${next[1].label}: ${next[0].label}` };
}
