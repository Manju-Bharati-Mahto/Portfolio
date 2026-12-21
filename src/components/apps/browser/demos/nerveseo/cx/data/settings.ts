import { actionLabel } from "../model/admin/activity-model";
import type { SettingsSlice } from "../slices/settings";
import type { CxData } from "../store";
import { AppError, edit, logged, me, newId, nowIso } from "./common";

/** Changes only the settings part of the data. */
export const withSettings = (d: CxData, patch: Partial<SettingsSlice>): CxData => ({ ...d, settings: { ...d.settings, ...patch } });

const AREA: [RegExp, string][] = [[/^(channel|profile|google|social)\b/, "Profiles"], [/^(member|role|user|group|team|ip)\b/, "Users"], [/^(agent|queue\.(pause|resume))/, "Status"], [/^topic/, "Listening"], [/^auth/, "Account"]];

/** Makes one change and writes it in the audit log and in Tool activity, as the real app does for admins. */
export function settle(action: string, target: string, change: (d: CxData) => CxData, detail = "") {
  edit((d) => {
    const next = change(d);
    const row = { id: newId(), actor_id: d.me, actor_name: me(d).name, action, target, detail, created_at: nowIso() };
    const area = AREA.find(([match]) => match.test(action))?.[1] ?? "Settings";
    return logged(withSettings(next, { audit: [row, ...next.settings.audit] }), area, actionLabel(action), detail ? `${target}: ${detail}` : target);
  });
}
/** A change too small for the log, such as reordering a list. */
export const tweak = (change: (s: SettingsSlice) => Partial<SettingsSlice>) => edit((d) => withSettings(d, change(d.settings)));

export const need = (value: string | null | undefined, problem: string, max = 200) => {
  const text = (value ?? "").trim();
  if (!text) throw new AppError(problem);
  if (text.length > max) throw new AppError(`Use at most ${max} characters.`);
  return text;
};
export const found = <T,>(value: T | undefined | null, problem: string): T => {
  if (value == null) throw new AppError(problem);
  return value;
};
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Replaces the row with the same id, or adds it at the end. */
export const put = <T extends { id: string }>(rows: T[], row: T) => (rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row]);
/** Moves a row one place up or down and numbers the list again. */
export function shift<T extends { id: string; position: number }>(rows: T[], id: string, dir: -1 | 1): T[] {
  const list = [...rows].sort((a, b) => a.position - b.position);
  const from = list.findIndex((r) => r.id === id), to = from + dir;
  if (from < 0 || to < 0 || to >= list.length) return rows;
  [list[from], list[to]] = [list[to], list[from]];
  return list.map((r, i) => ({ ...r, position: i + 1 }));
}
export const nextPosition = (rows: { position: number }[]) => Math.max(0, ...rows.map((r) => r.position)) + 1;
