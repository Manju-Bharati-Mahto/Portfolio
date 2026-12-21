import type { CxData } from "../store";
import type { PubLink, PubPost } from "@/lib/demos/nerveseo-cx-publish";
import { buildUtmUrl, isPubChannel, outcomeStatus, pubChannel, shortCode, slugify, type ChannelResult, type PostStatus, type Utm } from "../model/publishing/core";
import { approvalState, canDecide, cleanOptions, isPostType, tagCheck, typeSupport, type PostOptions } from "../model/publishing/options";
import { AppError, agentName, newId } from "./common";
import { accessOf, connections, listMembers } from "./publish";

/** The steps a post goes through. Every function takes the data and gives the changed data back. */
export type PostInput = {
  id?: string; title: string; body: string; variants: Record<string, string>; channels: string[]; media: string[];
  firstComment: string; linkUrl: string; utm: Utm; campaignId: string | null; scheduledAt: string | null;
  postType?: string; options?: PostOptions; approverIds?: string[]; contentTags?: string[];
};
export type Action = "submit" | "approve" | "reject" | "schedule" | "unschedule" | "publish_now" | "retry";

export const need = (d: CxData, what: "author" | "approve" | "owner") => {
  const a = accessOf(d);
  if (what === "owner" ? !a.isOwner : what === "approve" ? !a.canApprove : !a.canAuthor) throw new AppError(what === "owner" ? "Only the brand owner can do this." : what === "approve" ? "Only approvers can do this." : "Your role is read-only on this brand.");
  return a;
};
export function postOf(d: CxData, id: string) {
  const p = d.publish.posts.find((x) => x.id === id);
  if (!p) throw new AppError("Post not found.");
  return p;
}
export const put = (d: CxData, p: PubPost): CxData => ({ ...d, publish: { ...d.publish, posts: d.publish.posts.some((x) => x.id === p.id) ? d.publish.posts.map((x) => (x.id === p.id ? p : x)) : [p, ...d.publish.posts] } });
export const noted = (p: PubPost, who: string, kind: string, body: string, at: string): PubPost => ({ ...p, updated_at: at, comments: [...p.comments, { id: newId(), author_name: who, kind, body, created_at: at }] });
export const labelOf = (p: PubPost) => p.title || p.body.slice(0, 60) || "Untitled post";

export function utmUrl(url: string, utm: Utm) {
  try {
    return buildUtmUrl(url, utm);
  } catch (e) {
    throw new AppError(e instanceof Error ? e.message : "Enter a full URL.");
  }
}

/** One tracked short link per channel of the post, kept when the post is edited. */
function syncLinks(d: CxData, p: PubPost, now: string): CxData {
  const others = d.publish.links.filter((l) => l.post_id !== p.id), old = d.publish.links.filter((l) => l.post_id === p.id);
  const campaign = d.publish.campaigns.find((c) => c.id === p.campaign_id)?.name;
  const mine: PubLink[] = !p.link_url
    ? []
    : p.channels.map((channel) => {
        const target_url = utmUrl(p.link_url!, { ...p.utm, source: channel, medium: p.utm.medium || "social", campaign: p.utm.campaign || (campaign ? slugify(campaign) : undefined) });
        const kept = old.find((l) => l.channel === channel);
        return kept ? { ...kept, target_url, campaign_id: p.campaign_id } : { id: newId(), code: shortCode(), target_url, label: "", channel, post_id: p.id, campaign_id: p.campaign_id, created_at: now };
      });
  return { ...d, publish: { ...d.publish, links: [...mine, ...others] } };
}

export function savePost(d: CxData, input: PostInput, now: string): { d: CxData; id: string } {
  const access = need(d, "author");
  const channels = [...new Set(input.channels)].filter(isPubChannel);
  if (!channels.length) throw new AppError("Pick at least one channel.");
  const link_url = input.linkUrl.trim() || null;
  if (link_url) utmUrl(link_url, {});
  const { settings, assets } = d.publish;
  const media = input.media.filter((id) => assets.some((a) => a.id === id));
  const unapproved = assets.filter((a) => media.includes(a.id) && a.approval !== "approved");
  if (settings.requireAssetApproval && unapproved.length) throw new AppError(`This brand only allows approved assets: ${unapproved.map((a) => a.filename).join(", ")} ${unapproved.length > 1 ? "are" : "is"} not approved yet.`);
  const approver_ids = [...new Set(input.approverIds ?? [])];
  const members = listMembers(d);
  if (approver_ids.some((u) => !members.some((m) => m.user_id === u && m.roles.includes("approver")))) throw new AppError("Every designated approver must hold the approver role on this brand.");
  const cur = input.id ? postOf(d, input.id) : null;
  if (cur?.status === "published") throw new AppError("Published posts cannot be edited.");
  const tags = tagCheck(input.contentTags ?? cur?.content_tags ?? [], cur?.content_tags ?? [], settings.contentTags, settings.tagPolicy, access.isTagManager);
  if (!tags.ok) throw new AppError(tags.error);
  const post_type = isPostType(input.postType) ? input.postType : "text";
  const content = {
    title: input.title.trim().slice(0, 200), body: input.body, channels, media, link_url, approver_ids, post_type,
    variants: Object.fromEntries(Object.entries(input.variants).filter(([k, v]) => channels.some((c) => c === k) && v.trim())),
    first_comment: input.firstComment, utm: input.utm, campaign_id: input.campaignId, scheduled_at: input.scheduledAt, options: cleanOptions(input.options, channels, post_type), content_tags: tags.tags, updated_at: now,
  };
  // A changed post has to be approved again, and a failed one starts over
  const back: PostStatus = cur ? (cur.status === "failed" || (settings.requireApproval && cur.status !== "draft") ? "draft" : cur.status) : "draft";
  const post: PubPost = cur
    ? { ...cur, ...content, status: back }
    : noted({ id: newId(), ...content, author_id: d.me, status: "draft", published_at: null, results: {}, created_at: now, comments: [], decisions: [] }, agentName(d, d.me)!, "created", "", now);
  const next = put({ ...d, publish: { ...d.publish, settings: { ...settings, contentTags: [...settings.contentTags, ...tags.created] } } }, post);
  return { d: syncLinks(next, post, now), id: post.id };
}

