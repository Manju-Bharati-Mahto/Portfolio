import { z } from "zod";
import type { CxTicket } from "@/lib/demos/nerveseo-cx";
import type { CxData } from "../../store";
import type { Dashboard } from "../../slices/reports";
import { classesOf } from "../reports/data";
import { answersOf, qaOf } from "../reports/sources";
import { dayKeys, mean } from "./metrics";
import { topPhrases } from "./reports-math";
import { SOURCES, THEMES, chartsFor, metricDef, type DashboardFilters, type GroupBy, type Widget, type WidgetResult } from "./widget-defs";

/** Dashboards: what a widget may ask for, and the answer worked out from the stored records. */

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const fieldFilter = z.object({ key: z.string().min(1).max(80), value: z.string().max(200) });
const baseFilters = z.object({ channel: z.string().max(60).optional(), sentiment: z.string().max(30).optional(), priority: z.string().max(20).optional(), status: z.string().max(20).optional(), tag: z.string().max(80).optional() });
const widgetInput = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().min(1, "Title is required").max(100),
  source: z.enum(["tickets", "messages", "mentions", "surveys", "qa"]),
  metric: z.string().max(40),
  chart: z.enum(["kpi", "line", "bar", "donut", "table", "compare", "stacked", "cloud"]),
  groupBy: z.string().max(90),
  range: z.number().int().min(1).max(730),
  from: isoDay.optional(),
  to: isoDay.optional(),
  fields: z.array(fieldFilter).max(10).optional(),
  classificationIds: z.array(z.string().max(64)).max(30).optional(),
  filters: baseFilters.default({}),
  size: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});
export const dashboardInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  description: z.string().trim().max(300).default(""),
  shared: z.boolean().default(true),
  widgets: z.array(widgetInput).max(40).default([]),
  theme: z.enum(THEMES.map((t) => t.id) as [string, ...string[]]).default("default"),
  filters: baseFilters.extend({ fields: z.array(fieldFilter).max(10).optional(), classificationIds: z.array(z.string().max(64)).max(30).optional() }).default({}),
});
export type DashboardPatch = Partial<Pick<Dashboard, "name" | "description" | "shared" | "widgets" | "theme" | "filters">>;

/** Own dashboards and the ones other people shared, newest change first. */
export const listDashboards = (d: CxData) => d.reports.dashboards.filter((x) => x.shared || x.created_by === d.me).sort((a, b) => b.updated_at.localeCompare(a.updated_at));

/** Puts a widget right when its measure or grouping does not fit its data or chart. */
export function normalizeWidget(w: Widget): Widget {
  const src = SOURCES[w.source];
  const metric = src.metrics.some((m) => m.id === w.metric) ? w.metric : src.metrics[0].id;
  const charts = chartsFor(w.source, metric);
  const chart = charts.includes(w.chart) ? w.chart : charts[0];
  let groupBy: GroupBy = (w.groupBy.startsWith("field:") && w.source === "tickets") || src.groups.includes(w.groupBy) ? w.groupBy : "none";
  if (chart === "kpi" || chart === "cloud") groupBy = "none";
  else if (chart === "stacked") groupBy = "agent";
  else if (chart === "line" || chart === "compare") groupBy = "date";
  else if (groupBy === "none") groupBy = src.groups[2] ?? "date";
  const filters = Object.fromEntries(Object.entries(w.filters ?? {}).filter(([k, v]) => v && (src.filters as string[]).includes(k)));
  const custom = w.from && w.to && w.from <= w.to ? { from: w.from, to: w.to } : { from: undefined, to: undefined };
  return { ...w, metric, chart, groupBy, filters, ...custom, fields: (w.fields ?? []).filter((f) => f.key && f.value), classificationIds: w.classificationIds ?? [] };
}

const DAY = 86_400_000;
/** The widget's window, and the one before it of the same length. */
export function widgetWindow(w: Pick<Widget, "range" | "from" | "to">, now = new Date()) {
  if (w.from && w.to) {
    const from = new Date(`${w.from}T00:00:00Z`), to = new Date(Date.parse(`${w.to}T00:00:00Z`) + DAY);
    const span = to.getTime() - from.getTime();
    return { from, to, prevFrom: new Date(from.getTime() - span), days: Math.round(span / DAY) };
  }
  const from = new Date(now.getTime() - w.range * DAY);
  return { from, to: now, prevFrom: new Date(from.getTime() - w.range * DAY), days: w.range };
}

