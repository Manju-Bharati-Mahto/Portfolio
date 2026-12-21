import { getProjectGoogle, isActive, latestJob, type SeoData } from "./nerveseo-data.ts";
import { domainPages, isBrandKeyword, memo } from "./nerveseo-engine.ts";
import { AppError, database, matchesDomain, normalizeKeyword, safeUrl } from "./nerveseo-format.ts";
import { organicInsights } from "./nerveseo-google-data.ts";
import { measure, type ResultRow } from "./nerveseo-content-measure.ts";
import type { Suggestion, Target } from "./nerveseo-content-types.ts";
import { priorityScore } from "./nerveseo-content-ideas.ts";
import { daysAgo, type Project } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import { siteNodes } from "./nerveseo-site-audit-site.ts";

export const ONPAGE_JOB = "content.onpage";
export const MAX_TARGETS = 50;

/** One finished check: which pages it read, and its number, which decides what it found. */
export interface OnPageRun { id: string; project_id: string; seq: number; targets: Target[]; created_at: string; finished_at: string }
/** Everything the On Page SEO Checker remembers. */
export interface ContentData {
  targets: Record<string, Target[]>;
  runs: OnPageRun[];
  /** Ideas somebody marked as done: "<page>|<idea>" */
  done: string[];
}

/** The site's pages with the most clicks and each page's top query. */
const gscPairs = memo((domain: string, country: string, site: string): Suggestion[] => {
  const pages = organicInsights(domain, country, site, null, 28).gsc!.pages;
  return pages
    .filter((p) => p.topQuery && !/^[a-z]+(university|online)(\W|$)/.test(p.topQuery))
    .map((p) => ({ url: p.url, keyword: p.topQuery!, clicks: p.clicks, impressions: p.impressions, position: Math.round(p.position * 10) / 10, origin: "gsc" as const }));
});

export function seedContent(projects: Project[]): ContentData {
  const own = (id: string, n: number): Target[] => {
    const p = projects.find((x) => x.id === id)!;
    const pairs = gscPairs(p.domain, p.country, `sc-domain:${p.domain}`).filter((s) => !isBrandKeyword(s.keyword, p.domain)).slice(0, n - 2);
    const pages = siteNodes(p.domain).filter((x) => x.kind === "page" && !x.answer && x.depth === 2);
    return [...pairs, ...pages.slice(0, 2).map((x) => ({ url: `https://www.${p.domain}${x.path}`, keyword: normalizeKeyword(x.name), origin: "manual" }))].map((s, i) => ({ id: `${id}-page-${i + 1}`, url: s.url, keyword: s.keyword, origin: s.origin }));
  };
  const targets = { riverside: own("riverside", 12), online: own("online", 6) };
  const run = (seq: number, days: number, n: number): OnPageRun => ({ id: `onpage-${seq}`, project_id: "riverside", seq, targets: targets.riverside.slice(0, n), created_at: daysAgo(days, 9), finished_at: new Date(Date.parse(daysAgo(days, 9)) + 91_000).toISOString() });
  return { targets, runs: [run(4, 8, 12), run(3, 22, 12), run(2, 36, 11), run(1, 50, 9)], done: [] };
}

/* ── Questions the pages ask ── */

