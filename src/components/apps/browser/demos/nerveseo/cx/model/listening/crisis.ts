import { bucketize, dailyCounts, readScopes, recoveryCurve, risingLabels, scopeRows, type CrisisEvent } from "@/lib/demos/nerveseo-cx-listening";
import type { CxData } from "../../store";
import { countBy, topTerms } from "./analytics";
import { topicRefs } from "./data";
import { topPhrases } from "./insights";

const HOUR = 3_600_000;

export type EventView = CrisisEvent & { topic_name: string | null; mentions: number; negative: number; tickets: number };
export function viewEvent(d: CxData, e: CrisisEvent): EventView {
  const mentions = d.mentions.filter((m) => e.mentionIds.includes(m.id));
  const tickets = d.tickets.filter((t) => e.ticketIds.includes(t.id));
  const unhappy = (x: { sentiment: string }) => x.sentiment === "negative";
  return { ...e, topic_name: d.topics.find((t) => t.id === e.topic_id)?.name ?? null, mentions: mentions.length, negative: mentions.filter(unhappy).length + tickets.filter(unhappy).length, tickets: tickets.length };
}
/** Events still going on first, then the newest. */
export const listEvents = (d: CxData) => d.listening.events.map((e) => viewEvent(d, e)).sort((a, b) => Number(a.status === "resolved") - Number(b.status === "resolved") || b.detected_at.localeCompare(a.detected_at));

export function eventDetail(d: CxData, id: string | undefined) {
  const found = d.listening.events.find((e) => e.id === id);
  if (!found) return null;
  const mentions = d.mentions.filter((m) => found.mentionIds.includes(m.id)).sort((a, b) => b.published_at.localeCompare(a.published_at));
  const tickets = d.tickets
    .filter((t) => found.ticketIds.includes(t.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((t) => ({ id: t.id, number: t.number, kind: t.channel_kind, sentiment: t.sentiment, at: t.created_at, from: d.contacts.find((c) => c.id === t.contact_id)?.name ?? "Unknown", text: d.messages.find((m) => m.ticket_id === t.id && m.direction === "in")?.body ?? t.subject }));
  return { event: viewEvent(d, found), mentions, tickets };
}

/** Windows around an event, from its baseline to now or to a little after it ended. */
export function eventTimeline(d: CxData, e: CrisisEvent, now: number) {
  const { baselineDays, windowHours: w } = d.listening.settings;
  const start = Date.parse(e.window_start) - Math.min(baselineDays, 14) * 24 * HOUR;
  const end = e.resolved_at ? Math.min(now, Date.parse(e.resolved_at) + w * HOUR) : now;
  return bucketize(scopeRows(d, e), end, w, Math.min(400, Math.max(2, Math.ceil((end - start) / (w * HOUR)))) - 1);
}
export function eventRecovery(d: CxData, e: CrisisEvent, now: number) {
  const { baselineDays } = d.listening.settings;
  const start = Date.parse(e.window_start);
  const from = new Date(start - baselineDays * 24 * HOUR).toISOString();
  const to = new Date(Math.min(now, start + 90 * 24 * HOUR)).toISOString();
  return recoveryCurve(dailyCounts(scopeRows(d, e), from, to), e.window_start, now, baselineDays);
}
export const currentScopes = (d: CxData, now: number) => readScopes(d, d.listening.settings, now);
export const labelSpikes = (d: CxData, now: number) => risingLabels(d.tickets, d.settings.classes, now);

/** The report written after an event, made from its own mentions, notes and tickets. */
export function debrief(d: CxData, id: string | undefined, now: number) {
  const found = eventDetail(d, id);
  if (!found) return null;
  const { event, mentions } = found;
  const refs = topicRefs(d);
  const rows = mentions.map((m) => ({ ...m, body: m.body === m.title ? "" : m.body }));
  const people = new Map<string, { author: string; source: string; n: number; followers: number }>();
  for (const m of mentions) {
    const key = `${m.source}:${m.author_handle || m.author}`;
    const a = people.get(key) ?? { author: m.author, source: m.source, n: 0, followers: m.author_followers };
    people.set(key, { ...a, n: a.n + 1 });
  }
  const linked = new Set([...event.ticketIds, ...mentions.flatMap((m) => m.ticket_id ?? [])]);
  const firstHuman = [...event.notes].reverse().find((n) => n.author_name !== "System");
  return {
    event,
    notes: [...event.notes].reverse(),
    sources: countBy(mentions, (m) => m.source),
    intents: countBy(mentions, (m) => m.intent),
    terms: topTerms(rows, refs, 15),
    phrases: topPhrases(rows, refs, 2, 10),
    authors: [...people.values()].sort((a, b) => b.n - a.n || b.followers - a.followers).slice(0, 8),
    tickets: d.tickets.filter((t) => linked.has(t.id)),
    responseMinutes: firstHuman ? Math.max(0, (Date.parse(firstHuman.created_at) - Date.parse(event.detected_at)) / 60_000) : null,
    durationHours: (Date.parse(event.resolved_at ?? new Date(now).toISOString()) - Date.parse(event.window_start)) / HOUR,
    recovery: eventRecovery(d, event, now),
  };
}

/** A first draft from fixed sentences and the event's own facts. Anything the demo does not know stays in brackets. */
export function draftStatement(d: CxData, id: string) {
  const r = debrief(d, id, Date.now());
  if (!r) return null;
  const about = r.phrases[0]?.term ?? r.terms[0]?.term ?? "this";
  const places = r.sources.slice(0, 3).map((s) => s.key).join(", ");
  return [
    "1. Holding statement",
    `We have seen your messages about ${about} and we take them seriously. Our team is on site and checking what happened. We will post the next update here by [time]. If you need help right now, write to us in a private message or call [number].`,
    "",
    "2. Reply template",
    `Hi [name], thank you for telling us. The team responsible is working on it and the next update comes at [time]. Could you send us your [block or programme], so we can follow up with you directly?`,
    "",
    "3. Check before the next update",
    `- The cause and the repair time, confirmed by the owning team`,
    `- How many people are affected, and where`,
    `- Whether the posts on ${places || "the affected channels"} describe the same problem`,
  ].join("\n");
}
