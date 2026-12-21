import { keywordMetrics, trailingMonths } from "./nerveseo-engine.ts";
import { database } from "./nerveseo-format.ts";
import { normalizeKw } from "./nerveseo-keywords-text.ts";
import type { KwRow } from "./nerveseo-keywords-types.ts";

export function keywordRow(keyword: string, db: string): KwRow {
  const m = keywordMetrics(keyword, db);
  return { keyword: m.keyword, volume: m.volume, kd: m.kd, cpc: m.cpc, competition: m.competition, intents: m.intents, features: m.serpFeatures, trend: m.trend, results: m.results };
}

export const trendMonths = () => trailingMonths(12).map((d) => d.toISOString().slice(0, 7));

export function keywordRows(keywords: string[], dbInput: string): KwRow[] {
  const db = database(dbInput).code;
  return [...new Set(keywords.map(normalizeKw).filter(Boolean))].map((k) => keywordRow(k, db));
}
