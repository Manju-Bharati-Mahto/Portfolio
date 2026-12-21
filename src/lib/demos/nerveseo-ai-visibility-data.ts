import { AppError } from "./nerveseo-format.ts";
import { daysAgo, type Project } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import type { SeoData } from "./nerveseo-data.ts";
import { aiContext, demoAnswer, sampleAnswer, type AiContext } from "./nerveseo-ai-visibility-engine.ts";
import { liveReport } from "./nerveseo-ai-visibility-live-report.ts";
import { LIVE_ENGINES, type EngineId, type LiveResult, type PromptRow, type ReadinessResult } from "./nerveseo-ai-visibility-meta.ts";
import { checkReadiness } from "./nerveseo-ai-visibility-readiness.ts";
import { localCompetitors } from "./nerveseo-local-competitors.ts";
import { seedProfiles } from "./nerveseo-local-data.ts";
import type { BusinessProfile } from "./nerveseo-local-profile-schema.ts";

/** Everything the AI Visibility page remembers, per project. */
export interface AiVisibilityData {
  prompts: Record<string, PromptRow[]>;
  /** Answers of live checks, newest first */
  results: Record<string, LiveResult[]>;
  /** How many live checks a project has had. The sample answers depend on it, so a new check can differ. */
  runs: Record<string, number>;
  competitorNames: Record<string, string[]>;
  readiness: Record<string, { result: ReadinessResult; checkedAt: string }>;
}
const KEPT_RESULTS = 300;
const MAX_PROMPTS = 50;

/* ── Reading ── */

export const listPrompts = (d: SeoData, projectId: string) => d.aiVisibility.prompts[projectId] ?? [];
export const liveResults = (d: SeoData, projectId: string) => d.aiVisibility.results[projectId] ?? [];
export const getReadiness = (d: SeoData, projectId: string) => d.aiVisibility.readiness[projectId] ?? null;
export const competitorNames = (d: SeoData, projectId: string) => d.aiVisibility.competitorNames[projectId] ?? [];

const contextOf = (project: Project, names: string[], profile: BusinessProfile | null): AiContext =>
  aiContext(project, {
    competitorNames: names,
    category: profile?.primaryCategory,
    localRivals: profile ? localCompetitors(project, profile).filter((b) => !b.you && !b.domain).slice(0, 3).map((b) => ({ name: b.name, strength: b.strength })) : [],
  });
/** What the answers are measured against: the brand, its rivals and its own pages. */
export const aiContextFor = (d: SeoData, project: Project) => contextOf(project, competitorNames(d, project.id), d.local.profiles[project.id] ?? null);
export const aiReport = (d: SeoData, project: Project) => liveReport(aiContextFor(d, project), listPrompts(d, project.id), liveResults(d, project.id));

/* ── Changing ── */

const patch = (d: SeoData, change: Partial<AiVisibilityData>): SeoData => ({ ...d, aiVisibility: { ...d.aiVisibility, ...change } });

export const cleanPrompt = (p: string) => p.normalize("NFKC").replace(/\s+/g, " ").trim().replace(/[?.!]+$/, "").toLowerCase();

/** The new prompts to track: tidy, and without the ones that are tracked already. */
export function freshPrompts(tracked: PromptRow[], prompts: string[]): string[] {
  const clean = [...new Set(prompts.map(cleanPrompt).filter(Boolean))];
  if (clean.some((p) => p.length < 3 || p.length > 200)) throw new AppError("Prompts must be 3–200 characters.");
  const known = new Set(tracked.map((p) => p.prompt));
  const fresh = clean.filter((p) => !known.has(p));
  if (tracked.length + fresh.length > MAX_PROMPTS) throw new AppError(`You can track up to ${MAX_PROMPTS} prompts per project (${tracked.length} tracked).`);
  return fresh;
}
export const putPrompts = (d: SeoData, projectId: string, rows: PromptRow[]): SeoData => patch(d, { prompts: { ...d.aiVisibility.prompts, [projectId]: rows } });

export function checkNames(names: string[]) {
  const clean = [...new Set(names.map((n) => n.trim().replace(/\s+/g, " ")).filter(Boolean))];
  if (clean.length > 5) throw new AppError("Track at most 5 competitor names.");
  if (clean.some((n) => n.length < 2 || n.length > 60)) throw new AppError("Competitor names must be 2–60 characters.");
  return clean;
}
export const putNames = (d: SeoData, projectId: string, names: string[]): SeoData => patch(d, { competitorNames: { ...d.aiVisibility.competitorNames, [projectId]: names } });
export const putReadiness = (d: SeoData, project: Project): SeoData => patch(d, { readiness: { ...d.aiVisibility.readiness, [project.id]: { result: checkReadiness(project.domain), checkedAt: new Date().toISOString() } } });

/** Every question of one live check with its answer, in the order the engines are asked. */
export function collectAnswers(ctx: AiContext, prompts: string[], engines: EngineId[], run: number, idBase: string, at: string): LiveResult[] {
  return prompts.flatMap((prompt, p) =>
    engines.map((engine, e): LiveResult => {
      const i = p * engines.length + e;
      const createdAt = new Date(Date.parse(at) + i * 2000).toISOString();
      const a = demoAnswer(ctx, prompt, engine, createdAt.slice(0, 10), run);
      return {
        id: `${idBase}-${i}`,
        prompt,
        engine,
        model: LIVE_ENGINES.find((x) => x.id === engine)!.model,
        createdAt,
        mentioned: a.mentioned,
        cited: a.cited,
        position: a.position,
        citedUrls: a.citedUrl ? [a.citedUrl] : [],
        competitors: a.competitors,
        sources: a.sources,
        sentiment: a.sentiment,
        answer: a.present ? sampleAnswer(ctx, prompt, a) : "",
        error: a.present ? null : "No AI answer was shown for this query.",
      };
    }),
  );
}
/** Adds answers that are not in the list yet, newest first. */
export function addResults(d: SeoData, projectId: string, run: number, answers: LiveResult[]): SeoData {
  const list = liveResults(d, projectId);
  const known = new Set(list.map((r) => r.id));
  const fresh = answers.filter((r) => !known.has(r.id));
  if (!fresh.length) return d;
  const stamp = new Date().toISOString();
  const results = [...fresh.map((r) => ({ ...r, createdAt: stamp })).reverse(), ...list].slice(0, KEPT_RESULTS);
  return patch(d, { results: { ...d.aiVisibility.results, [projectId]: results }, runs: { ...d.aiVisibility.runs, [projectId]: run } });
}
export const nextRunNumber = (d: SeoData, projectId: string) => (d.aiVisibility.runs[projectId] ?? 0) + 1;

