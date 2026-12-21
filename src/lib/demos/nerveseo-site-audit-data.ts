import type { SeoData } from "./nerveseo-data.ts";
import type { Project } from "./nerveseo-projects.ts";
import { daysAgo } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import { analyze } from "./nerveseo-site-audit-analyze.ts";
import { CHECK_MAP } from "./nerveseo-site-audit-checks.ts";
import { CRAWL_KIND, getConfig } from "./nerveseo-site-audit-config.ts";
import { crawlSite, measureCwv } from "./nerveseo-site-audit-crawl.ts";
import { scoreCrawl } from "./nerveseo-site-audit-score.ts";
import type { AuditConfig, CrawlOutput, CrawlStats, CrawlStatus, CwvSummary, LiveProgress, PageData, SiteFacts } from "./nerveseo-site-audit-types.ts";

/**
 * One crawl as the store keeps it: only what is needed to play it again. The pages, links and issues come out
 * of the same invented site every time, so they are worked out when a screen asks for them.
 */
export interface CrawlRun {
  id: string;
  project_id: string;
  domain: string;
  siteName: string;
  status: CrawlStatus;
  config: AuditConfig;
  seq: number;
  stoppedAt: number | null;
  /** Name of the last Core Web Vitals measurement */
  cwvRun: string;
  cwvAt: string;
  live: Partial<LiveProgress>;
  details_pruned: boolean;
  started_at: string;
  finished_at: string | null;
}
/** Everything the site-audit pages remember. */
export interface SiteAuditData {
  crawls: CrawlRun[];
}

export type CrawlRow = {
  id: string;
  project_id: string;
  job_id: string | null;
  status: CrawlStatus;
  config: AuditConfig;
  start_url: string;
  pages_crawled: number;
  health: number | null;
  errors: number;
  warnings: number;
  notices: number;
  stats: CrawlStats;
  site: SiteFacts;
  cwv: CwvSummary | null;
  live: Partial<LiveProgress>;
  error: string | null;
  details_pruned: boolean;
  started_at: string;
  finished_at: string | null;
};
export type CrawlBrief = Pick<CrawlRow, "id" | "status" | "pages_crawled" | "health" | "errors" | "warnings" | "notices" | "error" | "details_pruned" | "started_at" | "finished_at" | "start_url"> & {
  byCheck: Record<string, number>;
  themes: CrawlStats["themes"] | null;
  durationMs: number | null;
};

const KEEP_DETAILED = 6;
const KEEP_SUMMARY = 30;

const run = (project: Project, seq: number, days: number, hour: number, minutes: number, config: AuditConfig): CrawlRun => {
  const started_at = daysAgo(days, hour);
  const finished_at = new Date(Date.parse(started_at) + minutes * 60_000).toISOString();
  return { id: `crawl-${project.id}-${seq}`, project_id: project.id, domain: project.domain, siteName: project.name, status: "done", config, seq, stoppedAt: null, cwvRun: String(seq), cwvAt: finished_at, live: {}, details_pruned: false, started_at, finished_at };
};
export function seedSiteAudit(projects: Project[]): SiteAuditData {
  const weekly = (id: string, count: number, last: number, minutes: number) => {
    const p = projects.find((x) => x.id === id);
    return p ? Array.from({ length: count }, (_, i) => run(p, count - i, last + i * 7, 5, minutes + (i % 3) * 0.4, getConfig(p))) : [];
  };
  return prune({ crawls: [...weekly("riverside", 9, 1, 3.9), ...weekly("online", 2, 3, 1.6)] });
}

/** Keeps page details for the newest crawls only, as the real app does. */
function prune(d: SiteAuditData): SiteAuditData {
  const seen = new Map<string, number>();
  return {
    crawls: [...d.crawls]
      .sort((a, b) => b.started_at.localeCompare(a.started_at))
      .flatMap((c) => {
        const n = seen.get(c.project_id) ?? 0;
        seen.set(c.project_id, n + 1);
        return n >= KEEP_SUMMARY ? [] : [n >= KEEP_DETAILED && !c.details_pruned ? { ...c, details_pruned: true } : c];
      }),
  };
}

/* What a crawl found */

