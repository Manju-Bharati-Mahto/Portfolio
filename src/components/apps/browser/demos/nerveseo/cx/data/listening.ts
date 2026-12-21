import type { CxMention, CxNotice } from "@/lib/demos/nerveseo-cx";
import { detect, ticketFromMention, withNote, type CrisisEvent } from "@/lib/demos/nerveseo-cx-listening";
import { FRESH, NO_OPTIONS } from "@/lib/demos/nerveseo-cx-listening-seed";
import type { ListeningSlice } from "../slices/listening";
import { unfit } from "../model/listening/data";
import { sourceLabel } from "../model/listening/sources";
import type { CxData } from "../store";
import { AppError, agentName, edit, get, logged, newId, nowIso } from "./common";

/** Changes this area's own part of the store. */
export const slice = (d: CxData, change: Partial<ListeningSlice>): CxData => ({ ...d, listening: { ...d.listening, ...change } });
export const noticed = (d: CxData, n: Pick<CxNotice, "title" | "body" | "link" | "kind" | "severity">): CxData => ({ ...d, notices: [{ ...n, id: newId(), created_at: nowIso(), read: false }, ...d.notices] });

/** Makes tickets from mentions, one each. A mention that has one already keeps it. */
export function ticketsFrom(d: CxData, mentionIds: string[]) {
  let data = d;
  const made: { ticketId: string; number: number; existing: boolean }[] = [];
  for (const id of mentionIds) {
    const r = ticketFromMention(data, id, nowIso(), d.settings.queue.enabled && !d.settings.queue.paused, newId);
    if (!r) continue;
    data = r.data;
    made.push({ ticketId: r.ticketId, number: r.number, existing: r.existing });
  }
  const numbers = made.filter((m) => !m.existing).map((m) => `#${m.number}`);
  if (numbers.length) data = logged(data, "Listening", numbers.length > 1 ? "Created tickets from mentions" : "Created a ticket from a mention", numbers.slice(0, 8).join(", "), made.length === 1 ? `/cx/ticket/${made[0].ticketId}` : "/cx/inbox");
  return { data, made };
}

export const changeEvent = (d: CxData, id: string, change: (e: CrisisEvent) => CrisisEvent) => slice(d, { events: d.listening.events.map((e) => (e.id === id ? change(e) : e)) });
export function eventOrThrow(d: CxData, id: string) {
  const e = d.listening.events.find((x) => x.id === id);
  if (!e) throw new AppError("Crisis event not found.");
  return e;
}

/** Tickets for an event's mentions of the last two days: the unhappy ones, or all of them. At most 25 at a time. */
export function ticketEvent(d: CxData, id: string, all: boolean, by: string) {
  const e = eventOrThrow(d, id);
  const now = Date.now();
  const open = d.mentions.filter((m) => e.mentionIds.includes(m.id) && !m.ticket_id && m.status !== "ignored" && (all || m.sentiment === "negative") && now - Date.parse(m.published_at) < 48 * 3_600_000).slice(0, 25);
  const { data, made } = ticketsFrom(d, open.map((m) => m.id));
  if (!made.length) return { data, created: 0 };
  const body = `Created ${made.length} inbox ticket${made.length > 1 ? "s" : ""} from crisis mentions: ${made.map((m) => `#${m.number}`).join(", ")}.`;
  return { data: changeEvent(data, id, (x) => withNote(x, { id: newId(), author_name: by, kind: "system", body, created_at: nowIso() })), created: made.length };
}

/** Runs detection over the store, with the alerts and automatic tickets the settings ask for. */
export function runDetection(d: CxData): { data: CxData; opened: number; touched: number } {
  const { settings, events, playbooks } = d.listening;
  const r = detect(d, events, playbooks, settings, Date.now(), newId);
  let data = slice(d, { events: r.events, lastDetectAt: nowIso() });
  if (settings.notify) for (const a of r.alerts) data = noticed(data, { ...a, kind: "crisis" });
  if (settings.autoTicket) for (const id of r.touched) data = ticketEvent(data, id, settings.autoTicketAll, "System").data;
  return { data, opened: r.events.length - events.length, touched: r.touched.length };
}

/**
 * Stands in for the real collection: every active topic finds one sample mention that fits its own query.
 * Nothing is asked of any network.
 */
export function fetchMentions(d: CxData, onlyTopic?: string) {
  const report: ListeningSlice["lastFetch"] = {};
  const found: CxMention[] = [];
  const at = Date.now();
  const topics = d.topics.filter((t) => t.active && (!onlyTopic || t.id === onlyTopic));
  const run = d.listening.fetches;
  for (const source of new Set(topics.flatMap((t) => t.sources))) report[source] = { returned: 0, fetched: 0, inserted: 0 };
  topics.forEach((t, i) => {
    const o = d.listening.topicOptions[t.id] ?? NO_OPTIONS;
    for (let k = 0; k < FRESH.length; k++) {
      const [text, sentiment, emotion, intent, source, author] = FRESH[(run * 3 + i * 5 + k) % FRESH.length];
      if (t.sources.length && !t.sources.includes(source)) continue;
      const keyword = t.contains[(run + i) % t.contains.length].split(/\s+(?:AND|OR)\s+/)[0].replace(/[()"]/g, "").trim();
      const body = `${text.replace("{{topic}}", keyword)}${t.andContains.length ? ` (${t.andContains[0]})` : ""}`;
      const n = at + i;
      const followers = 400 + ((run * 31 + i * 977 + k * 413) % 9000);
      const mention: CxMention = {
        id: newId(), topic_id: t.id, source, media_type: source, url: `https://${source}.example/${n}`, author, author_handle: source === "news" ? "" : `@${author.toLowerCase().replace(/[^a-z]+/g, ".")}`, author_followers: followers, title: ["news", "reddit", "youtube"].includes(source) ? body : "", body, language: "en",
        published_at: new Date(at - (i + 1) * 70_000).toISOString(), sentiment, emotion, sarcasm: false, humor: false, intent, engagement: { likes: followers % 37, comments: followers % 7, shares: followers % 4 }, reach: Math.round(followers * 0.4), status: "new", tags: [], ticket_id: null, location: "Nashik",
      };
      const line = (report[source] ??= { returned: 0, fetched: 0, inserted: 0 });
      line.returned++;
      const spec = { contains: t.contains, andContains: t.andContains, excluded: t.notContains, excludeAuthors: o.excludeAuthors, excludeSites: o.excludeSites, countries: o.countries, languages: o.languages, minFollowers: o.minFollowers, verifiedOnly: o.verifiedOnly };
      if (unfit(mention, spec)) continue;
      line.fetched++;
      line.inserted++;
      found.push(mention);
      return;
    }
  });
  let data = slice({ ...d, mentions: [...found, ...d.mentions].sort((a, b) => b.published_at.localeCompare(a.published_at)) }, { lastFetchAt: nowIso(), lastFetch: onlyTopic ? { ...d.listening.lastFetch, ...report } : report, fetches: run + 1 });
  if (d.listening.settings.autoTicketEvery) data = ticketsFrom(data, found.map((m) => m.id)).data;
  data = logged(data, "Listening", "Fetched mentions", `${found.length} new`, "/cx/listening/platforms");
  return { data: runDetection(data).data, found: found.length, sources: [...new Set(found.map((m) => sourceLabel(m.source)))] };
}

/** Runs a change that also hands something back. */
export function change<T>(work: (d: CxData) => { data: CxData } & T): T {
  const r = work(get());
  edit(() => r.data);
  return r;
}
export const writer = () => agentName(get(), get().me) ?? "Someone";