/** Adds the dashboard's filters to a widget's own. Where both set the same one, the widget wins. */
export function withDashboardFilters(w: Widget, f: DashboardFilters | null | undefined): Widget {
  if (!f) return w;
  const { fields, classificationIds, ...base } = f;
  return { ...w, filters: { ...base, ...w.filters }, fields: [...(fields ?? []), ...(w.fields ?? [])], classificationIds: [...new Set([...(classificationIds ?? []), ...(w.classificationIds ?? [])])] };
}

/** One record of any source, with what a widget can filter, group and measure by. */
interface Row {
  at: string;
  ticket: CxTicket | null;
  keys: Partial<Record<GroupBy, string[]>>;
  filters: { channel?: string; sentiment?: string | null; priority?: string; status?: string; tags?: string[] };
  score?: number | null;
  kind?: string;
  fatal?: boolean;
  reach?: number;
  text?: string;
}

function rowsOf(d: CxData, source: Widget["source"]): Row[] {
  const agents = new Map(d.agents.map((a) => [a.id, a.name]));
  const agent = (id: string | null | undefined) => (id && agents.get(id)) || "Unassigned";
  const tags = (xs: string[]) => (xs.length ? xs : ["untagged"]);
  const tickets = new Map(d.tickets.map((t) => [t.id, t]));
  if (source === "tickets")
    return d.tickets.map((t) => ({
      at: t.created_at, ticket: t, filters: { channel: t.channel_kind, sentiment: t.sentiment, priority: t.priority, status: t.status, tags: t.tags },
      keys: { channel: [t.channel_kind], agent: [agent(t.assignee_id)], tag: tags(t.tags), sentiment: [t.sentiment], intent: [t.intent || "unknown"], priority: [t.priority], status: [t.status] },
    }));
  if (source === "messages")
    return d.messages.flatMap((m): Row[] => {
      const t = tickets.get(m.ticket_id);
      if (!t || m.direction === "note") return [];
      const inbound = m.direction === "in";
      return [{
        at: m.created_at, ticket: t, kind: m.direction, text: m.body, filters: { channel: t.channel_kind, sentiment: t.sentiment },
        keys: { channel: [t.channel_kind], agent: [inbound ? "Customer" : ((m.author_user_id && agents.get(m.author_user_id)) || m.author_name || "Unknown")], direction: [inbound ? "Inbound" : "Outbound"], sentiment: [t.sentiment], intent: [t.intent || "unknown"] },
      }];
    });
  if (source === "mentions")
    return d.mentions.map((m) => ({
      at: m.published_at, ticket: null, reach: m.author_followers, text: `${m.title} ${m.body}`, filters: { channel: m.source, sentiment: m.sentiment, tags: m.tags },
      keys: { channel: [m.source], tag: tags(m.tags), sentiment: [m.sentiment], intent: [m.intent || "unknown"] },
    }));
  if (source === "surveys")
    return answersOf(d).map((a) => ({
      at: a.created_at, ticket: a.ticket, score: a.score, kind: a.survey.kind, filters: { channel: a.ticket?.channel_kind, sentiment: a.sentiment },
      keys: { survey: [a.survey.name], channel: [a.ticket?.channel_kind ?? "direct link"], agent: [agent(a.agentId)], sentiment: [a.sentiment ?? "no comment"] },
    }));
  return qaOf(d).map((q) => ({ at: q.at, ticket: q.ticket, score: q.score, fatal: q.fatal, filters: { channel: q.ticket?.channel_kind }, keys: { agent: [agent(q.agentId)], scorecard: [q.scorecard], channel: [q.ticket?.channel_kind ?? "unknown"] } }));
}

const share = (part: number, whole: number) => (whole ? (100 * part) / whole : null);
const hours = (rows: Row[], done: "first_response_at" | "resolved_at") =>
  mean(rows.flatMap((r) => (r.ticket?.[done] && r.ticket[done] >= r.ticket.created_at ? [(Date.parse(r.ticket[done]) - Date.parse(r.ticket.created_at)) / 3_600_000] : [])));

