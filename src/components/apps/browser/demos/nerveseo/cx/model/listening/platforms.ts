import type { CxMention } from "@/lib/demos/nerveseo-cx";
import type { CxData } from "../../store";
import { dailyTrend, days, summary, topAuthors } from "./analytics";
import { listTopics } from "./data";
import { LISTEN_SOURCES, MAX_RANGE_DAYS, SENTIMENTS, type ListenSource } from "./sources";

type Query = Record<string, string | undefined>;

export const interactions = (m: CxMention) => m.engagement.likes + m.engagement.comments + m.engagement.shares;

export type PlatformPeriod = { days: number; from: string; to: string; label: string; custom: boolean };
export const PERIOD_DAYS = [7, 30, 90] as const;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const validDay = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** Reads ?days= (7, 30, 90) or a custom ?from=&to= range. Both ends count, in UTC days. */
export function readPeriod(q: Query, now = Date.now()): PlatformPeriod {
  if (validDay(q.from) && validDay(q.to) && q.from <= q.to) {
    const n = Math.round((Date.parse(q.to) - Date.parse(q.from)) / 86_400_000) + 1;
    if (n <= MAX_RANGE_DAYS) return { days: n, from: q.from, to: q.to, label: `${q.from} to ${q.to}`, custom: true };
  }
  const n = PERIOD_DAYS.find((d) => String(d) === q.days) ?? 7;
  return { days: n, from: isoDay(now - (n - 1) * 86_400_000), to: isoDay(now), label: `Last ${n} days`, custom: false };
}
const within = (m: CxMention, p: Pick<PlatformPeriod, "from" | "to">) => m.published_at.slice(0, 10) >= p.from && m.published_at.slice(0, 10) <= p.to;
const newest = (a: CxMention, b: CxMention) => b.published_at.localeCompare(a.published_at);

export type HubCard = { source: ListenSource; mentions: number; allTime: number; positive: number; neutral: number; negative: number; authors: number; latestAt: string | null; spark: number[]; recent: CxMention[] };

/** One card per platform, the busiest first. Ignored mentions are left out. */
export function platformHub(d: CxData, period: PlatformPeriod): HubCard[] {
  const dayList = days(period.to, period.days);
  return LISTEN_SOURCES.map((source) => {
    const all = d.mentions.filter((m) => m.source === source);
    const rows = all.filter((m) => m.status !== "ignored" && within(m, period)).sort(newest);
    const s = summary(rows);
    return { source, mentions: rows.length, allTime: all.length, positive: s.positive, negative: s.negative, neutral: rows.length - s.positive - s.negative, authors: s.authors, latestAt: rows[0]?.published_at ?? null, spark: dailyTrend(rows, dayList).map((x) => x.mentions), recent: rows.slice(0, 5) };
  }).sort((a, b) => b.mentions - a.mentions || b.allTime - a.allTime);
}

export type PlatformFilters = { topic?: string; sentiment?: string; q?: string; sort: "newest" | "engagement"; day?: string; page: number; /** One author's mentions, by name or handle */ author?: string };
export function readPlatformFilters(q: Query): PlatformFilters {
  return {
    topic: q.topic || undefined,
    sentiment: q.sentiment && ((SENTIMENTS as readonly string[]).includes(q.sentiment) || q.sentiment === "unknown") ? q.sentiment : undefined,
    q: q.q?.slice(0, 200) || undefined,
    sort: q.sort === "engagement" ? "engagement" : "newest",
    day: validDay(q.day) ? q.day : undefined,
    author: q.author || undefined,
    page: Math.max(1, Math.min(1000, Number(q.page) || 1)),
  };
}

/** The mentions behind a bar, a number or an author, in pages. */
export function platformFeed(d: CxData, source: string, period: Pick<PlatformPeriod, "from" | "to">, f: PlatformFilters, pageSize = 40) {
  const q = f.q?.toLowerCase();
  const rows = d.mentions.filter(
    (m) =>
      m.source === source && m.status !== "ignored" && within(m, f.day ? { from: f.day, to: f.day } : period) && (!f.topic || m.topic_id === f.topic) && (!f.sentiment || m.sentiment === f.sentiment) &&
      (!q || `${m.title} ${m.body} ${m.author}`.toLowerCase().includes(q)) && (!f.author || m.author === f.author || m.author_handle === f.author),
  );
  rows.sort(f.sort === "engagement" ? (a, b) => interactions(b) - interactions(a) || newest(a, b) : newest);
  return { total: rows.length, all: rows, rows: rows.slice((f.page - 1) * pageSize, f.page * pageSize), pages: Math.max(1, Math.ceil(rows.length / pageSize)) };
}

export type AuthorStat = { author: string; handle: string | null; mentions: number; interactions: number; followers: number | null; negative: number };

/** One platform in full. The page's own filters narrow only the feed, except the topic, which narrows everything. */
export function platformDashboard(d: CxData, source: ListenSource, period: PlatformPeriod, f: PlatformFilters) {
  const topics = listTopics(d);
  const stored = d.mentions.filter((m) => m.source === source && m.status !== "ignored").sort(newest);
  const rows = stored.filter((m) => within(m, period) && (!f.topic || m.topic_id === f.topic));
  const s = summary(rows);
  const trend = dailyTrend(rows, days(period.to, period.days));
  const people = new Map<string, AuthorStat>();
  for (const m of rows) {
    const key = m.author_handle || m.author;
    const a = people.get(key) ?? { author: m.author || "Unknown", handle: m.author_handle || null, mentions: 0, interactions: 0, followers: null, negative: 0 };
    people.set(key, { ...a, mentions: a.mentions + 1, interactions: a.interactions + interactions(m), negative: a.negative + Number(m.sentiment === "negative"), followers: Math.max(a.followers ?? 0, m.author_followers) });
  }
  const authors = [...people.values()];
  return {
    topics,
    listening: topics.filter((t) => t.active && (!t.sources.length || t.sources.includes(source))),
    summary: s,
    stored: { total: stored.length, oldest: stored[stored.length - 1]?.published_at ?? null, newest: stored[0]?.published_at ?? null },
    neutral: rows.length - s.positive - s.negative,
    interactions: rows.length ? rows.reduce((n, m) => n + interactions(m), 0) : null,
    trend,
    byDay: trend.filter((x) => x.mentions > 0).reverse(),
    authorsByMentions: topAuthors(rows.map((m) => ({ ...m, author_handle: m.author_handle || null })), 8).byMentions.map((a) => people.get(a.handle ?? a.author) ?? { ...a, interactions: 0 }),
    authorsByEngagement: authors.filter((a) => a.interactions > 0).sort((a, b) => b.interactions - a.interactions).slice(0, 8),
    authorsByFollowers: authors.filter((a) => a.followers).sort((a, b) => (b.followers ?? 0) - (a.followers ?? 0)).slice(0, 8),
    feed: platformFeed(d, source, period, f),
  };
}
