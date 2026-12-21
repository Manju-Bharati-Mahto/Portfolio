import { tryRootDomain } from "./nerveseo-format.ts";
import { rng, round } from "./nerveseo-engine.ts";

export const MAX_COMPARE = 5;

export function spStr(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export function spList(v: string | string[] | undefined): string[] {
  const list = Array.isArray(v) ? v : v ? [v] : [];
  return list
    .flatMap((x) => x.split(/[,\s]+/))
    .map((x) => x.trim())
    .filter(Boolean);
}

export function parseDomains(values: string[], max = MAX_COMPARE) {
  const domains: string[] = [];
  const invalid: string[] = [];
  for (const v of values) {
    const d = tryRootDomain(v);
    if (!d) invalid.push(v);
    else if (!domains.includes(d)) domains.push(d);
  }
  return { domains: domains.slice(0, max), invalid, truncated: domains.length > max };
}

export function recentMonths(count = 12, now = new Date()) {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
  return out;
}

export const changePct = (older: number | null | undefined, newer: number | null | undefined) =>
  older ? round((((newer ?? 0) - older) / older) * 100, 1) : 0;

export function demoDelta(key: string, spread = 6) {
  return round(rng(`delta:${key}`).normal(0, spread / 2), 1);
}