function measure(w: Pick<Widget, "source" | "metric">, rows: Row[], now: number): number | null {
  const count = (test: (r: Row) => boolean) => rows.filter(test).length;
  const mood = (s: string) => count((r) => r.filters.sentiment === s);
  const scores = rows.flatMap((r) => (r.score == null ? [] : [r.score]));
  const of = (kind: string) => rows.flatMap((r) => (r.kind === kind && r.score != null ? [r.score] : []));
  switch (`${w.source}.${w.metric}`) {
    case "tickets.solved": return count((r) => !!r.ticket?.resolved_at);
    case "tickets.open": return count((r) => ["new", "open", "pending", "on_hold"].includes(r.ticket?.status ?? ""));
    case "tickets.frt": return hours(rows, "first_response_at");
    case "tickets.art": return hours(rows, "resolved_at");
    case "tickets.sla": {
      let met = 0, judged = 0;
      for (const { ticket: t } of rows) for (const [due, done] of t ? ([[t.first_response_due, t.first_response_at], [t.resolution_due, t.resolved_at]] as const) : []) {
        if (done || Date.parse(due) < now) judged++;
        if (done && done <= due) met++;
      }
      return share(met, judged);
    }
    case "tickets.csat": return mean(rows.flatMap((r) => (r.ticket?.csat == null ? [] : [r.ticket.csat])));
    case "tickets.sentscale": return share(mood("positive") + 0.5 * mood("neutral"), rows.length);
    case "messages.inbound": return count((r) => r.kind === "in");
    case "messages.outbound": return count((r) => r.kind === "out");
    case "mentions.net": return share(mood("positive") - mood("negative"), mood("positive") + mood("negative"));
    case "mentions.positive": return share(mood("positive"), rows.length);
    case "mentions.negative": return share(mood("negative"), rows.length);
    case "mentions.reach": return rows.reduce((s, r) => s + (r.reach ?? 0), 0);
    case "surveys.nps": { const xs = of("nps"); return share(xs.filter((s) => s >= 9).length - xs.filter((s) => s <= 6).length, xs.length); }
    case "surveys.csat": { const xs = of("csat"); return share(xs.filter((s) => s >= 4).length, xs.length); }
    case "surveys.avg": case "qa.avg": return mean(scores);
    case "qa.fatal": return share(count((r) => !!r.fatal), rows.length);
    default: return rows.length;
  }
}