/* ── Sample data ── */

const CHECKED = ["best university in pune", "top rated university in india", "riverside university reviews", "is riverside university a good university", "riverside university vs hillview university", "best private university for engineering"];
const ADDED_LATER = ["how much does riverside university cost", "best mba colleges with placements"];
const FOUR: EngineId[] = ["chatgpt", "gemini", "perplexity", "claude"];
const FIVE: EngineId[] = ["chatgpt", "gemini", "perplexity", "google-aio", "claude"];
/** Days ago and engines of past checks, oldest first. The last one is the job in Activity: 6 prompts on 4 engines. */
const CHECKS: [number, EngineId[]][] = [[29, FOUR], [25, FIVE], [22, FOUR], [18, FIVE], [15, FOUR], [11, FIVE], [8, FOUR], [4, FIVE], [1, FOUR]];

export function seedAiVisibility(projects: Project[]): AiVisibilityData {
  const row = (id: string, prompt: string, days: number, source: PromptRow["source"]): PromptRow => ({ id, prompt, source, createdAt: daysAgo(days, 11) });
  const data: AiVisibilityData = { prompts: {}, results: {}, runs: {}, competitorNames: {}, readiness: {} };
  const riverside = projects.find((p) => p.id === "riverside");
  if (riverside) {
    const ctx = contextOf(riverside, [], seedProfiles().riverside);
    data.prompts.riverside = [...CHECKED.map((p, i) => row(`p${i + 1}`, p, 30, i < 5 ? "suggested" : "custom")), ...ADDED_LATER.map((p, i) => row(`p${i + 7}`, p, 0, "custom"))];
    data.results.riverside = CHECKS.flatMap(([days, engines], i) => collectAnswers(ctx, CHECKED, engines, i + 1, `c${i + 1}`, new Date(Date.parse(daysAgo(days, 8)) + 5000).toISOString())).reverse();
    data.runs.riverside = CHECKS.length;
    data.readiness.riverside = { result: checkReadiness(riverside.domain), checkedAt: daysAgo(8, 12) };
  }
  if (projects.some((p) => p.id === "online")) data.prompts.online = ["best online degree courses in india", "riverside online reviews", "how to choose an online course"].map((p, i) => row(`o${i + 1}`, p, 12, i === 1 ? "suggested" : "custom"));
  return data;
}

/* ── For the project page, the project cards and reports ── */

export interface AiVisibilityNumbers {
  /** 0 to 100, over the answers of the last 7 days */
  score: number;
  previousScore: number | null;
  answers: number;
  mentioned: number;
  cited: number;
  /** Share of voice among the brands in the answers, in percent */
  shareOfVoice: number;
  engines: { id: EngineId; name: string; answers: number; mentioned: number; cited: number; avgPosition: number | null; score: number }[];
  lastAt: string | null;
}
/** The newest AI visibility numbers of a project, or null before its first live check. Reports use this. */
export function latestAiVisibility(d: SeoData, project: Project): AiVisibilityNumbers | null {
  if (!listPrompts(d, project.id).length) return null;
  const r = aiReport(d, project);
  if (!r.current.answers) return null;
  return {
    score: r.score,
    previousScore: r.prevScore,
    answers: r.current.answers,
    mentioned: r.current.mentioned,
    cited: r.current.cited,
    shareOfVoice: r.sov,
    engines: r.engines.map((e) => ({ id: e.id, name: e.name, answers: e.answers, mentioned: e.mentioned, cited: e.cited, avgPosition: e.avgPosition, score: e.score })),
    lastAt: r.lastAt,
  };
}

export function aiVisibilitySummaries(project: Project, d: SeoData): ToolSummary[] {
  const base = { tool: "ai-visibility", label: "AI Visibility", href: `/ai-visibility?project=${project.id}` };
  const tracked = listPrompts(d, project.id).length;
  if (!tracked) return [{ ...base, state: "empty", cta: "Track AI prompts", note: "Brand mentions and citations in AI answers." }];
  const n = latestAiVisibility(d, project);
  if (!n) return [{ ...base, state: "empty", cta: "Run a live check", note: `${tracked} prompt${tracked === 1 ? "" : "s"} tracked` }];
  return [
    {
      ...base,
      state: "ready",
      headline: { label: "AI visibility score", value: `${n.score}/100`, delta: n.previousScore ? ((n.score - n.previousScore) / n.previousScore) * 100 : null, upIsGood: true },
      stats: [
        { label: "Mentioned", value: `${n.mentioned}/${n.answers}` },
        { label: "Cited", value: `${n.cited}/${n.answers}` },
        { label: "Share of voice", value: `${n.shareOfVoice}%` },
      ],
      updatedAt: n.lastAt ?? undefined,
      note: `Sample answers · ${n.engines.map((e) => e.name).join(", ")}`,
    },
  ];
}
