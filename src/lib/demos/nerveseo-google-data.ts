import { domainFacts, domainKeywords, domainPages, isBrandKeyword } from "./nerveseo-engine-domains.ts";
import { ctrFor } from "./nerveseo-engine-keywords.ts";
import { clamp, memo, rng, round } from "./nerveseo-engine-random.ts";

/** Invented Search Console and Analytics numbers for a project, shaped like the real ones. */
export interface GscSite { siteUrl: string; permissionLevel: string }
export interface Ga4Property { property: string; name: string; account: string }
export interface ProjectGoogleLink { gscSite: string | null; ga4Property: string | null; ga4PropertyName: string | null }
export interface GscTotals { clicks: number; impressions: number; ctr: number; position: number }
export interface GscInsights {
  site: string;
  totals: GscTotals;
  previous: GscTotals;
  daily: ({ date: string } & GscTotals)[];
  queries: ({ query: string } & GscTotals)[];
  pages: ({ url: string; path: string; queries: number; topQuery: string | null } & GscTotals)[];
  countries: ({ country: string } & GscTotals)[];
  devices: ({ device: string } & GscTotals)[];
}
export interface Ga4Totals { sessions: number; users: number; newUsers: number; engagementRate: number; avgDuration: number; pageViews: number; keyEvents: number }
export interface Ga4Insights {
  property: string;
  totals: Ga4Totals;
  previous: Ga4Totals;
  organic: Ga4Totals;
  organicPrevious: Ga4Totals;
  daily: { date: string; sessions: number; organic: number }[];
  channels: ({ channel: string } & Ga4Totals)[];
  landingPages: ({ path: string } & Ga4Totals)[];
}
export interface InsightPage {
  path: string;
  url: string | null;
  clicks: number | null;
  impressions: number | null;
  position: number | null;
  queries: number | null;
  topQuery: string | null;
  sessions: number | null;
  engagementRate: number | null;
  keyEvents: number | null;
}
export interface OrganicInsights {
  range: ReturnType<typeof dateRange>;
  gsc: GscInsights | null;
  gscError: string | null;
  ga4: Ga4Insights | null;
  ga4Error: string | null;
  pages: InsightPage[];
}

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** Search Console is about three days behind, so both sources stop there and can be compared. */
export function dateRange(days: number) {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 3));
  const start = new Date(end.getTime() - (days - 1) * DAY);
  const prevEnd = new Date(start.getTime() - DAY);
  return { start: iso(start), end: iso(end), prevStart: iso(new Date(prevEnd.getTime() - (days - 1) * DAY)), prevEnd: iso(prevEnd), days };
}
export function suggestGscSite(domain: string, sites: GscSite[]) {
  return [`sc-domain:${domain}`, `https://www.${domain}/`, `https://${domain}/`].find((c) => sites.some((s) => s.siteUrl === c)) ?? sites.find((s) => s.siteUrl.includes(domain))?.siteUrl ?? null;
}

const pathOf = (url: string) => {
  const u = new URL(url);
  return u.pathname + u.search;
};
export function joinPages(gsc: GscInsights | null, ga4: Ga4Insights | null): InsightPage[] {
  const map = new Map<string, InsightPage>();
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p) || "/";
  for (const p of gsc?.pages ?? []) map.set(norm(p.path), { path: p.path, url: p.url, clicks: p.clicks, impressions: p.impressions, position: p.position, queries: p.queries, topQuery: p.topQuery, sessions: null, engagementRate: null, keyEvents: null });
  for (const l of ga4?.landingPages ?? []) {
    const row = map.get(norm(l.path)) ?? { path: l.path, url: null, clicks: null, impressions: null, position: null, queries: null, topQuery: null, sessions: null, engagementRate: null, keyEvents: null };
    row.sessions = (row.sessions ?? 0) + l.sessions;
    row.engagementRate = l.engagementRate;
    row.keyEvents = (row.keyEvents ?? 0) + l.keyEvents;
    map.set(norm(l.path), row);
  }
  return [...map.values()].sort((a, b) => (b.clicks ?? 0) - (a.clicks ?? 0) || (b.sessions ?? 0) - (a.sessions ?? 0));
}

const add = <T extends GscTotals>(rows: T[]): GscTotals => {
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: impressions ? rows.reduce((s, r) => s + r.position * r.impressions, 0) / impressions : 0 };
};

/** One day of one site. Every range is a sum of these, so a longer range always contains the shorter one. */
const dayOf = memo((domain: string, db: string, date: string) => {
  const f = domainFacts(domain, db);
  const t = new Date(`${date}T00:00:00Z`);
  const r = rng(`gsc:${domain}:${date}`);
  const week = [0.78, 1.1, 1.12, 1.08, 1.04, 0.98, 0.82][t.getUTCDay()];
  const growth = 1 + 0.22 * clamp(1 - (Date.now() - t.getTime()) / (DAY * 200), -0.6, 1);
  const clicks = Math.max(3, Math.round((Math.max(900, f.organicTraffic) / 30.4) * week * growth * (1 + r.normal(0, 0.05))));
  const ctr = clamp(0.034 + r.normal(0, 0.0022), 0.015, 0.09);
  const organic = Math.round(clicks * r.range(0.9, 0.99));
  return { date, clicks, impressions: Math.round(clicks / ctr), ctr, position: round(13.6 - growth * 1.6 + r.normal(0, 0.18), 2), organic, sessions: Math.round(organic * r.range(1.86, 2.04)) };
}, 4000);

