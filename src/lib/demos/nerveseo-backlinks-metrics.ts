import { domainEntity, domainLinkStats, hash, rng, round, TOPICS, unit } from "./nerveseo-engine.ts";
import type { VelocityPoint } from "./nerveseo-backlinks-types.ts";
import { LINK_PLATFORMS } from "./nerveseo-engine-vocab.ts";

export const backlinkHeadline = (domain: string) => ({ domain, ...domainLinkStats(domain) });

export function topicIdOf(domain: string) {
  const e = domainEntity(domain);
  return e.topicId === "*" ? TOPICS[hash(domain) % TOPICS.length].id : e.topicId;
}

export function sumVelocity(points: VelocityPoint[]) {
  return points.reduce(
    (a, p) => ({ newRd: a.newRd + p.newReferringDomains, lostRd: a.lostRd + p.lostReferringDomains, newBl: a.newBl + p.newBacklinks, lostBl: a.lostBl + p.lostBacklinks }),
    { newRd: 0, lostRd: 0, newBl: 0, lostBl: 0 },
  );
}

export function linkMix(domain: string) {
  const r = rng(`bl-mix:${domain}`);
  const image = r.range(0.035, 0.07);
  const form = r.range(0.008, 0.026);
  const frame = r.range(0.008, 0.024);
  const h = backlinkHeadline(domain);
  const ugc = r.range(0.002, 0.018) + (1 - h.followRatio) * 0.02;
  const sponsored = r.range(0.012, 0.04);
  return { text: 1 - image - form - frame, image, form, frame, follow: h.followRatio, nofollow: 1 - h.followRatio, ugc, sponsored };
}

export function cleanIp(ip: string) {
  const parts = ip.split(".").map((p) => Math.abs(Number.parseInt(p, 10) || 0) % 256);
  while (parts.length < 4) parts.push(0);
  return parts.slice(0, 4).join(".");
}
/** Address ranges that are reserved for examples and tests, so none of them is a real host. */
const SHARED_HOSTS: [string, string][] = [
  ["198.18.48", "US"],
  ["198.18.182", "US"],
  ["198.18.78", "US"],
  ["198.18.108", "US"],
  ["198.19.65", "US"],
  ["198.19.238", "US"],
  ["198.19.159", "US"],
  ["198.19.38", "CA"],
];
const SPAM_NETS: [string, string][] = [
  ["192.0.2", "NL"],
  ["198.51.100", "DE"],
  ["203.0.113", "NL"],
];
export function hosting(rd: { domain: string; ip: string; kind?: string; country: string }): { ip: string; country: string } {
  if (rd.kind === "spam") {
    const [net, country] = SPAM_NETS[hash(`spamnet:${rd.domain}`) % SPAM_NETS.length];
    return { ip: `${net}.${10 + (hash(`spamip:${rd.domain}`) % 5)}`, country };
  }
  if (rd.kind !== "platform" && unit(`host:${rd.domain}`) < 0.22) {
    const [net, country] = SHARED_HOSTS[hash(`hostnet:${rd.domain}`) % SHARED_HOSTS.length];
    return { ip: `${net}.${1 + (hash(`hostip:${rd.domain}`) % 14)}`, country };
  }
  return { ip: cleanIp(rd.ip), country: rd.country };
}

export const isSharedHost = (ip: string) => SHARED_HOSTS.some(([h]) => ip.startsWith(`${h}.`));

export function linkingDomainAs(domain: string) {
  if ((LINK_PLATFORMS as readonly string[]).includes(domain)) return 70 + (hash(domain) % 29);
  return backlinkHeadline(domain).authorityScore;
}

export const subnetOf = (ip: string) => `${cleanIp(ip).split(".").slice(0, 3).join(".")}.0/24`;

/** The ending of a domain. The invented ones end in ".example" or ".demo", with sometimes a part in front such as ".xyz". */
export const tldOf = (domain: string) => /\.(?:xyz|top|info|click|icu|co|ac|org|net|edu)\.[a-z]+$/.exec(domain)?.[0] ?? `.${domain.split(".").pop()}`;

export const AS_BUCKETS: { label: string; min: number; max: number }[] = Array.from({ length: 10 }, (_, i) => ({
  label: i === 0 ? "0–10" : `${i * 10 + 1}–${i === 9 ? 100 : (i + 1) * 10}`,
  min: i === 0 ? 0 : i * 10 + 1,
  max: i === 9 ? 100 : (i + 1) * 10,
}));
export const asBucketIndex = (as: number) => AS_BUCKETS.findIndex((b) => as >= b.min && as <= b.max);

export function pctChange(current: number | null | undefined, previous: number | null | undefined) {
  if (current == null || previous == null || !previous) return null;
  return round(((current - previous) / previous) * 100, 1);
}

export function countBy<T>(items: T[], key: (item: T) => string) {
  const map = new Map<string, number>();
  for (const it of items) map.set(key(it), (map.get(key(it)) ?? 0) + 1);
  return map;
}

export const splitList = (text: string) =>
  text
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
