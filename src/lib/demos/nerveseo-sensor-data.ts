import { clamp, memo, round, unit } from "./nerveseo-engine-random.ts";
import { getCampaign, listKeywords } from "./nerveseo-position-tracking-data.ts";
import { rankRows } from "./nerveseo-position-tracking-collect.ts";
import type { SeoData } from "./nerveseo-data.ts";
import { lastDays } from "./nerveseo-sensor-days.ts";
import type { SerpFeature } from "./nerveseo-types.ts";

/** The searches that stand for the whole market. */
export const SENSOR_PANEL = ["weather", "news", "best laptop", "cheap flights", "car insurance", "mortgage rates", "credit card", "running shoes", "pizza near me", "hotels", "how to lose weight", "headache remedies", "online degree", "jobs", "new phone", "streaming services", "recipes", "home loan", "vpn", "football"];
export type SensorDevice = "desktop" | "mobile";
export interface DayScore { date: string; score: number; keywords: number }
export interface DomainMove { domain: string; visibility: number; change: number }

const SITES = ["weatherpost.example", "dailyledger.example", "flightfinder.example", "shopcircle.example", "openpedia.example", "jobharbour.example", "homecook.example", "ratewise.example", "stayroom.example", "clipstream.example", "healthnote.example", "gadgetbench.example", "learnwell.example", "coverplan.example"];
/** Share of the searches that show each extra, in percent, and how fast that share moves. */
const FEATURES: [SerpFeature, number, number][] = [["people_also_ask", 71, 0.1], ["ai_overview", 34, 0.45], ["video", 41, 0.05], ["image_pack", 38, -0.08], ["featured_snippet", 22, -0.2], ["local_pack", 15, 0.02], ["top_stories", 12, 0.05], ["shopping", 19, 0.1]];

/** How restless the results of one market were, day by day. The same day always has the same score. */
export const marketOverview = memo((db: string, device: SensorDevice) => {
  const days = lastDays(31);
  const key = `sensor:${db}:${device}`;
  const series: DayScore[] = days.map((date, i) => {
    const wave = 3.1 + 1.3 * Math.sin((i + unit(key) * 20) / 4.2);
    const jump = unit(`${key}:${date}:jump`) > 0.9 ? 3 : 0;
    return { date, keywords: SENSOR_PANEL.length, score: round(clamp(wave + jump + (unit(`${key}:${date}`) - 0.5) * 1.8, 0.3, 9.6), 1) };
  });
  const last = days[days.length - 1];
  const moves: DomainMove[] = SITES.map((domain) => ({ domain, visibility: round(1.2 + unit(`${key}:${domain}`) * 7, 2), change: round((unit(`${key}:${domain}:${last}`) - 0.5) * 1.9, 2) }));
  const size = (list: DomainMove[]) => list.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 5);
  const rows = days.map((date, i) => ({
    date,
    ...Object.fromEntries(FEATURES.map(([f, share, pace]) => [f, clamp(Math.round((share + pace * i + (unit(`${key}:${f}:${date}`) - 0.5) * 7) / 5) * 5, 0, 100)])),
  })) as Record<string, string | number>[];
  const today = series[series.length - 1];
  return {
    series,
    today,
    change: round(today.score - series[series.length - 2].score, 1),
    avg30: round(series.reduce((s, d) => s + d.score, 0) / series.length, 1),
    features: { features: FEATURES.map(([f]) => f), rows },
    movers: { winners: size(moves.filter((m) => m.change > 0)), losers: size(moves.filter((m) => m.change < 0)) },
  };
}, 80);

export interface PersonalScore {
  keywords: number;
  projects: { id: string; name: string }[];
  series: { date: string; score: number }[];
  today: number;
  change: number;
  avg30: number;
  movers: { keyword: string; domain: string; from: number | null; to: number | null }[];
}
const OUT = 12;
const moved = (a: number | null, b: number | null) => (a == null && b == null ? null : a == null || b == null ? OUT : Math.min(20, Math.abs(a - b)));
const seen = new WeakMap<object, Map<number, PersonalScore | null>>();

/** The same idea for the keywords in Position Tracking: how far they moved from one day to the next. */
export function personalVolatility(d: SeoData, days = 90): PersonalScore | null {
  const kept = seen.get(d.positionTracking) ?? new Map<number, PersonalScore | null>();
  seen.set(d.positionTracking, kept);
  if (!kept.has(days)) kept.set(days, measure(d, days));
  return kept.get(days) ?? null;
}
function measure(d: SeoData, days: number): PersonalScore | null {
  const sums = new Map<string, { sum: number; n: number }>();
  const latest: PersonalScore["movers"] = [];
  const projects: PersonalScore["projects"] = [];
  let keywords = 0;
  for (const p of d.projects) {
    const campaign = getCampaign(d.positionTracking, p.id);
    const tracked = listKeywords(d.positionTracking, p.id).filter((k) => !k.pending);
    if (!campaign?.firstDay || !campaign.lastDay || !tracked.length) continue;
    const [first, last] = [campaign.firstDay, campaign.lastDay];
    const dates = lastDays(days + 1, last).filter((x) => x >= first);
    if (dates.length < 3) continue;
    const rows = rankRows(campaign, p.domain, tracked, dates, campaign.device === "mobile" ? "mobile" : "desktop");
    projects.push({ id: p.id, name: p.name });
    keywords += tracked.length;
    tracked.forEach((k, i) => {
      const at = rows.slice(i * dates.length, (i + 1) * dates.length).map((r) => r.positions[p.domain] ?? null);
      for (let j = 1; j < at.length; j++) {
        const step = moved(at[j - 1], at[j]);
        if (step == null) continue;
        const s = sums.get(dates[j]) ?? { sum: 0, n: 0 };
        sums.set(dates[j], { sum: s.sum + step, n: s.n + 1 });
      }
      latest.push({ keyword: k.keyword, domain: p.domain, from: at[at.length - 2], to: at[at.length - 1] });
    });
  }
  const series = [...sums].sort(([a], [b]) => a.localeCompare(b)).map(([date, s]) => ({ date, score: round(clamp((s.sum / s.n) * 2.4, 0, 10), 1) }));
  if (series.length < 2) return null;
  const today = series[series.length - 1].score;
  const size = (m: PersonalScore["movers"][number]) => moved(m.from, m.to) ?? 0;
  return {
    keywords,
    projects,
    series,
    today,
    change: round(today - series[series.length - 2].score, 1),
    avg30: round(series.reduce((s, x) => s + x.score, 0) / series.length, 1),
    movers: latest.filter((m) => size(m) > 0).sort((a, b) => size(b) - size(a)).slice(0, 5),
  };
}
