import { applyFilters, classesOf, loadTicketRows, mediaOptions, type ReportCtx } from "./data";
import { childrenOf, classifiedCounts, levelBreakdown, pathTo, pickNode, type CRow } from "./classifications-model";
import { timeSeries, SENTIMENTS } from "./model";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function classificationsView(ctx: ReportCtx, sp: SP) {
  const { range, interval } = ctx.filters;
  const raw = loadTicketRows(ctx, range);
  const nodes = ctx.d.settings.classes;
  const tickets = applyFilters(ctx, raw);
  const byId = new Map(ctx.d.tickets.map((t) => [t.id, t]));
  const rows: CRow[] = tickets.map((t) => ({ at: t.at, sentiment: t.sentiment, classes: classesOf(ctx.d, byId.get(t.ticketId!)!) }));

  const node = pickNode(nodes, one(sp.node));
  const level = levelBreakdown(rows, nodes, node);
  const shown = [...level.items].filter((i) => i.total > 0).sort((a, b) => b.total - a.total).slice(0, 8);
  const shownIds = shown.map((s) => s.id);
  const levelRows = node ? rows.filter((r) => r.classes.includes(node)) : rows;
  return {
    empty: tickets.length === 0,
    noTree: nodes.length === 0,
    mediaOptions: mediaOptions(raw, range),
    node,
    path: pathTo(nodes, node).map((n) => ({ id: n.id, label: n.label })),
    topLevel: childrenOf(nodes, null).length,
    counts: classifiedCounts(rows),
    level,
    series: shown.map((s) => ({ key: s.id, label: s.label })),
    trend: timeSeries(levelRows, range, interval, (r) => r.classes, shownIds),
    sentiment: level.items.filter((i) => i.total > 0).map((i) => ({ key: i.id, ...Object.fromEntries(SENTIMENTS.map((s) => [s, i[s]])) }) as Record<string, string | number>),
  };
}
