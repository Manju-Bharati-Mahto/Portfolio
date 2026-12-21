import { ctrFor, domainCompetitors, domainKeywords, domainPages, domainSubdomains, lostKeywords, memo, rng } from "./nerveseo-engine.ts";
import { database } from "./nerveseo-format.ts";
import type { Intent } from "./nerveseo-types.ts";
import { toKeywordRow, type KeywordRow } from "./nerveseo-competitive-domain-overview.ts";
import { recentMonths } from "./nerveseo-competitive-shared.ts";

export type OrganicPosition = KeywordRow & { branded: boolean; trafficCost: number };
export type ChangeType = "new" | "improved" | "declined" | "lost";
export type PositionChangeRow = {
  keyword: string;
  type: ChangeType;
  position: number | null;
  previousPosition: number | null;
  change: number | null;
  volume: number;
  kd: number;
  cpc: number;
  intents: Intent[];
  traffic: number;
  trafficChange: number;
  url: string;
};
export type OrganicChanges = {
  counts: Record<ChangeType, number>;
  trend: { month: string; new: number; improved: number; declined: number; lost: number }[];
  rows: PositionChangeRow[];
};
export type OrganicCompetitor = {
  domain: string;
  competitionLevel: number;
  commonKeywords: number;
  organicKeywords: number;
  organicTraffic: number;
  trafficCost: number;
  paidKeywords: number;
  authorityScore: number;
};
export type OrganicPage = { url: string; traffic: number; trafficPct: number; keywords: number; topKeyword: string; backlinks: number };
export type OrganicSubdomain = { subdomain: string; traffic: number; trafficPct: number; keywords: number };

const MAX_ROWS = 2500;

const positionsOf = memo((domain: string, db: string): OrganicPosition[] =>
  domainKeywords(domain, db)
    .slice(0, MAX_ROWS)
    .map((k) => ({ ...toKeywordRow(k), branded: k.branded, trafficCost: k.trafficCost })), 30);
export const getOrganicPositions = (domain: string, db: string) => positionsOf(domain, database(db).code);

function changesFrom(positions: OrganicPosition[], lost: PositionChangeRow[], seed: string): OrganicChanges {
  const rows: PositionChangeRow[] = [];
  for (const k of positions) {
    const prev = k.previousPosition;
    const type: ChangeType | null = prev == null ? "new" : prev > k.position ? "improved" : prev < k.position ? "declined" : null;
    if (!type) continue;
    const before = prev == null ? 0 : Math.round(k.volume * ctrFor(prev, k.serpFeatures));
    rows.push({
      keyword: k.keyword,
      type,
      position: k.position,
      previousPosition: prev,
      change: prev == null ? null : prev - k.position,
      volume: k.volume,
      kd: k.kd,
      cpc: k.cpc,
      intents: k.intents,
      traffic: k.traffic,
      trafficChange: k.traffic - before,
      url: k.url,
    });
  }
  rows.push(...lost);
  const counts = { new: 0, improved: 0, declined: 0, lost: 0 } as Record<ChangeType, number>;
  for (const r of rows) counts[r.type]++;
  const months = recentMonths(12);
  const r = rng(`orgchg:${seed}`);
  const trend = months.map((month, i) => {
    if (i === months.length - 1) return { month, ...counts };
    const f = () => r.range(0.55, 1.45);
    return { month, new: Math.round(counts.new * f()), improved: Math.round(counts.improved * f()), declined: Math.round(counts.declined * f()), lost: Math.round(counts.lost * f()) };
  });
  return { counts, trend, rows };
}

const changesOf = memo((domain: string, db: string): OrganicChanges => {
  const lost: PositionChangeRow[] = lostKeywords(domain, db).map((l) => {
    const before = Math.round(l.metrics.volume * ctrFor(l.previousPosition, l.metrics.serpFeatures));
    return {
      keyword: l.keyword,
      type: "lost",
      position: null,
      previousPosition: l.previousPosition,
      change: null,
      volume: l.metrics.volume,
      kd: l.metrics.kd,
      cpc: l.metrics.cpc,
      intents: l.metrics.intents,
      traffic: 0,
      trafficChange: -before,
      url: "",
    };
  });
  return changesFrom(positionsOf(domain, db), lost, `${domain}:${db}`);
}, 30);
export const getOrganicChanges = (domain: string, db: string) => changesOf(domain, database(db).code);

export const getOrganicCompetitors = (domain: string, db: string): OrganicCompetitor[] =>
  domainCompetitors(domain, database(db).code, 40).map((c) => ({
    domain: c.domain,
    competitionLevel: c.competitionLevel,
    commonKeywords: c.commonKeywords,
    organicKeywords: c.organicKeywords,
    organicTraffic: c.organicTraffic,
    trafficCost: c.trafficCost,
    paidKeywords: c.paidKeywords,
    authorityScore: c.authorityScore,
  }));

export const getOrganicPages = (domain: string, db: string): OrganicPage[] => domainPages(domain, database(db).code).slice(0, 1000);
export const getOrganicSubdomains = (domain: string, db: string): OrganicSubdomain[] => domainSubdomains(domain, database(db).code);
