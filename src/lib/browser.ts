/** The browser's address bar and history. Pure functions, checked in tests/browser.test.ts. */
import { demoIds, demos, type DemoId } from "../config/demos.ts";
import { ENGINE, readSearch, searchUrl, type Query } from "./search.ts";

export const HOME = "about:home";

export type Page =
  | { kind: "home" }
  | ({ kind: "search" } & Query)
  | { kind: "demo"; demo: DemoId; path: string }
  /** Shown live, in a frame */
  | { kind: "site"; url: string; host: string }
  /** A real site that refuses to be shown inside another page */
  | { kind: "outside"; url: string; host: string }
  | { kind: "error"; text: string };

/** Sites known to send X-Frame-Options or frame-ancestors. A frame cannot report this itself: it just stays blank. */
const REFUSES = ["nerve.paruluniversity.ac.in", "github.com", "linkedin.com", "google.com", "youtube.com", "instagram.com", "facebook.com", "x.com", "twitter.com", "apple.com", "reddit.com", "microsoft.com"];
const refuses = (host: string) => REFUSES.some((h) => host === h || host.endsWith(`.${h}`));

/**
 * Turns whatever was typed into an address.
 * GUARANTEE: the result is HOME, an https address, or null. Nothing else, such as
 * javascript:, data: or file:, can come out, so nothing else can reach a frame.
 */
export function toAddress(typed: string): string | null {
  const text = typed.trim();
  if (!text || text.toLowerCase() === HOME) return HOME;
  const named = demoIds.find((id) => id === text.toLowerCase() || demos[id].name.toLowerCase() === text.toLowerCase());
  if (named) return `https://${demos[named].host}/`;
  if (/\s/.test(text)) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):(?!\d+(\/|$))/i.exec(text)?.[1].toLowerCase();
  if (scheme && scheme !== "http" && scheme !== "https") return null;
  try {
    const url = new URL(scheme ? text.replace(/^http:/i, "https:") : `https://${text}`);
    return url.protocol === "https:" && url.hostname.includes(".") && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

/** "node.js" and "style.css" are things to look up, not websites. */
const FILE_LIKE = /^[^/:]+\.(js|mjs|jsx|ts|tsx|css|json|html|txt|exe|cpp|java|pdf|psd)$/i;
/** What the address bar does with any text: opens it if it is an address, and searches for it if not. */
export const destination = (typed: string) => (FILE_LIKE.test(typed.trim()) ? null : toAddress(typed)) ?? searchUrl({ q: typed });

/** Decides what to show for an address. `own` is this site's host, which must not be opened inside itself. */
export function pageFor(address: string, own = ""): Page {
  const clean = toAddress(address);
  if (clean === HOME) return { kind: "home" };
  if (!clean) return { kind: "error", text: address };
  const url = new URL(clean);
  const demo = demoIds.find((id) => demos[id].host === url.hostname);
  if (url.hostname === ENGINE.host) {
    const query = readSearch(url);
    return query.q ? { kind: "search", ...query } : { kind: "home" };
  }
  if (demo) return { kind: "demo", demo, path: url.pathname + url.search };
  if (url.host === own || url.hostname.endsWith(".demo")) return { kind: "error", text: address };
  return { kind: refuses(url.hostname) ? "outside" : "site", url: url.href, host: url.hostname };
}

/** What the address bar and tab show: no scheme, no trailing slash. */
export const pretty = (address: string) => (address === HOME ? "" : address.replace(/^https:\/\//, "").replace(/\/$/, ""));

export interface Trail {
  stops: string[];
  at: number;
}
const LONGEST = 50;

/**
 * GUARANTEE: `at` always points at a real stop, and the trail never grows past LONGEST.
 * WHY: going somewhere new drops everything ahead and points at the new last stop;
 *      `step` clamps to the ends; trimming removes from the front and re-points at the end.
 */
export function goTo(t: Trail, address: string): Trail {
  if (t.stops[t.at] === address) return t;
  const stops = [...t.stops.slice(0, t.at + 1), address].slice(-LONGEST);
  return { stops, at: stops.length - 1 };
}
export const swap = (t: Trail, address: string): Trail => ({ ...t, stops: t.stops.map((s, i) => (i === t.at ? address : s)) });
export const step = (t: Trail, by: 1 | -1): Trail => ({ ...t, at: Math.max(0, Math.min(t.stops.length - 1, t.at + by)) });
