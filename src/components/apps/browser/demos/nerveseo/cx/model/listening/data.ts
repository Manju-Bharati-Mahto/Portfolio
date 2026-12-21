import type { CxMention, CxTopic } from "@/lib/demos/nerveseo-cx";
import { NO_OPTIONS } from "@/lib/demos/nerveseo-cx-listening-seed";
import type { CxData } from "../../store";
import type { FeedMention } from "../../parts/listening/mentions-feed";
import { CHANNELS } from "../channels";
import type { TopicRef } from "./analytics";
import { LISTEN_SOURCES, STRICT_MATCH, type ListenSource } from "./sources";
import { matchesSpec, rejectReason, type TopicSpec } from "./topic-query";

export type Topic = {
  id: string;
  name: string;
  kind: CxTopic["kind"];
  keywords: string[];
  and_contains: string[];
  excluded: string[];
  sources: string[];
  active: boolean;
  languages: string[];
  countries: string[];
  app_ids: string[];
  exclude_authors: string[];
  exclude_sites: string[];
  min_followers: number;
  verified_only: boolean;
  fetch_frequency: string;
  objective: string;
  created_by_name: string | null;
  created_at: string;
  mentions: number;
  last_mention: string | null;
};

const isReady = (source: string) => source !== "hackernews";
/** A topic that listens on every ready source is shown as "All sources". */
const READY = LISTEN_SOURCES.filter(isReady);

export function listTopics(d: CxData): Topic[] {
  return d.topics.map((t) => {
    const o = d.listening.topicOptions[t.id] ?? NO_OPTIONS;
    const mine = d.mentions.filter((m) => m.topic_id === t.id);
    return {
      id: t.id, name: t.name, kind: t.kind, keywords: t.contains, and_contains: t.andContains, excluded: t.notContains, sources: READY.every((s) => t.sources.includes(s)) ? [] : t.sources, active: t.active, languages: o.languages, countries: o.countries, app_ids: o.appIds,
      exclude_authors: o.excludeAuthors, exclude_sites: o.excludeSites, min_followers: o.minFollowers, verified_only: o.verifiedOnly, fetch_frequency: o.fetchFrequency, objective: o.objective, created_by_name: t.created_by, created_at: t.created_at,
      mentions: mine.length, last_mention: mine.reduce<string | null>((a, m) => (!a || m.published_at > a ? m.published_at : a), null),
    };
  });
}
export const topicRefs = (d: CxData): TopicRef[] => d.topics.map((t) => ({ id: t.id, name: t.name, kind: t.kind, keywords: t.contains }));

export type SourceStatus = { source: ListenSource; name: string; available: boolean; costNote: string; setup: string };
export function sourceStatuses(): SourceStatus[] {
  return LISTEN_SOURCES.map((source) => {
    const available = isReady(source);
    return { source, name: CHANNELS.find((c) => c.kind === source)?.name ?? source, available, costNote: "Sample mentions in this demo", setup: available ? "" : "Connect it in Settings, Integrated Apps." };
  });
}

/** Why a mention would not be kept by a topic, or null when it fits. */
export function unfit(m: CxMention, spec: TopicSpec): string | null {
  const text = `${m.title} ${m.body}`;
  if (!matchesSpec(text, spec, { requireContains: STRICT_MATCH[m.source as ListenSource] ?? true })) return "keywords";
  return rejectReason({ author: m.author, authorHandle: m.author_handle || null, authorFollowers: m.author_followers, url: m.url, country: "IN", language: m.language }, spec);
}

/** Mentions as the feed shows them. */
export function feedRows(d: CxData, rows: CxMention[], keyword = false): FeedMention[] {
  const topics = new Map(d.topics.map((t) => [t.id, t]));
  const tickets = new Map(d.tickets.map((t) => [t.id, t]));
  const watched = keyword ? [...new Set(d.topics.flatMap((t) => t.contains))].sort((a, b) => b.length - a.length) : [];
  return rows.map((m) => {
    const topic = topics.get(m.topic_id);
    const text = `${m.title} ${m.body}`.toLowerCase();
    return {
      id: m.id, topic_name: topic?.name ?? null, topic_kind: topic?.kind ?? null, source: m.source, keyword: watched.find((k) => text.includes(k.toLowerCase())) ?? null, url: m.url, author: m.author, author_handle: m.author_handle || null,
      // A news headline or a video title is all these mentions have, so it is not repeated as the text
      author_followers: m.author_followers, title: m.title, body: m.body === m.title ? "" : m.body, language: m.language, published_at: m.published_at, sentiment: m.sentiment, emotion: m.emotion, sarcasm: m.sarcasm, humor: m.humor, intent: m.intent,
      engagement: m.engagement, status: m.status, tags: m.tags, ticket_id: m.ticket_id, ticket_number: m.ticket_id ? (tickets.get(m.ticket_id)?.number ?? null) : null, liked: d.listening.liked.includes(m.id),
    };
  });
}
