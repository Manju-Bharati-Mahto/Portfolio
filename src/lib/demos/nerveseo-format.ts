/** Display formatting, domains, keywords and CSV, as the real app does them. */

const compactFmt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const intFmt = new Intl.NumberFormat("en-US");

export function compact(n: number | null | undefined) {
  if (n == null || Number.isNaN(n)) return "n/a";
  if (Math.abs(n) < 10000) return intFmt.format(Math.round(n));
  return compactFmt.format(n);
}
export function num(n: number | null | undefined, digits = 0) {
  if (n == null || Number.isNaN(n)) return "n/a";
  return n.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}
export function pct(n: number | null | undefined, digits = 1, signed = false) {
  if (n == null || Number.isNaN(n)) return "n/a";
  const s = `${n.toFixed(digits)}%`;
  return signed && n > 0 ? `+${s}` : s;
}
export function money(n: number | null | undefined, compactLarge = true) {
  if (n == null || Number.isNaN(n)) return "n/a";
  if (compactLarge && Math.abs(n) >= 10000) return `$${compactFmt.format(n)}`;
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: n < 100 ? 2 : 0, maximumFractionDigits: n < 100 ? 2 : 0 })}`;
}
export function signed(n: number | null | undefined, formatter: (x: number) => string = (x) => compact(x)) {
  if (n == null) return "n/a";
  if (n === 0) return "0";
  return `${n > 0 ? "+" : "−"}${formatter(Math.abs(n))}`;
}
export function duration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m ? `${m}m ${s.toString().padStart(2, "0")}s` : `${s}s`;
}
const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fullFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const dateTimeFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const monthLabel = (ym: string) => monthFmt.format(new Date(`${ym.slice(0, 7)}-01T00:00:00Z`));
export const monthShortLabel = (ym: string) => monthShort.format(new Date(`${ym.slice(0, 7)}-01T00:00:00Z`));
export const dayLabel = (d: string) => dayFmt.format(new Date(`${d.slice(0, 10)}T00:00:00Z`));
export const dateLabel = (d: string | Date) => fullFmt.format(typeof d === "string" ? new Date(d.length === 10 ? `${d}T00:00:00Z` : d) : d);
export const dateTimeLabel = (d: string | Date) => dateTimeFmt.format(typeof d === "string" ? new Date(d) : d);
export function timeAgo(d: string | Date) {
  const t = (typeof d === "string" ? new Date(d) : d).getTime();
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return dateLabel(new Date(t));
}
export function truncateMiddle(s: string, max = 60) {
  if (s.length <= max) return s;
  const half = Math.floor((max - 1) / 2);
  return `${s.slice(0, half)}…${s.slice(-half)}`;
}
export const displayUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");


export class AppError extends Error {}

export const DATABASES = [
  { code: "US", name: "United States", flag: "🇺🇸", iso: 840, language: "en", share: 1 },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", iso: 826, language: "en", share: 0.24 },
  { code: "IN", name: "India", flag: "🇮🇳", iso: 356, language: "en", share: 0.62 },
  { code: "CA", name: "Canada", flag: "🇨🇦", iso: 124, language: "en", share: 0.13 },
  { code: "AU", name: "Australia", flag: "🇦🇺", iso: 36, language: "en", share: 0.11 },
  { code: "DE", name: "Germany", flag: "🇩🇪", iso: 276, language: "de", share: 0.2 },
  { code: "FR", name: "France", flag: "🇫🇷", iso: 250, language: "fr", share: 0.16 },
  { code: "ES", name: "Spain", flag: "🇪🇸", iso: 724, language: "es", share: 0.12 },
  { code: "IT", name: "Italy", flag: "🇮🇹", iso: 380, language: "it", share: 0.11 },
  { code: "BR", name: "Brazil", flag: "🇧🇷", iso: 76, language: "pt", share: 0.22 },
  { code: "MX", name: "Mexico", flag: "🇲🇽", iso: 484, language: "es", share: 0.12 },
  { code: "JP", name: "Japan", flag: "🇯🇵", iso: 392, language: "ja", share: 0.18 },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", iso: 528, language: "nl", share: 0.06 },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", iso: 784, language: "en", share: 0.04 },
  { code: "SG", name: "Singapore", flag: "🇸🇬", iso: 702, language: "en", share: 0.03 },
  { code: "ZA", name: "South Africa", flag: "🇿🇦", iso: 710, language: "en", share: 0.05 },
  { code: "IE", name: "Ireland", flag: "🇮🇪", iso: 372, language: "en", share: 0.03 },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿", iso: 554, language: "en", share: 0.025 },
  { code: "PH", name: "Philippines", flag: "🇵🇭", iso: 608, language: "en", share: 0.08 },
  { code: "SE", name: "Sweden", flag: "🇸🇪", iso: 752, language: "sv", share: 0.04 },
] as const;
export type DbCode = (typeof DATABASES)[number]["code"];
export const DB_CODES = DATABASES.map((d) => d.code) as unknown as [DbCode, ...DbCode[]];
export function database(code: string | undefined | null) {
  const upper = (code || "US").toUpperCase();
  return DATABASES.find((d) => d.code === upper) ?? DATABASES[0];
}
export const locationCode = (code: string) => 2000 + database(code).iso;

/** Endings of two parts that count as one, so "shop.name.co.uk" keeps "name.co.uk". Enough for a demo. */
const DOUBLE = /\.(?:co|ac|org|gov|net|edu|com|xyz|top|info|click|icu)\.(?:[a-z]{2}|example)$/;
function registrable(host: string) {
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return null;
  const parts = host.split(".");
  return parts.slice(DOUBLE.test(host) && parts.length > 2 ? -3 : -2).join(".");
}

export function rootDomain(input: string) {
  let url: URL;
  try {
    url = new URL(input.trim().includes("://") ? input.trim() : `https://${input.trim()}`);
  } catch {
    throw new AppError("Enter a valid domain.");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port)
    throw new AppError("Enter a public domain without credentials or a port.");
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const root = registrable(host);
  if (!root) throw new AppError("Enter a public domain without credentials or a port.");
  return root;
}
export function tryRootDomain(input: string | null | undefined) {
  if (!input) return null;
  try {
    return rootDomain(input);
  } catch {
    return null;
  }
}
export function hostname(input: string) {
  try {
    return new URL(input.includes("://") ? input : `https://${input}`).hostname.toLowerCase();
  } catch {
    return input.toLowerCase();
  }
}
export function domainLabel(domain: string) {
  return (registrable(domain.toLowerCase()) ?? domain).split(".")[0];
}
export function matchesDomain(url: string, domain: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  } catch {
    return false;
  }
}
export function safeUrl(input: string) {
  const url = new URL(input);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    (url.port && !["80", "443"].includes(url.port))
  )
    throw new AppError("Only public HTTP(S) URLs on standard ports are supported.");
  url.hash = "";
  return url.toString();
}

