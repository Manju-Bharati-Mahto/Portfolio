import { DATABASES, database } from "./nerveseo-format.ts";
import { brandPhrase, clamp, ctrFor, domainEntity, domainLinkStats, keywordMetrics, memo, rng, serp, slugify, topicFor, topicPool } from "./nerveseo-engine.ts";
import { clusterKeywords } from "./nerveseo-keywords-cluster.ts";
import { ideaPool, selectIdeas } from "./nerveseo-keywords-ideas.ts";
import { keywordRow, keywordRows, trendMonths } from "./nerveseo-keywords-metrics.ts";
import { normalizeKw, titleCase } from "./nerveseo-keywords-text.ts";
import type { IdeaRow, KwRow } from "./nerveseo-keywords-types.ts";

export type SerpRow = {
  position: number;
  url: string;
  title: string;
  domain: string;
  domainAs: number;
  refDomains: number;
  backlinks: number;
  traffic: number;
  urlKeywords: number;
  isProject: boolean;
};

export type IdeaBlock = { total: number; volume: number | null; top: IdeaRow[] };
export type SampleAd = { domain: string; title: string; displayUrl: string; description: string; position: number };

export type KeywordOverview = {
  keyword: string;
  db: string;
  topicName: string;
  metrics: KwRow;
  globalVolume: number;
  countries: { db: string; name: string; flag: string; volume: number }[];
  months: string[];
  variations: IdeaBlock;
  questions: IdeaBlock;
  related: IdeaBlock;
  serp: SerpRow[];
  rdNeeded: number | null;
  ads: SampleAd[];
  strategy: { pillar: string; pillarKeywords: number; pillarVolume: number; subpages: { name: string; keywords: number; volume: number }[]; importKeywords: string[] } | null;
  fetchedAt: string;
};

function block(rows: ReturnType<typeof selectIdeas>): IdeaBlock {
  return { total: rows.total, volume: rows.rows.length ? rows.totalVolume : null, top: rows.rows.slice(0, 5) };
}

function serpRows(keyword: string, db: string, projectDomains: string[], m: KwRow): SerpRow[] {
  // Only projects about the same subject can rank, so a software site never shows up for a course
  const topic = topicFor(keyword).id;
  const same = projectDomains.filter((d) => domainEntity(d).topicId === topic);
  const extra = same.length ? { extraDomains: same } : {};
  return serp(keyword, db, { ...extra, depth: 20 }).map((r) => {
    const f = domainLinkStats(r.domain);
    const g = rng(`kw-serp-page:${keyword}:${db}:${r.url}`);
    const share = clamp(g.logNormal(0.018, 0.9) * (1.35 - Math.min(r.position, 20) * 0.045), 0.0004, 0.3);
    const refDomains = Math.max(r.position <= 10 ? 1 : 0, Math.round(f.referringDomains * share));
    const backlinks = Math.round(refDomains * g.logNormal(3.2, 0.7));
    const urlKeywords = Math.max(1, Math.round(g.logNormal(12 + 260 * f.strength ** 2, 0.75)));
    const traffic = Math.round((m.volume ?? 0) * ctrFor(r.position, m.features) * (1 + Math.log10(1 + urlKeywords) * g.range(0.4, 1.3)));
    return { position: r.position, url: r.url, title: r.title, domain: r.domain, domainAs: f.authorityScore, refDomains, backlinks, traffic, urlKeywords, isProject: projectDomains.includes(r.domain) };
  });
}

function sampleAds(keyword: string, db: string, m: KwRow): SampleAd[] {
  if ((m.competition ?? 0) < 0.35 && !m.features.includes("ads_top")) return [];
  const topic = topicFor(keyword);
  const r = rng(`kw-ads:${keyword}:${db}`);
  const advertisers = r.sample(topicPool(topic.id).filter((e) => e.kind !== "giant"), 3);
  const k = titleCase(keyword);
  return advertisers.map((e, i) => {
    const brand = titleCase(brandPhrase(e.domain));
    const title = r.pick([`${k} | ${brand}® Official Site`, `Shop ${k} - Free Shipping & Returns | ${brand}`, `${k} from ${brand} - Compare Top Options`, `Best ${k} of ${new Date().getUTCFullYear()} | ${brand}`]);
    const description = r.pick([
      `Looking for ${keyword}? ${brand} offers trusted choices, transparent pricing and fast support. Get started today.`,
      `Get ${keyword} from ${brand}. Rated 4.8/5 by customers. Save up to 30% this week only.`,
      `Compare ${keyword} side by side. Expert picks, honest reviews and exclusive deals at ${brand}.`,
    ]);
    return { domain: e.domain, title, displayUrl: `www.${e.domain}/${slugify(keyword).slice(0, 30)}`, description, position: i + 1 };
  });
}

/** Groups the keyword's own variations into one main page and a few subpages. */
function strategyFor(keyword: string, db: string, variations: IdeaRow[]): KeywordOverview["strategy"] {
  if (variations.length < 5) return null;
  const topicId = topicFor(keyword).id;
  const sameTopic = variations.filter((r) => topicFor(r.keyword).id === topicId).slice(0, 60);
  const clusters = clusterKeywords(sameTopic.map((r) => ({ keyword: r.keyword, volume: r.volume, kd: r.kd })), db, "medium");
  const pillar = clusters.find((c) => c.keywords.some((k) => k.keyword === keyword)) ?? clusters[0];
  if (!pillar) return null;
  return {
    pillar: pillar.pillar,
    pillarKeywords: pillar.keywords.length,
    pillarVolume: pillar.volume,
    subpages: clusters.filter((c) => c !== pillar && c.keywords.length > 1).slice(0, 4).map((c) => ({ name: c.pillar, keywords: c.keywords.length, volume: c.volume })),
    importKeywords: variations.slice(0, 50).map((r) => r.keyword),
  };
}

const overviewOf = memo((keyword: string, db: string, projectDomains: string[]): KeywordOverview => {
  const metrics = keywordRow(keyword, db);
  const pool = ideaPool(keyword, db);
  const results = serpRows(keyword, db, projectDomains, metrics);
  const top10 = results.filter((r) => r.position <= 10).map((r) => r.refDomains).sort((a, b) => a - b);
  const variations = selectIdeas(pool, "broad", false, 100);
  return {
    keyword,
    db,
    topicName: topicFor(keyword).name,
    metrics,
    globalVolume: keywordMetrics(keyword, db).globalVolume,
    countries: DATABASES.map((d) => ({ db: d.code, name: d.name, flag: d.flag, volume: keywordMetrics(keyword, d.code).volume })).sort((a, b) => b.volume - a.volume),
    months: trendMonths(),
    variations: block(variations),
    questions: block(selectIdeas(pool, "broad", true, 5)),
    related: block(selectIdeas(pool, "related", false, 5)),
    serp: results,
    rdNeeded: top10.length ? top10[Math.floor(top10.length / 2)] : null,
    ads: sampleAds(keyword, db, metrics),
    strategy: strategyFor(keyword, db, variations.rows),
    fetchedAt: pool.fetchedAt,
  };
}, 50);
export const getKeywordOverview = (keyword: string, db: string, projectDomains: string[] = []) => overviewOf(normalizeKw(keyword), database(db).code, [...projectDomains].sort());

export function getBulkOverview(keywords: string[], dbInput: string) {
  const db = database(dbInput).code;
  const data = keywordRows(keywords, db);
  return { data, db, global: Object.fromEntries(data.map((r) => [r.keyword, keywordMetrics(r.keyword, db).globalVolume])) as Record<string, number> };
}
