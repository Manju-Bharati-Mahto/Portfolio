import { domainFacts, domainKeywords, memo, paidKeywordRows } from "./nerveseo-engine.ts";
import { database } from "./nerveseo-format.ts";
import type { Intent, KeywordMetrics } from "./nerveseo-types.ts";
import { KEYWORD_GAP_CATEGORIES, keywordGapCategories, type KeywordGapCategory } from "./nerveseo-competitive-gap-logic.ts";

export type GapType = "organic" | "paid";

export type GapKeyword = {
  keyword: string;
  volume: number;
  kd: number;
  cpc: number;
  competition: number;
  intents: Intent[];
  positions: (number | null)[];
};

export type GapDomain = { domain: string; sampleKeywords: number; totalKeywords: number | null; traffic: number | null };

export type KeywordGapReport = {
  db: string;
  type: GapType;
  domains: GapDomain[];
  rows: GapKeyword[];
  counts: Record<KeywordGapCategory, number>;
  overlap: number[][];
  sharedByAll: number;
};

/** Keeps the table quick for five big domains. */
const MAX_ROWS = 6000;

type Entry = { metrics: Omit<GapKeyword, "keyword" | "positions">; position: number };

function assemble(db: string, type: GapType, domains: GapDomain[], maps: Map<string, Entry>[]): KeywordGapReport {
  const union = new Map<string, GapKeyword>();
  maps.forEach((m, i) => {
    for (const [keyword, e] of m) {
      let row = union.get(keyword);
      if (!row) {
        row = { keyword, ...e.metrics, positions: domains.map(() => null) };
        union.set(keyword, row);
      }
      row.positions[i] = e.position;
    }
  });
  const rows = [...union.values()].sort((a, b) => b.volume - a.volume).slice(0, MAX_ROWS);
  const counts = Object.fromEntries(KEYWORD_GAP_CATEGORIES.map((c) => [c.id, 0])) as Record<KeywordGapCategory, number>;
  const overlap = domains.map(() => domains.map(() => 0));
  let sharedByAll = 0;
  for (const r of rows) {
    for (const c of keywordGapCategories(r.positions)) counts[c]++;
    const idx = r.positions.flatMap((p, i) => (p != null ? [i] : []));
    for (const i of idx) for (const j of idx) overlap[i][j]++;
    if (idx.length === domains.length) sharedByAll++;
  }
  return { db, type, domains, rows, counts, overlap, sharedByAll };
}

const gapReport = memo((list: string[], db: string, type: GapType): KeywordGapReport => {
  const maps = list.map((d) => {
    const m = new Map<string, Entry>();
    const rows: { keyword: string; position: number; metrics: KeywordMetrics }[] = type === "organic" ? domainKeywords(d, db) : paidKeywordRows(d, db);
    for (const { keyword, position, metrics: { volume, kd, cpc, competition, intents } } of rows) m.set(keyword, { position, metrics: { volume, kd, cpc, competition, intents } });
    return m;
  });
  const domains = list.map((d, i) => {
    const f = domainFacts(d, db);
    return {
      domain: d,
      sampleKeywords: maps[i].size,
      totalKeywords: type === "organic" ? f.organicKeywords : f.paidKeywords,
      traffic: type === "organic" ? f.organicTraffic : f.paidTraffic,
    };
  });
  return assemble(db, type, domains, maps);
}, 30);

export const getKeywordGap = (list: string[], db: string, type: GapType) => gapReport(list, database(db).code, type);
