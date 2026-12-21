import type { CxData } from "../../store";
import { toCsv } from "../../base/csv";
import { buildXlsx, type Cell } from "../../base/xlsx";
import { appTicketLink } from "../inbox/links";
import { mediaLabel } from "../ops/model";
import { applyFilters, classesOf, dayBounds, loadMentionRows, loadTicketRows, messagesByTicket, reportContext, within, type ReportCtx } from "./data";
import { childrenOf } from "./classifications-model";
import { parseFilterQuery } from "./filters";
import { asSentiment, drillMatches, drillWindow, ftrBucket, refineMatches, replyTat, SENTIMENT_LABEL, type DrillSpec, type Refine, type RRow, type Sentiment } from "./model";
import { answersOf, queueRows, taskClasses } from "./sources";

export interface DrillItem {
  key: string;
  kind: "mention" | "ticket" | "task" | "survey";
  ticketId: string | null;
  ticketNumber: number | null;
  mentionId: string | null;
  author: string;
  handle: string | null;
  network: string;
  mediaType: string;
  sentiment: Sentiment | null;
  title: string;
  text: string;
  /** Local time */
  at: string;
  url: string | null;
  badge?: string | null;
  href?: string | null;
  deletable?: boolean;
}
const PAGE = 25;
const DAY = 86_400_000;

const ctxFor = (d: CxData, spec: DrillSpec) =>
  reportContext(d, {
    ...(parseFilterQuery(spec.filters) as Record<string, string | undefined>), from: spec.range.from, to: spec.range.to,
    ...(spec.basis ? { basis: spec.basis } : {}), ...(spec.interval ? { interval: spec.interval } : {}),
  });

const fromRow = (r: RRow): DrillItem => ({
  key: r.id, kind: r.kind, ticketId: r.ticketId, ticketNumber: r.ticketNumber, mentionId: r.mentionId, author: r.author, handle: r.handle, network: r.network, mediaType: r.mediaType,
  sentiment: r.sentiment, title: r.title, text: r.text, at: r.at, url: r.url, badge: r.kind === "ticket" ? (r.status ?? null) : null, deletable: r.kind === "ticket" && !!r.deletable,
});
const shiftDay = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const local = (iso: string, ctx: ReportCtx) => new Date(Date.parse(iso) + ctx.offsetMin * 60_000).toISOString();

