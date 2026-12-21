import { domainKeywords, hash, isBrandKeyword, keywordMetrics, positionOn, serp, topicFor, unit, urlFor } from "./nerveseo-engine.ts";
import type { Intent, SerpFeature } from "./nerveseo-types.ts";
import type { RankRow } from "./nerveseo-position-tracking-metrics.ts";
import type { Campaign, Device, TrackedKeyword } from "./nerveseo-position-tracking-types.ts";

/** What one check stores for one keyword × device × day. */
export type Snapshot = {
  positions: Record<string, number | null>;
  urls: Record<string, string | null>;
  own_urls: { url: string; position: number }[];
  features: SerpFeature[];
  owned: SerpFeature[];
  fs_owner: string | null;
};
export type SerpTop = { d: string; p: number; u: string }[];

/** The same rule as in the engine, so this tool agrees with Organic Research. */
function ownedFor(position: number | null, features: SerpFeature[], key: string): SerpFeature[] {
  if (position == null) return [];
  const out: SerpFeature[] = [];
  if (position <= 3 && features.includes("featured_snippet") && unit(`fs:${key}`) < 0.45) out.push("featured_snippet");
  if (position <= 5 && features.includes("ai_overview") && unit(`aio:${key}`) < 0.5) out.push("ai_overview");
  if (position <= 10 && features.includes("people_also_ask") && unit(`paa:${key}`) < 0.25) out.push("people_also_ask");
  if (position <= 10 && features.includes("image_pack") && unit(`img:${key}`) < 0.3) out.push("image_pack");
  if (position <= 3 && features.includes("sitelinks")) out.push("sitelinks");
  if (position <= 10 && features.includes("video") && unit(`vid:${key}`) < 0.2) out.push("video");
  return out;
}

const ALT_INTENT: Record<Intent, Intent> = { informational: "commercial", commercial: "informational", transactional: "informational", navigational: "informational" };

/**
 * One answer per keyword, device and day. Some keywords get a second ranking page, or a page that changes
 * over time, so the Cannibalization report has something to show.
 */
export function collector(db: string, ownDomain: string, domains: string[]) {
  const ownUrls = new Map(domainKeywords(ownDomain, db).map((k) => [k.keyword, k.url]));
  const perKeyword = new Map<string, { features: SerpFeature[]; urls: Record<string, string>; alt: string; top: SerpTop; mode: "multi" | "switch" | "single"; phase: number }>();

  const prepare = (keyword: string) => {
    const hit = perKeyword.get(keyword);
    if (hit) return hit;
    const m = keywordMetrics(keyword, db);
    const topic = topicFor(keyword);
    const list = serp(keyword, db, { extraDomains: domains });
    const urls: Record<string, string> = {};
    for (const d of domains) {
      const fromSerp = list.find((s) => s.domain === d)?.url;
      urls[d] = (d === ownDomain ? ownUrls.get(keyword) : undefined) ?? fromSerp ?? urlFor(d, keyword, topic, m.intents, isBrandKeyword(keyword, d));
    }
    const altIntent = ALT_INTENT[m.intents[0] ?? "informational"];
    let alt = urlFor(ownDomain, keyword, topic, [altIntent], false);
    if (alt === urls[ownDomain]) alt = urlFor(ownDomain, keyword, topic, ["transactional"], false);
    const u = unit(`pt:cann:${ownDomain}:${keyword}`);
    const entry = {
      features: m.serpFeatures,
      urls,
      alt,
      top: list.slice(0, 20).map((s) => ({ d: s.domain, p: s.position, u: s.url })),
      mode: (u < 0.09 ? "multi" : u < 0.16 ? "switch" : "single") as "multi" | "switch" | "single",
      phase: (hash(`pt:phase:${keyword}`) % 628) / 100,
    };
    perKeyword.set(keyword, entry);
    return entry;
  };

  return (keyword: string, device: Device, day: string): { snapshot: Snapshot; top: SerpTop } => {
    const k = prepare(keyword);
    const positions: Record<string, number | null> = {};
    const urls: Record<string, string | null> = {};
    for (const d of domains) {
      positions[d] = positionOn(d, keyword, db, device, day);
      urls[d] = positions[d] == null ? null : k.urls[d];
    }
    const own = positions[ownDomain];
    let own_urls: { url: string; position: number }[] = [];
    if (own != null) {
      const dayNum = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
      if (k.mode === "multi") {
        own_urls = [
          { url: k.urls[ownDomain], position: own },
          { url: k.alt, position: Math.min(100, own + 2 + (hash(`pt:alt:${keyword}:${device}`) % 18)) },
        ];
      } else if (k.mode === "switch" && Math.sin(dayNum / 3.2 + k.phase) > 0.5) {
        own_urls = [{ url: k.alt, position: own }];
      } else own_urls = [{ url: k.urls[ownDomain], position: own }];
      urls[ownDomain] = own_urls[0].url;
    }
    // Featured snippet: at most one owner – the best-placed tracked domain that qualifies, else the SERP's #1.
    let fs_owner: string | null = null;
    if (k.features.includes("featured_snippet")) {
      const candidates = domains
        .filter((d) => ownedFor(positions[d], k.features, `${d}:${keyword}`).includes("featured_snippet"))
        .sort((a, b) => (positions[a] ?? 101) - (positions[b] ?? 101));
      fs_owner = candidates[0] ?? k.top[0]?.d ?? null;
    }
    const owned = ownedFor(own, k.features, `${ownDomain}:${keyword}`).filter((f) => f !== "featured_snippet" || fs_owner === ownDomain);
    return { snapshot: { positions, urls, own_urls, features: k.features, owned, fs_owner }, top: k.top };
  };
}

