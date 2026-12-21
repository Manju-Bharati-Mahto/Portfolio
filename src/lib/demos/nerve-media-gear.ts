/** Equipment beyond custody: the review of new records, physical inspections and spreadsheet imports. */
import { addDays, daysBetween } from "./dates.ts";
import type { Condition } from "./nerve-media-config.ts";
import type { Gear, MediaCore } from "./nerve-media-types.ts";

export type Verify = "draft" | "pending" | "rejected" | "active";
export const verifyName: Record<Verify, string> = { draft: "Draft", pending: "Pending verification", rejected: "Rejected", active: "Verified" };
export interface Inspection { id: number; item: number; on: string; by: number; ok: boolean; condition: Condition; note: string }
export interface ImportRow { row: number; name: string; store: string; category: number; pooled: boolean; qty: number; match: number | null; state: "pending" | "shelf" | "category" | "imported" | "matched" | "rejected" }
export interface ImportBatch { id: number; file: string; on: string; by: number; status: "review" | "completed" | "cancelled"; rows: ImportRow[] }
/** `review` holds only the records that are not part of the inventory yet, or came back with a note */
export interface GearData { review: { item: number; state: Exclude<Verify, "active">; by: number; on: string; note?: string }[]; inspections: Inspection[]; imports: ImportBatch[]; policies: Policy[] }
export const importState: Record<ImportRow["state"], [string, string]> = { pending: ["Pending", "st-warn"], shelf: ["Check the shelf", "st-danger"], category: ["Category?", "st-warn"], imported: ["Imported", "st-success"], matched: ["Matched", "st-success"], rejected: ["Rejected", "st-neutral"] };

export const stores = ["Media Main Store", "Studio Store"] as const;
export const storeOf = (g: Gear) => stores[g.place.startsWith("Studio") ? 1 : 0];
export const codeOf = (g: Gear) => `RU-MED-${String(g.id).padStart(4, "0")}`;
/** How often a category of equipment must be physically checked. */
export interface Policy { id: number; category: number; days: number; from: string; to: string | null; note: string; active: boolean; updated: string; by: string }
/** Two active policies cannot cover the same category on the same day. */
export const policyClash = (list: Policy[], p: Pick<Policy, "category" | "from" | "to">, skip = 0) => list.find((x) => x.active && x.id !== skip && x.category === p.category && x.from <= (p.to ?? "9") && (x.to ?? "9") >= p.from);
export const inForce = (p: Policy, today: string) => p.active && p.from <= today && (!p.to || p.to >= today);
/** Days between checks of the shelf. Categories that are not listed have no interval. */
const intervals: Record<number, number> = { 1: 30, 2: 45, 3: 30, 4: 60, 5: 60, 6: 45, 7: 60 };
export const intervalOf = (x: GearData, g: Gear, today: string): number | undefined => x.policies.find((p) => p.category === g.category && inForce(p, today))?.days;
export const lastSeen = (x: GearData, item: number) => x.inspections.filter((i) => i.item === item).sort((a, b) => a.on.localeCompare(b.on)).at(-1);
export type Seen = "not_due" | "due" | "overdue" | "no_policy";
export const seenState = (x: GearData, g: Gear, today: string): Seen => {
  const every = intervalOf(x, g, today);
  if (!every) return "no_policy";
  const next = addDays(lastSeen(x, g.id)?.on ?? g.bought, every);
  return next > today ? "not_due" : next === today ? "due" : "overdue";
};
export const verifyOf = (x: GearData, g: Gear): Verify => x.review.find((r) => r.item === g.id)?.state ?? (g.verified ? "active" : "draft");

