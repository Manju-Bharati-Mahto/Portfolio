import type { DetectLabel, DetectResult } from "./nerveseo-optimizer-studio-detect.ts";

/** The rules of the AI detector page: how detector answers become one label, the content checks, and the guard that compares facts. */

export type ProviderLabel = "human" | "ai" | "mixed" | "unsupported" | "error";
export type ProviderVerdict = { id: string; name: string; label: ProviderLabel; ai: number | null };
export type OriginalityMatch = { url: string; title?: string; percent?: number };
export type OriginalityResult = { available: boolean; provider: string | null; matchedPercent: number | null; matches: OriginalityMatch[]; note: string; checkedAt: string | null };

export type EnsembleResult = DetectResult & {
  engine: "licensed" | "heuristic";
  providers: { name: string; label: ProviderLabel }[];
  abstained: boolean;
  qa: { name: string; ai: number | null }[];
};

export function combineVerdicts(verdicts: ProviderVerdict[], heuristic: DetectResult): EnsembleResult {
  const ok = verdicts.filter((v) => v.label === "ai" || v.label === "human" || v.label === "mixed");
  const providers = ok.map((v) => ({ name: v.name, label: v.label }));
  const qa = verdicts.map((v) => ({ name: v.name, ai: v.ai }));
  const errored = verdicts.filter((v) => v.label === "error" || v.label === "unsupported");

  if (ok.length === 0) {
    const note = verdicts.length ? "No licensed detector could be reached: showing the style heuristic only." : "No licensed detector is configured: showing the style heuristic only.";
    return { ...heuristic, engine: "heuristic", providers: [], abstained: heuristic.label === "unsure", qa, reasons: [note, ...heuristic.reasons] };
  }

  const nAi = ok.filter((v) => v.label === "ai").length;
  const nHuman = ok.filter((v) => v.label === "human").length;
  const nMixed = ok.filter((v) => v.label === "mixed").length;

  let label: DetectLabel;
  let band: EnsembleResult["band"];
  const reasons: string[] = [];
  const names = (ls: ProviderLabel[]) => ok.filter((v) => ls.includes(v.label)).map((v) => v.name).join(", ");

  if (nAi > 0 && nHuman > 0) {
    label = "unsure";
    band = "low";
    reasons.push(`Detectors disagree (${names(["ai"])} say AI; ${names(["human"])} say human), so no verdict is given.`);
  } else if (nAi > 0) {
    label = nMixed > 0 ? "mixed" : "ai";
    band = nAi >= 2 ? "medium" : "low";
    reasons.push(`${names(["ai", "mixed"])} flagged ${label === "mixed" ? "partly AI-written" : "AI-written"} content.`);
  } else if (nHuman > 0) {
    label = nMixed > nHuman ? "mixed" : "human";
    band = nHuman >= 2 ? "medium" : "low";
    reasons.push(`${names(["human", "mixed"])} read this as ${label === "mixed" ? "mostly human with some AI patterns" : "human-written"}.`);
  } else {
    label = "mixed";
    band = "low";
    reasons.push(`${names(["mixed"])} read this as mixed human/AI writing.`);
  }

  if (heuristic.reasons[0] && !heuristic.reasons[0].startsWith("No strong")) reasons.push(`Style check: ${heuristic.reasons[0].toLowerCase()}`);
  if (errored.length) reasons.push(`${errored.map((v) => v.name).join(", ")} could not be reached; label is based on the rest.`);

  return { label, band, reasons, metrics: heuristic.metrics, engine: "licensed", providers, abstained: label === "unsure", qa };
}

export type FlagSeverity = "critical" | "warn" | "info" | "good";
export type ContentFlag = { id: string; severity: FlagSeverity; title: string; detail: string };