function cwvTargets(out: CrawlOutput) {
  const home = out.site.homepage.finalUrl ?? out.site.homepage.url;
  const inl = new Map<string, number>();
  for (const l of out.links) if (l.kind === "a" && l.internal) inl.set(l.target, (inl.get(l.target) ?? 0) + 1);
  const top = out.pages
    .filter((p) => p.status === 200 && p.data.html && !p.data.html.noindex && p.url !== home)
    .sort((a, b) => (inl.get(b.url) ?? 0) - (inl.get(a.url) ?? 0))
    .slice(0, 5)
    .map((p) => p.url);
  return [home, ...top];
}

const results = new WeakMap<CrawlRun, ReturnType<typeof replay>>();
function replay(c: CrawlRun) {
  const durationMs = c.finished_at ? Date.parse(c.finished_at) - Date.parse(c.started_at) : 0;
  const out = crawlSite({ domain: c.domain, siteName: c.siteName, config: c.config, seq: c.seq, startedAt: c.started_at, durationMs, stoppedAt: c.stoppedAt });
  const cwv: CwvSummary | null = out.stopped ? null : measureCwv(cwvTargets(out), c.config.device, c.cwvRun, c.cwvAt);
  const judged = analyze(out, cwv);
  const scored = scoreCrawl(out.pages.map((p) => ({ id: p.id, status: p.status, noindex: !!p.data.html?.noindex })), judged.issues, cwv, durationMs);
  scored.stats.htmlPages = out.pages.filter((p) => p.data.html).length;
  const idByUrl = new Map(out.pages.map((p) => [p.url, p.id]));
  const links = out.links
    .filter((l) => l.kind === "a")
    .map((l) => ({ ...l, rel: l.rel ?? "", target_id: l.internal ? (idByUrl.get(l.target) ?? null) : null, status: l.internal ? judged.statusOf(l.target).status : (out.external.get(l.target)?.status ?? null) }));
  const inlinks = new Map<number, number>();
  for (const l of links) if (l.target_id && l.target_id !== l.sourceId) inlinks.set(l.target_id, (inlinks.get(l.target_id) ?? 0) + 1);
  return { out, cwv, issues: judged.issues, scored, links, inlinks };
}
function found(c: CrawlRun) {
  const old = results.get(c);
  if (old) return old;
  const fresh = replay(c);
  results.set(c, fresh);
  return fresh;
}

const toRow = (c: CrawlRun): CrawlRow => {
  const { out, cwv, scored } = found(c);
  return {
    id: c.id, project_id: c.project_id, job_id: null, status: c.status, config: c.config, start_url: c.config.startUrl,
    pages_crawled: out.pages.filter((p) => p.status != null).length,
    health: scored.health, errors: scored.errors, warnings: scored.warnings, notices: scored.notices, stats: scored.stats, site: out.site, cwv,
    live: c.live, error: null, details_pruned: c.details_pruned, started_at: c.started_at, finished_at: c.finished_at,
  };
};
const toBrief = (c: CrawlRun): CrawlBrief => {
  const r = toRow(c);
  return { id: r.id, status: r.status, pages_crawled: r.pages_crawled, health: r.health, errors: r.errors, warnings: r.warnings, notices: r.notices, error: r.error, details_pruned: r.details_pruned, started_at: r.started_at, finished_at: r.finished_at, start_url: r.start_url, byCheck: r.stats.byCheck, themes: r.stats.themes, durationMs: r.stats.durationMs };
};

const ofProject = (d: SiteAuditData, projectId: string) => d.crawls.filter((c) => c.project_id === projectId);
const finished = (c: CrawlRun) => c.status === "done" || c.status === "stopped";
export const findRun = (d: SiteAuditData, id: string) => d.crawls.find((c) => c.id === id);
export const getCrawl = (d: SiteAuditData, projectId: string, id: string) => {
  const c = findRun(d, id);
  return c && c.project_id === projectId && finished(c) ? toRow(c) : null;
};
export const latestCompleted = (d: SiteAuditData, projectId: string) => {
  const c = ofProject(d, projectId).find(finished);
  return c ? toRow(c) : null;
};
export const listCrawls = (d: SiteAuditData, projectId: string, limit = 30): CrawlBrief[] => ofProject(d, projectId).filter(finished).slice(0, limit).map(toBrief);
export const runningCrawl = (d: SiteAuditData, projectId: string) => ofProject(d, projectId).find((c) => c.status === "running");

