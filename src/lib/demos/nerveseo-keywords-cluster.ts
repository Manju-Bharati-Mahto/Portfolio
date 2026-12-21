import { database } from "./nerveseo-format.ts";
import { serp } from "./nerveseo-engine.ts";
import { kwTokens, stem, STOPWORDS } from "./nerveseo-keywords-text.ts";

export type Strictness = "loose" | "medium" | "strict";
export const STRICTNESS: { id: Strictness; label: string; note: string }[] = [
  { id: "loose", label: "Loose", note: "Shares ≥3 of the top-10 URLs, or ≥7 of the top-10 domains, with the pillar." },
  { id: "medium", label: "Medium", note: "Shares ≥3 of the top-10 URLs with the pillar keyword." },
  { id: "strict", label: "Strict", note: "Shares ≥5 of the top-10 URLs with the pillar keyword." },
];

export type ClusterInput = { keyword: string; volume: number | null; kd: number | null };
export type Cluster = {
  id: string;
  pillar: string;
  keywords: (ClusterInput & { sharedUrls: number })[];
  volume: number;
  hasVolume: boolean;
  avgKd: number | null;
};

export const MAX_CLUSTER_KEYWORDS = 1000;

export type SerpSets = Map<string, { urls: Set<string>; domains: Set<string> }>;

export const clusterOrder = (items: ClusterInput[]) =>
  [...items].sort((a, b) => (b.volume ?? -1) - (a.volume ?? -1) || a.keyword.localeCompare(b.keyword)).slice(0, MAX_CLUSTER_KEYWORDS);

export function clusterBySerps(items: ClusterInput[], serps: SerpSets, strictness: Strictness = "medium"): Cluster[] {
  const sorted = clusterOrder(items).filter((it) => serps.has(it.keyword));
  const minUrls = strictness === "strict" ? 5 : 3;
  const clusters: { pillar: ClusterInput; members: (ClusterInput & { sharedUrls: number })[] }[] = [];
  for (const it of sorted) {
    const s = serps.get(it.keyword)!;
    let best: (typeof clusters)[number] | null = null;
    let bestScore = 0;
    let bestUrls = 0;
    for (const c of clusters) {
      const p = serps.get(c.pillar.keyword)!;
      let urls = 0;
      for (const u of s.urls) if (p.urls.has(u)) urls++;
      let domains = 0;
      if (strictness === "loose") for (const d of s.domains) if (p.domains.has(d)) domains++;
      const ok = urls >= minUrls || (strictness === "loose" && domains >= 7);
      const score = urls * 2 + domains * 0.5;
      if (ok && score > bestScore) {
        best = c;
        bestScore = score;
        bestUrls = urls;
      }
    }
    if (best) best.members.push({ ...it, sharedUrls: bestUrls });
    else clusters.push({ pillar: it, members: [{ ...it, sharedUrls: s.urls.size }] });
  }
  return clusters.map((c, i) => toCluster(`c${i + 1}`, c.pillar.keyword, c.members)).sort((a, b) => b.keywords.length - a.keywords.length || b.volume - a.volume);
}

function toCluster(id: string, pillar: string, members: (ClusterInput & { sharedUrls: number })[]): Cluster {
  const kds = members.filter((m) => m.kd != null);
  const vols = members.filter((m) => m.volume != null);
  return {
    id,
    pillar,
    keywords: members,
    volume: members.reduce((s, m) => s + (m.volume ?? 0), 0),
    hasVolume: vols.length > 0,
    avgKd: kds.length ? Math.round(kds.reduce((s, m) => s + (m.kd ?? 0), 0) / kds.length) : null,
  };
}

/** Words that rarely give a keyword a page of its own. */
const GENERIC = new Set(["best", "top", "good", "new", "cheap", "affordable", "list", "india", "online", "free", "year", "last", "per", "low"]);

/**
 * Names the page a site would answer each keyword with. Words that most of the list shares say nothing
 * about the page, so "mba fees in pune" and "mba fee structure" both land on the page about fees.
 */
function pageTopics(keywords: string[]) {
  const words = new Map(keywords.map((k) => [k, kwTokens(k).filter((t) => !STOPWORDS.has(t)).map(stem).filter((t) => !GENERIC.has(t) && !/^\d+$/.test(t))]));
  const count = new Map<string, number>();
  for (const list of words.values()) for (const t of new Set(list)) count.set(t, (count.get(t) ?? 0) + 1);
  const common = new Set([...count].filter(([, n]) => keywords.length > 2 && n > keywords.length * 0.4).map(([t]) => t));
  return new Map([...words].map(([k, list]) => [k, list.filter((t) => !common.has(t)).slice(0, list.some((t) => common.has(t)) ? 1 : 2).join(" ")]));
}

export function clusterKeywords(items: ClusterInput[], dbInput: string, strictness: Strictness = "medium"): Cluster[] {
  const db = database(dbInput).code;
  const sorted = clusterOrder(items);
  const topics = pageTopics(sorted.map((i) => i.keyword));
  const serps: SerpSets = new Map(
    sorted.map((it) => {
      const domains = new Set(serp(it.keyword, db, { depth: 10 }).map((r) => r.domain));
      return [it.keyword, { urls: new Set([...domains].map((d) => `${d}/${topics.get(it.keyword)}`)), domains }];
    }),
  );
  return clusterBySerps(items, serps, strictness);
}
