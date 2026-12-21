export const LISTEN_SOURCES = ["news", "hackernews", "mastodon", "appstore", "reddit", "youtube", "bluesky", "x", "instagram", "google-reviews"] as const;
export type ListenSource = (typeof LISTEN_SOURCES)[number];

export const SOURCE_LABELS: Record<ListenSource, string> = {
  news: "Google News",
  hackernews: "Hacker News",
  mastodon: "Mastodon",
  appstore: "App Store",
  reddit: "Reddit",
  youtube: "YouTube",
  bluesky: "Bluesky",
  x: "X (Twitter)",
  instagram: "Instagram hashtags",
  "google-reviews": "Google reviews",
};
export const sourceLabel = (s: string) => (SOURCE_LABELS as Record<string, string>)[s] ?? s;
export const isListenSource = (s: string): s is ListenSource => (LISTEN_SOURCES as readonly string[]).includes(s);

export const TOPIC_KINDS = ["brand", "competitor", "campaign", "industry"] as const;
export type TopicKind = (typeof TOPIC_KINDS)[number];

export const SENTIMENTS = ["positive", "neutral", "negative"] as const;
export const STATUSES = ["new", "read", "actioned", "ignored"] as const;

export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  gu: "Gujarati",
  ta: "Tamil",
  ar: "Arabic",
  zh: "Chinese",
  ru: "Russian",
  de: "German",
  fr: "French",
  es: "Spanish",
  pt: "Portuguese",
  it: "Italian",
  ja: "Japanese",
  nl: "Dutch",
  sv: "Swedish",
};
export const languageName = (code: string | null | undefined) => (code ? (LANGUAGE_NAMES[code] ?? code.toUpperCase()) : "Unknown");

export type Rule = string[][];

const clean = (s: string) => s.replace(/[()"“”]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();

export function parseRule(line: string): Rule {
  return line
    .split(/\s+AND\s+/)
    .map((part) => part.split(/\s+OR\s+/).map(clean).filter(Boolean))
    .filter((p) => p.length > 0);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const reCache = new Map<string, RegExp>();

export function hasTerm(text: string, term: string) {
  let re = reCache.get(term);
  if (!re) {
    re = new RegExp(`(^|[^\\p{L}\\p{N}_])${escape(term)}($|[^\\p{L}\\p{N}_])`, "iu");
    if (reCache.size > 2000) reCache.clear();
    reCache.set(term, re);
  }
  return re.test(text);
}

export function ruleMatches(text: string, rule: Rule) {
  return rule.length > 0 && rule.every((alts) => alts.some((a) => hasTerm(text, a)));
}

export const MAX_RANGE_DAYS = 1830;

export const STRICT_MATCH: Record<ListenSource, boolean> = {
  news: false,
  youtube: false,
  appstore: false,
  hackernews: true,
  mastodon: true,
  reddit: true,
  bluesky: true,

  x: true,

  instagram: false,

  "google-reviews": false,
};

export function parseAppId(v: string): { country: string; id: string } | null {
  const m = v.trim().match(/^(?:([a-z]{2})[/:])?(?:id)?(\d{5,12})$/i);
  return m ? { country: (m[1] ?? "us").toLowerCase(), id: m[2] } : null;
}

export const INTENTS: Record<string, string> = {
  complaint: "Complaint",
  query: "Query",
  feedback: "Feedback",
  praise: "Praise",
  purchase: "Purchase intent",
  cancellation: "Churn risk",
  spam: "Spam",
  other: "Other",
};