/** A new crawl of a project, not finished yet. */
export const newCrawl = (d: SiteAuditData, project: Project, id: string, at: string): CrawlRun => ({
  id, project_id: project.id, domain: project.domain, siteName: project.name, status: "running", config: getConfig(project), seq: Math.max(0, ...ofProject(d, project.id).map((c) => c.seq)) + 1,
  stoppedAt: null, cwvRun: id, cwvAt: at, live: {}, details_pruned: false, started_at: at, finished_at: null,
});
export const putCrawl = (d: SiteAuditData, crawl: CrawlRun): SiteAuditData => prune({ crawls: [crawl, ...d.crawls.filter((c) => c.id !== crawl.id)] });
export const dropCrawl = (d: SiteAuditData, id: string): SiteAuditData => ({ crawls: d.crawls.filter((c) => c.id !== id) });

/* Rows for the tables. Each takes the store and the id of a crawl. */

const of = (d: SiteAuditData, id: string) => {
  const c = findRun(d, id);
  return c && !c.details_pruned ? found(c) : null;
};

export type IssueSample = { check_id: string; url: string; detail: string; page_id: number | null };
export function issueSamples(d: SiteAuditData, crawlId: string, perCheck = 3): IssueSample[] {
  const count = new Map<string, number>();
  return (of(d, crawlId)?.issues ?? []).flatMap((i) => {
    const n = (count.get(i.check) ?? 0) + 1;
    count.set(i.check, n);
    return n <= perCheck ? [{ check_id: i.check, url: i.url, detail: i.detail, page_id: i.pageId }] : [];
  });
}

export type IssueRow = { page_id: number | null; url: string; detail: string; status: number | null; depth: number | null; inlinks: number | null; title: string | null };
export function issueRows(d: SiteAuditData, crawlId: string, checkId: string): IssueRow[] {
  const r = of(d, crawlId);
  if (!r) return [];
  const pages = new Map(r.out.pages.map((p) => [p.id, p]));
  return r.issues
    .filter((i) => i.check === checkId)
    .map((i) => {
      const p = i.pageId == null ? undefined : pages.get(i.pageId);
      return { page_id: i.pageId, url: i.url, detail: i.detail, status: p?.status ?? null, depth: p?.depth ?? null, inlinks: p ? (r.inlinks.get(p.id) ?? 0) : null, title: p?.data.html?.title ?? null };
    });
}

export type PageRow = {
  id: number;
  url: string;
  final_url: string | null;
  status: number | null;
  depth: number | null;
  content_type: string | null;
  response_ms: number | null;
  size_bytes: number | null;
  title: string | null;
  indexable: boolean;
  in_sitemap: boolean;
  inlinks: number;
  errors: number;
  warnings: number;
  notices: number;
  words: number | null;
  blocked: string | null;
  source: string | null;
  error: string | null;
};
type Found = ReturnType<typeof replay>;
function pageRow(r: Found, p: Found["out"]["pages"][number]): PageRow {
  const counts = r.scored.perPageCounts.get(p.id);
  const h = p.data.html;
  return {
    id: p.id, url: p.url, final_url: p.finalUrl, status: p.status, depth: p.depth, content_type: p.contentType, response_ms: p.responseMs, size_bytes: p.sizeBytes, title: h?.title ?? null,
    indexable: p.status === 200 && !!h && !h.noindex && (!h.canonical || h.canonical === p.url), in_sitemap: p.inSitemap, inlinks: r.inlinks.get(p.id) ?? 0,
    errors: counts?.errors ?? 0, warnings: counts?.warnings ?? 0, notices: counts?.notices ?? 0, words: h?.wordCount ?? null, blocked: p.data.blocked, source: p.data.source, error: p.data.error,
  };
}
export function pageTable(d: SiteAuditData, crawlId: string): PageRow[] {
  const r = of(d, crawlId);
  return r ? r.out.pages.map((p) => pageRow(r, p)) : [];
}