export const listTargets = (d: SeoData, projectId: string) => d.content.targets[projectId] ?? [];
export const recentRuns = (d: SeoData, projectId: string, limit = 8) => d.content.runs.filter((r) => r.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
export const latestRun = (d: SeoData, projectId: string): OnPageRun | null => recentRuns(d, projectId, 1)[0] ?? null;
export function runResults(d: SeoData, project: Project, run: OnPageRun): ResultRow[] {
  const site = getProjectGoogle(d, project.id).gscSite;
  return run.targets.map((t) => measure(t, project.domain, project.country, site, run.seq)).sort((a, b) => b.priority - a.priority || a.url.localeCompare(b.url));
}
export const runIdeas = (d: SeoData, project: Project, run: OnPageRun) => runResults(d, project, run).reduce((s, r) => s + r.ideas.length, 0);
export const isDone = (d: SeoData, targetId: string, ideaId: string) => d.content.done.includes(`${targetId}|${ideaId}`);
export const openIdeas = (d: SeoData, r: Pick<ResultRow, "target_id" | "ideas">) => r.ideas.filter((i) => !isDone(d, r.target_id, i.id));
export function gscSuggestions(d: SeoData, project: Project, limit = 30): Suggestion[] | null {
  const site = getProjectGoogle(d, project.id).gscSite;
  return site ? gscPairs(project.domain, project.country, site).slice(0, limit) : null;
}

/** The pages the home page links to, each with a search it could rank for. */
export function liveSuggestions(d: SeoData, project: Project, limit = 30) {
  const home = `https://www.${project.domain}/`;
  const known = new Map((gscSuggestions(d, project, 500) ?? []).map((s) => [s.url, s]));
  const found = siteNodes(project.domain).filter((n) => n.path === "/" || (n.parent === "/" && !n.answer) || (n.depth === 2 && n.kind === "page" && !n.answer && !n.hidden && !n.lang));
  const links: Suggestion[] = found.map((n) => {
    const url = home + n.path.slice(1);
    const gsc = known.get(url);
    if (gsc) return { ...gsc, origin: "live", note: "Top Search Console query" };
    const keyword = n.path === "/" ? project.name : n.name;
    return { url, keyword: normalizeKeyword(keyword), clicks: null, impressions: null, position: null, origin: "live", note: n.path === "/" ? "Brand name" : "From link text" };
  });
  const popular: Suggestion[] = domainPages(project.domain, database(project.country).code).slice(0, 6).flatMap((p) => {
    const s = known.get(p.url);
    return s && !links.some((l) => l.url === p.url) ? [{ ...s, origin: "live" as const, note: "Top Search Console query" }] : [];
  });
  return { fetchedUrl: home, suggestions: [links[0], ...popular, ...links.slice(1)].slice(0, limit) };
}

/* ── Changes ── */

function cleanUrl(input: string, domain: string) {
  const raw = input.trim();
  if (!raw) throw new AppError("Enter a URL.");
  let url: string;
  try {
    url = safeUrl(new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, "")}`).toString());
  } catch (e) {
    throw e instanceof AppError ? e : new AppError(`“${raw}” is not a valid URL.`);
  }
  if (!matchesDomain(url, domain)) throw new AppError(`${raw} is not on ${domain}.`);
  return url;
}

/** Adds pages and says which rows it left out, and why. */
export function addTargets(d: SeoData, project: Project, pairs: { url: string; keyword: string; origin?: string }[], newId: () => string) {
  const old = listTargets(d, project.id);
  const seen = new Set(old.map((t) => `${t.url}|${t.keyword}`));
  const skipped: { input: string; reason: string }[] = [];
  const rows: Target[] = [];
  for (const p of pairs) {
    try {
      const url = cleanUrl(p.url, project.domain);
      const keyword = normalizeKeyword(p.keyword);
      if (!keyword) throw new AppError("Keyword is empty.");
      if (keyword.length > 120) throw new AppError("Keyword is too long.");
      if (seen.has(`${url}|${keyword}`)) throw new AppError("Already added.");
      if (old.length + rows.length >= MAX_TARGETS) throw new AppError(`Limit of ${MAX_TARGETS} pages per project.`);
      seen.add(`${url}|${keyword}`);
      rows.push({ id: newId(), url, keyword, origin: p.origin ?? "manual" });
    } catch (e) {
      skipped.push({ input: `${p.url}: ${p.keyword}`, reason: e instanceof AppError ? e.message : "Invalid." });
    }
  }
  return { data: { ...d, content: { ...d.content, targets: { ...d.content.targets, [project.id]: [...old, ...rows] } } }, added: rows.length, skipped };
}
export const removeTargets = (d: SeoData, projectId: string, ids: string[]): SeoData => ({ ...d, content: { ...d.content, targets: { ...d.content.targets, [projectId]: listTargets(d, projectId).filter((t) => !ids.includes(t.id)) } } });
export const setIdeaDone = (d: SeoData, targetId: string, ideaId: string, done: boolean): SeoData => {
  const key = `${targetId}|${ideaId}`;
  return { ...d, content: { ...d.content, done: [...d.content.done.filter((x) => x !== key), ...(done ? [key] : [])] } };
};
/** Saves a finished check. The newest six stay. */
export function addRun(d: SeoData, projectId: string, run: { id: string; targets: Target[]; created_at: string; finished_at: string }): SeoData {
  const mine = recentRuns(d, projectId, 5);
  const seq = Math.max(0, ...mine.map((r) => r.seq)) + 1;
  return { ...d, content: { ...d.content, runs: [{ ...run, project_id: projectId, seq }, ...mine, ...d.content.runs.filter((r) => r.project_id !== projectId)] } };
}

export function contentSummaries(project: Project, d: SeoData): ToolSummary[] {
  const widget = { tool: "on-page-checker", label: "On Page SEO Checker", href: `/on-page-checker?project=${project.id}` };
  const runs = recentRuns(d, project.id);
  const targets = listTargets(d, project.id);
  const active = isActive(latestJob(d, project.id, ONPAGE_JOB));
  const run = runs[0];
  if (!run) {
    if (active) return [{ ...widget, state: "running", note: "Collecting ideas…" }];
    return [{ ...widget, state: "empty", cta: targets.length ? "Collect ideas" : "Set up", note: targets.length ? `${targets.length} pages ready to check` : "Get optimization ideas for your pages from live checks, the top 10 and Search Console." }];
  }
  const rows = runResults(d, project, run).map((r) => ({ url: r.url, open: openIdeas(d, r), priority: priorityScore(r.benchmark, openIdeas(d, r)) }));
  const top = [...rows].sort((a, b) => b.priority - a.priority)[0];
  const counts = runs.map((r) => runIdeas(d, project, r));
  return [
    {
      ...widget,
      state: active ? "running" : "ready",
      headline: { label: "Open ideas", value: rows.reduce((s, r) => s + r.open.length, 0).toLocaleString("en-US"), delta: counts[1] ? Math.round(((counts[0] - counts[1]) / counts[1]) * 1000) / 10 : null, upIsGood: false },
      stats: [
        { label: "Optimized", value: `${rows.filter((r) => !r.open.some((i) => i.priority === "high")).length} / ${rows.length}` },
        { label: "High priority", value: String(rows.reduce((s, r) => s + r.open.filter((i) => i.priority === "high").length, 0)) },
        { label: "Top page", value: top ? new URL(top.url).pathname : "n/a" },
      ],
      spark: counts.length > 1 ? [...counts].reverse() : undefined,
      updatedAt: run.finished_at,
      note: active ? "Collecting fresh ideas…" : undefined,
    },
  ];
}
