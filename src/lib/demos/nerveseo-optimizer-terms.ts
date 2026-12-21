import { normalizeText, STOPWORDS, wordList } from "./nerveseo-optimizer-text.ts";

export type SemanticTerm = { term: string; rivals: number; of: number };

const NOISE = new Set(["cookie", "cookies", "privacy", "policy", "newsletter", "subscribe", "copyright", "rights", "reserved", "login", "sign", "menu", "share", "facebook", "twitter", "instagram", "linkedin", "pinterest", "youtube", "email", "click", "read", "comments", "comment", "reply", "posted", "updated", "published", "min", "like", "also", "well", "many", "much", "make", "need", "want", "know", "way", "new", "first", "best", "even", "every", "time", "year", "years", "day", "days"]);

export function semanticFromTexts(keywords: string[], docs: { domain: string; text: string }[], limit = 24): SemanticTerm[] {
  const n = docs.length;
  if (n < 3) return [];
  const seed = new Set(keywords.flatMap((k) => wordList(normalizeText(k))).flatMap((t) => [t, t.replace(/s$/, ""), `${t}s`]));
  const brands = new Set(docs.flatMap((d) => d.domain.split(".").slice(0, -1)).filter((b) => b.length >= 3));
  const ok = (t: string) => t.length >= 3 && !STOPWORDS.has(t) && !seed.has(t) && !brands.has(t) && !NOISE.has(t) && !/^\d/.test(t);
  const df = new Map<string, number>();
  const tf = new Map<string, number>();
  for (const d of docs) {
    const toks = wordList(normalizeText(d.text));
    const seen = new Set<string>();
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (ok(t)) {
        tf.set(t, (tf.get(t) ?? 0) + 1);
        seen.add(t);
      }
      const u = toks[i + 1];
      if (u && ok(t) && ok(u)) {
        const bg = `${t} ${u}`;
        tf.set(bg, (tf.get(bg) ?? 0) + 1);
        seen.add(bg);
      }
    }
    for (const s of seen) df.set(s, (df.get(s) ?? 0) + 1);
  }
  const min = Math.max(2, Math.ceil(n * 0.3));
  const ranked = [...df.entries()]
    .filter(([term, c]) => c >= min && (term.includes(" ") ? c >= Math.max(2, Math.ceil(n * 0.3)) : true))
    .sort((a, b) => b[1] - a[1] || (tf.get(b[0]) ?? 0) - (tf.get(a[0]) ?? 0) || a[0].localeCompare(b[0]));
  const out: SemanticTerm[] = [];
  for (const [term, c] of ranked) {
    if (out.some((o) => o.term.includes(" ") && o.term.split(" ").includes(term) && o.rivals >= c)) continue;
    if (term.includes(" ")) {
      for (let i = out.length - 1; i >= 0; i--) if (!out[i].term.includes(" ") && term.split(" ").includes(out[i].term) && out[i].rivals <= c) out.splice(i, 1);
    }
    out.push({ term, rivals: c, of: n });
    if (out.length >= limit) break;
  }
  return out;
}

export function recommendedFromAutocomplete(seed: string, suggestions: string[], limit = 15): string[] {
  const seedTokens = new Set(wordList(normalizeText(seed)).flatMap((t) => [t, t.replace(/s$/, ""), `${t}s`]));
  const counts = new Map<string, number>();
  for (const s of suggestions) {
    const seen = new Set<string>();
    for (const t of wordList(normalizeText(s))) if (t.length >= 3 && !seedTokens.has(t) && !STOPWORDS.has(t) && !/^\d+$/.test(t) && !["near", "reddit", "youtube", "pdf"].includes(t)) seen.add(t);
    for (const t of seen) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([t]) => t);
}
