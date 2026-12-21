import { database } from "./nerveseo-format.ts";
import { memo, rng, serp } from "./nerveseo-engine.ts";
import { ideaPool, type PoolRow } from "./nerveseo-keywords-ideas.ts";
import { matchesSeed, normalizeKw, rowHasWord, titleCase, wordGroups } from "./nerveseo-keywords-text.ts";
import type { AutocompleteInfo } from "./nerveseo-keywords-types.ts";

export type IdeaKind = "headline" | "question" | "related";
export type TopicIdea = {
  text: string;
  kind: IdeaKind;
  origin: "serp" | "template" | "autocomplete" | "database";
  volume: number | null;
  backlinks: number | null;
  domain: string | null;
};
export type Subtopic = {
  id: string;
  name: string;
  keyword: string;
  keywords: number;
  volume: number;
  difficulty: number | null;
  efficiency: number;
  efficiencyLabel: "High" | "Medium" | "Low";
  headlines: TopicIdea[];
  questions: TopicIdea[];
  related: TopicIdea[];
};
export type TopicResearch = {
  topic: string;
  db: string;
  topicName: string;
  volume: number | null;
  difficulty: number | null;
  subtopics: Subtopic[];
  topHeadlines: TopicIdea[];
  topQuestions: TopicIdea[];
  relatedSearches: TopicIdea[];
  fetchedAt: string;
  autocomplete: AutocompleteInfo;
};

const YEAR = new Date().getUTCFullYear();
const HEADLINE_TEMPLATES = [
  "The Ultimate Guide to {K} ({Y})",
  "{N} Best {K} (Tested & Reviewed for {Y})",
  "How to Choose {K}: {N} Expert Tips",
  "{K}: Everything You Need to Know",
  "Are {K} Worth It? An Honest Look",
  "{N} Mistakes to Avoid With {K}",
  "The Beginner's Guide to {K}",
  "{K} on a Budget: {N} Smart Picks",
  "Why {K} Matter More Than You Think",
  "{K} Explained: Pros, Cons and Alternatives",
  "What Nobody Tells You About {K}",
  "{K} Checklist: {N} Things to Check First",
];
const QUESTION_TEMPLATES = ["What are the best {k}?", "How do you choose {k}?", "Are {k} worth the money?", "Where can I find {k}?", "How much do {k} cost?", "What should I look for in {k}?", "Is it worth investing in {k}?", "How long do {k} last?"];

/** Words that turn up in many keywords but say nothing about a topic. */
const WEAK_SUBTOPICS = new Set(["under", "over", "buy", "online", "top", "good", "new", "easy", "simple", "set", "with", "without", "pdf", "logo", "image", "youtube", "reddit", "2025", "2026", "2027", "today", "near", "best", "cheap", "affordable", "local", "free", "small", "big", "uk", "usa", "india"]);

const byVolume = (a: PoolRow, b: PoolRow) => (b.volume ?? -1) - (a.volume ?? -1) || a.order - b.order;
const sentence = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
/** Page titles as they appear in Google, without the site name at the end. */
const cleanTitle = (t: string) => t.split(/\s[|·-]\s/)[0].trim();

function headlineIdeas(key: string, db: string, top: PoolRow[]): TopicIdea[] {
  const r = rng(`topic-ideas:${key}`);
  const out = new Map<string, TopicIdea>();
  for (const m of top.filter((x) => !x.question).slice(0, 3))
    for (const s of serp(m.keyword, db, { depth: 6 })) {
      const text = cleanTitle(s.title);
      if (!text || text.toLowerCase() === m.keyword || out.has(text.toLowerCase()) || out.size >= 6) continue;
      out.set(text.toLowerCase(), { text, kind: "headline", origin: "serp", volume: m.volume, backlinks: Math.round(rng(`topic-bl:${s.url}`).logNormal(40 / Math.sqrt(s.position), 1.1)), domain: s.domain });
    }
  for (const t of r.sample(HEADLINE_TEMPLATES, 4)) {
    const text = t.replace("{K}", titleCase(top[0].keyword)).replace("{Y}", String(YEAR)).replace("{N}", String(r.int(5, 15)));
    if (!out.has(text.toLowerCase())) out.set(text.toLowerCase(), { text, kind: "headline", origin: "template", volume: null, backlinks: null, domain: null });
  }
  return [...out.values()].slice(0, 9);
}

