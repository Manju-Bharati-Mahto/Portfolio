import { sourceLabel } from "../listening/sources";
import { applyFilters, loadTicketRows, mediaOptions, messagesByTicket, profileNames, type ReportCtx } from "./data";
import { buzzStats, firstTimeResolution, outCounts, replyTat, statusTile, ticketStats, timeSeries, type Msg, type RRow } from "./model";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export const TRACKER_GROUPS: { key: string; label: string; tiles: string[] }[] = [
  { key: "open", label: "Open", tiles: ["open"] },
  { key: "wip", label: "WIP", tiles: ["wip"] },
  { key: "assigned", label: "Assigned", tiles: ["assigned"] },
  { key: "responded", label: "Responded", tiles: ["responded"] },
  { key: "pending", label: "Pending / follow-up", tiles: ["pending", "follow_up"] },
  { key: "on_hold", label: "On hold", tiles: ["on_hold"] },
  { key: "solved", label: "Resolved", tiles: ["solved"] },
  { key: "closed", label: "Closed / ignored", tiles: ["closed", "ignored"] },
];

export function ticketingView(ctx: ReportCtx, sp: SP) {
  const { range, interval } = ctx.filters;
  const raw = loadTicketRows(ctx, range);
  const rows = applyFilters(ctx, raw);
  const ids = new Set(rows.map((r) => r.ticketId!));
  const messages: Msg[] = [...messagesByTicket(ctx.d)].filter(([id]) => ids.has(id)).flatMap(([, list]) => list.filter((m) => m.direction !== "note"));
  const names = profileNames(ctx.d);
  const reopen = new Map(ctx.d.tickets.map((x) => [x.id, x.reopens]));
  const profileName = (p: string) => (p.startsWith("kind:") ? sourceLabel(p.slice(5)).replace(/^\w/, (c) => c.toUpperCase()) : (names.get(p) ?? "Deleted profile"));

  const byProfile = new Map<string, number>();
  for (const r of rows) byProfile.set(r.profile!, (byProfile.get(r.profile!) ?? 0) + 1);
  const profiles = [...byProfile.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([id, n]) => ({ id, name: profileName(id), count: n }));
  const trend = timeSeries(rows, range, interval, (r) => [r.profile!], profiles.map((p) => p.id));
  const tp = profiles.some((p) => p.id === one(sp.tp)) ? one(sp.tp) : "";
  const statRows = tp ? rows.filter((r) => r.profile === tp) : rows;

  const stats = ticketStats(rows.map((r) => ({ status: r.status ?? "", in_queue: !!r.inQueue, assignee_id: r.agent ?? null })));
  const tracker = TRACKER_GROUPS.map((g) => ({ key: g.key, label: g.label, dim: g.tiles.join(","), value: rows.filter((r) => g.tiles.includes(statusTile(r.status ?? ""))).length }));
  const ftr = firstTimeResolution(rows.map((r) => ({ id: r.ticketId!, status: r.status ?? "", reopen_count: reopen.get(r.ticketId!) ?? 0 })), outCounts(messages));

  return {
    empty: rows.length === 0,
    mediaOptions: mediaOptions(raw, range),
    stats,
    tat: replyTat(messages),
    profiles,
    trend,
    trendStats: { profile: tp, name: tp ? profileName(tp) : ctx.scope.label, ...buzzStats(statRows as RRow[], range) },
    ftr,
    tracker,
    total: rows.length,
  };
}
