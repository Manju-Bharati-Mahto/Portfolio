import { type CxMention, type CxMessage, type CxTicket } from "@/lib/demos/nerveseo-cx";
import { scopeOptions } from "../../data/scope";
import type { CxData } from "../../store";
import { pathTo } from "./classifications-model";
import { effectiveStatus } from "../inbox/model";
import { publicLink } from "../inbox/links";
import { tzOffset } from "../insights/metrics";
import { MEDIA_TYPES, mediaLabel, mediaTypeOf } from "../ops/model";
import { scopeFromParams } from "../ops/scope-model";
import { localToday, readFilters, type ReportFilters } from "./filters";
import { asSentiment, engagementOf, mentionMediaType, type Basis, type Entity, type Range, type RRow } from "./model";
import { buildScope, type Scope } from "./scope-model";

/**
 * Report rows, read live from the demo's store. Conversations are listening mentions plus tickets; a ticket
 * made from a mention counts once, through the mention. Rows carry the local time in `at`.
 */
export type ReportCtx = {
  d: CxData;
  brandId: string;
  brandName: string;
  timezone: string;
  offsetMin: number;
  today: string;
  filters: ReportFilters;
  scope: Scope;
};
export type SP = Record<string, string | undefined>;

export function reportContext(d: CxData, sp: SP, opts: { defDays?: number } = {}): ReportCtx {
  const offsetMin = tzOffset(d.brand.timezone, new Date());
  const today = localToday(offsetMin);
  return {
    d, brandId: d.brand.id, brandName: d.brand.name, timezone: d.brand.timezone, offsetMin, today,
    filters: readFilters(sp, today, opts),
    scope: buildScope(scopeFromParams(sp), scopeOptions(d), d.brand.name, d.topics.flatMap((t) => t.contains)),
  };
}

export const dayBounds = (r: Range, off: number) => ({ start: Date.parse(`${r.from}T00:00:00Z`) - off * 60_000, end: Date.parse(`${r.to}T23:59:59.999Z`) - off * 60_000 });
export const within = (iso: string | null | undefined, b: { start: number; end: number }) => !!iso && Date.parse(iso) >= b.start && Date.parse(iso) <= b.end;
const local = (iso: string, off: number) => new Date(Date.parse(iso) + off * 60_000).toISOString();

/** The messages of each ticket in time order. Kept until the messages change, because most reports ask for it. */
let grouped: { from: CxMessage[]; by: Map<string, CxMessage[]> } | null = null;
export function messagesByTicket(d: CxData) {
  if (grouped?.from === d.messages) return grouped.by;
  const by = new Map<string, CxMessage[]>();
  for (const m of d.messages) by.set(m.ticket_id, [...(by.get(m.ticket_id) ?? []), m]);
  for (const list of by.values()) list.sort((a, b) => a.created_at.localeCompare(b.created_at));
  grouped = { from: d.messages, by };
  return by;
}
/** Every label a ticket counts under: its own and the ones above it. */
export const classesOf = (d: CxData, t: Pick<CxTicket, "classification">) => pathTo(d.settings.classes, t.classification).map((n) => n.id);

/** Listening mentions in the span. Everything the demo finds is found the moment it is posted, so both date bases agree. */
export function loadMentionRows(ctx: ReportCtx, span: Range): RRow[] {
  const { d } = ctx;
  const b = dayBounds(span, ctx.offsetMin);
  const numbers = new Map(d.tickets.map((t) => [t.id, t.number]));
  return d.mentions.filter((m) => m.status !== "ignored" && within(m.published_at, b)).map((m: CxMention) => ({
    id: `m:${m.id}`, kind: "mention" as const, at: local(m.published_at, ctx.offsetMin), sentiment: asSentiment(m.sentiment),
    emotion: m.emotion, sarcasm: m.sarcasm, humor: m.humor,
    entities: ctx.scope.mentionEntities({ topic_id: m.topic_id, source: m.source }),
    mediaType: mentionMediaType(m.source), network: m.source, author: m.author || m.author_handle || "Unknown", handle: m.author_handle || null,
    title: m.title, text: m.body, url: m.url, ticketId: m.ticket_id, ticketNumber: m.ticket_id ? (numbers.get(m.ticket_id) ?? null) : null, mentionId: m.id,
    engagement: engagementOf(m.engagement), score: null,
  })).sort((x, y) => y.at.localeCompare(x.at));
}

