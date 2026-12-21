import { clickWindow, tally } from "@/lib/demos/nerveseo-cx-publish";
import { figuresOf, kindOfPost } from "@/lib/demos/nerveseo-cx-social";
import { art } from "@/lib/demos/nerveseo-cx-publish-art";
import { seeded } from "@/lib/games/random";
import { bestTimes, engagementRate, tagPerformance, type ErFormula } from "../model/listening/social";
import { isPubChannel, pubChannel, renderText, type PubChannel } from "../model/publishing/core";
import { comparisonRow, engagementOf, instagramDashboard, isNetwork, KIND_LABEL, previousRange, type DailyRow, type Network, type PostRow, type Range } from "../model/social-analytics/model";
import type { CxData } from "../store";
import { connections, listLinks } from "./publish";

/** What the social analytics pages read. Every page counts the same posts and daily rows, so their numbers agree. */
export type SaAccount = { account_id: string; username: string; name: string; avatar: string; own: boolean; last_collected_at: string | null; last_error: string | null };

/** Own accounts are the active channels of the brand; other universities only exist on Instagram. */
export function listAccounts(d: CxData, network: Network): SaAccount[] {
  const at = d.social.collectedAt, seen = new Set(d.social.daily.map((x) => x.account_id));
  const own = d.channels.filter((c) => c.kind === network && c.status !== "paused").map((c) => ({ account_id: c.id, username: c.handle.replace(/^@/, ""), name: c.name, avatar: "", own: true, last_collected_at: seen.has(c.id) ? at : null, last_error: null }));
  const others = d.social.competitors.filter((c) => c.network === network).map((c) => ({ account_id: c.account_id, username: c.username, name: c.name, avatar: "", own: false, last_collected_at: at, last_error: null }));
  return [...own.sort((a, b) => a.name.localeCompare(b.name)), ...others.sort((a, b) => a.name.localeCompare(b.name))];
}

/** Posts sent from Publishing, as the network would list them on the brand's main account. */
function fromPublishing(d: CxData, network: Network): PostRow[] {
  const account = d.channels.find((c) => c.kind === network);
  if (!account) return [];
  return d.publish.posts.flatMap((p) => {
    const r = p.results[network];
    if (!r || !["published", "manual"].includes(r.status)) return [];
    const picture = d.publish.assets.find((a) => a.id === p.media[0] && a.mime.startsWith("image/"))?.url;
    const id = `${p.id}:${network}`;
    return [{
      post_id: id, account_id: account.id, kind: kindOfPost(p, network), caption: renderText(p.body, p.variants, network), media_url: null, thumb_url: picture ?? (p.media.length ? art(p.id, "", 240, 240) : null), permalink: r.url ?? `https://${network}.example/p/${p.id}`,
      published_at: r.at, ...figuresOf({ ...p, published_at: r.at }, network, account.id), replies: null, taps_forward: null, taps_back: null, exits: null, follows: null, profile_visits: null, tags: p.content_tags.slice(0, 1),
    }];
  });
}
export function listPosts(d: CxData, accountIds: string[], r: Range, network: Network): PostRow[] {
  const wanted = new Set(accountIds);
  return [...fromPublishing(d, network), ...d.social.posts]
    .filter((p) => wanted.has(p.account_id) && !!p.published_at && p.published_at.slice(0, 10) >= r.from && p.published_at.slice(0, 10) <= r.to)
    .map((p) => (d.social.tags[p.post_id] ? { ...p, tags: d.social.tags[p.post_id] } : p))
    .sort((a, b) => b.published_at!.localeCompare(a.published_at!));
}
const dailyOf = (d: CxData, ids: string[], r: Range): DailyRow[] => d.social.daily.filter((x) => ids.includes(x.account_id) && x.day >= r.from && x.day <= r.to);
const ALWAYS: Range = { from: "2000-01-01", to: "2999-12-31" };

export function accountDashboard(d: CxData, account: SaAccount, r: Range, network: Network) {
  const prev = previousRange(r), ids = [account.account_id];
  const posts = listPosts(d, ids, r, network), daily = dailyOf(d, ids, { from: prev.from, to: r.to });
  return { account, now: instagramDashboard(posts, daily, r, network), before: instagramDashboard(listPosts(d, ids, prev, network), daily, prev, network), posts, daily };
}
export function comparison(d: CxData, r: Range, network: Network, picked?: string[]) {
  const accounts = listAccounts(d, network).filter((a) => !picked?.length || picked.includes(a.account_id)), ids = accounts.map((a) => a.account_id);
  const prev = previousRange(r), posts = listPosts(d, ids, { from: prev.from, to: r.to }, network), daily = dailyOf(d, ids, { from: prev.from, to: r.to });
  const rows = accounts.map((a) => comparisonRow(a, posts.filter((x) => x.account_id === a.account_id), daily.filter((x) => x.account_id === a.account_id), r));
  const days = [...new Set(daily.filter((x) => x.day >= r.from && x.followers != null).map((x) => x.day))].sort();
  const series: Record<string, string | number | null>[] = days.map((date) => ({ date, ...Object.fromEntries(ids.map((id) => [id, daily.find((x) => x.account_id === id && x.day === date)?.followers ?? null])) }));
  return { rows, series };
}
/** Followers now and how many posts are known, for the cards of a network page. */
export function accountTotals(d: CxData, id: string, network: Network) {
  return { followers: d.social.daily.find((x) => x.account_id === id && x.followers != null)?.followers ?? null, posts: listPosts(d, [id], ALWAYS, network).length };
}

