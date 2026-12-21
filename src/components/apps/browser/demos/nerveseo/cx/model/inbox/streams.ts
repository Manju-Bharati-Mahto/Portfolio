import type { CxData } from "../../store";
import { resolveScope, ticketInScope } from "../../data/scope";
import { decodeScope, isEmptyScope } from "../ops/scope-model";
import { mentionMediaType } from "../ops/model";
import { allRows, threads } from "./store";
import { cardFacets, filterCards, mentionCard, messageCard, sortCards, ticketCard, type CardItem, type StreamFilters } from "./stream";

type Filters = StreamFilters & { channel?: string; scope?: string };

/** One message of a ticket as a card, with the ticket's first message under it. */
function messageCards(d: CxData, ids: string[]): CardItem[] {
  const rows = new Map(allRows(d).map((t) => [t.id, t]));
  return d.messages.filter((m) => ids.includes(m.id)).flatMap((m) => {
    const t = rows.get(m.ticket_id), talk = (threads(d.messages).get(m.ticket_id) ?? []).filter((x) => x.direction !== "note"), first = talk[0];
    if (!t) return [];
    return [messageCard({ ...m, number: t.number, subject: t.subject, channel_kind: t.channel_kind, channel_id: t.channel_id, channel_name: t.channel_name, media_type: t.media_type, contact_handle: t.contact_handle, contact_name: t.contact_name, crm_status: t.crm_status, sentiment: t.sentiment, priority: t.priority, assignee_id: t.assignee_id, assignee_name: t.assignee_name, bookmarked: true, first_id: first?.id ?? null, first_body: first?.body ?? null, first_at: first?.created_at ?? null, first_attachments: first?.attachments ?? [], messages: talk.length, url: t.mention_url })];
  });
}

/** The visitor's bookmarked tickets and messages, filtered, with counters. */
export function bookmarkStream(d: CxData, f: Filters) {
  const rows = new Map(allRows(d).map((t) => [t.id, t])), single = new Map(messageCards(d, d.bookmarks.flatMap((b) => (b.message_id ? [b.message_id] : []))).map((c) => [c.messageId!, c]));
  const all = d.bookmarks.flatMap((b): CardItem[] => {
    const card = b.message_id ? single.get(b.message_id) : null, t = rows.get(b.ticket_id);
    if (b.message_id) return card ? [{ ...card, key: `b:${b.id}`, bookmarkId: b.id, note: b.note || null, bookmarked: true }] : [];
    return t ? [ticketCard(t, { bookmarkId: b.id, note: b.note || null })] : [];
  });
  const scope = f.scope ? decodeScope(f.scope) : null, resolved = scope && !isEmptyScope(scope) ? resolveScope(d, scope) : null, raw = new Map(d.tickets.map((t) => [t.id, t]));
  const within = resolved ? all.filter((c) => { const t = raw.get(c.ticketId ?? ""); return !!t && ticketInScope(resolved, t); }) : all;
  const scoped = filterCards(within, f, { skip: ["media", "profile"] });
  return { cards: sortCards(filterCards(scoped, f), f.sort), facets: cardFacets(scoped), total: all.length, tickets: all.filter((c) => c.kind === "ticket").length, messages: all.filter((c) => c.kind === "message").length };
}

/** Mentions that never became tickets, newest first, for the inbox's "Listening" type. */
export function listeningCards(d: CxData, f: { from?: string; to?: string; q?: string; sentiment?: string; topic?: string }, limit = 300): CardItem[] {
  const q = (f.q ?? "").trim().toLowerCase(), moods = (f.sentiment ?? "").split(",").filter(Boolean);
  return d.mentions
    .filter((m) => {
      const day = new Date(Date.parse(m.published_at) + 330 * 60_000).toISOString().slice(0, 10);
      return !m.ticket_id && m.status !== "ignored" && (!f.from || day >= f.from) && (!f.to || day <= f.to) && (!moods.length || moods.includes(m.sentiment)) && (!f.topic || m.topic_id === f.topic) && (!q || `${m.title} ${m.body} ${m.author}`.toLowerCase().includes(q));
    })
    .slice(0, limit)
    .map((m) => mentionCard({ ...m, fetched_at: m.published_at, topic_name: d.topics.find((t) => t.id === m.topic_id)?.name ?? null, media_type: mentionMediaType(m.source), media: [] }));
}