function conversationItems(ctx: ReportCtx, spec: DrillSpec): DrillItem[] {
  const { d } = ctx;
  const dims = spec.dims ?? {};
  const win = drillWindow(spec);
  const b = dayBounds(win, ctx.offsetMin);
  // Queue and "still open" slices count tickets of any age, so the period is about the event, not the ticket
  const wide = spec.source === "tickets" && (dims.queue === "queued" || dims.queue === "assigned" || dims.unresolved === "1");
  const span = wide ? { from: shiftDay(win.to, -365), to: ctx.today > win.to ? ctx.today : win.to } : win;
  const match: DrillSpec = wide ? { ...spec, window: span, bucket: undefined } : spec;
  const mentions = spec.source === "tickets" ? [] : loadMentionRows(ctx, span);
  const tickets = spec.source === "mentions" ? [] : loadTicketRows(ctx, span, { dedupe: spec.source === "conversations" });
  let rows = applyFilters(ctx, [...mentions, ...(spec.source === "conversations" ? tickets.filter((r) => !r.mentionId) : tickets)]).filter((r) => drillMatches(r, match));
  if (dims.queue === "queued" || dims.queue === "assigned") {
    const ids = new Set(queueRows(d).filter((q) => within(dims.queue === "queued" ? q.queuedAt : q.assignedAt, b)).map((q) => q.ticket.id));
    rows = rows.filter((r) => r.ticketId && ids.has(r.ticketId));
  }
  if (dims.unresolved === "1") rows = rows.filter((r) => r.kind === "ticket" && !["solved", "closed", "ignored"].includes(r.status ?? ""));
  if (dims.emotion) rows = rows.filter((r) => r.emotion === dims.emotion);
  const threads = messagesByTicket(d);
  if (dims.repliedBy) {
    const ids = new Set(d.messages.filter((m) => m.direction === "out" && m.author_user_id === dims.repliedBy && within(m.created_at, b)).map((m) => m.ticket_id));
    rows = rows.filter((r) => r.ticketId && ids.has(r.ticketId));
    if (!wide) {
      const year = { from: shiftDay(win.to, -365), to: win.to };
      const seen = new Set(rows.map((r) => r.id));
      rows.push(...applyFilters(ctx, loadTicketRows(ctx, year).filter((r) => ids.has(r.ticketId!))).filter((r) => !seen.has(r.id) && drillMatches(r, { ...spec, window: year, bucket: undefined })));
    }
  }
  const byId = new Map(d.tickets.map((t) => [t.id, t]));
  const ticketOf = (r: RRow) => (r.ticketId ? byId.get(r.ticketId) : undefined);
  if (spec.classification) {
    const kids = new Set(childrenOf(d.settings.classes, spec.classification).map((n) => n.id));
    rows = rows.filter((r) => {
      const t = ticketOf(r);
      if (!t) return false;
      const ids = classesOf(d, t);
      if (spec.classification === "none") return ids.length === 0;
      return ids.includes(spec.classification!) && !(dims.leaf === "1" && ids.some((id) => kids.has(id)));
    });
  }
  if (spec.ftr) rows = rows.filter((r) => ftrBucket({ status: r.status ?? "", reopen_count: ticketOf(r)?.reopens ?? 0 }, (threads.get(r.ticketId!) ?? []).filter((m) => m.direction === "out").length) === spec.ftr);
  const minReplies = Number(dims.replies ?? 0);
  if (minReplies > 0) {
    const per = replyTat(rows.flatMap((r) => threads.get(r.ticketId!) ?? [])).perTicket;
    rows = rows.filter((r) => (per.get(r.ticketId!)?.length ?? 0) >= minReplies);
  }
  return rows.sort((x, y) => y.at.localeCompare(x.at)).map(fromRow);
}

function taskItems(ctx: ReportCtx, spec: DrillSpec): DrillItem[] {
  const { d } = ctx;
  const dims = spec.dims ?? {};
  const b = dayBounds(drillWindow(spec), ctx.offsetMin);
  const classOf = taskClasses(d);
  const over = (s: string) => s === "done" || s === "cancelled";
  const numbers = new Map(d.tickets.map((t) => [t.id, t.number]));
  const names = new Map(d.agents.map((a) => [a.id, a.name]));
  return d.tasks
    .filter((k) => (dims.id ? k.id === dims.id : within(k.created_at, b)))
    .filter((k) => !dims.mine || k.assignee_id === dims.mine)
    .filter((k) => !dims.status || (dims.status === "open_all" ? !over(k.status) : k.status === dims.status))
    .filter((k) => !dims.priority || k.priority === dims.priority)
    .filter((k) => !dims.assignee || (dims.assignee === "none" ? !k.assignee_id : k.assignee_id === dims.assignee))
    .filter((k) => !dims.classification || (classOf(k).id ?? "none") === dims.classification)
    .filter((k) => dims.due !== "overdue" || (!!k.due_at && Date.parse(k.due_at) < Date.now() && !over(k.status)))
    .sort((x, y) => y.created_at.localeCompare(x.created_at))
    .map((k) => ({
      key: `k:${k.id}`, kind: "task" as const, ticketId: k.ticket_id, ticketNumber: k.ticket_id ? (numbers.get(k.ticket_id) ?? null) : null, mentionId: null,
      author: (k.assignee_id && names.get(k.assignee_id)) || "Unassigned", handle: `Task #${k.number}`, network: "task", mediaType: "task", sentiment: null, title: k.title, text: k.description || k.title,
      at: local(k.created_at, ctx), url: null, badge: k.status, href: `/cx/tasks?brand=${ctx.brandId}&view=all&task=${k.id}`,
    }));
}

