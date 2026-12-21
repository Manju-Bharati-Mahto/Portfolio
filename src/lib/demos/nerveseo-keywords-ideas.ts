import { database } from "./nerveseo-format.ts";
import { expandSeed, memo, rng, serp, topicFor, topicUniverse } from "./nerveseo-engine.ts";
import { keywordRow } from "./nerveseo-keywords-metrics.ts";
import { isQuestion, matchesSeed, normalizeKw, stem } from "./nerveseo-keywords-text.ts";
import { toIdea, type AutocompleteInfo, type IdeaRow, type KwRow, type MatchType } from "./nerveseo-keywords-types.ts";

export const MAX_IDEAS = 3000;

export type PoolRow = KwRow & { ac: boolean; question: boolean; order: number };
export type IdeaPool = { seed: string; db: string; topicName: string; rows: PoolRow[]; fetchedAt: string; autocomplete: AutocompleteInfo };

const LONG_TAIL_SUFFIX = ["near me", "online", "sale", String(new Date().getUTCFullYear()), "reviews", "price", "deals", "uk", "in india", "brands", "for beginners", "reddit", "cheap", "comparison"];
const LONG_TAIL_PREFIX = ["best", "cheap", "top", "affordable", "buy", "top rated", "new", "custom", "luxury", "used", "professional", "easy"];
const LONG_TAIL_QUESTIONS = ["what is the best {k}", "how to choose {k}", "where to buy {k}", "how much does {k} cost", "is {k} worth it", "which {k} is best", "how to find {k}", "what are the best {k}"];

function longTail(seed: string, modifiers: string[]) {
  const r = rng(`kw-longtail:${seed}`);
  const out = new Set<string>();
  for (const m of modifiers)
    for (const s of r.sample(LONG_TAIL_SUFFIX, 5)) if (!m.includes(s) && !s.includes(m)) out.add(`${seed} ${m} ${s}`);
  for (const p of LONG_TAIL_PREFIX) for (const m of r.sample(modifiers, 7)) out.add(`${p} ${seed} ${m}`);
  for (const q of LONG_TAIL_QUESTIONS) for (const m of r.sample(modifiers, 4)) out.add(q.replace("{k}", `${seed} ${m}`));
  return [...out];
}

const pluralToggle = (w: string) => (w.length <= 3 || w === "tech" || /\d/.test(w) ? null : stem(w) !== w ? stem(w) : /(s|sh|ch|x|z)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);

function variants(seed: string, modifiers: string[]) {
  const words = seed.split(" ");
  const r = rng(`kw-variants:${seed}`);
  const bases = new Set<string>();
  const last = words[words.length - 1];
  const toggled = pluralToggle(last);
  if (toggled) bases.add([...words.slice(0, -1), toggled].join(" "));
  const leadingModifier = /^(best|top|cheap|free|buy|new|used|how|what|why|where|which|who|when|is|are|can|do|does|online|affordable|good|easy|luxury)$/.test(words[0]);
  if (words.length >= 2 && words.length <= 3 && !leadingModifier) {
    bases.add(`${words.slice(1).join(" ")} for ${words[0]}`);
    bases.add(`${words.slice(1).join(" ")} ${words[0]}`);
    const singles = modifiers.filter((m) => !m.includes(" ")).slice(0, 8);
    for (const m of r.sample(singles, 4)) bases.add(`${words[0]} ${m} ${words.slice(1).join(" ")}`);
  }
  const out = new Set<string>(bases);
  for (const b of bases) {
    for (const m of r.sample([...LONG_TAIL_SUFFIX, ...modifiers], 10)) out.add(`${b} ${m}`);
    for (const p of r.sample(LONG_TAIL_PREFIX, 4)) out.add(`${p} ${b}`);
  }
  return [...out];
}

const DANGLING = /\s(and|with|without|vs|or|of|for|to|the|a|in)$|\b(\w+) \2\b/;