/* Nothing is stored per day: the same question always has the same answer, so it is worked out when a page asks. */
type Collected = { collect: ReturnType<typeof collector>; days: Map<string, RankRow> };
const kept = new Map<string, Collected>();
function collectorFor(c: Campaign, own: string) {
  const key = [c.db, c.location, own, ...c.competitors].join("|");
  const hit = kept.get(key);
  if (hit) return hit;
  if (kept.size > 5) kept.delete(kept.keys().next().value!);
  const made = { collect: collector(c.db, own, [own, ...c.competitors]), days: new Map<string, RankRow>() };
  kept.set(key, made);
  return made;
}

/** A second check on the same day finds that a few results have moved by one or two places. */
function moved(row: RankRow, keyword: string, checks: number): RankRow {
  const positions = Object.fromEntries(
    Object.entries(row.positions).map(([d, p]) => {
      const h = hash(`pt:again:${checks}:${d}:${keyword}`) % 10;
      return [d, p == null || h > 2 ? p : Math.max(1, p + (h === 0 ? 1 : h === 1 ? -1 : -2))];
    }),
  );
  return { ...row, positions };
}

export function rankRows(c: Campaign, own: string, keywords: TrackedKeyword[], days: string[], device: Device): RankRow[] {
  const { collect, days: memo } = collectorFor(c, own);
  const rows: RankRow[] = [];
  for (const k of keywords) {
    if (k.pending) continue;
    for (const day of days) {
      const key = `${k.keyword}|${device}|${day}`;
      let row = memo.get(key);
      if (!row) memo.set(key, (row = { keyword_id: k.id, day, ...collect(k.keyword, device, day).snapshot }));
      if (c.checks && day === c.lastDay) row = moved(row, k.keyword, c.checks);
      rows.push(row.keyword_id === k.id ? row : { ...row, keyword_id: k.id });
    }
  }
  return rows;
}

/** The first 20 results of the last check. */
export const topResults = (c: Campaign, own: string, keyword: string, device: Device): SerpTop => (c.lastDay ? collectorFor(c, own).collect(keyword, device, c.lastDay).top : []);
