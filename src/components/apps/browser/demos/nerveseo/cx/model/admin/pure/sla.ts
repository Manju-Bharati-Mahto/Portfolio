import { type DayHours, type Holiday } from "../../insights/metrics";

export type SlaRule = {
  id: string; name: string; priority: string | null; channels: string[]; segment: string | null; team: string | null;
  first_response_minutes: number | null; every_response_minutes: number | null; resolution_minutes: number | null;
  business_hours: boolean; start_from: "created" | "queued"; valid_from: string | null; valid_to: string | null;
  windows: { start: string; end: string }[]; active: boolean; position: number;
};

export type Hours = { hours: DayHours[]; holidays: Holiday[]; timezone: string } | null;

export type EscalationLevel = { afterMinutes: number; notifyUserIds: string[]; emails: string[]; reassignTo: string | null; priority: string | null };

export function hms(ms: number | null | undefined) {
  if (ms == null || Number.isNaN(ms)) return "";
  const s = Math.max(0, Math.round(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}