const words = (t: string) => t.match(/\p{L}[\p{L}'’-]*/gu) ?? [];
const sentences = (t: string) =>
  t
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => words(s).length >= 3);

const UNSUPPORTED_SUPERLATIVES = ["best", "world-class", "number one", "no. 1", "#1", "top-ranked", "leading", "unmatched", "unparalleled", "finest"];
const QUESTION_WORDS = /\b(what|how|why|when|where|which|who|is|are|can|do|does)\b/i;

const norm = (s: string) => words(s).map((w) => w.toLowerCase()).join(" ");

export function contentChecks(text: string): ContentFlag[] {
  const ws = words(text);
  const ss = sentences(text);
  const lower = text.toLowerCase();
  const flags: ContentFlag[] = [];

  if (ws.length < 300) flags.push({ id: "thin", severity: "warn", title: "Possibly thin content", detail: `${ws.length} words. Short pages can be fine, but check that the main question is fully answered.` });

  const seen = new Map<string, number>();
  for (const s of ss) {
    const key = norm(s);
    if (key.length < 20) continue;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const dupes = [...seen.values()].filter((n) => n > 1).length;
  if (dupes > 0) flags.push({ id: "repetition", severity: "warn", title: "Repeated sentences", detail: `${dupes} sentence${dupes === 1 ? "" : "s"} repeated almost word-for-word. Remove or rewrite the duplicates.` });

  const avg = ss.length ? ws.length / ss.length : 0;
  if (avg > 26) flags.push({ id: "long-sentences", severity: "info", title: "Long sentences", detail: `Averages ${Math.round(avg)} words per sentence. Aim for shorter sentences so parents and Class-12 students can follow.` });

  const supers = UNSUPPORTED_SUPERLATIVES.filter((s) => lower.includes(s));
  if (supers.length) flags.push({ id: "superlatives", severity: "info", title: "Unsupported superlatives", detail: `Claims like “${supers.slice(0, 3).join("”, “")}” need a verified source or should be removed.` });

  const hasHeadings = /^#{1,6}\s/m.test(text) || /<h[1-6][\s>]/i.test(text);
  if (!hasHeadings && ws.length > 400) flags.push({ id: "headings", severity: "info", title: "No subheadings", detail: "Add descriptive H2/H3 subheadings. They help readers scan and help search and AI answers extract the page." });

  const hasList = /^\s*([-*]|\d+\.)\s+/m.test(text) || /<(ul|ol|table)[\s>]/i.test(text);
  if (!hasList && ws.length > 400) flags.push({ id: "structure", severity: "info", title: "No lists or tables", detail: "A short list or table of the key facts makes the page easier to cite in AI answers (AEO)." });

  const firstPara = text.trim().split(/\n\s*\n/)[0] ?? "";
  if (words(firstPara).length > 80) flags.push({ id: "answer-first", severity: "info", title: "No direct answer up top", detail: "Lead with a 2–3 sentence direct answer before the detail. Answer-first copy is favoured by AI overviews." });

  const hasQuestion = QUESTION_WORDS.test(text) && text.includes("?");
  if (!hasQuestion && ws.length > 400) flags.push({ id: "questions", severity: "info", title: "No question-style coverage", detail: "Cover the real questions students ask (fees, eligibility, dates) as question-led sections." });

  if (!flags.length) flags.push({ id: "clean", severity: "good", title: "No content issues found", detail: "No thin content, repetition or structure problems detected. Facts still need a human fact check." });
  return flags;
}

export type FactViolation = { kind: "number" | "money" | "percent" | "date" | "url" | "email" | "claim" | "new-fact" | "qualifier"; severity: "critical" | "warn"; detail: string };
export type FactGuardResult = { ok: boolean; violations: FactViolation[]; checked: number };

const NUM = /(?<![\w.])\d[\d,]*(?:\.\d+)?(?![\w.])/g;
const MONEY = /(?:₹|rs\.?|inr|\$|usd|€)\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:lakh|lakhs|crore|crores|k)\b/gi;
const PERCENT = /\d[\d,]*(?:\.\d+)?\s?%/g;
const LINK = /https?:\/\/[^\s)]+/gi;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const DATE = /\b(?:\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}-\d{2}-\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s*\d{0,4}|\b20\d{2}\b)/gi;

