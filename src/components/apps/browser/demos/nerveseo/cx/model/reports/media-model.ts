import { byMediaType, pctChange, type RRow } from "./model";

type MRow = Pick<RRow, "mediaType" | "sentiment">;

export function topMediaTypes(rows: MRow[], limit = 8) {
  return byMediaType(rows).slice(0, limit).map((m) => m.mediaType);
}

export function mediaKpis(rows: MRow[], prevRows: MRow[], limit = 5) {
  const before = new Map(byMediaType(prevRows).map((m) => [m.mediaType, m.total]));
  return byMediaType(rows)
    .slice(0, limit)
    .map((m) => ({ mediaType: m.mediaType, value: m.total, previous: before.get(m.mediaType) ?? 0, change: pctChange(m.total, before.get(m.mediaType) ?? 0) }));
}

export function mediaTable(rows: MRow[]) {
  const total = rows.length;
  return byMediaType(rows).map((m) => ({ ...m, share: total ? (m.total / total) * 100 : 0 }));
}
export type MediaTableRow = ReturnType<typeof mediaTable>[number];

export function mediaTotals(table: Pick<MediaTableRow, "total" | "positive" | "negative" | "neutral">[]) {
  return table.reduce((s, r) => ({ total: s.total + r.total, positive: s.positive + r.positive, negative: s.negative + r.negative, neutral: s.neutral + r.neutral }), { total: 0, positive: 0, negative: 0, neutral: 0 });
}

export const pct2 = (v: number) => Math.round(v * 100) / 100;
