"use client";
import { handleKey, parseCampaignSheet as campaignsIn, parseInventorySheet as inventoryIn } from "@/lib/demos/nerve-main-sheet";
import type { FollowerTier, OutreachPage, OutreachPortal, PageType } from "@/lib/demos/nerve-main-outreach";
import { canonicalState } from "@/lib/demos/nerve-main-states";
import { saveFile } from "../host";
import { main } from "../store";
import { addPage } from "./outreach";

export * from "@/lib/demos/nerve-main-sheet";

async function csvText(file: File) {
  if (!/\.(csv|txt)$/i.test(file.name)) throw new Error("This demo reads CSV files. Save the sheet as CSV first, or try the sample below.");
  return file.text();
}
export const parseCampaignSheet = async (file: File) => campaignsIn(await csvText(file));
export const parseInventorySheet = async (file: File) => inventoryIn(await csvText(file));

export const sampleCampaigns = () => saveFile("sample-campaigns.csv", [
  "Campaign name,Start date,State,Goal,Posts,Stories,Reels,Variant,Page,Live post links",
  "Spring Open Day,08/03/2027,Gujarat,Visits to the campus,6,4,4,Garden,surat.stories.demo,https://www.instagram.com/reel/sampleOne/",
  ",,,,,,,Labs,river.city.now.demo,https://www.instagram.com/p/sampleTwo/",
  "Summer School,12/04/2027,Maharashtra,Sign-ups,4,2,4,Poster,pune.campus.talk.demo,",
].join("\n"), "text/csv");
export const samplePages = () => saveFile("sample-pages.csv", [
  "Inventory,Posts Done,Social Media Pages,Summer School",
  ",,Gujarat Social Media Pages,",
  "12 P + 6 S,0,bhavnagar.breeze.demo,yes",
  ",,Bihar Social Media Pages,",
  "8 P + 4 S,0,muzaffarpur.mornings.demo,",
].join("\n"), "text/csv");

export const instagramPageIndex = (pages: Pick<OutreachPage, "id" | "handle" | "platform">[]) =>
  new Map(pages.filter((p) => p.platform !== "facebook").map((p) => [handleKey(p.handle), p.id]));

export class PageNeedsPlaceError extends Error {
  constructor(readonly handle: string) { super(`@${handle} is a new page and needs a geography and a state.`); }
}
export class PageStateUnknownError extends Error {
  constructor(readonly handle: string, readonly state: string) { super(`"${state}" is not a state or union territory.`); }
}
export interface ImportedPage { handle: string; geography: string; state: string; type: PageType; followerTier: FollowerTier; inventoryPosts: number; inventoryStories: number; notes: string }

/** Finds the page, or adds it when the sheet says enough about where it is. */
export async function ensureInstagramPage(input: ImportedPage, known: Map<string, string>, portal: OutreachPortal = "outreach"): Promise<{ id: string; created: boolean }> {
  const handle = input.handle.trim().replace(/^@+/, "");
  const hit = known.get(handleKey(handle)) ?? instagramPageIndex(main().pages).get(handleKey(handle));
  if (hit) return { id: hit, created: false };
  if (!input.geography.trim() || !input.state.trim()) throw new PageNeedsPlaceError(handle);
  const state = canonicalState(input.state);
  if (!state) throw new PageStateUnknownError(handle, input.state.trim());
  const page = await addPage({ ...input, handle, portal, platform: "instagram", geography: input.geography.trim(), state, contentTypes: [], contentPreferences: [], followers: 0 });
  known.set(handleKey(handle), page.id);
  return { id: page.id, created: true };
}
