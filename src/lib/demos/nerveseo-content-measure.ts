import type { PageFacts, RealRival, SerpBench, StoredBenchmark, Target } from "./nerveseo-content-types.ts";
import { generateIdeas, normalizeUrl, priorityScore, type Idea, type KeywordUse } from "./nerveseo-content-ideas.ts";
import { domainKeywords, expandSeed, keywordMetrics, memo, rng, serp, tokens, type Rng } from "./nerveseo-engine.ts";
import { organicInsights } from "./nerveseo-google-data.ts";
import { hasFault, siteNodes } from "./nerveseo-site-audit-site.ts";
import { database } from "./nerveseo-format.ts";

/** One page with its keyword, measured during check number `seq`. The same input always gives the same answer. */
export interface ResultRow {
  target_id: string;
  url: string;
  keyword: string;
  fetch_status: number | null;
  fetch_error: string | null;
  page: (PageFacts & { kw: KeywordUse }) | null;
  benchmark: StoredBenchmark;
  ideas: Idea[];
  priority: number;
}

const capital = (s: string) => s.replace(/(^|\s)\S/g, (c) => c.toUpperCase()).replace(/\b(mba|bba|bca|mca|mbbs|phd|llb|faq)\b/gi, (w) => w.toUpperCase());
const COMMON = new Set(["best", "top", "free", "near", "online", "2026", "india", "with", "without", "beginners", "reddit", "what", "does", "last", "which", "when", "where", "this", "your", "good", "portable", "custom", "organic", "local", "luxury", "cheap", "affordable", "vintage", "modern", "small", "large", "take", "long", "much", "from", "used", "looking", "look", "need"]);

/** The words several top pages share. Here: words from searches about the same subject. */
function semanticTerms(keyword: string, crawled: number, r: Rng) {
  const own = new Set(tokens(keyword));
  const seen = new Map<string, number>();
  for (const c of expandSeed(keyword).candidates) for (const t of tokens(c.keyword)) if (t.length > 3 && !own.has(t) && !COMMON.has(t) && !/^\d/.test(t)) seen.set(t, (seen.get(t) ?? 0) + (c.kind === "related" ? 1 : 2));
  return [...seen]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 20)
    .map(([term], i) => ({ term, rivals: Math.max(2, Math.round(crawled * (0.95 - i * 0.035) - r.range(0, 1.2))), of: crawled }))
    .sort((a, b) => b.rivals - a.rivals);
}

const share = (xs: boolean[]) => Math.round((xs.filter(Boolean).length / Math.max(1, xs.length)) * 100);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

function benchmark(keyword: string, db: string, domain: string): SerpBench {
  const r = rng(`bench:${keyword}:${db}`);
  const organic = serp(keyword, db, { extraDomains: [domain] });
  const mine = organic.find((o) => o.domain === domain) ?? null;
  const own = mine ?? domainKeywords(domain, db).find((k) => k.keyword === keyword) ?? null;
  const rivals: RealRival[] = organic
    .filter((o) => o.domain !== domain)
    .slice(0, 10)
    .map((o, i) => {
      const fetched = r.next() > 0.14;
      return { position: o.position, domain: o.domain, url: o.url, title: o.title, fetched, words: fetched ? r.int(720, 2600) : null, mentions: fetched ? r.int(5, 19) : null, readability: fetched ? r.int(42, 68) : null, images: r.int(3, 16), h2: r.int(5, 13), hasVideo: r.next() < 0.35, titleKw: i < 4 || r.next() < 0.6, h1Kw: r.next() < 0.7, metaKw: r.next() < 0.65 };
    });
  const ok = rivals.filter((x) => x.fetched);
  const words = ok.map((x) => x.words!).sort((a, b) => a - b);
  const questions = expandSeed(keyword).candidates.filter((c) => c.kind === "question").map((c) => c.keyword);
  return {
    features: keywordMetrics(keyword, db).serpFeatures,
    position: own?.position ?? null,
    rankingUrl: own?.url ?? null,
    depth: 100,
    avg: { crawled: ok.length, words: Math.round(mean(words)), wordsRange: [words[0], words[words.length - 1]], mentions: Math.round(mean(ok.map((x) => x.mentions!))), readability: Math.round(mean(ok.map((x) => x.readability!))), images: Math.round(mean(ok.map((x) => x.images))), h2: Math.round(mean(ok.map((x) => x.h2))), titleKw: share(ok.map((x) => x.titleKw)), h1Kw: share(ok.map((x) => x.h1Kw)), metaKw: share(ok.map((x) => x.metaKw)), video: share(ok.map((x) => x.hasVideo)) },
    rivals,
    semantic: semanticTerms(keyword, ok.length, r),
    related: r.sample(expandSeed(keyword).candidates.filter((c) => c.kind !== "question" && c.keyword !== keyword).map((c) => c.keyword), 8),
    questions: r.sample(questions, 6).map((q) => `${q.charAt(0).toUpperCase()}${q.slice(1)}?`),
  };
}

