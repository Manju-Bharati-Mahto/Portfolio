"use client";
/** Reading and changing the outreach records. Anything the real app fetches from Instagram is worked out here instead. */
import { useMemo } from "react";
import {
  normaliseState, parseInstagramHandle, portalView,
  type Campaign, type NewPage, type OutreachCreator, type OutreachPage, type OutreachPortal, type PageEdit, type Post,
} from "@/lib/demos/nerve-main-outreach";
import { today, uid } from "../../../session";
import { useOutreachPortal } from "../portal";
import { edit, main, say, useMain } from "../store";

export * from "@/lib/demos/nerve-main-outreach";

export function useOutreachStore() {
  const pages = useMain((s) => s.data.pages);
  const creators = useMain((s) => s.data.creators);
  const campaigns = useMain((s) => s.data.campaigns);
  const posts = useMain((s) => s.data.posts);
  const dismissed = useMain((s) => s.data.dismissed);
  return useMemo(() => ({ pages, creators, campaigns, posts, dismissedAlertIds: new Set(dismissed), loaded: true, loading: false, error: null as string | null }), [pages, creators, campaigns, posts, dismissed]);
}
export function useOutreachData() {
  const all = useOutreachStore();
  const portal = useOutreachPortal();
  return useMemo(() => portalView(all, portal), [all, portal]);
}

export const refreshOutreach = async () => {};
export const dismissAlert = (id: string) => edit((d) => ({ ...d, dismissed: [...d.dismissed, id] }));

const key = (handle: string) => handle.trim().replace(/^@/, "").toLowerCase();
const place = <T extends { state?: string }>(x: T): T => (x.state === undefined ? x : { ...x, state: normaliseState(x.state) });

export async function addPage(page: NewPage): Promise<OutreachPage> {
  if (main().pages.some((p) => p.platform === page.platform && key(p.handle) === key(page.handle))) throw new Error(`@${page.handle} is already in the list.`);
  const made: OutreachPage = { ...place(page), id: uid(), lastSyncedAt: null, pageLink: "", contactPerson: "", status: "active" };
  edit((d) => ({ ...d, pages: [...d.pages, made] }));
  return made;
}
export async function updatePage(id: string, patch: PageEdit) {
  const page = main().pages.find((p) => p.id === id);
  if (patch.handle !== undefined && main().pages.some((p) => p.id !== id && p.platform === page?.platform && key(p.handle) === key(patch.handle ?? ""))) throw new Error(`@${patch.handle} is already in the list.`);
  edit((d) => ({ ...d, pages: d.pages.map((p) => (p.id === id ? { ...p, ...place(patch) } : p)) }));
}
export const removePage = async (id: string) =>
  edit((d) => ({ ...d, pages: d.pages.filter((p) => p.id !== id), posts: d.posts.filter((p) => p.pageId !== id), campaigns: d.campaigns.map((c) => ({ ...c, assignedPageIds: c.assignedPageIds.filter((x) => x !== id) })) }));

export async function addCampaign(campaign: Omit<Campaign, "id">): Promise<Campaign> {
  const made = { ...place(campaign), id: uid() };
  edit((d) => ({ ...d, campaigns: [made, ...d.campaigns] }));
  return made;
}
export const updateCampaign = async (id: string, patch: Partial<Campaign>) =>
  edit((d) => ({ ...d, campaigns: d.campaigns.map((c) => (c.id === id ? { ...c, ...place(patch) } : c)) }));
/** The posts stay: they still count for their page. */
export const removeCampaign = async (id: string) =>
  edit((d) => ({ ...d, campaigns: d.campaigns.filter((c) => c.id !== id), posts: d.posts.map((p) => (p.campaignId === id ? { ...p, campaignId: null } : p)) }));

export async function addCreator(creator: Omit<OutreachCreator, "id" | "lastSyncedAt">): Promise<OutreachCreator> {
  if (main().creators.some((c) => key(c.handle) === key(creator.handle))) throw new Error(`@${creator.handle} is already in the list.`);
  const made = { ...place(creator), id: uid(), lastSyncedAt: null };
  edit((d) => ({ ...d, creators: [...d.creators, made] }));
  return made;
}
export const updateCreator = async (id: string, patch: Partial<Omit<OutreachCreator, "id">>) =>
  edit((d) => ({ ...d, creators: d.creators.map((c) => (c.id === id ? { ...c, ...place(patch) } : c)) }));