const CHANNELS: [string, number, number, number][] = [
  ["Direct", 0.34, 0.49, 96],
  ["Paid Search", 0.26, 0.55, 88],
  ["Organic Social", 0.16, 0.38, 52],
  ["Referral", 0.12, 0.61, 128],
  ["Email", 0.07, 0.66, 141],
  ["AI Assistant", 0.05, 0.71, 154],
];

export const organicInsights = memo((domain: string, db: string, gscSite: string | null, ga4Property: string | null, days: number): OrganicInsights => {
  const range = dateRange(days);
  const list = (from: string) => Array.from({ length: days }, (_, i) => dayOf(domain, db, iso(new Date(Date.parse(`${from}T00:00:00Z`) + i * DAY))));
  const [now, before] = [list(range.start), list(range.prevStart)];
  const totals = add(now);
  const ranked = domainKeywords(domain, db).filter((k) => k.position <= 60).slice(0, 220);
  const weight = ranked.map((k) => Math.max(0.5, k.metrics.volume) * Math.max(0.0006, ctrFor(k.position, k.metrics.serpFeatures)) * (isBrandKeyword(k.keyword, domain) ? 1.6 : 1));
  const all = weight.reduce((s, w) => s + w, 0) || 1;
  const queries = ranked
    .map((k, i) => {
      const r = rng(`q:${domain}:${k.keyword}`);
      const clicks = Math.round((totals.clicks * 0.82 * weight[i]) / all);
      const position = round(clamp(k.position + r.normal(0.3, 0.5), 1, 90), 1);
      const ctr = clamp(ctrFor(position) * r.range(0.8, 1.25), 0.001, 0.6);
      return { query: k.keyword, url: k.url, clicks, impressions: Math.max(clicks, Math.round(clicks / ctr) || r.int(8, 160)), ctr, position };
    })
    .map((q) => ({ ...q, ctr: q.impressions ? q.clicks / q.impressions : 0 }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
  const byUrl = new Map<string, typeof queries>();
  for (const q of queries) byUrl.set(q.url, [...(byUrl.get(q.url) ?? []), q]);
  for (const p of domainPages(domain, db).slice(0, 40)) if (!byUrl.has(p.url)) byUrl.set(p.url, []);
  const pages = [...byUrl]
    .map(([url, qs]) => {
      const r = rng(`p:${url}`);
      const t = qs.length ? add(qs) : { clicks: r.int(0, 6), impressions: r.int(60, 400), ctr: 0.01, position: r.range(12, 40) };
      return { url, path: pathOf(url), queries: qs.length, topQuery: qs[0]?.query ?? null, ...t };
    })
    .sort((a, b) => b.clicks - a.clicks);
  const split = (parts: [string, number, number][]) => parts.map(([name, share, shift]) => ({ name, clicks: Math.round(totals.clicks * share), impressions: Math.round(totals.impressions * share * (1 + shift)), ctr: totals.ctr / (1 + shift), position: round(totals.position + shift * 6, 1) }));
  const home = db.toLowerCase() === "in" ? ["India", "Nepal", "Bangladesh", "United Arab Emirates", "United States"] : ["United States", "India", "United Kingdom", "Canada", "Australia"];
  const gsc: GscInsights | null = gscSite
    ? {
        site: gscSite,
        totals,
        previous: add(before),
        daily: now.map(({ date, clicks, impressions, ctr, position }) => ({ date, clicks, impressions, ctr, position })),
        queries: queries.map(({ query, clicks, impressions, ctr, position }) => ({ query, clicks, impressions, ctr, position })),
        pages,
        countries: split([[home[0], 0.87, -0.04], [home[1], 0.05, 0.1], [home[2], 0.035, 0.2], [home[3], 0.025, 0.3], [home[4], 0.02, 0.6]]).map(({ name, ...t }) => ({ country: name, ...t })),
        devices: split([["Mobile", 0.74, -0.05], ["Desktop", 0.24, 0.16], ["Tablet", 0.02, 0.05]]).map(({ name, ...t }) => ({ device: name, ...t })),
      }
    : null;
  const ga = (sessions: number, engagement: number, avg: number, events = 0.021): Ga4Totals => ({ sessions, users: Math.round(sessions * 0.78), newUsers: Math.round(sessions * 0.61), engagementRate: engagement, avgDuration: avg, pageViews: Math.round(sessions * 2.4), keyEvents: Math.round(sessions * events) });
  const sum = (rows: typeof now, key: "organic" | "sessions") => rows.reduce((s, d) => s + d[key], 0);
  const [org, orgBefore, total, totalBefore] = [sum(now, "organic"), sum(before, "organic"), sum(now, "sessions"), sum(before, "sessions")];
  const ga4: Ga4Insights | null = ga4Property
    ? {
        property: ga4Property,
        totals: ga(total, 0.56, 104),
        previous: ga(totalBefore, 0.54, 99),
        organic: ga(org, 0.63, 118, 0.027),
        organicPrevious: ga(orgBefore, 0.61, 112, 0.025),
        daily: now.map((d) => ({ date: d.date, sessions: d.sessions, organic: d.organic })),
        channels: [{ channel: "Organic Search", ...ga(org, 0.63, 118, 0.027) }, ...CHANNELS.map(([channel, share, engagement, avg]) => ({ channel, ...ga(Math.round((total - org) * share), engagement, avg) }))],
        landingPages: pages.slice(0, 60).map((p) => {
          const r = rng(`l:${p.url}`);
          return { path: p.path, ...ga(Math.round(p.clicks * r.range(0.85, 1.05)), r.range(0.42, 0.78), r.range(48, 190), r.range(0.008, 0.05)) };
        }),
      }
    : null;
  return { range, gsc, gscError: null, ga4, ga4Error: null, pages: joinPages(gsc, ga4) };
}, 40);
