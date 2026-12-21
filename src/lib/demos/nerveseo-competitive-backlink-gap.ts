import { domainEntity, domainFacts, memo, referringDomains } from "./nerveseo-engine.ts";
import { BACKLINK_GAP_CATEGORIES, backlinkGapCategories, type BacklinkGapCategory } from "./nerveseo-competitive-gap-logic.ts";

export type BacklinkGapRow = {
  domain: string;
  authorityScore: number;
  /** Backlinks from this domain to each compared domain, in the same order. 0 means none. */
  counts: number[];
  /** How many of the compared domains it links to */
  matches: number;
  country: string;
};
export type BacklinkGapReport = {
  targets: { domain: string; authorityScore: number; referringDomains: number; backlinks: number; sample: number }[];
  rows: BacklinkGapRow[];
  counts: Record<BacklinkGapCategory, number>;
  overlap: number[][];
  sharedByAll: number;
  /** Monthly referring domains per compared domain: { month, t0, t1, ... } */
  trend: Record<string, string | number>[];
};

/** Who links to which of these domains. */
export const getBacklinkGap = memo((list: string[]): BacklinkGapReport => {
  const facts = list.map((d) => domainFacts(d, domainEntity(d).homeDb));
  const lists = list.map((d) => referringDomains(d));
  const union = new Map<string, BacklinkGapRow>();
  lists.forEach((links, i) => {
    for (const l of links) {
      if (list.includes(l.domain)) continue;
      const row = union.get(l.domain) ?? { domain: l.domain, authorityScore: l.authorityScore, counts: list.map(() => 0), matches: 0, country: l.country };
      row.counts[i] = Math.max(1, l.backlinks);
      union.set(l.domain, row);
    }
  });
  const rows = [...union.values()];
  const counts = Object.fromEntries(BACKLINK_GAP_CATEGORIES.map((c) => [c.id, 0])) as Record<BacklinkGapCategory, number>;
  const overlap = list.map(() => list.map(() => 0));
  let sharedByAll = 0;
  for (const r of rows) {
    const linked = r.counts.flatMap((c, i) => (c > 0 ? [i] : []));
    r.matches = linked.length;
    for (const c of backlinkGapCategories(r.counts)) counts[c]++;
    for (const i of linked) for (const j of linked) overlap[i][j]++;
    if (linked.length === list.length) sharedByAll++;
  }
  rows.sort((a, b) => b.authorityScore - a.authorityScore || b.matches - a.matches);
  return {
    targets: list.map((d, i) => ({ domain: d, authorityScore: facts[i].authorityScore, referringDomains: facts[i].referringDomains, backlinks: facts[i].backlinks, sample: lists[i].length })),
    rows,
    counts,
    overlap,
    sharedByAll,
    trend: facts[0].history.map((h, m) => ({ month: h.month, ...Object.fromEntries(facts.map((f, i) => [`t${i}`, f.history[m]?.referringDomains ?? 0])) })),
  };
}, 30);