export type Drill = { day?: string; kind?: string; stories?: boolean; sort?: string; q?: string };
/** The posts behind a click: one day, one type, the stories, or the whole period. */
export function drillPosts(d: CxData, accountIds: string[], r: Range, f: Drill, network: Network) {
  const q = f.q?.toLowerCase(), words = ["text", "article", "document", "poll"];
  const fits = (p: PostRow) => {
    if (f.stories) return p.kind === "story";
    if (p.kind === "story") return false;
    if (!f.kind || f.kind === "posts") return true;
    return f.kind === "reel" ? p.kind === "reel" || p.kind === "video" : f.kind === "other" ? words.includes(p.kind) : p.kind === f.kind;
  };
  const value = (p: PostRow) => {
    switch (f.sort) {
      case "engagement": return engagementOf(p);
      case "impressions": case "clicks": case "likes": case "comments": case "reach": case "views": return p[f.sort] ?? 0;
      default: return Date.parse(p.published_at ?? "") || 0;
    }
  };
  return listPosts(d, accountIds, f.day ? { from: f.day, to: f.day } : r, network)
    .filter((p) => fits(p) && (!q || p.caption.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q))))
    .sort((a, b) => value(b) - value(a));
}

/** The period in the address: ?from=&to= or ?days=, otherwise the last seven days. */
export function readRange(sp: Record<string, string | undefined>): Range & { days: number | null } {
  const ok = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
  if (ok(sp.from) && ok(sp.to) && sp.from <= sp.to) return { from: sp.from, to: sp.to, days: null };
  const days = [7, 14, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 7;
  const key = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);
  return { from: key(days - 1), to: key(0), days };
}

type Cell = string | number | null | undefined;
const heads: [string, (p: PostRow) => Cell][] = [
  ["Date", (p) => p.published_at], ["Type", (p) => KIND_LABEL[p.kind] ?? p.kind], ["Caption", (p) => p.caption], ["Link", (p) => p.permalink], ["Likes", (p) => p.likes], ["Comments", (p) => p.comments], ["Saves", (p) => p.saves], ["Shares", (p) => p.shares],
  ["Engagement", engagementOf], ["Reach", (p) => p.reach], ["Views", (p) => p.views], ["Impressions", (p) => p.impressions], ["Clicks", (p) => p.clicks], ["Total interactions", (p) => p.interactions], ["Content bucket", (p) => p.tags.join(", ")],
];
export const postsCsv = (list: PostRow[]): Cell[][] => [heads.map((h) => h[0]), ...list.map((p) => heads.map((h) => h[1](p)))];
export function dailyCsv(d: CxData, account: SaAccount, r: Range): Cell[][] {
  const cols = ["followers", "followers_gained", "following", "reach", "views", "impressions", "accounts_engaged", "interactions", "profile_views"] as const;
  return [["account", "day", ...cols], ...dailyOf(d, [account.account_id], r).reverse().map((x) => [account.name, x.day, ...cols.map((c) => x[c])])];
}

/* ── The overview page ── */
export type Recent = { id: string; title: string; url: string | null; at: string | null; likes: number | null; comments: number | null; shares: number | null; views: number | null };
export type ChannelStats = { name: string; handle: string; url: string; followers: number | null; views: number | null; posts: number | null; recent: Recent[] };
export type Insight = { kind: PubChannel; connected: boolean; stats: ChannelStats | null; fetchedAt: string | null };