export const removeCreator = async (id: string) =>
  edit((d) => ({ ...d, creators: d.creators.filter((c) => c.id !== id), posts: d.posts.filter((p) => p.creatorId !== id), campaigns: d.campaigns.map((c) => ({ ...c, assignedCreatorIds: c.assignedCreatorIds.filter((x) => x !== id) })) }));

export const removePost = async (id: string) => edit((d) => ({ ...d, posts: d.posts.filter((p) => p.id !== id) }));

export async function moveToPortal(portal: OutreachPortal, what: { pageIds?: string[]; creatorIds?: string[]; campaignIds?: string[] }) {
  const move = <T extends { id: string }>(rows: T[], ids: string[] = []) => rows.map((r) => (ids.includes(r.id) ? { ...r, portal } : r));
  edit((d) => ({ ...d, pages: move(d.pages, what.pageIds), creators: move(d.creators, what.creatorIds), campaigns: move(d.campaigns, what.campaignIds) }));
  return { pages: what.pageIds?.length ?? 0, creators: what.creatorIds?.length ?? 0, campaigns: what.campaignIds?.length ?? 0 };
}

/** New figures for the last two weeks of posts. Older posts have settled. */
function grow(which: (p: Post) => boolean) {
  const recent = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
  const hit = main().posts.filter((p) => p.addedAsLive && which(p));
  const up = new Set(hit.filter((p) => p.date >= recent).map((p) => p.id));
  const more = (n: number) => n + Math.ceil(n * 0.02);
  const at = new Date().toISOString();
  const pages = new Set(hit.map((p) => p.pageId));
  edit((d) => ({
    ...d,
    posts: d.posts.map((p) => (up.has(p.id) ? { ...p, likes: more(p.likes), comments: more(p.comments), views: more(p.views), shares: more(p.shares) } : p)),
    pages: d.pages.map((p) => (pages.has(p.id) ? { ...p, lastSyncedAt: at } : p)),
  }));
  say("The demo cannot read Instagram, so recent posts grew by about 2 percent.");
  return { ok: true as const, refreshed: hit.length, failed: 0 };
}
const inPortal = (portal: OutreachPortal = "outreach") => {
  const ids = new Set(portalView(main(), portal).posts.map((p) => p.id));
  return (p: Post) => ids.has(p.id);
};
export const refreshReachNow = async (portal?: OutreachPortal) => grow(inPortal(portal));
export const syncCampaignNow = async (id: string) => grow((p) => p.campaignId === id);
export async function syncNow(_handles?: string[], portal?: OutreachPortal) {
  grow(inPortal(portal));
  return { synced_pages: portalView(main(), portal ?? "outreach").pages.length };
}

export async function addLivePostsByUrl(args: { urls: string[]; pageId?: string; creatorId?: string; campaignId?: string; creativeVariant?: string }) {
  const { pages, creators, posts } = main();
  const owner = pages.find((p) => p.id === args.pageId) ?? creators.find((c) => c.id === args.creatorId);
  if (!owner) throw new Error("Choose a page or a creator first.");
  const skipped: { url: string; reason: string }[] = [];
  const made: Post[] = [];
  for (const url of args.urls) {
    const code = /\/(?:p|reel|reels|posts|videos)\/([\w-]+)/i.exec(url)?.[1];
    if (!code) { skipped.push({ url, reason: "not a link to a post or reel" }); continue; }
    if ([...posts, ...made].some((p) => p.permalink?.includes(`/${code}`))) { skipped.push({ url, reason: "already added" }); continue; }
    const reel = /reel|video/i.test(url);
    const pull = 0.6 + ([...code].reduce((n, c) => n + c.charCodeAt(0), 0) % 70) / 100;
    const likes = Math.max(40, Math.round(owner.followers * 0.012 * pull));
    made.push({
      id: uid(), platform: pages.find((p) => p.id === args.pageId)?.platform ?? "instagram", date: today(), pageId: args.pageId ?? null, creatorId: args.creatorId ?? null, campaignId: args.campaignId ?? null,
      type: reel ? "reel" : "static", creativeVariant: args.creativeVariant ?? null, caption: `Post by @${parseInstagramHandle(owner.handle)}`, status: "published", likes, comments: Math.round(likes * 0.03),
      views: reel ? likes * 18 : 0, saves: Math.round(likes * 0.05), shares: Math.round(likes * 0.04), mediaUrl: null, permalink: url, addedAsLive: true,
    });
  }
  edit((d) => ({ ...d, posts: [...d.posts, ...made] }));
  if (made.length) say("Added. The demo cannot read Instagram, so the figures are made up.");
  return { ok: true as const, posts: made, skipped };
}
