import { tokenize, type MentionRow, type TopicRef } from "./analytics";
import { parseRule } from "./sources";

const DAY = 86_400_000;


/** The words a topic already searches for. They would top every list, so they are left out of the word counts. */
export const ownWords = (topics: Pick<TopicRef, "keywords">[]) => new Set(topics.flatMap((t) => t.keywords.flatMap((k) => parseRule(k).flat().flatMap((p) => [p, ...p.split(" ")]))));

/** Groups of `n` words that all carry meaning and are not only the topic's own keywords. */
export function ngrams(text: string, n: number, exclude: Set<string> = new Set()) {
  const words = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .split(/[^\p{L}\p{N}'-]+/u)
    .map((w) => w.replace(/^['-]+|['-]+$/g, "").replace(/'s$/, ""));
  const out: string[] = [];
  for (let i = 0; i + n <= words.length; i++) {
    const g = words.slice(i, i + n);
    if (g.some((w) => tokenize(w)[0] !== w) || g.every((w) => exclude.has(w))) continue;
    out.push(g.join(" "));
  }
  return out;
}

export function topPhrases(rows: Pick<MentionRow, "title" | "body" | "sentiment">[], topics: TopicRef[], n: 2 | 3, limit = 30) {
  const own = ownWords(topics);
  const seen = new Map<string, { count: number; neg: number; pos: number }>();
  for (const r of rows)
    for (const t of new Set(ngrams(`${r.title}. ${r.body}`, n, own))) {
      const e = seen.get(t) ?? { count: 0, neg: 0, pos: 0 };
      e.count++;
      if (r.sentiment === "negative") e.neg++;
      if (r.sentiment === "positive") e.pos++;
      seen.set(t, e);
    }
  return [...seen]
    .filter(([, e]) => e.count >= 2 || rows.length < 20)
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term, e]) => ({ term, count: e.count, tone: e.neg > e.pos ? "negative" : e.pos > e.neg ? "positive" : "neutral" }));
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type TrendDoc = { kind: "mention" | "ticket"; source: string; text: string; at: string };
export type TrendingIssue = { term: string; count: number; mentions: number; tickets: number; baseline: number; ratio: number | null; isNew: boolean; /** Where it is talked about most */ source: string | null };

/** Words and two-word phrases that come up at least three times as often as in the two weeks before. */
export function trendingIssues(docs: TrendDoc[], now: number, exclude: Set<string>, limit = 10): TrendingIssue[] {
  const start = now - DAY;
  const base = new Map<string, number>();
  const cur = new Map<string, { m: number; t: number; sources: Map<string, number> }>();
  let before = 0;
  for (const d of docs) {
    const ts = Date.parse(d.at);
    if (ts > now || ts <= start - 14 * DAY) continue;
    const terms = new Set([...tokenize(d.text).filter((w) => !exclude.has(w)), ...ngrams(d.text, 2, exclude)]);
    if (ts <= start) before++;
    for (const g of terms) {
      if (ts <= start) base.set(g, (base.get(g) ?? 0) + 1);
      else {
        const e = cur.get(g) ?? { m: 0, t: 0, sources: new Map<string, number>() };
        if (d.kind === "ticket") e.t++;
        else {
          e.m++;
          e.sources.set(d.source, (e.sources.get(d.source) ?? 0) + 1);
        }
        cur.set(g, e);
      }
    }
  }
  const out: TrendingIssue[] = [];
  for (const [term, e] of cur) {
    const count = e.m + e.t;
    const baseline = (base.get(term) ?? 0) / 14;
    const isNew = baseline === 0;
    if (count < 3 || (isNew && before < 10) || (!isNew && count / baseline < 3)) continue;
    out.push({ term, count, mentions: e.m, tickets: e.t, baseline, ratio: isNew ? null : count / baseline, isNew, source: [...e.sources].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null });
  }
  // A phrase says more than the single words in it
  const phrases = out.filter((x) => x.term.includes(" "));
  return out
    .filter((x) => x.term.includes(" ") || !phrases.some((p) => p.term.split(" ").includes(x.term) && p.count >= x.count * 0.8))
    .sort((a, b) => (b.ratio ?? 99) * Math.log1p(b.count) - (a.ratio ?? 99) * Math.log1p(a.count) || b.count - a.count)
    .slice(0, limit);
}

