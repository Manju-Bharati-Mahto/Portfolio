import { clamp, round, unit } from "./nerveseo-engine.ts";
import type { LocalBusiness } from "./nerveseo-local-competitors.ts";
import { offsetKm, type GeoPoint } from "./nerveseo-local-geo.ts";
import type { BusinessProfile } from "./nerveseo-local-profile-schema.ts";

export const GRID_SIZES = [3, 5, 7, 9] as const;
export type GridSize = (typeof GRID_SIZES)[number];
export const PACK_WEIGHTS = [0.5, 0.3, 0.2];

export type GridCell = { row: number; col: number; lat: number; lng: number; rank: number | null; pack: string[] };
export type ScanMetrics = {
  cells: number;
  found: number;
  top3: number;
  top10: number;
  avgRank: number | null;
  atrp: number;
  solv: number;
  top3Pct: number;
  foundPct: number;
  buckets: { top3: number; top4_10: number; top11_20: number; notFound: number };
};
export type CompetitorStat = { id: string; name: string; you: boolean; avgRank: number | null; top3: number; solv: number; rating: number | null; reviews: number | null };
export type PackBusiness = { id: string; name: string; you?: boolean; rating: number | null; reviews: number | null };
export type KeywordResult = { keyword: string; cells: GridCell[]; metrics: ScanMetrics; competitors: CompetitorStat[] };

export type ScanRow = {
  id: string;
  project_id: string;
  keywords: string[];
  grid_size: GridSize;
  radius_km: number;
  center: GeoPoint;
  seq: number;
  status: "queued" | "running" | "done" | "failed" | "cancelled";
  error: string | null;
  created_at: string;
  finished_at: string | null;
};

function relevance(b: LocalBusiness, keyword: string, domain: string) {
  return b.you ? 0.72 + 0.28 * unit(`relyou:${domain}:${keyword}`) : 0.55 + 0.45 * unit(`rel:${b.id}:${keyword}`);
}
function youStrength(b: LocalBusiness, keyword: string, domain: string, seq: number) {
  const trend = (unit(`trend:${domain}:${keyword}`) - 0.3) * 0.018;
  return clamp(b.strength + trend * (seq - 1), 0.1, 0.99);
}

export function cellOffsets(grid: number, radiusKm: number) {
  const step = grid > 1 ? (2 * radiusKm) / (grid - 1) : 0;
  const half = (grid - 1) / 2;
  const cells: { row: number; col: number; x: number; y: number }[] = [];
  for (let row = 0; row < grid; row++) for (let col = 0; col < grid; col++) cells.push({ row, col, x: (col - half) * step, y: (half - row) * step });
  return cells;
}

export function simulateRow(input: { domain: string; businesses: LocalBusiness[]; center: GeoPoint; keyword: string; grid: number; radiusKm: number; seq: number; row: number }) {
  const { domain, businesses, center, keyword, grid, radiusKm, seq, row } = input;
  return cellOffsets(grid, radiusKm)
    .filter((c) => c.row === row)
    .map((c) => {
      const scored = businesses.map((b) => {
        const strength = b.you ? youStrength(b, keyword, domain, seq) : b.strength;
        const dist = Math.hypot(c.x - b.dx, c.y - b.dy);
        const noise = (unit(`mapn:${domain}:${keyword}:${b.id}:${c.row},${c.col}:${seq}`) - 0.5) * 0.16;
        return { b, score: strength * relevance(b, keyword, domain) - 0.24 * dist ** 0.9 + noise };
      });
      scored.sort((a, b) => b.score - a.score);
      const idx = scored.findIndex((s) => s.b.you);
      const p = offsetKm(center, c.x, c.y);
      return { row: c.row, col: c.col, lat: p.lat, lng: p.lng, rank: idx + 1 <= 20 ? idx + 1 : null, pack: scored.slice(0, 3).map((s) => s.b.name), order: scored.map((s) => s.b.id) };
    });
}

export function summarize(cells: (GridCell & { order?: string[] })[], businesses: PackBusiness[]): { metrics: ScanMetrics; competitors: CompetitorStat[] } {
  const n = cells.length || 1;
  const ranks = cells.map((c) => c.rank);
  const found = ranks.filter((r): r is number => r != null);
  const buckets = { top3: 0, top4_10: 0, top11_20: 0, notFound: 0 };
  for (const r of ranks) {
    if (r == null) buckets.notFound++;
    else if (r <= 3) buckets.top3++;
    else if (r <= 10) buckets.top4_10++;
    else buckets.top11_20++;
  }
  const stats = new Map<string, { ranks: number[]; top3: number; solv: number }>();
  for (const c of cells) {
    const order = c.order ?? c.pack;
    order.forEach((id, i) => {
      const s = stats.get(id) ?? { ranks: [], top3: 0, solv: 0 };
      if (i < 20) s.ranks.push(i + 1);
      if (i < 3) {
        s.top3++;
        s.solv += PACK_WEIGHTS[i];
      }
      stats.set(id, s);
    });
  }
  const you = businesses.find((b) => b.you)!;
  const youSolv = cells.reduce((s, c) => s + (c.rank != null && c.rank <= 3 ? PACK_WEIGHTS[c.rank - 1] : 0), 0);
  const metrics: ScanMetrics = {
    cells: cells.length,
    found: found.length,
    top3: buckets.top3,
    top10: buckets.top3 + buckets.top4_10,
    avgRank: found.length ? round(found.reduce((s, r) => s + r, 0) / found.length, 1) : null,
    atrp: round(ranks.reduce<number>((s, r) => s + (r ?? 21), 0) / n, 1),
    solv: round((youSolv / n) * 100, 1),
    top3Pct: round((buckets.top3 / n) * 100, 1),
    foundPct: round((found.length / n) * 100, 1),
    buckets,
  };
  const competitors: CompetitorStat[] = businesses
    .map((b) => {
      const s = stats.get(b.id);
      const avg = s?.ranks.length ? round(s.ranks.reduce((a, x) => a + x, 0) / s.ranks.length, 1) : null;
      return { id: b.id, name: b.name, you: !!b.you, avgRank: b.you ? metrics.avgRank : avg, top3: b.you ? buckets.top3 : (s?.top3 ?? 0), solv: b.you ? metrics.solv : round(((s?.solv ?? 0) / n) * 100, 1), rating: b.rating, reviews: b.reviews };
    })
    .filter((c) => c.you || c.top3 > 0)
    .sort((a, b) => b.solv - a.solv)
    .slice(0, 12);
  if (!competitors.some((c) => c.id === you.id)) competitors.push({ id: you.id, name: you.name, you: true, avgRank: metrics.avgRank, top3: 0, solv: 0, rating: you.rating, reviews: you.reviews });
  return { metrics, competitors };
}

export function suggestedKeywords(profile: BusinessProfile) {
  const cat = profile.primaryCategory.toLowerCase();
  const city = profile.city.split(",")[0].trim().toLowerCase();
  return [...new Set([`${cat} near me`, `best ${cat} in ${city}`, `${cat} ${city}`, ...profile.categories.slice(0, 2).map((c) => `${c.toLowerCase()} near me`), `top rated ${cat}`])].filter((k) => k.trim().length > 3);
}