export type StatRow = {
  id: number;
  url: string;
  status: number | null;
  depth: number | null;
  content_type: string | null;
  response_ms: number | null;
  size_bytes: number | null;
  indexable: boolean;
  in_sitemap: boolean;
  inlinks: number;
  errors: number;
  warnings: number;
  ttfb: number | null;
  enc: string | null;
  words: number | null;
  ratio: number | null;
  int_links: number | null;
  ext_links: number | null;
  images: number | null;
  missing_alt: number | null;
  ld_types: string[] | null;
  ld_count: number | null;
  ld_errors: number | null;
  microdata: number | null;
  has_og: boolean | null;
  has_tw: boolean | null;
  hreflang: number | null;
  lang: string | null;
  noindex: boolean | null;
  blocked: string | null;
  canonical: string | null;
  hsts: string | null;
  https: boolean;
  scripts: number | null;
  styles: number | null;
  title: string | null;
  xcto: string | null;
  csp: string | null;
  xfo: string | null;
  refpol: string | null;
  viewport: string | null;
  doctype: boolean | null;
  charset: string | null;
};
export function statRows(d: SiteAuditData, crawlId: string): StatRow[] {
  const r = of(d, crawlId);
  if (!r) return [];
  return r.out.pages.map((p) => {
    const h = p.data.html;
    const top = p.data.headers;
    const row = pageRow(r, p);
    return {
      id: p.id, url: p.url, status: p.status, depth: p.depth, content_type: p.contentType, response_ms: p.responseMs, size_bytes: p.sizeBytes, indexable: row.indexable, in_sitemap: p.inSitemap, inlinks: row.inlinks, errors: row.errors, warnings: row.warnings,
      ttfb: p.data.ttfbMs, enc: top?.encoding ?? null, words: h?.wordCount ?? null, ratio: h?.textRatio ?? null, int_links: h?.internalLinks ?? null, ext_links: h?.externalLinks ?? null, images: h?.images ?? null, missing_alt: h?.imagesMissingAlt ?? null,
      ld_types: h?.jsonLd.types ?? null, ld_count: h?.jsonLd.count ?? null, ld_errors: h?.jsonLd.errors.length ?? null, microdata: h?.microdata.length ?? null, has_og: h ? "title" in h.og : null, has_tw: h ? "card" in h.twitter : null,
      hreflang: h?.hreflang.length ?? null, lang: h?.lang ?? null, noindex: h?.noindex ?? null, blocked: p.data.blocked, canonical: h?.canonical ?? null, hsts: top?.hsts ?? null, https: p.url.startsWith("https:"),
      scripts: h?.scripts ?? null, styles: h?.stylesheets ?? null, title: h?.title ?? null, xcto: top?.xcto ?? null, csp: top?.csp ?? null, xfo: top?.xfo ?? null, refpol: top?.referrer ?? null, viewport: h?.viewport ?? null, doctype: h?.doctype ?? null, charset: h?.charset ?? null,
    };
  });
}

export const hreflangRows = (d: SiteAuditData, crawlId: string) =>
  (of(d, crawlId)?.out.pages ?? []).flatMap((p) => (p.data.html?.hreflang.length ? [{ id: p.id, url: p.url, lang: p.data.html.lang, hreflang: p.data.html.hreflang }] : [])).slice(0, 100);

const sevRank = (id: string) => ({ error: 0, warning: 1, notice: 2 })[CHECK_MAP[id]?.severity ?? "notice"];
export type PageDetail = PageRow & { data: PageData };
export function pageDetail(d: SiteAuditData, crawlId: string, pageId: number) {
  const r = of(d, crawlId);
  const p = r?.out.pages.find((x) => x.id === pageId);
  if (!r || !p) return null;
  const page: PageDetail = { ...pageRow(r, p), data: p.data };
  const byId = new Map(r.out.pages.map((x) => [x.id, x]));
  return {
    page,
    issues: r.issues.filter((i) => i.pageId === pageId).map((i) => ({ check_id: i.check, detail: i.detail })).sort((a, b) => sevRank(a.check_id) - sevRank(b.check_id)),
    outlinks: r.links.filter((l) => l.sourceId === pageId).sort((a, b) => Number(b.internal) - Number(a.internal) || a.target.localeCompare(b.target)).slice(0, 500),
    inlinks: r.links.filter((l) => l.target_id === pageId).slice(0, 200).map((l) => ({ id: l.sourceId, url: byId.get(l.sourceId)?.url ?? "", anchor: l.anchor, nofollow: l.nofollow, rel: l.rel })),
  };
}

/* Files to download */