const multiset = (s: string, re: RegExp) => (s.match(re) ?? []).map((x) => x.toLowerCase().replace(/\s+/g, ""));
function dropped(a: string, b: string, re: RegExp): string[] {
  const counts = new Map<string, number>();
  for (const t of multiset(b, re)) counts.set(t, (counts.get(t) ?? 0) + 1);
  const miss: string[] = [];
  for (const t of multiset(a, re)) {
    const n = counts.get(t) ?? 0;
    if (n <= 0) miss.push(t);
    else counts.set(t, n - 1);
  }
  return miss;
}

export function deterministicFactCheck(original: string, rewritten: string): FactViolation[] {
  const checks: [FactViolation["kind"], RegExp, FactViolation["severity"]][] = [
    ["money", MONEY, "critical"], ["percent", PERCENT, "critical"], ["url", LINK, "critical"], ["email", EMAIL, "critical"], ["date", DATE, "critical"], ["number", NUM, "warn"],
  ];
  const out: FactViolation[] = [];
  for (const [kind, re, severity] of checks) {
    for (const t of dropped(original, rewritten, re)) out.push({ kind, severity, detail: `“${t}” from the original is missing or changed in the rewrite.` });
  }
  return out;
}

export type Evidence = "VERIFIED" | "DATA" | "INFERRED" | "CONFIRM";
export type Severity = "critical" | "warn" | "info" | "good";
export type Finding = { id: string; module: "detector" | "content" | "originality" | "facts"; severity: Severity; evidence: Evidence; title: string; detail: string };

const flagSeverity: Record<ContentFlag["severity"], Severity> = { critical: "critical", warn: "warn", info: "info", good: "good" };

export function buildFindings(parts: { detector?: EnsembleResult; checks?: ContentFlag[]; originality?: OriginalityResult; factGuard?: FactGuardResult }): Finding[] {
  const out: Finding[] = [];
  const d = parts.detector;
  if (d && d.label !== "too_short" && d.label !== "not_checked") {
    out.push({
      id: "detector",
      module: "detector",
      severity: d.label === "ai" ? "warn" : "info",
      evidence: "INFERRED",
      title: `AI-writing hint: ${d.label}`,
      detail: `${d.engine === "licensed" ? `Licensed detectors (${d.providers.map((p) => p.name).join(", ") || "none responded"})` : "Style heuristic only"}. A hint, not proof.`,
    });
  }
  for (const f of parts.checks ?? []) out.push({ id: `content:${f.id}`, module: "content", severity: flagSeverity[f.severity], evidence: f.id === "repetition" ? "VERIFIED" : "INFERRED", title: f.title, detail: f.detail });
  const o = parts.originality;
  if (o?.available && o.matches.length) out.push({ id: "originality", module: "originality", severity: (o.matchedPercent ?? 0) > 20 ? "warn" : "info", evidence: "DATA", title: `External matches: ${o.matches.length} source${o.matches.length === 1 ? "" : "s"}`, detail: `${o.matchedPercent != null ? `${Math.round(o.matchedPercent)}% matched. ` : ""}${o.note}` });
  else if (o && !o.available) out.push({ id: "originality", module: "originality", severity: "info", evidence: "CONFIRM", title: "External originality not checked", detail: o.note });
  for (const [i, v] of (parts.factGuard?.violations ?? []).entries()) out.push({ id: `facts:${i}`, module: "facts", severity: v.severity, evidence: v.kind === "claim" || v.kind === "new-fact" || v.kind === "qualifier" ? "CONFIRM" : "VERIFIED", title: `Fact changed (${v.kind})`, detail: v.detail });
  return out;
}