const IN_BAND: Record<string, (s: number) => boolean> = {
  satisfied: (s) => s >= 4, neutral: (s) => s === 3, unsatisfied: (s) => s <= 2, promoter: (s) => s >= 9, passive: (s) => s === 7 || s === 8, detractor: (s) => s <= 6,
};
function surveyItems(ctx: ReportCtx, spec: DrillSpec): DrillItem[] {
  const dims = spec.dims ?? {};
  const b = dayBounds(drillWindow(spec), ctx.offsetMin);
  return answersOf(ctx.d)
    .filter((r) => (dims.id ? r.id === dims.id : within(r.created_at, b)))
    .filter((r) => (!dims.survey || r.survey.id === dims.survey) && (!dims.kind || r.survey.kind === dims.kind))
    .filter((r) => !dims.score || r.score === Number(dims.score))
    .filter((r) => !dims.band || (r.score !== null && !!IN_BAND[dims.band]?.(r.score)))
    .filter((r) => !dims.agent || (dims.agent === "none" ? !r.agentId : r.agentId === dims.agent))
    .filter((r) => !spec.sentiment || asSentiment(r.sentiment) === spec.sentiment)
    .map((r) => ({
      key: `s:${r.id}`, kind: "survey" as const, ticketId: r.ticket?.id ?? null, ticketNumber: r.ticket?.number ?? null, mentionId: null, author: r.contact ?? "Anonymous", handle: r.survey.name,
      network: r.ticket?.channel_kind ?? "survey", mediaType: "survey", sentiment: r.sentiment ? asSentiment(r.sentiment) : null, title: r.score == null ? "No score" : `Score ${r.score}`,
      text: r.comment || (r.score == null ? "No comment" : `Score ${r.score}, no comment`), at: local(r.created_at, ctx), url: null, badge: r.score == null ? null : String(r.score),
    }));
}

function allItems(d: CxData, spec: DrillSpec, refine?: Refine) {
  const ctx = ctxFor(d, spec);
  const items = spec.source === "tasks" ? taskItems(ctx, spec) : spec.source === "surveys" ? surveyItems(ctx, spec) : conversationItems(ctx, spec);
  return items.filter((i) => refineMatches({ title: i.title, text: i.text, author: i.author, handle: i.handle, sentiment: i.sentiment ?? "neutral", mediaType: i.mediaType }, refine && i.sentiment == null ? { ...refine, sentiment: "" } : refine));
}

/** The records behind one number of a chart. `media` lists every kind in the slice, so the filter can offer them. */
export function drillItems(d: CxData, spec: DrillSpec, pages: number, refine?: Refine) {
  const all = allItems(d, spec);
  const items = allItems(d, spec, refine);
  return { items: items.slice(0, pages * PAGE), total: items.length, more: items.length > pages * PAGE, media: [...new Set(all.map((i) => i.mediaType))] };
}

export function drillExport(d: CxData, spec: DrillSpec, format: "csv" | "xlsx", refine?: Refine) {
  const items = allItems(d, spec, refine).slice(0, 5000);
  const rows: Cell[][] = [
    ["Date (local)", "Author", "Handle", "Network", "Media type", "Sentiment", "Title", "Text", "Link", "Ticket #", "Status"],
    ...items.map((i) => [i.at.slice(0, 16).replace("T", " "), i.author, i.handle, i.network, mediaLabel(i.mediaType), i.sentiment ? SENTIMENT_LABEL[i.sentiment] : "", i.title, i.text, i.url ?? (i.ticketId ? appTicketLink(i.ticketId, d.brand.id) : ""), i.ticketNumber, i.badge ?? ""]),
  ];
  const base = (spec.title || "drill-down").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "drill-down";
  const blob = format === "xlsx" ? new Blob([buildXlsx([{ name: "Items", rows }])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) : new Blob([`\ufeff${toCsv(rows)}`], { type: "text/csv;charset=utf-8" });
  return { name: `${base}.${format}`, rows: items.length, blob };
}
