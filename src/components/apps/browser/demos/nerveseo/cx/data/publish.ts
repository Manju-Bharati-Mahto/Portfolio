import { useMemo } from "react";
import { tally, type PubAsset, type PubPost, type PubRole } from "@/lib/demos/nerveseo-cx-publish";
import { PUB_CHANNELS, isPubChannel, renderText, type PostStatus, type PubChannel } from "../model/publishing/core";
import { bucketUtc } from "../model/publishing/suggest";
import { useCx, type CxData } from "../store";

/** What the publishing pages read. Short links, names and counts are worked out from the stored records. */
export type Connection = { kind: PubChannel; name: string; api: string; costNote: string; setup: string; account: string | null; connected: boolean; reason: string | null; publishApi: boolean };
export type Access = { isOwner: boolean; canApprove: boolean; canAuthor: boolean; isTagManager: boolean };
export type Member = { user_id: string; name: string; email: string; team_role: string | null; roles: PubRole[]; explicit: PubRole[]; owner: boolean };
export type Campaign = { id: string; name: string; color: number; starts_on: string | null; ends_on: string | null; notes: string; posts: number };
export type PostRow = PubPost & { author: string | null; campaign: string | null; links: Record<string, string> };

/** Where short links would live. Nothing answers there: the demo has no server. */
export const ORIGIN = "https://riverside.demo";
export const shortUrl = (code: string) => `${ORIGIN}/l/${code}`;

const APIS: Record<PubChannel, { api: string; costNote: string; setup: string }> = {
  facebook: { api: "Facebook Pages API", costNote: "Free with app review", setup: "A Page you manage and a Meta app with permission to publish." },
  instagram: { api: "Instagram Graph API", costNote: "Free with app review", setup: "A business account linked to a Facebook Page." },
  linkedin: { api: "LinkedIn Community Management API", costNote: "Free with app review", setup: "An admin of the company page signs in once." },
  x: { api: "X API", costNote: "Paid per month", setup: "A paid X developer plan." },
  youtube: { api: "YouTube Data API", costNote: "Free daily quota", setup: "The channel's owner signs in once to allow video uploads." },
  threads: { api: "Threads API", costNote: "Free; needs a Meta app", setup: "Add the Threads use case to a Meta app." },
  gbp: { api: "Business Profile API (local posts)", costNote: "Free; needs Google's approval", setup: "Ask Google for Business Profile API access for the location." },
};
export function connections(d: CxData): Connection[] {
  return PUB_CHANNELS.map((c) => {
    const shared = d.channels.find((x) => x.kind === c.kind), changed = d.publish.accounts[c.kind];
    const account = changed === undefined ? (shared?.handle ?? null) : changed;
    const paused = changed === undefined && !!shared && shared.status !== "active";
    const reason = !account ? `${APIS[c.kind].api} is not connected. ${APIS[c.kind].costNote}.` : paused ? "This channel is paused in Settings, Channels." : null;
    return { kind: c.kind, name: c.name, ...APIS[c.kind], account, connected: !!account && !paused, reason, publishApi: c.publishApi };
  });
}

export function listMembers(d: CxData): Member[] {
  return d.agents.map((a) => {
    const explicit = d.publish.roles.filter((r) => r.user_id === a.id).map((r) => r.role);
    const owner = a.role === "owner" || a.role === "admin";
    const roles: PubRole[] = [];
    if (owner || a.role === "supervisor" || explicit.includes("approver")) roles.push("approver");
    if (a.role !== "viewer" || explicit.includes("author")) roles.push("author");
    if (owner || explicit.includes("tagger")) roles.push("tagger");
    return { user_id: a.id, name: a.name, email: a.email, team_role: a.role, roles, explicit, owner: a.role === "owner" };
  });
}
export function accessOf(d: CxData): Access {
  const mine = listMembers(d).find((m) => m.user_id === d.me);
  const has = (r: PubRole) => !!mine?.roles.includes(r);
  return { isOwner: mine?.owner || mine?.team_role === "admin", canApprove: has("approver"), canAuthor: has("author") || has("approver"), isTagManager: has("tagger") };
}

