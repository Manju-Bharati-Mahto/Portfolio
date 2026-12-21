/** Dates in the demos are plain "2026-01-31" strings, counted in whole days. */
const DAY = 86_400_000;
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
/** Counts in UTC, so a clock change never adds or loses a day. */
export const addDays = (day: string, n: number) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);
export const niceDay = (day: string) => new Date(utc(day)).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