/** Faults a page can have, with how common they are. They come and go between checks, as in Site Audit. */
const SHARE = { title: 0.22, h1: 0.2, meta: 0.28, noMeta: 0.1, first: 0.25, schema: 0.3, canonical: 0.2, alt: 0.35, altKw: 0.4, dims: 0.3, h2: 0.3, long: 0.35, sentences: 0.25, og: 0.22, internal: 0.15, lists: 0.2, thin: 0.35, toc: 0.5 };

function facts(url: string, keyword: string, domain: string, seq: number, bench: SerpBench): { page: PageFacts & { kw: KeywordUse } } | { status: number | null; error: string } {
  const u = new URL(url);
  const node = siteNodes(domain).find((n) => n.path === u.pathname + u.search);
  const answer = node?.answer;
  if (answer && "blocked" in answer) return { status: null, error: "robots.txt does not allow fetching this page." };
  if (answer && answer.status >= 400) return { status: answer.status, error: `HTTP ${answer.status}` };
  const bad = (f: keyof typeof SHARE) => hasFault(domain, u.pathname, `onpage-${f}`, SHARE[f], seq);
  const r = rng(`facts:${url}`);
  const slug = decodeURIComponent(u.pathname).split("/").filter(Boolean).pop()?.replace(/[-_]+/g, " ") ?? domain.split(".")[0];
  const name = node?.name ?? capital(slug);
  const kw = capital(keyword);
  const brand = capital(domain.split(".")[0].replace(/(university|online)$/, " $1"));
  const avg = bench.avg!;
  const inTitle = !bad("title");
  const inH1 = !bad("h1");
  const metaDescription = bad("noMeta") ? "" : bad("meta") ? `Find dates, documents and contact details on one page. Read what changed this year and ask our team a question.` : `${kw}: what it covers, who it suits, what it costs and how to apply. Compare the options and send us your questions today.`;
  const words = Math.round(avg.words * (bad("thin") ? r.range(0.35, 0.7) : r.range(0.82, 1.25)));
  const mentions = Math.max(1, Math.round((avg.mentions * words) / avg.words * r.range(0.4, 1.3)));
  const inH2 = !bad("h2");
  const h2s = [inH2 ? `Why choose ${keyword}` : "Why choose us", "Who it is for", "Fees and payment", "How to apply", "Important dates", "What students say", "Questions and answers", "Contact"].slice(0, r.int(3, 8));
  const images = r.int(2, 12);
  const noAlt = bad("alt") ? r.int(1, Math.min(5, images)) : 0;
  const longSentences = bad("sentences") ? r.int(14, 30) : r.int(2, 9);
  const semanticUsed: string[] = [];
  const semanticMissing: string[] = [];
  for (const s of bench.semantic) (rng(`sem:${url}:${s.term}`).next() < (bad("thin") ? 0.35 : 0.68) ? semanticUsed : semanticMissing).push(s.term);
  const page: PageFacts = {
    finalUrl: answer ? `${u.origin}${"to" in answer ? answer.to : u.pathname}` : url,
    https: true, bytes: r.int(64_000, 320_000),
    title: inTitle ? `${kw}${kw.toLowerCase().includes(brand.toLowerCase()) ? " | Official site" : ` | ${brand}`}` : `${name.toLowerCase() === keyword ? "Overview" : name} - Information and contact | ${brand}`,
    metaDescription,
    h1s: [inH1 ? kw : "Everything you need to know"],
    h2s, canonical: bad("canonical") ? null : url, robots: "", noindex: node?.hidden === "noindex", lang: node?.lang ?? "en", viewport: true,
    og: { title: true, description: true, image: !bad("og") },
    schemaTypes: bad("schema") ? [] : ["BreadcrumbList", "WebPage", ...(r.next() < 0.3 ? ["FAQPage"] : [])],
    invalidJsonLd: 0, words, longParagraphs: bad("long") ? r.int(1, 5) : 0, flesch: r.int(34, 66), avgSentenceLength: bad("sentences") ? r.int(23, 28) : r.int(13, 20), longSentences,
    images, imagesMissingAlt: noAlt, imagesNoDimensions: bad("dims") ? r.int(1, images) : 0,
    internalLinks: bad("internal") ? r.int(0, 2) : r.int(14, 60), externalLinks: r.int(1, 8), jumpLinks: bad("toc") ? 0 : 6,
    lists: bad("lists") ? 0 : r.int(1, 6), tables: bad("lists") ? 0 : r.int(0, 3), hasVideo: r.next() < 0.3, snippet: "",
  };
  const path = decodeURIComponent(u.pathname).replace(/[-_/]+/g, " ").toLowerCase();
  const use: KeywordUse = { inTitle, inH1, inMeta: metaDescription.toLowerCase().includes(keyword), inUrl: path.includes(keyword) || u.pathname === "/", inFirst100: !bad("first"), inH2, inAlt: images > 0 && !bad("altKw"), mentions, density: Math.round((mentions / words) * 1000) / 10, semanticUsed, semanticMissing };
  return { page: { ...page, kw: use } };
}