export function listPosts(d: CxData, f: { status?: string; type?: string; tag?: string } = {}): PostRow[] {
  const codes = new Map<string, Record<string, string>>();
  for (const l of d.publish.links) if (l.post_id && l.channel) codes.set(l.post_id, { ...codes.get(l.post_id), [l.channel]: l.code });
  return d.publish.posts
    .filter((p) => (!f.status || p.status === f.status) && (!f.type || p.post_type === f.type) && (!f.tag || p.content_tags.includes(f.tag)))
    .map((p) => ({ ...p, author: d.agents.find((a) => a.id === p.author_id)?.name ?? null, campaign: d.publish.campaigns.find((c) => c.id === p.campaign_id)?.name ?? null, links: codes.get(p.id) ?? {} }));
}
export const getPost = (d: CxData, id: string) => listPosts(d).find((p) => p.id === id) ?? null;
/** The text a network receives, with the short link in place. */
export const postText = (p: Pick<PostRow, "body" | "variants" | "links" | "link_url">, kind: string) => renderText(p.body, p.variants, kind, (k) => (p.links[k] ? shortUrl(p.links[k]) : p.link_url));
export const statusCounts = (d: CxData) => Object.fromEntries(tally(d.publish.posts, (p) => p.status).map((x) => [x.name, x.n])) as Partial<Record<PostStatus, number>>;
export const typeCounts = (d: CxData) => Object.fromEntries(tally(d.publish.posts, (p) => p.post_type).map((x) => [x.name, x.n])) as Record<string, number>;
export const usedContentTags = (d: CxData) => tally(d.publish.posts.flatMap((p) => p.content_tags), (t) => t).map((x) => ({ tag: x.name, n: x.n }));
export const listCampaigns = (d: CxData): Campaign[] => d.publish.campaigns.map((c) => ({ ...c, posts: d.publish.posts.filter((p) => p.campaign_id === c.id).length }));

export function listLinks(d: CxData) {
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const seen = new Map<string, { clicks: number; clicks_7d: number; last_click: string | null }>();
  for (const c of d.publish.clicks) {
    const s = seen.get(c.link_id) ?? { clicks: 0, clicks_7d: 0, last_click: null };
    s.clicks++;
    if (c.at > week) s.clicks_7d++;
    if (!s.last_click || c.at > s.last_click) s.last_click = c.at;
    seen.set(c.link_id, s);
  }
  return d.publish.links.map((l) => {
    const post = d.publish.posts.find((p) => p.id === l.post_id);
    return { ...l, ...(seen.get(l.id) ?? { clicks: 0, clicks_7d: 0, last_click: null }), label: l.label || post?.title || post?.body.slice(0, 80) || "", campaign: d.publish.campaigns.find((c) => c.id === l.campaign_id)?.name ?? null, short: shortUrl(l.code) };
  });
}

export function listAssets(d: CxData, f: { q?: string; tag?: string; kind?: string; approval?: string } = {}): PubAsset[] {
  const q = f.q?.trim().toLowerCase();
  const kindOf = (mime: string) => (mime.startsWith("image/") ? "image" : mime.startsWith("video/") ? "video" : "document");
  return d.publish.assets
    .filter((a) => (!q || `${a.filename} ${a.tags.join(" ")}`.toLowerCase().includes(q)) && (!f.tag || a.tags.includes(f.tag)) && (!f.kind || kindOf(a.mime) === f.kind) && (!f.approval || a.approval === f.approval))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
/** The picture behind an asset id, or "" for files that have no picture (PDFs and the sample video). */
export const useAssetUrl = () => {
  const assets = useCx((s) => s.data.publish.assets);
  return useMemo(() => {
    const m = new Map(assets.map((a) => [a.id, a.url]));
    return (id: string) => m.get(id) ?? "";
  }, [assets]);
};

/** When people click and when they talk about the brand, per hour of the week (UTC). */
export function bestTimeData(d: CxData) {
  const channelOf = new Map(d.publish.links.map((l) => [l.id, l.channel && isPubChannel(l.channel) ? l.channel : "other"]));
  const groups: Record<string, { at: string }[]> = { all: d.publish.clicks };
  for (const c of d.publish.clicks) (groups[channelOf.get(c.link_id) ?? "other"] ??= []).push(c);
  return { clicks: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, bucketUtc(v)])), mentions: bucketUtc(d.mentions.map((m) => ({ at: m.published_at }))) };
}
export function hashtagData(d: CxData) {
  const clicks = new Map(listLinks(d).filter((l) => l.post_id).map((l) => [l.post_id!, 0]));
  for (const l of listLinks(d)) if (l.post_id) clicks.set(l.post_id, (clicks.get(l.post_id) ?? 0) + l.clicks);
  return { mentions: d.mentions.map((m) => `${m.title} ${m.body} ${m.tags.map((t) => `#${t.replace(/\W+/g, "")}`).join(" ")}`), posts: d.publish.posts.map((p) => ({ text: [p.body, p.first_comment, ...Object.values(p.variants)].join(" "), clicks: clicks.get(p.id) ?? 0 })) };
}