function questionIdeas(key: string, groupId: string, top: PoolRow[], suggested: PoolRow[]): TopicIdea[] {
  const out = new Map<string, TopicIdea>();
  const add = (text: string, origin: TopicIdea["origin"], volume: number | null) => {
    const t = sentence(text.trim().replace(/\?*$/, "?"));
    if (!out.has(t.toLowerCase())) out.set(t.toLowerCase(), { text: t, kind: "question", origin, volume, backlinks: null, domain: null });
  };
  for (const m of suggested.filter((x) => x.question && rowHasWord(x.keyword, groupId)).slice(0, 4)) add(m.keyword, "autocomplete", m.volume);
  for (const m of top.filter((x) => x.question).slice(0, 6)) add(m.keyword, m.ac ? "autocomplete" : "database", m.volume);
  for (const t of rng(`topic-questions:${key}`).sample(QUESTION_TEMPLATES, 3)) add(t.replace("{k}", top[0].keyword), "template", null);
  return [...out.values()].slice(0, 8);
}

const relatedIdea = (r: PoolRow): TopicIdea => ({ text: r.keyword, kind: "related", origin: r.ac ? "autocomplete" : "database", volume: r.volume, backlinks: null, domain: null });

const researchOf = memo((topic: string, db: string): TopicResearch => {
  const pool = ideaPool(topic, db);
  const rows = pool.rows.filter((r) => matchesSeed(r.keyword, topic, "broad"));
  const suggested = pool.rows.filter((r) => r.ac).sort(byVolume);
  const picked = wordGroups(rows, topic, 80)
    .filter((g) => g.count >= 3 && !WEAK_SUBTOPICS.has(g.id))
    .sort((a, b) => b.volume - a.volume || b.count - a.count)
    .slice(0, 24);
  const raw = picked.map((g) => {
    const top = rows.filter((r) => rowHasWord(r.keyword, g.id)).sort(byVolume);
    const weight = top.reduce((s, m) => s + (m.volume ?? 0) + 1, 0);
    const difficulty = top.length ? Math.round(top.reduce((s, m) => s + (m.kd ?? 0) * ((m.volume ?? 0) + 1), 0) / weight) : null;
    return { g, top, difficulty, ratio: g.volume / ((difficulty ?? 50) + 10) };
  });
  // A subtopic is efficient when it has much volume for its difficulty, compared with the others.
  const ratios = raw.map((x) => x.ratio).sort((a, b) => a - b);
  const subtopics: Subtopic[] = raw.map(({ g, top, difficulty, ratio }) => {
    const efficiency = ratios.length > 1 ? Math.round((ratios.indexOf(ratio) / (ratios.length - 1)) * 100) : 100;
    const key = `${topic}:${db}:${g.id}`;
    return {
      id: g.id,
      name: titleCase(g.label),
      keyword: top[0].keyword,
      keywords: top.length,
      volume: g.volume,
      difficulty,
      efficiency,
      efficiencyLabel: efficiency >= 67 ? "High" : efficiency >= 34 ? "Medium" : "Low",
      headlines: headlineIdeas(key, db, top),
      questions: questionIdeas(key, g.id, top, suggested),
      related: top.filter((x) => !x.question).slice(1, 9).map(relatedIdea),
    };
  });
  const dedupe = (ideas: TopicIdea[]) => [...new Map(ideas.map((i) => [i.text.toLowerCase(), i])).values()];
  return {
    topic,
    db,
    topicName: pool.topicName,
    volume: rows.length ? rows.reduce((s, r) => s + (r.volume ?? 0), 0) : null,
    difficulty: rows.length ? Math.round(rows.reduce((s, r) => s + (r.kd ?? 0), 0) / rows.length) : null,
    subtopics,
    topHeadlines: dedupe(subtopics.flatMap((s) => s.headlines).filter((h) => h.origin === "serp")).sort((a, b) => (b.backlinks ?? 0) - (a.backlinks ?? 0)).slice(0, 10),
    topQuestions: dedupe(subtopics.flatMap((s) => s.questions)).filter((q) => q.volume != null).sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0)).slice(0, 10),
    relatedSearches: suggested.filter((r) => !r.question && r.keyword !== topic).slice(0, 15).map(relatedIdea),
    fetchedAt: pool.fetchedAt,
    autocomplete: pool.autocomplete,
  };
}, 40);
export const getTopicResearch = (topic: string, db: string) => researchOf(normalizeKw(topic), database(db).code);