function searchConsole(url: string, keyword: string, domain: string, country: string, site: string): StoredBenchmark["gsc"] {
  const data = organicInsights(domain, country, site, null, 28);
  const gsc = data.gsc!;
  const stat = new Map(gsc.queries.map((q) => [q.query, q]));
  const mine = domainKeywords(domain, country).filter((k) => normalizeUrl(k.url) === normalizeUrl(url)).flatMap((k) => stat.get(k.keyword) ?? []);
  const page = gsc.pages.find((p) => normalizeUrl(p.url) === normalizeUrl(url)) ?? null;
  const rank = stat.get(keyword);
  const rankUrl = rank ? domainKeywords(domain, country).find((k) => k.keyword === keyword)?.url : null;
  const round = (q: { query: string; clicks: number; impressions: number; ctr: number; position: number }) => ({ ...q, position: Math.round(q.position * 10) / 10 });
  return {
    start: data.range.start,
    end: data.range.end,
    page: page ? { clicks: page.clicks, impressions: page.impressions, ctr: page.ctr, position: Math.round(page.position * 10) / 10 } : null,
    queries: mine.map(round).sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions),
    keywordPages: rank && rankUrl ? [{ url: rankUrl, clicks: rank.clicks, impressions: rank.impressions, position: Math.round(rank.position * 10) / 10 }] : [],
  };
}

export const measure = memo(({ id, url, keyword }: Target, domain: string, country: string, site: string | null, seq: number): ResultRow => {
  const bench = benchmark(keyword, database(country).code, domain);
  const got = facts(url, keyword, domain, seq, bench);
  const page = "page" in got ? got.page : null;
  const status = "page" in got ? 200 : got.status;
  const error = "page" in got ? null : got.error;
  const stored: StoredBenchmark = { v: 2, serp: bench, serpError: null, gsc: site ? searchConsole(url, keyword, domain, country, site) : null, gscError: null };
  const ideas = generateIdeas({ url, keyword, domain, facts: page, use: page?.kw ?? null, fetchError: error, fetchStatus: status, bench: stored });
  return { target_id: id, url, keyword, fetch_status: status, fetch_error: error, page, benchmark: stored, ideas, priority: priorityScore(stored, ideas) };
}, 400);