export const allIssues = (d: SiteAuditData, crawlId: string) => (of(d, crawlId)?.issues ?? []).map((i) => ({ check_id: i.check, url: i.url, detail: i.detail, page_id: i.pageId }));
export function allLinks(d: SiteAuditData, crawlId: string) {
  const r = of(d, crawlId);
  const url = new Map(r?.out.pages.map((p) => [p.id, p.url]));
  return (r?.links ?? []).map((l) => ({ source: url.get(l.sourceId) ?? "", target: l.target, anchor: l.anchor, internal: l.internal, nofollow: l.nofollow, rel: l.rel, status: l.status }));
}
export function pageExport(d: SiteAuditData, crawlId: string) {
  const r = of(d, crawlId);
  return r
    ? r.out.pages.map((p) => {
        const x = pageRow(r, p);
        const h = p.data.html;
        return {
          url: x.url, status: x.status, final_url: x.final_url, depth: x.depth, content_type: x.content_type, response_ms: x.response_ms, size_bytes: x.size_bytes, title: x.title, indexable: x.indexable, in_sitemap: x.in_sitemap,
          inlinks: x.inlinks, errors: x.errors, warnings: x.warnings, notices: x.notices, words: x.words, description: h?.description, h1: h?.h1[0], canonical: h?.canonical, meta_robots: h?.metaRobots, lang: h?.lang,
        };
      })
    : [];
}

const LINK_SCOPED = new Set(Object.values(CHECK_MAP).filter((c) => c.scope === "link").map((c) => c.id));
/** What is new and what is gone between two crawls, by check. A page that was not crawled again does not count as fixed. */
export function diffCrawls(d: SiteAuditData, olderId: string, newerId: string) {
  const a = allIssues(d, olderId);
  const b = allIssues(d, newerId);
  const recrawled = new Set(of(d, newerId)?.out.pages.filter((p) => (p.status ?? 0) > 0).map((p) => p.url));
  const key = (i: { check_id: string; url: string; detail: string }) => (LINK_SCOPED.has(i.check_id) ? `${i.check_id}|${i.url}|${i.detail}` : `${i.check_id}|${i.url}`);
  const ka = new Set(a.map(key));
  const kb = new Set(b.map(key));
  const out = new Map<string, { added: { url: string; detail: string }[]; fixed: { url: string; detail: string }[] }>();
  const get = (id: string) => out.get(id) ?? out.set(id, { added: [], fixed: [] }).get(id)!;
  const seenB = new Set<string>();
  for (const i of b) {
    const k = key(i);
    if (seenB.has(k)) continue;
    seenB.add(k);
    if (!ka.has(k)) get(i.check_id).added.push({ url: i.url, detail: i.detail });
  }
  const seenA = new Set<string>();
  for (const i of a) {
    const k = key(i);
    if (seenA.has(k)) continue;
    seenA.add(k);
    if (!kb.has(k) && (i.page_id == null || recrawled.has(i.url))) get(i.check_id).fixed.push({ url: i.url, detail: i.detail });
  }
  return out;
}

/* Project cards */

export function siteAuditSummaries(project: Project, data: SeoData): ToolSummary[] {
  const tool = { tool: "site-audit", label: "Site Audit", href: `/site-audit?project=${project.id}` };
  const done = listCrawls(data.siteAudit, project.id, 12);
  const job = data.jobs.find((j) => j.project_id === project.id && j.kind === CRAWL_KIND);
  const running = job && (job.status === "queued" || job.status === "running") ? job : null;
  const [last, prev] = done;
  if (!last)
    return running
      ? [{ ...tool, state: "running", note: running.message ?? "Crawl queued…", stats: [{ label: "Progress", value: running.total ? `${running.progress} / ${running.total}` : "Starting" }] }]
      : [{ ...tool, state: "empty", cta: "Set up", note: "Crawl the site to find technical SEO issues." }];
  const more = prev ? last.errors - prev.errors : 0;
  return [
    {
      ...tool,
      state: running ? "running" : "ready",
      headline: { label: "Site Health", value: `${last.health ?? 0}%`, delta: prev?.health != null && last.health != null ? last.health - prev.health : null, deltaUnit: "points", upIsGood: true },
      stats: [
        { label: "Errors", value: `${last.errors.toLocaleString()}${prev ? ` (${more >= 0 ? "+" : ""}${more})` : ""}` },
        { label: "Warnings", value: last.warnings.toLocaleString() },
        { label: "Pages crawled", value: last.pages_crawled.toLocaleString() },
      ],
      spark: [...done].reverse().map((c) => c.health ?? 0),
      updatedAt: last.finished_at ?? last.started_at,
      note: running ? (running.message ?? "Re-crawling…") : last.status === "stopped" ? "Last crawl was stopped early" : undefined,
    },
  ];
}