export function classifyQuery(input: string): { kind: "domain" | "url" | "keyword"; value: string } {
  const value = input.trim();
  if (/^https?:\/\//i.test(value)) return { kind: "url", value };
  if (!/\s/.test(value) && /\.[a-z]{2,}(\/|$)/i.test(value)) {
    const root = tryRootDomain(value);
    if (root) return value.includes("/") ? { kind: "url", value: `https://${value}` } : { kind: "domain", value: root };
  }
  return { kind: "keyword", value: normalizeKeyword(value) };
}

export function normalizeKeyword(term: string) {
  return term.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}
export function normalizeKeywords(terms: string[], max = 5000) {
  const normalized = [...new Set(terms.map(normalizeKeyword).filter(Boolean))];
  if (normalized.length > max || normalized.some((t) => t.length > 255))
    throw new AppError(`Add at most ${max.toLocaleString()} keywords, each up to 255 characters.`);
  if (normalized.some((t) => /\b(allinanchor|allintext|allintitle|allinurl|filetype|inanchor|intext|intitle|inurl|site):/i.test(t)))
    throw new AppError("Search operators are not supported in tracked keywords.");
  return normalized;
}

export function delta(previous: number | null | undefined, current: number | null | undefined) {
  return previous == null || current == null ? null : previous - current;
}

type CsvCell = string | number | boolean | null | undefined;
/** A cell that starts like a formula gets a quote in front, so a spreadsheet shows it and does not run it. */
const csvCell = (value: CsvCell) => {
  const raw = value == null ? "" : String(value);
  const text = typeof value === "string" && !/^[+-]\d+(?:\.\d+)?$/.test(raw) && /^(?:[\t\r\n]|\s*[=+\-@])/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]|^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
export const toCsv = (rows: CsvCell[][]) => rows.map((row) => row.map(csvCell).join(",")).join("\n");
export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  downloadBlob(filename.endsWith(".csv") ? filename : `${filename}.csv`, new Blob(["\ufeff" + toCsv(rows)], { type: "text/csv;charset=utf-8" }));
}

export type DataSource =
  | "demo"
  | "dataforseo"
  | "crawler"
  | "google-autocomplete"
  | "pagespeed"
  | "google-news"
  | "anthropic"
  | "openai"
  | "gemini"
  | "perplexity"
  | "search-console"
  | "google-analytics"
  | "user";

export type Sourced<T> = {
  data: T;
  source: DataSource;
  fetchedAt: string;
  live: boolean;
  note?: string;
};

export const SOURCE_LABELS: Record<DataSource, string> = {
  demo: "Demo data",
  dataforseo: "DataForSEO",
  crawler: "Live crawl",
  "google-autocomplete": "Google Autocomplete",
  pagespeed: "PageSpeed Insights",
  "google-news": "Google News",
  anthropic: "Claude",
  openai: "ChatGPT (OpenAI)",
  gemini: "Gemini",
  perplexity: "Perplexity",
  "search-console": "Search Console",
  "google-analytics": "Google Analytics",
  user: "Your data",
};
