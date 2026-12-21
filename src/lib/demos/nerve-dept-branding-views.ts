/** Figures the branding pages draw, worked out from the records. */
import { addDays, iso } from "./dates.ts";
import { analyticsFor, dayReport, reportHours, reportsFor, rowHours, rowSeconds } from "./nerve-dept-branding.ts";
import type { BrandingData, DailyReport, DailyReportRow } from "./nerve-dept-branding-types.ts";

export const tenth = (n: number) => Math.round(n * 10) / 10;
const dayName = (day: string, weekday: "short" | "long" = "short") => new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { weekday });
export const isSundayOn = (day: string) => new Date(`${day}T00:00:00`).getDay() === 0;
export const monthStart = (day: string) => `${day.slice(0, 7)}-01`;
export const monthEnd = (day: string) => iso(new Date(+day.slice(0, 4), +day.slice(5, 7), 0));
export const weekStart = (day: string) => addDays(day, -new Date(`${day}T00:00:00`).getDay());

/** Monday to Saturday, from the first of the month until today */
export function workingDaysSoFar(today: string) {
  let n = 0;
  for (let day = monthStart(today); day <= today; day = addDays(day, 1)) if (!isSundayOn(day)) n++;
  return n;
}
export type Period = "week" | "month" | "year" | "custom";
export interface Bar { date: string; label: string; hours: number; filed: boolean; now: boolean; holiday: boolean }
/** One bar for each day of the period, or each month of the year. */
export function activity(d: BrandingData, userId: string, period: Period, today: string, custom?: { from: string; to: string }): Bar[] {
  if (period === "year") {
    const year = today.slice(0, 4), mine = reportsFor(d, { userIds: [userId], dateFrom: `${year}-01-01`, dateTo: `${year}-12-31` });
    return Array.from({ length: 12 }, (_, i) => {
      const month = `${year}-${String(i + 1).padStart(2, "0")}`, reports = mine.filter((r) => r.report_date.startsWith(month));
      return { date: `${month}-01`, label: new Date(+year, i, 1).toLocaleDateString("en-GB", { month: "short" }), hours: tenth(reports.reduce((n, r) => n + reportHours(r), 0)), filed: reports.some((r) => r.is_locked), now: today.startsWith(month), holiday: false };
    });
  }
  const from = period === "week" ? weekStart(today) : period === "month" ? monthStart(today) : (custom?.from ?? ""), to = period === "week" ? addDays(weekStart(today), 6) : period === "month" ? today : (custom?.to ?? "");
  if (!from || !to || from > to) return [];
  const out: Bar[] = [];
  for (let day = from; day <= to && out.length < 120; day = addDays(day, 1)) {
    const r = dayReport(d, userId, day), hours = r ? tenth(reportHours(r)) : 0;
    out.push({ date: day, label: period === "week" ? dayName(day) : String(+day.slice(8)), hours, filed: r?.is_locked ?? false, now: day === today, holiday: period === "week" && isSundayOn(day) && !hours });
  }
  return out;
}
export const hoursNow = (r: DailyReport | undefined, now: number) => (r?.rows ?? []).reduce((n, x) => n + (x.stopwatch_status === "running" ? rowSeconds(x, now) / 3600 : rowHours(x)), 0);

/** The type of work that took most of the report's time */
export function mainWork(r: DailyReport) {
  const by = new Map<string, number>();
  for (const x of r.rows) by.set(x.type_of_work || "Other", (by.get(x.type_of_work || "Other") ?? 0) + rowHours(x));
  return [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No entries";
}
export interface Peer { id: string; name: string; avatar: string | null; work: string; hours: number; status: "in-progress" | "completed" | "pending" }
const RANK = { "in-progress": 0, completed: 1, pending: 2 };
/** What everyone else on the team is doing today, for one person's dashboard. */
export function teamToday(d: BrandingData, me: string, today: string, now: number): Peer[] {
  const shared = analyticsFor(d, me, monthStart(today), today).collaboratorMap;
  return d.users.filter((u) => u.id !== me).map((u): Peer => {
    const r = dayReport(d, u.id, today), rows = r?.rows ?? [], with_me = shared[u.full_name];
    const pick = rows.find((x) => x.stopwatch_status === "running") ?? rows.find((x) => x.stopwatch_status === "paused") ?? rows.findLast((x) => x.specific_work || x.type_of_work);
    const work = pick ? [pick.type_of_work, pick.specific_work].filter(Boolean).join(": ") : r?.is_locked ? "Day filed" : with_me ? `${tenth(with_me.hours)} hr shared with you this month` : "No report today";
    return { id: u.id, name: u.full_name, avatar: u.avatar_url, work, hours: hoursNow(r, now), status: r?.is_locked ? "completed" : rows.length ? "in-progress" : "pending" };
  }).sort((a, b) => RANK[a.status] - RANK[b.status] || a.name.localeCompare(b.name));
}
/** Time spent on the same task on the days before this row was carried over */
export function earlierSeconds(d: BrandingData, userId: string, row: DailyReportRow): number {
  const rows = new Map(d.reports.filter((r) => r.user_id === userId).flatMap((r) => r.rows.map((x) => [x.id, x] as const)));
  let total = 0;
  for (let at = row.carried_over_from_row_id; at; ) { const x = rows.get(at); total += x?.elapsed_seconds ?? 0; at = x?.carried_over_from_row_id ?? null; }
  return total;
}
/** Splits a hundred squares between the values. Every value above zero gets at least one, and they always add up to 100. */
export function squares(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100), counts = exact.map((e, i) => (values[i] > 0 ? Math.max(1, Math.floor(e)) : 0));
  const byRest = exact.map((_, i) => i).filter((i) => values[i] > 0).sort((a, b) => (exact[b] % 1) - (exact[a] % 1));
  let sum = counts.reduce((a, b) => a + b, 0);
  for (let k = 0; sum < 100; k++, sum++) counts[byRest[k % byRest.length]]++;
  for (; sum > 100; sum--) counts[counts.indexOf(Math.max(...counts))]--;
  return counts;
}
