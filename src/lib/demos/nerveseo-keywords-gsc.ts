import { getProjectGoogle, listProjects, type SeoData } from "./nerveseo-data.ts";
import { domainKeywords } from "./nerveseo-engine.ts";
import { database } from "./nerveseo-format.ts";
import { organicInsights } from "./nerveseo-google-data.ts";
import { matchesSeed, normalizeKw } from "./nerveseo-keywords-text.ts";

export const GSC_DAYS = 90;

export type GscKwStat = { keyword: string; clicks: number; impressions: number; ctr: number; position: number; page: string | null; site: string; project: string };
/** The short form the big keyword table works with. */
export type GscCell = { im: number; cl: number; po: number; pg?: string | null; s: string };
type Numbers = { clicks: number; impressions: number; ctr: number; position: number };
export type SitePerformance = {
  site: string;
  project: string;
  projectId: string;
  exact: Numbers | null;
  pages: (Numbers & { url: string })[];
  related: { query: string; clicks: number; impressions: number; position: number }[];
};

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** Every project with a Search Console property, with the queries it got in the last 90 days. */
function linkedSites(d: SeoData) {
  const seen = new Set<string>();
  return listProjects(d).flatMap((p) => {
    const { gscSite } = getProjectGoogle(d, p.id);
    if (!gscSite || seen.has(gscSite)) return [];
    seen.add(gscSite);
    const db = database(p.country).code;
    const queries = organicInsights(p.domain, db, gscSite, null, GSC_DAYS).gsc?.queries ?? [];
    const urls = new Map(domainKeywords(p.domain, db).map((k) => [k.keyword, k.url]));
    return [{ site: gscSite, project: p.name, projectId: p.id, queries: queries.map((q) => ({ ...q, ctr: round(q.ctr, 4), position: round(q.position, 1), page: urls.get(q.query) ?? null })) }];
  });
}
export const gscSiteCount = (d: SeoData) => linkedSites(d).length;

/** When two sites show for the same query, the one with more impressions counts. */
function collect(d: SeoData, wanted: (keyword: string) => boolean) {
  const out: Record<string, GscKwStat> = {};
  for (const s of linkedSites(d))
    for (const q of s.queries) {
      const keyword = normalizeKw(q.query);
      if (!wanted(keyword) || (out[keyword]?.impressions ?? -1) >= q.impressions) continue;
      out[keyword] = { keyword, clicks: q.clicks, impressions: q.impressions, ctr: q.ctr, position: q.position, page: q.page, site: s.site, project: s.project };
    }
  return out;
}
export function gscKeywordStats(d: SeoData, keywords: string[]) {
  const set = new Set(keywords.map(normalizeKw));
  return collect(d, (k) => set.has(k));
}
export const gscSeedStats = (d: SeoData, seed: string) => collect(d, (k) => matchesSeed(k, seed, "broad"));

export function toCells(stats: Record<string, GscKwStat>): Record<string, GscCell> {
  return Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, { im: s.impressions, cl: s.clicks, po: s.position, pg: s.page, s: s.site }]));
}

/** How each linked site does for one keyword. The site seen most often comes first. */
export function gscKeywordPerformance(d: SeoData, keywordInput: string): SitePerformance[] {
  const keyword = normalizeKw(keywordInput);
  const shown = (s: SitePerformance) => s.related.reduce((n, r) => n + r.impressions, 0);
  return linkedSites(d)
    .map((s) => {
      const exact = s.queries.find((q) => q.query === keyword);
      const numbers = exact ? { clicks: exact.clicks, impressions: exact.impressions, ctr: exact.ctr, position: exact.position } : null;
      return {
        site: s.site,
        project: s.project,
        projectId: s.projectId,
        exact: numbers,
        pages: numbers && exact?.page ? [{ url: exact.page, ...numbers }] : [],
        related: s.queries
          .filter((q) => q.query !== keyword && q.query.includes(keyword))
          .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks)
          .slice(0, 10)
          .map(({ query, clicks, impressions, position }) => ({ query, clicks, impressions, position })),
      };
    })
    .sort((a, b) => (b.exact?.impressions ?? -1) - (a.exact?.impressions ?? -1) || shown(b) - shown(a));
}