const weekStart = (day: string) => { const x = new Date(`${day}T00:00:00Z`); return new Date(x.getTime() - ((x.getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10); };

/** Works out a widget: its groups, its total and the total of the period before. */
export function runWidget(d: CxData, raw: Widget, dash?: DashboardFilters | null, now = new Date()): WidgetResult {
  const w = normalizeWidget(withDashboardFilters(raw, dash));
  const { from, to, prevFrom, days } = widgetWindow(w, now);
  const values = (t: CxTicket, key: string) => {
    const v = key === "severity" ? t.severity : t.values[key];
    return (Array.isArray(v) ? v.map(String) : v == null || v === "" ? [] : [String(v)]);
  };
  const rows = rowsOf(d, w.source).filter((r) => {
    const f = w.filters;
    if (f.channel && r.filters.channel !== f.channel) return false;
    if (f.sentiment && r.filters.sentiment !== f.sentiment) return false;
    if (f.priority && r.filters.priority !== f.priority) return false;
    if (f.status && r.filters.status !== f.status) return false;
    if (f.tag && !r.filters.tags?.includes(f.tag)) return false;
    if (w.source === "mentions" || !(w.fields?.length || w.classificationIds?.length)) return true;
    if (!r.ticket) return false;
    if (w.classificationIds?.length && !classesOf(d, r.ticket).some((id) => w.classificationIds!.includes(id))) return false;
    return (w.fields ?? []).every((x) => values(r.ticket!, x.key).some((v) => v.toLowerCase() === x.value.toLowerCase()));
  });
  if (w.metric === "queue") return queueResult(rows);
  const span = (a: Date, b: Date) => rows.filter((r) => Date.parse(r.at) >= a.getTime() && Date.parse(r.at) < b.getTime());
  const current = span(from, to);
  if (w.metric === "phrases") {
    const texts = current.filter((r) => w.source === "mentions" || r.kind === "in").map((r) => r.text ?? "");
    const terms = topPhrases(texts, 40);
    return { rows: terms.map((t) => ({ key: t.term, value: t.count })), total: texts.length, previous: null, terms };
  }
  const value = (xs: Row[]) => measure(w, xs, now.getTime());
  const total = value(current), previous = value(span(prevFrom, from));
  const group = (xs: Row[], keyOf: (r: Row) => string[]) => {
    const by = new Map<string, Row[]>();
    for (const r of xs) for (const k of keyOf(r)) by.set(k, [...(by.get(k) ?? []), r]);
    return by;
  };
  if (w.chart === "compare") {
    const back = (x: Date) => new Date(Date.UTC(x.getUTCFullYear() - 1, x.getUTCMonth(), x.getUTCDate(), x.getUTCHours()));
    const month = (r: Row) => [r.at.slice(0, 7)];
    const a = group(current, month), b = group(span(back(from), back(to)), month);
    const months: string[] = [];
    for (let m = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1)); m < to; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1))) months.push(m.toISOString().slice(0, 7));
    const multi = {
      series: [{ key: "current", label: "This period" }, { key: "lastYear", label: "Same period last year" }],
      rows: months.map((m) => ({ key: `${m}-01`, current: value(a.get(m) ?? []) ?? 0, lastYear: value(b.get(`${Number(m.slice(0, 4)) - 1}${m.slice(4)}`) ?? []) ?? 0 })),
    };
    return { rows: multi.rows.map((r) => ({ key: r.key, value: r.current })), total, previous, multi };
  }
  if (w.groupBy === "none") return { rows: [], total, previous };
  if (w.groupBy === "date") {
    const by = group(current, (r) => [w.range > 120 ? weekStart(r.at.slice(0, 10)) : r.at.slice(0, 10)]);
    if (days > 120) return { rows: [...by].sort(([x], [y]) => x.localeCompare(y)).map(([key, xs]) => ({ key, value: value(xs) })), total, previous };
    const empty = metricDef(w)?.additive ? 0 : null;
    return { rows: dayKeys(days, new Date(to.getTime() - 1)).map((key) => ({ key, value: by.has(key) ? value(by.get(key)!) : empty })), total, previous };
  }
  const field = w.groupBy.startsWith("field:") ? w.groupBy.slice(6) : null;
  const by = group(current, (r) => { if (!field) return r.keys[w.groupBy] ?? ["unknown"]; const v = r.ticket ? values(r.ticket, field) : []; return v.length ? v : ["(empty)"]; });
  return { rows: [...by].map(([key, xs]) => ({ key, value: value(xs) })).sort((x, y) => (y.value ?? -Infinity) - (x.value ?? -Infinity)).slice(0, 25), total, previous };
}

/** Open work per person right now, whatever the widget's period. */
function queueResult(rows: Row[]): WidgetResult {
  const by = new Map<string, { key: string; open: number; pending: number; on_hold: number; reopened: number }>();
  for (const { ticket: t, keys } of rows) {
    if (!t || t.status === "solved" || t.status === "closed") continue;
    const key = keys.agent![0];
    const a = by.get(key) ?? { key, open: 0, pending: 0, on_hold: 0, reopened: 0 };
    a[t.status === "pending" || t.status === "on_hold" ? t.status : "open"]++;
    if (t.reopens > 0) a.reopened++;
    by.set(key, a);
  }
  const sum = (a: { open: number; pending: number; on_hold: number }) => a.open + a.pending + a.on_hold;
  const list = [...by.values()].sort((a, b) => sum(b) - sum(a)).slice(0, 25);
  return {
    rows: list.map((a) => ({ key: a.key, value: sum(a) })), total: list.reduce((s, a) => s + sum(a), 0), previous: null,
    multi: { series: [{ key: "open", label: "Open" }, { key: "pending", label: "Pending" }, { key: "on_hold", label: "On hold" }, { key: "reopened", label: "Reopened" }], rows: list.map((a) => ({ ...a })) },
  };
}
