import { tryRootDomain } from "./nerveseo-format.ts";

export function normalizeUrl(input: string, base?: string): string | null {
  try {
    const u = new URL(input, base);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    if (u.port && !["80", "443"].includes(u.port)) return null;
    u.hash = "";
    let s = u.toString();
    if (s.endsWith("?")) s = s.slice(0, -1);
    return s;
  } catch {
    return null;
  }
}

export const registrable = (host: string) => tryRootDomain(host) ?? host.toLowerCase();
export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
};
export const stripWww = (host: string) => host.replace(/^www\./, "");

export function maskMatches(mask: string, url: string) {
  let target: string;
  try {
    const u = new URL(url);
    target = u.pathname + u.search;
  } catch {
    return false;
  }
  const m = mask.trim();
  if (!m) return false;
  const anchored = m.endsWith("$");
  const body = anchored ? m.slice(0, -1) : m;
  const pattern = body
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  const re = new RegExp(`^${body.startsWith("/") || body.startsWith("*") ? "" : ".*"}${pattern}${anchored ? "$" : ""}`, "i");
  return re.test(target);
}
export function passesMasks(url: string, allow: string[], disallow: string[]) {
  if (disallow.some((m) => maskMatches(m, url))) return false;
  if (allow.length && !allow.some((m) => maskMatches(m, url))) return false;
  return true;
}

export function queryParamCount(url: string) {
  try {
    return [...new URL(url).searchParams.keys()].length;
  } catch {
    return 0;
  }
}