/** Sends a post to its networks, as far as a demo can: connected channels count as published, the rest wait for a person. */
export function dispatch(d: CxData, id: string, now: string): CxData {
  const p = postOf(d, id), conns = connections(d), results = { ...p.results };
  for (const kind of p.channels) {
    if (["published", "manual", "deleted"].includes(results[kind]?.status ?? "")) continue;
    const c = conns.find((x) => x.kind === kind), support = typeSupport(p.post_type, kind);
    const miss = (error: string): ChannelResult => ({ status: "not_connected", error, at: now });
    results[kind] =
      support === "manual" || (!c?.publishApi && support !== "api") ? miss("This post type is published manually on this network: publish it, then mark it published.")
      : support === "none" ? miss("This network does not support this post type.")
      : !c?.connected ? miss(`Channel not connected: ${c?.reason ?? "no account"}`)
      : { status: "published", externalId: `${kind}-${p.id}`, url: `https://${kind}.example/riverside/${p.id}`, at: now };
  }
  const status = outcomeStatus(results);
  const summary = p.channels.filter((k) => results[k].error).map((k) => `${pubChannel(k)!.name}: ${results[k].error}`).join("\n");
  const anyOut = Object.values(results).some((r) => r.status === "published");
  return put(d, noted({ ...p, status, results, published_at: anyOut ? (p.published_at ?? now) : null }, "Publisher", status === "published" ? "publish" : "failed", summary, now));
}

export function transition(d: CxData, id: string, action: Action, comment: string, at: string | undefined, now: string): CxData {
  const access = need(d, action === "approve" || action === "reject" ? "approve" : "author");
  const p = postOf(d, id), who = agentName(d, d.me)!, { requireApproval } = d.publish.settings;
  const to = (status: PostStatus, kind: string, body: string, extra: Partial<PubPost> = {}) => put(d, noted({ ...p, ...extra, status }, who, kind, body, now));
  if (action === "submit") {
    if (!["draft", "failed"].includes(p.status)) throw new AppError("Only drafts can be submitted for approval.");
    return to("pending", "submit", comment, { decisions: [] });
  }
  if (action === "approve" || action === "reject") {
    if (!canDecide(d.me, p.approver_ids, access.canApprove)) throw new AppError(p.approver_ids.length ? "Only the designated approvers can decide on this post." : "Only approvers can do this.");
    if (p.status !== "pending") throw new AppError("The post is not waiting for approval.");
    if (action === "reject" && !comment.trim()) throw new AppError("Tell the author what to change.");
    const decisions = [...p.decisions.filter((x) => x.user_id !== d.me), { user_id: d.me, decision: action === "approve" ? ("approved" as const) : ("rejected" as const), comment, at: now }];
    if (action === "reject") return to("draft", "reject", comment, { decisions });
    const state = approvalState(p.approver_ids, decisions);
    if (!state.complete) return to("pending", "approve_partial", [`${state.approved.length} of ${p.approver_ids.length} approvals`, comment].filter(Boolean).join(" · "), { decisions });
    return to(p.scheduled_at ? "scheduled" : "approved", "approve", comment, { decisions });
  }
  if (action === "unschedule") {
    if (p.status !== "scheduled") throw new AppError("The post is not scheduled.");
    return to(requireApproval ? "approved" : "draft", "comment", "Unscheduled");
  }
  if (p.status === "published") throw new AppError("The post is already published.");
  if (requireApproval && !["approved", "scheduled", "failed"].includes(p.status)) throw new AppError("This brand requires approval: submit the post for approval first.");
  const when = action === "schedule" ? Date.parse(at ?? p.scheduled_at ?? "") : Date.parse(now);
  if (Number.isNaN(when)) throw new AppError("Pick a date and time.");
  if (action === "schedule" && when < Date.parse(now) - 60_000) throw new AppError("The time is in the past.");
  const iso = new Date(when).toISOString();
  const next = to("scheduled", "schedule", action === "schedule" ? `Scheduled for ${iso}` : action === "retry" ? "Retry publishing" : "Publish now", { scheduled_at: iso });
  return action === "schedule" ? next : dispatch(next, id, now);
}
