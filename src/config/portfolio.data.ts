/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  Everything personal lives in content/site.json.
 *
 *  Edit it on the live site (Start → the arrow next to Shut down → Switch user,
 *  then sign in with GitHub), and the change shows for everyone without a
 *  rebuild. Editing the file by hand works too.
 *
 *  `portfolio` always holds what the site is showing right now: this file's copy
 *  at first, then the live copy once it loads, or your unsaved edits while you
 *  are signed in (see src/store/useContent.ts).
 * ─────────────────────────────────────────────────────────────────────────────
 */

import site from "../../content/site.json" with { type: "json" };
import { cleanContent, type SiteContent } from "../lib/content.ts";

export type * from "../lib/content.ts";

/** The copy built into the site, used until the live copy arrives. */
export const bundled: SiteContent = cleanContent(site);

// In the browser, kept on globalThis: while developing, saving rewrites site.json,
// which reloads this module, and the page must keep showing what it was showing.
const shared = typeof window === "undefined" ? {} : (globalThis as { __portfolio?: SiteContent });
export const portfolio: SiteContent = (shared.__portfolio ??= structuredClone(bundled));

/** Shows other content in place of the current one, keeping the same object. */
export function showContent(next: SiteContent) {
  Object.assign(portfolio, next);
}