/** Nobody searches for a luxury degree or a portable loan, so these words stay with things you can buy. */
const SHOP_WORDS = /\b(used|luxury|portable|small|custom|designer|professional|simple|easy|sets?|kits?|wholesale|rental|sales?|deals|brands|coupons?|quotes|company|logo|waterproof|buy)\b/;
const SERVICES = new Set(["education", "finance", "health", "careers"]);

/** Stands in for Google Autocomplete: it "suggests" the same part of the ideas for a seed every time. */
function suggestions(seed: string, ideas: string[]) {
  const r = rng(`kw-autocomplete:${seed}`);
  const near = ideas.filter((k) => k !== seed && matchesSeed(k, seed, "broad"));
  return new Set(r.sample(near, Math.min(near.length, r.int(60, 140))));
}

function relatedness(seedDomains: Set<string>, keyword: string, db: string) {
  const top = serp(keyword, db, { depth: 10 });
  let shared = 0;
  for (const r of top) if (seedDomains.has(r.domain)) shared++;
  return Math.round((shared / Math.max(1, seedDomains.size)) * 100);
}

const poolOf = memo((seed: string, db: string): IdeaPool => {
  const { topic, candidates } = expandSeed(seed);
  const generated = [...candidates.map((c) => c.keyword), ...longTail(seed, topic.modifiers), ...variants(seed, topic.modifiers)].filter((k) => !DANGLING.test(k));
  const shopOnly = SERVICES.has(topic.id) && !SHOP_WORDS.test(seed);
  const all = [...new Set([...generated, ...topicUniverse(topic.id)].map(normalizeKw))].filter((k) => k && k.length <= 120 && (k === seed || !shopOnly || !SHOP_WORDS.test(k)));
  const ac = suggestions(seed, all);
  const rows = all.map((k, order) => ({ ...keywordRow(k, db), ac: ac.has(k), question: isQuestion(k), order }));
  const fetchedAt = new Date().toISOString();
  return { seed, db, topicName: topic.name, rows, fetchedAt, autocomplete: { status: "ok", count: ac.size, fetchedAt } };
}, 30);
export const ideaPool = (seed: string, db: string) => poolOf(normalizeKw(seed), database(db).code);

/** How many of the seed's top 10 sites also rank for each keyword, as a percentage. */
const relatednessOf = memo((seed: string, db: string) => {
  const seedDomains = new Set(serp(seed, db, { depth: 10 }).map((r) => r.domain));
  const seedTopic = topicFor(seed).id;
  return new Map(poolOf(seed, db).rows.map((r) => [r.keyword, topicFor(r.keyword).id === seedTopic ? relatedness(seedDomains, r.keyword, db) : 0]));
}, 30);

export function selectIdeas(pool: IdeaPool, match: MatchType, questionsOnly: boolean, limit = MAX_IDEAS) {
  const related = match === "related" ? relatednessOf(pool.seed, pool.db) : null;
  const rel = (r: PoolRow) => related?.get(r.keyword) ?? 0;
  let rows = pool.rows.filter((r) => (related ? r.keyword !== pool.seed && rel(r) >= 40 : matchesSeed(r.keyword, pool.seed, match)));
  if (questionsOnly) rows = rows.filter((r) => r.question);
  rows.sort((a, b) => rel(b) - rel(a) || (b.volume ?? -1) - (a.volume ?? -1) || a.keyword.localeCompare(b.keyword));
  const kds = rows.filter((r) => r.kd != null);
  const ideas: IdeaRow[] = rows.slice(0, limit).map((r) => toIdea(r, r.ac, related ? rel(r) : undefined));
  return {
    rows: ideas,
    total: rows.length,
    totalVolume: rows.reduce((s, r) => s + (r.volume ?? 0), 0),
    avgKd: kds.length ? Math.round(kds.reduce((s, r) => s + (r.kd ?? 0), 0) / kds.length) : null,
    truncated: rows.length > limit,
  };
}
