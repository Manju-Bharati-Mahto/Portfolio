import { anchors as engineAnchors, backlinks as engineBacklinks, countryDistribution, domainCompetitors, domainFacts, domainKeywords, domainPages, memo, paidKeywordRows, referringDomains } from "./nerveseo-engine.ts";
import { database } from "./nerveseo-format.ts";
import type { CountryShare, Intent, MonthlyPoint, RankedKeyword, SerpFeature } from "./nerveseo-types.ts";

export type KeywordRow = {
  keyword: string;
  position: number;
  previousPosition: number | null;
  url: string;
  volume: number;
  kd: number;
  cpc: number;
  intents: Intent[];
  traffic: number;
  trafficPct: number;
  serpFeatures: SerpFeature[];
  ownedFeatures: SerpFeature[];
  trend: number[];
};

export type DomainOverview = {
  domain: string;
  db: string;
  topicName: string;
  authorityScore: number;
  organic: { traffic: number; trafficChangePct: number; keywords: number; keywordsChangePct: number; trafficCost: number };
  paid: { traffic: number; keywords: number; trafficCost: number };
  backlinks: { total: number; referringDomains: number; referringIps: number; followRatio: number };
  history: MonthlyPoint[];
  countries: CountryShare[];
  positionBuckets: { label: string; keywords: number }[];
  intents: { intent: Intent; keywords: number; traffic: number }[];
  serpFeatures: { feature: SerpFeature; keywords: number }[];
  brandedTraffic: { branded: number; nonBranded: number };
  topKeywords: KeywordRow[];
  competitors: { domain: string; commonKeywords: number; competitionLevel: number; organicKeywords: number; organicTraffic: number; authorityScore: number }[];
  topPages: { url: string; traffic: number; trafficPct: number; keywords: number }[];
  paidKeywords: { keyword: string; position: number; volume: number; cpc: number; traffic: number; url: string }[];
  ads: { keyword: string; title: string; description: string; url: string }[];
  referringDomains: { domain: string; authorityScore: number; backlinks: number; country: string; firstSeen: string }[];
  anchors: { anchor: string; referringDomains: number; backlinks: number }[];
  linkTypes: { type: string; count: number }[];
};

const BUCKETS: [string, number, number][] = [
  ["1–3", 1, 3],
  ["4–10", 4, 10],
  ["11–20", 11, 20],
  ["21–50", 21, 50],
  ["51–100", 51, 100],
];

export function toKeywordRow(k: RankedKeyword): KeywordRow {
  return {
    keyword: k.keyword,
    position: k.position,
    previousPosition: k.previousPosition,
    url: k.url,
    volume: k.metrics.volume,
    kd: k.metrics.kd,
    cpc: k.metrics.cpc,
    intents: k.metrics.intents,
    traffic: k.traffic,
    trafficPct: k.trafficPct,
    serpFeatures: k.metrics.serpFeatures,
    ownedFeatures: k.ownedFeatures,
    trend: k.metrics.trend,
  };
}

// The sample holds the strongest keywords only, so its counts are scaled up to the domain's totals.
const overviewOf = memo((domain: string, db: string): DomainOverview => {
  const f = domainFacts(domain, db);
  const sample = domainKeywords(domain, db);
  const scale = f.organicKeywords / Math.max(1, sample.length);
  const trafficScale = f.organicTraffic / Math.max(1, sample.reduce((s, k) => s + k.traffic, 0));
  const intents = (["informational", "navigational", "commercial", "transactional"] as Intent[]).map((intent) => {
    const rows = sample.filter((k) => k.metrics.intents[0] === intent);
    return { intent, keywords: Math.round(rows.length * scale), traffic: Math.round(rows.reduce((s, k) => s + k.traffic, 0) * trafficScale) };
  });
  const featureCounts = new Map<SerpFeature, number>();
  for (const k of sample) for (const ft of k.metrics.serpFeatures) featureCounts.set(ft, (featureCounts.get(ft) ?? 0) + 1);
  const branded = sample.filter((k) => k.branded).reduce((s, k) => s + k.traffic, 0);
  const nonBranded = sample.filter((k) => !k.branded).reduce((s, k) => s + k.traffic, 0);
  const home = domainFacts(domain, f.homeDb);
  const rds = referringDomains(domain);
  const bl = engineBacklinks(domain);
  const types = new Map<string, number>();
  for (const b of bl) types.set(b.type, (types.get(b.type) ?? 0) + 1);
  const blScale = home.backlinks / Math.max(1, bl.length);
  return {
    domain,
    db,
    topicName: f.topicName,
    authorityScore: f.authorityScore,
    organic: { traffic: f.organicTraffic, trafficChangePct: f.trafficChangePct, keywords: f.organicKeywords, keywordsChangePct: f.keywordsChangePct, trafficCost: f.organicTrafficCost },
    paid: { traffic: f.paidTraffic, keywords: f.paidKeywords, trafficCost: f.paidTrafficCost },
    backlinks: { total: f.backlinks, referringDomains: f.referringDomains, referringIps: f.referringIps, followRatio: f.followRatio },
    history: f.history,
    countries: countryDistribution(domain),
    positionBuckets: BUCKETS.map(([label, a, b]) => ({ label, keywords: Math.round(sample.filter((k) => k.position >= a && k.position <= b).length * scale) })),
    intents,
    serpFeatures: [...featureCounts.entries()]
      .filter(([ft]) => ft !== "related_searches")
      .map(([feature, n]) => ({ feature, keywords: Math.round(n * scale) }))
      .sort((a, b) => b.keywords - a.keywords),
    brandedTraffic: { branded: Math.round(branded * trafficScale), nonBranded: Math.round(nonBranded * trafficScale) },
    topKeywords: sample.slice(0, 10).map(toKeywordRow),
    competitors: domainCompetitors(domain, db, 10).map((c) => ({ domain: c.domain, commonKeywords: c.commonKeywords, competitionLevel: c.competitionLevel, organicKeywords: c.organicKeywords, organicTraffic: c.organicTraffic, authorityScore: c.authorityScore })),
    topPages: domainPages(domain, db).slice(0, 8).map((p) => ({ url: p.url, traffic: Math.round(p.traffic * trafficScale), trafficPct: p.trafficPct, keywords: Math.round(p.keywords * scale) })),
    paidKeywords: paidKeywordRows(domain, db).slice(0, 8).map((p) => ({ keyword: p.keyword, position: p.position, volume: p.metrics.volume, cpc: p.metrics.cpc, traffic: p.traffic, url: p.url })),
    ads: paidKeywordRows(domain, db).slice(0, 3).map((p) => ({ keyword: p.keyword, title: p.adTitle, description: p.adDescription, url: p.url })),
    referringDomains: rds.slice(0, 8).map((r) => ({ domain: r.domain, authorityScore: r.authorityScore, backlinks: r.backlinks, country: r.country, firstSeen: r.firstSeen })),
    anchors: engineAnchors(domain).slice(0, 8).map((a) => ({ anchor: a.anchor, referringDomains: a.referringDomains, backlinks: a.backlinks })),
    linkTypes: [...types.entries()].map(([type, n]) => ({ type, count: Math.round(n * blScale) })),
  };
}, 60);

export const getDomainOverview = (domain: string, db: string) => overviewOf(domain, database(db).code);
