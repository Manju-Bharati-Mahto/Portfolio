import { hasTerm, parseRule, ruleMatches } from "./sources";

export type TopicSpec = {
  contains: string[];
  andContains: string[];
  excluded: string[];
  excludeAuthors: string[];
  excludeSites: string[];
  countries: string[];
  languages: string[];
  minFollowers: number;
  verifiedOnly: boolean;
};

export const FETCH_FREQUENCIES = [
  { id: "15min", label: "Every 15 minutes", hours: 0.25 },
  { id: "30min", label: "Every 30 minutes", hours: 0.5 },
  { id: "hourly", label: "Every hour", hours: 1 },
  { id: "3h", label: "Every 3 hours", hours: 3 },
  { id: "6h", label: "Every 6 hours", hours: 6 },
  { id: "12h", label: "Every 12 hours", hours: 12 },
  { id: "daily", label: "Once a day", hours: 24 },
] as const;
export type FetchFrequency = (typeof FETCH_FREQUENCIES)[number]["id"];
export const isFetchFrequency = (v: string): v is FetchFrequency => FETCH_FREQUENCIES.some((f) => f.id === v);

export function isDue(frequency: string, lastFetchedAt: string | Date | null | undefined, now: Date, manual = false) {
  if (manual || !lastFetchedAt) return true;
  const f = FETCH_FREQUENCIES.find((x) => x.id === frequency) ?? FETCH_FREQUENCIES[0];
  return now.getTime() - new Date(lastFetchedAt).getTime() >= f.hours * 3600_000 - 5 * 60_000;
}

const unquote = (s: string) => s.replace(/[“”"]/g, "").replace(/\s+/g, " ").trim();

export function cleanTerms(list: readonly string[], max = 300, len = 200): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const t = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, len);
    const k = unquote(t).toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

export function splitTerms(text: string): string[] {
  return cleanTerms(text.split(/[,;\n]+/));
}

const q = (t: string) => `"${unquote(t)}"`;
const isRule = (t: string) => /\s(AND|OR)\s/.test(t);

export function termQuery(term: string): string {
  if (!isRule(term)) return q(term);
  const rule = parseRule(term);
  const parts = rule.map((alts) => (alts.length > 1 ? `(${alts.map(q).join(" OR ")})` : q(alts[0])));
  return parts.length > 1 ? `(${parts.join(" AND ")})` : parts[0] ?? "";
}

const orGroup = (terms: string[]) => (terms.length > 1 ? `(${terms.join(" OR ")})` : terms[0]);

export function displayQuery(spec: Pick<TopicSpec, "contains" | "andContains" | "excluded">): string {
  const c = cleanTerms(spec.contains).map(termQuery).filter(Boolean);
  if (!c.length) return "";
  const parts = [spec.andContains.length ? orGroup(c) : c.join(" OR ")];
  const a = cleanTerms(spec.andContains).map(q);
  if (a.length) parts.push(orGroup(a));
  const n = cleanTerms(spec.excluded).map(q);
  let out = parts.length > 1 ? parts.join(" AND ") : parts[0];
  if (n.length) out += ` AND NOT ${orGroup(n)}`;
  return out;
}

const termRule = (t: string) => (isRule(t) ? parseRule(t) : [[unquote(t).toLowerCase()]]);

export function matchesSpec(text: string, spec: Pick<TopicSpec, "contains" | "andContains" | "excluded">, opts: { requireContains?: boolean } = {}) {
  if (spec.excluded.some((w) => { const t = unquote(w).toLowerCase(); return !!t && hasTerm(text, t); })) return false;
  if (spec.andContains.length && !spec.andContains.some((w) => { const t = unquote(w).toLowerCase(); return !!t && hasTerm(text, t); })) return false;
  if (opts.requireContains === false) return true;
  return spec.contains.some((t) => ruleMatches(text, termRule(t)));
}

export function normalizeSite(v: string): string {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return "";
  let host = s;
  try {
    host = new URL(/^[a-z]+:\/\//.test(s) ? s : `https://${s}`).hostname;
  } catch {
    return "";
  }
  host = host.replace(/^www\./, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : "";
}

const normHandle = (v: string) => String(v ?? "").trim().toLowerCase().replace(/^@/, "");

export type MentionFacts = { author: string; authorHandle: string | null; authorFollowers: number | null; authorVerified?: boolean | null; url: string | null; country: string | null; language: string | null; site?: string | null };

export function rejectReason(m: MentionFacts, spec: Pick<TopicSpec, "excludeAuthors" | "excludeSites" | "countries" | "languages" | "minFollowers" | "verifiedOnly">): string | null {
  if (spec.excludeAuthors.length) {
    const names = new Set(spec.excludeAuthors.map(normHandle).filter(Boolean));
    const handle = normHandle(m.authorHandle ?? "");
    const handleBase = handle.split("@")[0];
    if (names.has(normHandle(m.author)) || (handle && (names.has(handle) || names.has(handleBase)))) return "excluded author";
  }
  if (spec.excludeSites.length) {
    const sites = spec.excludeSites.map(normalizeSite).filter(Boolean);
    const hosts = [m.site ? normalizeSite(m.site) : "", m.url ? normalizeSite(m.url) : ""].filter(Boolean);
    if (hosts.some((h) => sites.some((s) => h === s || h.endsWith(`.${s}`)))) return "excluded site";
  }
  if (spec.languages.length && m.language && !spec.languages.map((l) => l.toLowerCase()).includes(m.language.toLowerCase())) return "language";
  if (spec.countries.length && m.country && !spec.countries.map((c) => c.toUpperCase()).includes(m.country.toUpperCase())) return "country";
  if (spec.minFollowers > 0 && m.authorFollowers != null && m.authorFollowers < spec.minFollowers) return "followers";
  if (spec.verifiedOnly && m.authorVerified === false) return "not verified";
  return null;
}

export const COUNTRIES: Record<string, string> = {
  IN: "India", US: "United States", GB: "United Kingdom", CA: "Canada", AU: "Australia", AE: "United Arab Emirates", SG: "Singapore", DE: "Germany", FR: "France", ES: "Spain",
  IT: "Italy", NL: "Netherlands", SE: "Sweden", BR: "Brazil", MX: "Mexico", JP: "Japan", KR: "South Korea", ZA: "South Africa", NG: "Nigeria", KE: "Kenya", SA: "Saudi Arabia",
  ID: "Indonesia", MY: "Malaysia", PH: "Philippines", NZ: "New Zealand", IE: "Ireland", BD: "Bangladesh", NP: "Nepal", LK: "Sri Lanka", PK: "Pakistan",
};
