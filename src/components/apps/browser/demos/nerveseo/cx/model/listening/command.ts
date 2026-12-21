import { isDone } from "@/lib/demos/nerveseo-cx";
import type { StreamDef } from "@/lib/demos/nerveseo-cx-listening-seed";
import type { CxData } from "../../store";
import { shareOfVoice, summary } from "./analytics";
import { listEvents } from "./crisis";
import { topicRefs } from "./data";
import { ownWords, trendingIssues, type TrendDoc } from "./insights";

export type { Board, StreamDef } from "@/lib/demos/nerveseo-cx-listening-seed";
const HOUR = 3_600_000;

/** Everything on the wall, for the last 24 hours against the 24 before. */
export function wallData(d: CxData, now: number) {
  const age = (at: string) => (now - Date.parse(at)) / HOUR;
  const rows = d.mentions.filter((m) => m.status !== "ignored" && age(m.published_at) >= 0);
  const cur = rows.filter((m) => age(m.published_at) < 24);
  const prev = rows.filter((m) => age(m.published_at) >= 24 && age(m.published_at) < 48);
  const hourly = Array.from({ length: 24 }, (_, i) => ({ label: `${new Date(now - (23 - i) * HOUR).toISOString().slice(11, 13)}:00`, mentions: 0, prev_mentions: 0, negative: 0 }));
  for (const m of cur) {
    const h = hourly[23 - Math.floor(age(m.published_at))];
    h.mentions++;
    if (m.sentiment === "negative") h.negative++;
  }
  for (const m of prev) hourly[47 - Math.floor(age(m.published_at))].prev_mentions++;
  const live = d.tickets.filter((t) => !isDone(t));
  return {
    cur: summary(cur), prev: summary(prev), hourly, sov: shareOfVoice(cur.length ? cur : rows, topicRefs(d)),
    events: listEvents(d).filter((e) => e.status !== "resolved").slice(0, 5),
    trending: trending(d, now).slice(0, 6),
    tickets: { open: live.length, urgent: live.filter((t) => t.priority === "high" || t.priority === "urgent").length, today: d.tickets.filter((t) => age(t.created_at) < 24).length },
  };
}
/** Words that came up far more today than in the two weeks before, in mentions and tickets. */
export function trending(d: CxData, now: number) {
  const first = new Map<string, string>();
  for (const m of d.messages) if (m.direction === "in" && !first.has(m.ticket_id)) first.set(m.ticket_id, m.body);
  const docs: TrendDoc[] = [
    ...d.mentions.filter((m) => m.status !== "ignored").map((m) => ({ kind: "mention" as const, source: m.source, text: m.title && m.title !== m.body ? `${m.title}. ${m.body}` : m.body, at: m.published_at })),
    ...d.tickets.filter((t) => !t.tags.includes("listening")).map((t) => ({ kind: "ticket" as const, source: t.channel_kind, text: `${t.subject}. ${first.get(t.id) ?? ""}`, at: t.created_at })),
  ];
  return trendingIssues(docs, now, ownWords(d.topics.map((t) => ({ keywords: t.contains }))));
}

/** Inbox channels a stream can show. */
export const STREAM_CHANNELS = ["facebook", "instagram", "linkedin", "x", "whatsapp", "email", "livechat", "webform"] as const;
export type StreamItem = { id: string; source: string; url: string | null; author: string; title: string; body: string; published_at: string; sentiment: string | null; ticket_id: string | null };

/**
 * A stream's newest items. Instagram and X are both a listening source and an inbox channel, so a stream for them
 * shows mentions and tickets together. Topics only exist on mentions, and a ticket made from a mention shows once.
 */
export function streamItems(d: CxData, s: StreamDef, limit = 30): StreamItem[] {
  const q = s.q?.toLowerCase();
  const fits = (sentiment: string, text: string) => (!s.sentiment || sentiment === s.sentiment) && (!q || text.toLowerCase().includes(q));
  const mentions = d.mentions
    .filter((m) => m.status !== "ignored" && (!s.topic || m.topic_id === s.topic) && (!s.source || m.source === s.source) && fits(m.sentiment, `${m.title} ${m.body}`))
    .map((m) => ({ id: m.id, source: m.source, url: m.url, author: m.author, title: m.title === m.body ? "" : m.title, body: m.body, published_at: m.published_at, sentiment: m.sentiment, ticket_id: m.ticket_id }));
  const fromMention = new Set(d.mentions.map((m) => m.ticket_id));
  const tickets = s.topic
    ? []
    : d.tickets.filter((t) => !fromMention.has(t.id) && (!s.source || t.channel_kind === s.source)).map((t) => ({ t, body: d.messages.find((m) => m.ticket_id === t.id && m.direction === "in")?.body ?? t.subject })).filter(({ t, body }) => fits(t.sentiment, `${t.subject} ${body}`))
      .map(({ t, body }) => ({ id: `t:${t.id}`, source: t.channel_kind, url: t.mention_url, author: d.contacts.find((c) => c.id === t.contact_id)?.name ?? "Unknown", title: "", body, published_at: t.created_at, sentiment: t.sentiment, ticket_id: t.id }));
  return [...mentions, ...tickets].sort((a, b) => b.published_at.localeCompare(a.published_at)).slice(0, limit);
}