/** Tickets created in the span. */
export function loadTicketRows(ctx: ReportCtx, span: Range, opts: { basis?: Basis; dedupe?: boolean } = {}): RRow[] {
  const { d } = ctx;
  const b = dayBounds(span, ctx.offsetMin);
  const messages = messagesByTicket(d);
  const contacts = new Map(d.contacts.map((c) => [c.id, c]));
  const mentions = new Map(d.mentions.filter((m) => m.ticket_id).map((m) => [m.ticket_id, m]));
  return d.tickets.filter((t) => within(t.created_at, b)).map((t) => {
    const thread = (messages.get(t.id) ?? []).filter((m) => m.direction !== "note");
    const opening = thread.find((m) => m.direction === "in");
    const first = opening?.body ?? null;
    const contact = contacts.get(t.contact_id);
    const mention = mentions.get(t.id);
    const handle = contact?.handles[t.channel_kind] ?? null;
    return {
      id: `t:${t.id}`, kind: "ticket" as const, at: local(t.created_at, ctx.offsetMin), sentiment: asSentiment(t.sentiment),
      emotion: t.emotion, sarcasm: t.sarcasm, humor: t.humor,
      entities: ctx.scope.ticketEntities({ channel_id: t.channel_id, channel_kind: t.channel_kind, mention_topic: mention?.topic_id ?? null, from_mention: !!mention }, !!opts.dedupe),
      mediaType: mediaTypeOf(t), network: t.channel_kind, author: contact?.name || handle || "Unknown", handle, title: t.subject, text: first ?? t.subject,
      url: publicLink({ threadKey: t.external_thread_id, mentionUrl: mention?.url ?? t.mention_url, firstBody: first }),
      deletable: /^(fbc|igc):/.test(t.external_thread_id ?? "") && opening?.moderation !== "deleted",
      ticketId: t.id, ticketNumber: t.number, mentionId: mention?.id ?? null, engagement: null, score: null,
      status: effectiveStatus({ status: t.status, overlay: t.overlay, assignee_id: t.assignee_id, last_direction: thread[thread.length - 1]?.direction ?? null }),
      profile: t.channel_id ?? `kind:${t.channel_kind}`, agent: t.assignee_id, inQueue: !!t.queued_at,
    };
  }).sort((x, y) => y.at.localeCompare(x.at));
}

/** Mentions plus the tickets that did not come from one, before the media and scope filters. */
export const loadConversationsRaw = (ctx: ReportCtx, span: Range = ctx.filters.range) => [...loadMentionRows(ctx, span), ...loadTicketRows(ctx, span, { dedupe: true }).filter((r) => !r.mentionId)];

export function mediaOptions(rows: Pick<RRow, "mediaType" | "at">[], range: Range) {
  const c = new Map<string, number>();
  for (const r of rows) if (r.at.slice(0, 10) >= range.from && r.at.slice(0, 10) <= range.to) c.set(r.mediaType, (c.get(r.mediaType) ?? 0) + 1);
  const order = MEDIA_TYPES.map((m) => m.id);
  return [...c.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([id, count]) => ({ id, label: mediaLabel(id), count }));
}
export function applyFilters(ctx: ReportCtx, rows: RRow[]) {
  const media = new Set(ctx.filters.media);
  return rows.filter((r) => (!media.size || media.has(r.mediaType)) && r.entities.length > 0);
}
export function visibleEntities(ctx: ReportCtx, rows: RRow[]): Entity[] {
  if (!ctx.scope.isDefault) return ctx.scope.entities;
  const used = new Set(rows.flatMap((r) => r.entities));
  return ctx.scope.entities.filter((e) => (e.kind === "owned" || e.kind === "other" ? used.has(e.id) : true));
}
export const profileNames = (d: CxData) => new Map(d.channels.map((c) => [c.id, c.name]));
