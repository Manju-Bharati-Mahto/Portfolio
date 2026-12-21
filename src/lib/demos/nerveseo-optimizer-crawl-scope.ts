import { tryRootDomain } from "./nerveseo-format.ts";

export const MAX_DEPTH = 3;
export const PAGE_LIMITS = [10, 25, 50] as const;
export const DEFAULT_PAGES = 25;

const TRACKING = /^(utm_[a-z]+|gclid|fbclid|msclkid|mc_cid|mc_eid|_ga|_gl|ref_src|igshid)$/i;
const NOT_HTML = /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|bmp|tiff?|zip|rar|7z|gz|tar|mp4|m4v|mov|avi|webm|mp3|wav|ogg|docx?|xlsx?|pptx?|csv|txt|xml|json|rss|atom|css|js|mjs|woff2?|ttf|otf|eot|exe|dmg|apk|ics)$/i;

export function normalizeStartUrl(input: string): string | null {
  const s = input.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    if (url.port && !["80", "443"].includes(url.port)) return null;
    if (!/\.[a-z0-9-]{2,}$/i.test(url.hostname)) return null;
    return normalizeUrl(url.toString());
  } catch {
    return null;
  }
}

export function normalizeUrl(raw: string, base?: string): string | null {
  try {
    const url = base ? new URL(raw, base) : new URL(raw);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    url.hash = "";
    url.hostname = url.hostname.toLowerCase();
    if ((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80")) url.port = "";
    for (const key of [...url.searchParams.keys()]) if (TRACKING.test(key)) url.searchParams.delete(key);
    url.search = url.searchParams.toString() ? `?${url.searchParams.toString()}` : "";
    return url.toString();
  } catch {
    return null;
  }
}

export function registrableDomain(url: string): string | null {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return tryRootDomain(host) ?? host;
  } catch {
    return null;
  }
}

export function inScope(url: string, domain: string) {
  return registrableDomain(url) === domain;
}

export function looksLikePage(url: string) {
  try {
    return !NOT_HTML.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

export type QueueItem = { url: string; depth: number; from: number | null };

export class CrawlQueue {
  private seen = new Set<string>();
  private pending: QueueItem[] = [];
  readonly domain: string;
  readonly maxDepth: number;
  constructor(domain: string, maxDepth = MAX_DEPTH) {
    this.domain = domain;
    this.maxDepth = maxDepth;
  }

  offer(raw: string, depth: number, from: number | null): QueueItem | null {
    const url = normalizeUrl(raw);
    if (!url || depth > this.maxDepth || !inScope(url, this.domain) || !looksLikePage(url) || this.seen.has(url)) return null;
    this.seen.add(url);
    const item = { url, depth, from };
    let i = this.pending.length;
    while (i > 0 && this.pending[i - 1].depth > depth) i--;
    this.pending.splice(i, 0, item);
    return item;
  }
  mark(raw: string) {
    const url = normalizeUrl(raw);
    if (!url || this.seen.has(url)) return false;
    this.seen.add(url);
    return true;
  }
  has(raw: string) {
    const url = normalizeUrl(raw);
    return !!url && this.seen.has(url);
  }
  take(): QueueItem | null {
    return this.pending.shift() ?? null;
  }
  get size() {
    return this.pending.length;
  }
}

export const timeCapFor = (maxPages: number) => Math.min(420_000, 60_000 + maxPages * 9_000);

export function clampPages(n: unknown) {
  const v = Number(n);
  return (PAGE_LIMITS as readonly number[]).includes(v) ? v : DEFAULT_PAGES;
}
