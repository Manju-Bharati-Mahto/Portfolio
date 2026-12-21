import type { CxData } from "../../store";
import type { KbArticle } from "@/lib/demos/nerveseo-cx-listening-seed";

export type KbHit = { id: string; title: string; snippet: string; score: number; category: string | null; url: string };
const STOP = new Set("a an and are as at be by can do does for from has have how i in is it its my of on or our please that the this to we what when where which why will with you your".split(" "));
export function tokens(s: string) {
  return (s.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w));
}

/**
 * BM25 ranking over title (weight 3), tags (2) and body (1). Returns the best `limit` hits with a
 * snippet around the first matched term.
 */
export function rankArticles(q: string, docs: { id: string; title: string; body: string; tags?: string[]; category?: string | null }[], limit = 5) {
  const qt = [...new Set(tokens(q))];
  if (!qt.length || !docs.length) return [];
  const toks = docs.map((d) => ({ d, t: [...tokens(d.title), ...tokens(d.title), ...tokens(d.title), ...(d.tags ?? []).flatMap((x) => [...tokens(x), ...tokens(x)]), ...tokens(d.body)] }));
  const avg = toks.reduce((s, x) => s + x.t.length, 0) / toks.length || 1;
  const df = new Map(qt.map((w) => [w, toks.filter((x) => x.t.includes(w)).length]));
  const N = docs.length, k1 = 1.2, b = 0.75;
  const scored = toks.map(({ d, t }) => {
    let score = 0;
    for (const w of qt) {
      const f = t.filter((x) => x === w).length;
      if (!f) continue;
      const n = df.get(w) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * t.length) / avg)));
    }
    return { d, score };
  });
  return scored
    .filter((x) => x.score > 0)
    .sort((a, b2) => b2.score - a.score)
    .slice(0, limit)
    .map(({ d, score }) => {
      const body = d.body.replace(/\s+/g, " ");
      const lower = body.toLowerCase();
      const at = Math.max(0, Math.min(...qt.map((w) => lower.indexOf(w)).filter((i) => i >= 0), body.length));
      const start = at >= body.length ? 0 : Math.max(0, at - 60);
      return { id: d.id, title: d.title, category: d.category ?? null, score: Math.round(score * 100) / 100, snippet: (start ? "…" : "") + body.slice(start, start + 220) + (body.length > start + 220 ? "…" : "") };
    });
}

/**
 * Knowledge-base search for other packages (e.g. AI reply grounding in the inbox):

/** Categories with the number of articles filed directly in each. */
export const listCategories = (d: CxData) => d.listening.categories.map((c) => ({ ...c, articles: d.listening.articles.filter((a) => a.category_id === c.id).length }));
export type Article = KbArticle & { category: string | null };
export const listArticles = (d: CxData): Article[] =>
  d.listening.articles.map((a) => ({ ...a, category: d.listening.categories.find((c) => c.id === a.category_id)?.name ?? null })).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
export const searchKb = (d: CxData, q: string, limit = 5): KbHit[] =>
  rankArticles(q, listArticles(d).filter((a) => a.status === "published"), limit).map((h) => ({ ...h, url: `/cx/knowledge?brand=${d.brand.id}&article=${h.id}` }));
