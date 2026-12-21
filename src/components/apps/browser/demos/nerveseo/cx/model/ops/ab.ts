import type { AbTest, PubPost } from "@/lib/demos/nerveseo-cx-publish";
import { agentName, AppError } from "../../data/common";
import { connections, getPost, postText, shortUrl } from "../../data/publish";
import { channelInsights } from "../../data/social";
import type { CxData } from "../../store";
import { pubChannel, type ChannelResult, type PostStatus, type PubChannel } from "../publishing/core";
import { dailyVariantSeries, effectiveStatus, engagementFor, statusLabel, type AbStatus, type AbWinner, type Engagement, type RecentLite, type Variant } from "./ab-model";
import { abWinner } from "./model";

export type AbListItem = {
  id: string; name: string; hypothesis: string; channels: PubChannel[]; status: AbStatus; label: string; expired: boolean; notStarted: boolean;
  winner: AbWinner; leader: Variant | null; significant: boolean; clicksA: number | null; clicksB: number | null;
  startedAt: string | null; endsAt: string | null; createdAt: string; createdBy: string | null; postsMissing: boolean;
};

const postOf = (d: CxData, id: string | null) => d.publish.posts.find((p) => p.id === id) ?? null;
/** Clicks on the links of one variant, counted until the test's end. */
function clicksOf(d: CxData, t: AbTest, postId: string | null) {
  const ids = new Set(d.publish.links.filter((l) => l.post_id === postId).map((l) => l.id));
  return postId ? d.publish.clicks.filter((c) => ids.has(c.link_id) && (!t.ends_at || c.at <= t.ends_at)) : [];
}
export function readTest(d: CxData, t: AbTest) {
  const a = postOf(d, t.post_a_id), b = postOf(d, t.post_b_id);
  const ca = clicksOf(d, t, a?.id ?? null), cb = clicksOf(d, t, b?.id ?? null);
  return { a, b, ca, cb, eff: effectiveStatus(t, a, b), result: abWinner(ca.length, cb.length, { minClicks: t.min_clicks, confidence: t.confidence }) };
}

export const listTests = (d: CxData): AbListItem[] =>
  d.publish.tests
    .map((t) => {
      const { a, b, ca, cb, eff, result } = readTest(d, t);
      return {
        id: t.id, name: t.name, hypothesis: t.hypothesis, channels: t.channels, status: eff.status, label: statusLabel(eff, t.winner), expired: eff.expired, notStarted: eff.notStarted,
        winner: t.winner, leader: result.leader, significant: result.significant, clicksA: a ? ca.length : null, clicksB: b ? cb.length : null,
        startedAt: eff.startedAt, endsAt: t.ends_at, createdAt: t.created_at, createdBy: agentName(d, t.created_by), postsMissing: !a || !b,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export type VariantDetail = {
  variant: Variant;
  post: null | {
    id: string; title: string; status: PostStatus; text: string; scheduledAt: string | null; publishedAt: string | null;
    channels: { kind: PubChannel; name: string; result: ChannelResult | null; short: string | null; code: string | null; target: string | null; clicks: number }[];
  };
  clicks: number | null;
  engagement: Engagement | null;
};

export function testDetail(d: CxData, t: AbTest) {
  const { a, b, ca, cb, eff, result } = readTest(d, t), conns = connections(d);
  const known = new Set(conns.filter((c) => c.connected).map((c) => c.kind));
  // Likes and comments come from the networks, and only for posts that went out
  const insightsChecked = t.channels.some((k) => known.has(k)) && [a, b].some((p) => p && Object.values(p.results).some((r) => r.status === "published"));
  const recent: Record<string, RecentLite[]> = {};
  if (insightsChecked) for (const i of channelInsights(d)) recent[i.kind] = (i.stats?.recent ?? []).map((r) => ({ ...r, id: `${i.kind}-${r.id.split(":")[0]}` }));

  const variant = (v: Variant, p: PubPost | null, clicks: typeof ca): VariantDetail => {
    if (!p) return { variant: v, post: null, clicks: null, engagement: null };
    const channels = p.channels.map((kind) => {
      const l = d.publish.links.find((x) => x.post_id === p.id && x.channel === kind);
      return { kind, name: pubChannel(kind)?.name ?? kind, result: p.results[kind] ?? null, short: l ? shortUrl(l.code) : null, code: l?.code ?? null, target: l?.target_url ?? null, clicks: l ? clicks.filter((c) => c.link_id === l.id).length : 0 };
    });
    const eng = insightsChecked ? engagementFor(Object.fromEntries(p.channels.filter((k) => known.has(k)).map((k) => [k, p.results[k]])), recent) : null;
    return { variant: v, post: { id: p.id, title: p.title, status: p.status, text: postText(getPost(d, p.id)!, p.channels[0] ?? ""), scheduledAt: p.scheduled_at, publishedAt: p.published_at, channels }, clicks: clicks.length, engagement: eng?.matched ? eng : null };
  };
  const day = (c: { at: string }) => c.at.slice(0, 10), now = new Date().toISOString();
  const rows = [...ca.map((c) => ({ day: day(c), variant: "a" as const, clicks: 1 })), ...cb.map((c) => ({ day: day(c), variant: "b" as const, clicks: 1 }))].sort((x, y) => x.day.localeCompare(y.day));
  const from = [(eff.startedAt && eff.startedAt < now ? eff.startedAt : t.created_at).slice(0, 10), ...(rows[0] ? [rows[0].day] : [])].sort()[0];
  return {
    test: t, ...eff, variants: [variant("a", a, ca), variant("b", b, cb)] as [VariantDetail, VariantDetail], result,
    series: dailyVariantSeries(rows, from, t.ends_at && t.ends_at < now ? t.ends_at : now), connections: conns, requireApproval: d.publish.settings.requireApproval, insightsChecked,
  };
}
export function testOrThrow(d: CxData, id: string) {
  const t = d.publish.tests.find((x) => x.id === id);
  if (!t) throw new AppError("A/B test not found.");
  return t;
}
