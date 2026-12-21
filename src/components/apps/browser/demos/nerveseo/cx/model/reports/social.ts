import { channelInfo } from "../channels";
import { applyFilters, loadConversationsRaw, mediaOptions, type ReportCtx } from "./data";
import { filterQuery } from "./filters";
import type { PostVM } from "./listening";
import { inRange, ownWords, previousRange, sentimentCounts, timeSeries, wordCloud, SENTIMENTS, type DrillSpec, type RRow } from "./model";
import { effectiveMedia, networkMedia, NETWORKS, ofMedia, profileCounts, profileState, rankPosts, recentEngagement, sentimentKpis, type NetworkId } from "./social-model";

const post = (r: RRow): PostVM => ({ id: r.id, author: r.author, handle: r.handle, network: r.network, mediaType: r.mediaType, sentiment: r.sentiment, text: r.text.slice(0, 400), title: r.title.slice(0, 200), at: r.at, url: r.url });

export function networkDrillBase(ctx: ReportCtx, n: NetworkId, source: DrillSpec["source"] = "conversations"): Omit<DrillSpec, "title"> {
  const media = effectiveMedia(ctx.filters.media, n);
  return { source, range: ctx.filters.range, basis: ctx.filters.basis, filters: filterQuery({ scope: ctx.filters.scope, media }), interval: ctx.filters.interval };
}

/** The brand's own profile. The real app reads it from the network; the demo keeps invented numbers. */
function ownedProfile(ctx: ReportCtx, n: NetworkId) {
  const kind = NETWORKS[n].kind;
  const info = channelInfo(kind);
  const inbox = ctx.d.channels.filter((c) => c.kind === kind).sort((a, b) => a.name.localeCompare(b.name));
  const conn = inbox.find((c) => c.status === "active");
  const own = conn ? ctx.d.reports.owned[kind] : null;
  const day = (back: number) => new Date(Date.parse(`${ctx.today}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10);
  return {
    state: profileState(conn ? { connected: true } : null, own ? { stats: own, error: null } : null),
    catalogue: { name: info?.name ?? NETWORKS[n].label, api: info?.api ?? "", costNote: info?.costNote ?? "", env: info?.env ?? [], setup: info?.setup ?? "" },
    envReady: true,
    account: own?.handle ?? null,
    reason: null as string | null,
    error: null as string | null,
    fetchedAt: own ? new Date(Date.now() - 2 * 3_600_000).toISOString() : null,
    stats: own && conn ? { name: conn.name, handle: own.handle, url: null as string | null, followers: own.followers, views: own.views, posts: own.posts, engagementRate: recentEngagement(own.recent), recent: own.recent.map((r) => ({ ...r, url: null as string | null })) } : null,
    history: own ? own.gained.map((_, i) => ({ key: day(own.gained.length - 1 - i), followers: own.followers - own.gained.slice(i + 1).reduce((s, x) => s + x, 0) })) : [],
    inbox: inbox.map((c) => ({ id: c.id, name: c.name, status: c.status as string, lastSynced: new Date(Date.now() - 4 * 60_000).toISOString() as string | null, lastError: null as string | null })),
  };
}

export function networkView(ctx: ReportCtx, n: NetworkId) {
  const { range, interval } = ctx.filters;
  const prev = previousRange(range);
  const media = effectiveMedia(ctx.filters.media, n);
  const raw = loadConversationsRaw(ctx, { from: prev.from, to: range.to });
  const profile = ownedProfile(ctx, n);

  const scoped = applyFilters({ ...ctx, filters: { ...ctx.filters, media: [] } }, raw);
  const all = ofMedia(scoped, media);
  const rows = all.filter((r) => inRange(r.at, range));
  const prevRows = all.filter((r) => inRange(r.at, prev));
  const own = networkMedia(n);
  const exclude = ownWords(ctx.scope.topicKeywords);
  const byMedia = media.map((m) => ({ mediaType: m, ...sentimentCounts(rows.filter((r) => r.mediaType === m)) })).filter((m) => m.total > 0);
  return {
    empty: rows.length === 0,
    mediaOptions: mediaOptions(ofMedia(raw, own), range),
    media,
    kpis: sentimentKpis(rows, prevRows),
    trend: timeSeries(rows, range, interval, (r) => [r.sentiment], SENTIMENTS),
    sentiment: sentimentCounts(rows),
    byMedia,
    cloud: wordCloud(rows, exclude, 70),
    posts: rankPosts(rows, 25).map(post),
    profiles: profileCounts(rows, profile.inbox),
    profile,
  };
}
