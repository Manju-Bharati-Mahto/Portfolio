import type { ClassificationNode } from "../admin/pure/fields";
import { sentimentCounts, type RRow } from "./model";

export type CNode = Pick<ClassificationNode, "id" | "parentId" | "label" | "hidden">;

export type CRow = Pick<RRow, "sentiment" | "at"> & { classes: string[] };

export const childrenOf = <T extends CNode>(nodes: T[], parentId: string | null) => nodes.filter((n) => (n.parentId ?? null) === parentId);

export function pathTo<T extends CNode>(nodes: T[], id: string | null | undefined): T[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out: T[] = [];
  for (let n = id ? byId.get(id) : undefined, g = 0; n && g < 20; n = n.parentId ? byId.get(n.parentId) : undefined, g++) out.unshift(n);
  return out;
}

export function pickNode(nodes: CNode[], id: string | null | undefined) {
  if (!id || !nodes.some((n) => n.id === id)) return null;
  return childrenOf(nodes, id).length ? id : null;
}

export function levelBreakdown(rows: CRow[], nodes: CNode[], parentId: string | null) {
  const level = parentId ? rows.filter((r) => r.classes.includes(parentId)) : rows;
  const kids = childrenOf(nodes, parentId);
  const kidIds = new Set(kids.map((k) => k.id));
  const items = kids
    .map((k) => {
      const of = level.filter((r) => r.classes.includes(k.id));
      return { id: k.id, label: k.label, hidden: k.hidden, hasChildren: childrenOf(nodes, k.id).length > 0, ...sentimentCounts(of), share: level.length ? (of.length / level.length) * 100 : 0 };
    })
    .filter((k) => !(k.hidden && k.total === 0));
  const rest = level.filter((r) => !r.classes.some((c) => kidIds.has(c)));
  return { base: level.length, items, rest: { ...sentimentCounts(rest), share: level.length ? (rest.length / level.length) * 100 : 0 } };
}

export function classifiedCounts(rows: Pick<CRow, "classes">[]) {
  const classified = rows.filter((r) => r.classes.length > 0).length;
  return { total: rows.length, classified, unclassified: rows.length - classified, rate: rows.length ? (classified / rows.length) * 100 : null };
}
