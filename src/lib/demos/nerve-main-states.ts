export type OutreachStateKind = "state" | "ut" | "national";

export interface OutreachStateEntry {
  name: string;
  kind: OutreachStateKind;
}

export const PAN_INDIA = "Pan India";

export const OUTREACH_STATES: readonly OutreachStateEntry[] = [
  { name: "Andhra Pradesh", kind: "state" },
  { name: "Arunachal Pradesh", kind: "state" },
  { name: "Assam", kind: "state" },
  { name: "Bihar", kind: "state" },
  { name: "Chhattisgarh", kind: "state" },
  { name: "Goa", kind: "state" },
  { name: "Gujarat", kind: "state" },
  { name: "Haryana", kind: "state" },
  { name: "Himachal Pradesh", kind: "state" },
  { name: "Jharkhand", kind: "state" },
  { name: "Karnataka", kind: "state" },
  { name: "Kerala", kind: "state" },
  { name: "Madhya Pradesh", kind: "state" },
  { name: "Maharashtra", kind: "state" },
  { name: "Manipur", kind: "state" },
  { name: "Meghalaya", kind: "state" },
  { name: "Mizoram", kind: "state" },
  { name: "Nagaland", kind: "state" },
  { name: "Odisha", kind: "state" },
  { name: "Punjab", kind: "state" },
  { name: "Rajasthan", kind: "state" },
  { name: "Sikkim", kind: "state" },
  { name: "Tamil Nadu", kind: "state" },
  { name: "Telangana", kind: "state" },
  { name: "Tripura", kind: "state" },
  { name: "Uttar Pradesh", kind: "state" },
  { name: "Uttarakhand", kind: "state" },
  { name: "West Bengal", kind: "state" },
  { name: "Andaman and Nicobar Islands", kind: "ut" },
  { name: "Chandigarh", kind: "ut" },
  { name: "Dadra and Nagar Haveli and Daman and Diu", kind: "ut" },
  { name: "Delhi", kind: "ut" },
  { name: "Jammu and Kashmir", kind: "ut" },
  { name: "Ladakh", kind: "ut" },
  { name: "Lakshadweep", kind: "ut" },
  { name: "Puducherry", kind: "ut" },
  { name: PAN_INDIA, kind: "national" },
];

export const OUTREACH_STATE_NAMES: readonly string[] = OUTREACH_STATES.map(s => s.name);

export function stateKey(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/\band\b/g, " ")
    .replace(/[^a-z]/g, "");
}

const STATE_ALIASES: ReadonlyArray<readonly [alias: string, canonical: string, scope: "state" | "both"]> = [
  ["J&K", "Jammu and Kashmir", "both"],
  ["JK", "Jammu and Kashmir", "both"],
  ["UP", "Uttar Pradesh", "both"],
  ["MP", "Madhya Pradesh", "both"],
  ["WB", "West Bengal", "both"],
  ["Orissa", "Odisha", "both"],
  ["Uttaranchal", "Uttarakhand", "both"],
  ["NCT of Delhi", "Delhi", "both"],
  ["Rajsthan", "Rajasthan", "both"],
  ["Pondicherry", "Puducherry", "state"],
  ["New Delhi", "Delhi", "state"],
];

const CANONICAL_BY_KEY = new Map<string, string>(OUTREACH_STATE_NAMES.map(n => [stateKey(n), n]));
const ALIAS_BY_KEY = new Map<string, string>(STATE_ALIASES.map(([alias, name]) => [stateKey(alias), name]));
const GEOGRAPHY_ALIAS_BY_KEY = new Map<string, string>(
  STATE_ALIASES.filter(([, , scope]) => scope === "both").map(([alias, name]) => [stateKey(alias), name]));

export function tidyText(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

export function canonicalState(value: string | null | undefined): string | null {
  const text = tidyText(value);
  if (!text) return "";
  const key = stateKey(text);
  if (!key) return null;
  return CANONICAL_BY_KEY.get(key) ?? ALIAS_BY_KEY.get(key) ?? null;
}

export function canonicalGeography(value: string | null | undefined): string {
  const text = tidyText(value);
  const key = stateKey(text);
  const state = CANONICAL_BY_KEY.get(key) ?? GEOGRAPHY_ALIAS_BY_KEY.get(key);
  if (state) return state;
  if (text && text === text.toLowerCase() && /[a-z]/.test(text)) {
    return text.replace(/(^|[\s\-/(])([a-z])/g, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
  }
  return text;
}

export function geographyKey(value: string | null | undefined): string {
  const canonical = canonicalGeography(value);
  return stateKey(canonical) || canonical.toLowerCase();
}

export function preferredGeographySpelling(counts: ReadonlyMap<string, number> | Record<string, number>): string {
  const entries = (counts instanceof Map ? [...counts.entries()] : Object.entries(counts))
    .map(([spelling, n]) => [canonicalGeography(spelling), n] as const)
    .filter(([spelling]) => spelling !== "");
  if (!entries.length) return "";
  const merged = new Map<string, number>();
  for (const [spelling, n] of entries) merged.set(spelling, (merged.get(spelling) ?? 0) + n);
  const state = [...merged.keys()].find(sp => CANONICAL_BY_KEY.get(stateKey(sp)) === sp);
  if (state) return state;
  const spaces = (x: string) => (x.match(/\s/g) ?? []).length;
  return [...merged.entries()].sort(([a, na], [b, nb]) =>
    nb - na
    || Number(a === a.toLowerCase()) - Number(b === b.toLowerCase())
    || spaces(a) - spaces(b)
    || a.localeCompare(b),
  )[0][0];
}

export function geographyOptions(values: Iterable<string | null | undefined>): Array<{ key: string; label: string }> {
  const groups = new Map<string, Map<string, number>>();
  for (const raw of values) {
    const text = tidyText(raw);
    if (!text) continue;
    const key = geographyKey(text);
    const group = groups.get(key) ?? new Map<string, number>();
    group.set(text, (group.get(text) ?? 0) + 1);
    groups.set(key, group);
  }
  return [...groups.entries()]
    .map(([key, counts]) => ({ key, label: preferredGeographySpelling(counts) }))
    .sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
}