type D = MediaCore & { gearing: GearData };
/** GUARANTEE: a record can be booked or issued only after someone approved it. */
export function verify(d: D, by: number, item: number, to: Verify, note = ""): Partial<D> {
  const was = d.gearing.review.find((r) => r.item === item), rest = d.gearing.review.filter((r) => r.item !== item);
  return { gearing: { ...d.gearing, review: to === "active" ? rest : [...rest, { item, state: to, by: was?.by ?? by, on: d.today, note: note || undefined }] }, gear: d.gear.map((g) => (g.id === item ? { ...g, verified: to === "active" } : g)) };
}
export function inspect(d: D, by: number, item: number, ok: boolean, condition: Condition, note: string): Partial<D> {
  return {
    gearing: { ...d.gearing, inspections: [...d.gearing.inspections, { id: d.next, item, on: d.today, by, ok, condition, note }] }, next: d.next + 2,
    gear: d.gear.map((g) => (g.id === item ? { ...g, condition, status: !ok && g.status === "available" ? "maintenance" : g.status } : g)),
    repairs: ok ? d.repairs : [...d.repairs, { id: d.next + 1, item, kind: "maintenance", text: note || "Failed its inspection.", vendor: "", cost: 0, by, opened: d.today }],
  };
}
/** The item is free again unless it has another open record. */
export function resolveRepair(d: MediaCore, id: number, cost: number, next?: string): Partial<MediaCore> {
  const r = d.repairs.find((x) => x.id === id);
  if (!r) return {};
  const more = d.repairs.some((x) => x.item === r.item && x.id !== id && !x.resolved);
  return { repairs: d.repairs.map((x) => (x.id === id ? { ...x, resolved: d.today, cost, next: next || x.next } : x)), gear: more ? d.gear : d.gear.map((g) => (g.id === r.item && g.status === "maintenance" ? { ...g, status: "available" } : g)) };
}
export const loanDays = (d: MediaCore, from = "") => {
  const days: number[] = [];
  for (const back of d.moves.filter((m) => m.action === "check_in" && m.at >= from)) { const out = d.moves.filter((m) => m.item === back.item && m.action === "check_out" && m.id < back.id).at(-1); if (out) days.push(daysBetween(out.at, back.at)); }
  return days;
};

export function seedGear(today: string): GearData {
  const at = (n: number) => addDays(today, n);
  return {
    policies: [...Object.entries(intervals).map(([c, days], i): Policy => ({ id: i + 1, category: Number(c), days, from: at(-200), to: null, note: ["Sensors and mounts wear fastest", "", "Every aircraft, every month"][i] ?? "", active: true, updated: at(-200 + i * 20), by: i % 2 ? "Rohan Kulkarni" : "Meera Kapoor" })), { id: 8, category: 8, days: 180, from: at(-400), to: at(-35), note: "Trial year", active: false, updated: at(-35), by: "Meera Kapoor" }],
    review: [{ item: 23, state: "pending", by: 8, on: at(-2) }, { item: 24, state: "draft", by: 8, on: at(-1) }],
    inspections: ([[1, -12, true, "excellent", ""], [2, -12, true, "good", ""], [3, -34, true, "good", "Small scratch on the base plate."], [4, -20, true, "excellent", ""], [5, -45, true, "good", ""], [6, -58, true, "fair", "Focus ring slightly loose."], [8, -66, true, "good", "Checked after the propeller repair."], [9, -9, true, "excellent", ""], [10, -30, true, "good", ""], [12, -22, true, "good", ""], [13, -8, false, "poor", "Fan rattles."], [14, -15, true, "excellent", ""], [17, -70, true, "good", ""]] as [number, number, boolean, Condition, string][]).map(([item, day, ok, condition, note], i) => ({ id: i + 1, item, on: at(day), by: 8, ok, condition, note })),
    imports: [
      { id: 1, file: "studio-b-cupboard.xlsx", on: at(-3), by: 8, status: "review", rows: [
        { row: 2, name: "Sony FX30 body", store: stores[1], category: 1, pooled: false, qty: 1, match: null, state: "pending" }, { row: 3, name: "Sony 24-70 GM II", store: stores[0], category: 2, pooled: false, qty: 1, match: 4, state: "shelf" },
        { row: 4, name: "V-mount batteries", store: stores[1], category: 10, pooled: true, qty: 6, match: null, state: "pending" }, { row: 5, name: "Grey cloth 6x9", store: stores[1], category: 11, pooled: false, qty: 2, match: null, state: "category" },
        { row: 6, name: "Aputure 300d II", store: stores[0], category: 5, pooled: false, qty: 1, match: 12, state: "matched" }, { row: 7, name: "Old tape stock", store: stores[1], category: 11, pooled: true, qty: 40, match: null, state: "rejected" }] },
      { id: 2, file: "camera-cupboard-first-list.csv", on: at(-210), by: 1, status: "completed", rows: [{ row: 2, name: "Sony A7 IV", store: stores[0], category: 1, pooled: false, qty: 1, match: 2, state: "matched" }, { row: 3, name: "Zoom F6", store: stores[0], category: 7, pooled: false, qty: 1, match: 16, state: "imported" }] },
    ],
  };
}