/** The brand's main account per channel, as the networks report it. Threads and X give no account figures here. */
export function channelInsights(d: CxData): Insight[] {
  return connections(d).filter((c) => c.kind !== "gbp").map((c) => {
    const kind = c.kind, ch = d.channels.find((x) => x.kind === kind && x.status !== "paused");
    if (!c.connected || !ch || !isNetwork(kind)) return { kind, connected: false, stats: null, fetchedAt: null };
    const last = d.social.daily.find((x) => x.account_id === ch.id), all = listPosts(d, [ch.id], ALWAYS, kind).filter((p) => p.kind !== "story");
    const month = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
    const views = kind === "youtube" ? (last?.extra?.totalViews ?? null) : kind === "linkedin" ? null : d.social.daily.reduce((s, x) => (x.account_id === ch.id && x.day > month ? s + (x.views ?? 0) : s), 0);
    const recent = all.slice(0, 25).map((p) => ({ id: p.post_id, title: p.caption, url: p.permalink, at: p.published_at, likes: p.likes, comments: p.comments, shares: p.shares, views: p.views ?? p.impressions ?? null }));
    return { kind, connected: true, fetchedAt: d.social.collectedAt, stats: { name: ch.name, handle: ch.handle, url: `https://${kind}.example/${ch.handle.replace(/^@/, "")}`, followers: last?.followers ?? null, views, posts: last?.media_count ?? all.length, recent } };
  });
}
export const followerHistory = (d: CxData, kind: string, days: number) => {
  const id = d.channels.find((c) => c.kind === kind)?.id, from = new Date(Date.now() - Math.max(days, 14) * 86_400_000).toISOString().slice(0, 10);
  return d.social.daily.filter((x) => x.account_id === id && x.day >= from).map((x) => ({ day: x.day, followers: x.followers })).reverse();
};
export function publishedSummary(d: CxData, days: number) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString(), out: Record<string, number> = {};
  for (const p of d.publish.posts) for (const [k, r] of Object.entries(p.results)) if (["published", "manual"].includes(r.status) && r.at > since) out[k] = (out[k] ?? 0) + 1;
  return out;
}
export function clickAnalytics(d: CxData, days: number) {
  const w = clickWindow(d.publish.clicks, days, Date.now()), channel = new Map(d.publish.links.map((l) => [l.id, l.channel]));
  const rows = (key: (c: (typeof w.current)[number]) => string | null) => tally(w.current, key).map((x) => ({ label: x.name, clicks: x.n }));
  return { series: w.series, clicks: w.current.length, prev: w.previous.length, links: d.publish.links.length, byChannel: rows((c) => channel.get(c.link_id) ?? "other"), byDevice: rows((c) => c.device), byRef: rows((c) => c.ref ?? "Direct / app").slice(0, 8) };
}

export type ScoredPost = Recent & { kind: PubChannel; engagements: number | null; rate: number | null };
export const scorePosts = (insights: Insight[], f: ErFormula): ScoredPost[] =>
  insights.flatMap((i) => (i.stats?.recent ?? []).map((r) => ({ ...r, kind: i.kind, engagements: engagementRate(r, { ...f, denominator: "none" }, null), rate: f.denominator === "none" ? null : engagementRate(r, f, i.stats!.followers) })));
export function suggestions(d: CxData, scored: ScoredPost[]) {
  const since = new Date(Date.now() - 90 * 86_400_000).toISOString();
  return { engagement: bestTimes(scored.filter((p) => p.engagements != null).map((p) => ({ at: p.at, weight: p.engagements! }))), clicks: bestTimes(d.publish.clicks.filter((c) => c.at > since).map((c) => ({ at: c.at, weight: 1 }))) };
}
export function contentTags(d: CxData, days: number, scored: ScoredPost[]) {
  const clicks = new Map<string, number>();
  for (const l of listLinks(d)) if (l.post_id) clicks.set(l.post_id, (clicks.get(l.post_id) ?? 0) + l.clicks);
  const score = new Map(scored.map((s) => [s.id, s]));
  const rows = d.publish.posts.filter((p) => p.status === "published").map((p) => {
    const found = p.channels.flatMap((k) => score.get(`${p.id}:${k}`) ?? []), rates = found.flatMap((x) => x.rate ?? []);
    return { campaign_id: p.campaign_id, channels: p.channels, published_at: p.published_at, clicks: clicks.get(p.id) ?? 0, engagements: found.length ? found.reduce((s, x) => s + (x.engagements ?? 0), 0) : null, rate: rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null };
  });
  const now = Date.now(), DAY = 86_400_000;
  return { rows: tagPerformance(rows, d.publish.campaigns, new Date(now - days * DAY), new Date(now - 2 * days * DAY)), tags: d.publish.campaigns.length };
}
/** Invented website visitors, the same for the same period. */
export function websiteAudience(days: number) {
  const r = seeded(900 + days), total = days * 640;
  const split = (list: [string, number][]) => list.map(([label, share]) => ({ label, users: Math.round(total * share * (0.92 + r() * 0.16)) })).sort((a, b) => b.users - a.users);
  return [
    ["Countries", split([["India", 0.86], ["Nepal", 0.05], ["Bangladesh", 0.03], ["Kenya", 0.02], ["United Arab Emirates", 0.02]])],
    ["Cities", split([["Nashik", 0.28], ["Ahmedabad", 0.19], ["Mumbai", 0.12], ["Surat", 0.1], ["Jaipur", 0.06], ["Pune", 0.05]])],
    ["Languages", split([["English", 0.71], ["Hindi", 0.18], ["Gujarati", 0.09]])],
    ["Devices", split([["mobile", 0.74], ["desktop", 0.23], ["tablet", 0.03]])],
    ["Top channels", split([["Organic Search", 0.44], ["Direct", 0.21], ["Organic Social", 0.19], ["Referral", 0.09], ["Email", 0.05]])],
  ] as const;
}
export const channelName = (k: string) => (isPubChannel(k) ? pubChannel(k)!.name : k);
