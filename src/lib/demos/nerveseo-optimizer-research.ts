import { serp } from "./nerveseo-engine-domains.ts";
import { expandSeed, keywordMetrics } from "./nerveseo-engine-keywords.ts";
import { hash, rng } from "./nerveseo-engine-random.ts";
import { AppError, database, tryRootDomain } from "./nerveseo-format.ts";
import { siteDomainOf } from "./nerveseo-optimizer-context.ts";
import { competitorFormat } from "./nerveseo-optimizer-intent.ts";
import { normalizeUrl } from "./nerveseo-optimizer-crawl-scope.ts";
import { parseDraft } from "./nerveseo-optimizer-parse.ts";
import { articleFor, isStudy, markdownOf } from "./nerveseo-optimizer-writer.ts";
import { siteNodes } from "./nerveseo-site-audit-site.ts";
import { capFirst } from "./nerveseo-optimizer-checks-util.ts";
import type { CompetitorPage, Draft, DraftMeta, KeywordData, LinkCheck, LiveCheck, Research } from "./nerveseo-optimizer-types.ts";

/**
 * What the optimizer looks up outside the draft: search results, ranking pages, link statuses, the live
 * page and sitemaps. In the demo the answers come from the same invented search market as the keyword
 * tools, so a keyword has the same results here and in Keyword Overview.
 */

export type ResearchInput = { keyword: string; db?: string; competitors?: string[]; ownDomain?: string | null };
export const researchInputOf = (d: Pick<Draft, "keyword" | "url" | "meta">): ResearchInput => ({ keyword: d.keyword, db: d.meta.db, competitors: d.meta.competitors, ownDomain: siteDomainOf(d) });

/** Words people type about things they buy. They make no sense next to a course or a degree. */
const SHOP = /\b(simple|portable|used|deals?|buy|cheap|cheapest|custom|professional|affordable|luxury|modern|vintage|small|large|mini|electric|organic|handmade|for sale|wholesale|rental|kit|set|diy|logo|delivery|coupon|under 100|brands?|for kids|for men|for women|for seniors|types|images|open now|near by|at home|subscription|software|app|template|book|company|services|alternatives|pros and cons|quotes|history|chart|price|lightweight|waterproof|free|new|facts|forum|video|pdf|statistics|meaning|definition)\b/;
const DEAD = (url: string) => hash(`dead:${url}`) % 9 === 0;

function readPage(keyword: string, url: string, title: string, position: number | null): CompetitorPage {
  const domain = tryRootDomain(new URL(url).hostname) ?? new URL(url).hostname;
  const r = rng(`comp:${url}:${keyword}`);
  const base: CompetitorPage = { url, domain, position, title, metaDescription: "", h1: "", headings: [], words: 0, format: null, hasFaq: false, tables: 0, lists: 0, images: 0, hasVideo: false, schemaTypes: [], questions: [], text: "", error: null };
  if (position == null && DEAD(url)) return { ...base, error: "HTTP 403: the site refused the request" };
  const parts = articleFor(keyword, url, r.int(5, 8));
  const asked = r.chance(0.5) ? questionsFor(keyword).slice(0, 4) : [];
  const h1 = title.split(/\s[|-]\s/)[0];
  const headings = [{ level: 1, text: h1 }, ...parts.map((p) => ({ level: 2, text: p.heading })), ...(asked.length ? [{ level: 2, text: "Frequently asked questions" }, ...asked.map((q) => ({ level: 3, text: q }))] : [])];
  const tables = parts.filter((p) => p.table).length;
  const lists = parts.filter((p) => p.list).length;
  const words = 140 * parts.length + r.int(120, 900);
  return {
    ...base,
    h1,
    metaDescription: `${capFirst(keyword)}: ${parts.slice(1, 4).map((p) => p.heading.toLowerCase()).join(", ")} and more.`,
    headings,
    words,
    tables,
    lists,
    format: competitorFormat({ title, headings, tables, lists, words }),
    hasFaq: asked.length > 0,
    images: r.int(1, 9),
    hasVideo: r.chance(0.25),
    schemaTypes: r.sample(["Article", "BreadcrumbList", "FAQPage", "Organization", "WebPage"], 3),
    questions: asked,
    text: parts.flatMap((p) => [p.heading, ...p.text, ...(p.list ?? []), ...(p.table ?? []).flat()]).join("\n- "),
  };
}

const questionsFor = (keyword: string) => {
  const k = keyword.toLowerCase();
  const own = isStudy(keyword)
    ? [`What is ${k}?`, `Which documents are required for ${k}?`, `Which entrance exams are accepted for ${k}?`, `What is the last date for ${k}?`, `Can I get a scholarship for ${k}?`, `How are candidates selected for ${k}?`]
    : [`What is ${k}?`, `How do I choose ${k}?`, `How much does ${k} cost?`, `What are the types of ${k}?`, `What are the alternatives to ${k}?`, `Is ${k} worth it?`];
  return own.map(capFirst);
};

export function runResearch(input: ResearchInput, at = new Date()): Research {
  if (!input.keyword.trim()) throw new AppError("Set a primary keyword first.");
  const keyword = input.keyword.toLowerCase().trim();
  const db = database(input.db ?? "US").code;
  const own = input.ownDomain ?? null;
  const notes: string[] = [];
  const top = serp(keyword, db, { depth: 20 }).filter((x) => !own || !(x.domain === own || x.domain.endsWith(`.${own}`)));
  const targets: { url: string; title: string; position: number | null }[] = top.slice(0, 6).map((x) => ({ url: x.url, title: x.title, position: x.position }));
  for (const raw of input.competitors ?? []) {
    const url = normalizeUrl(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (url && !targets.some((t) => t.url.replace(/\/$/, "") === url.replace(/\/$/, ""))) targets.push({ url, title: `${capFirst(keyword)} | ${new URL(url).hostname.replace(/^www\./, "")}`, position: null });
  }
  const competitors = targets.slice(0, 10).map((t) => readPage(keyword, t.url, t.title, t.position));
  const failed = competitors.filter((c) => c.error);
  if (failed.length) notes.push(`${failed.length} competitor page(s) could not be crawled (${failed[0].error}).`);
  const m = keywordMetrics(keyword, db);
  const ideas = expandSeed(keyword).candidates.filter((c) => c.keyword !== keyword && c.keyword.includes(keyword.split(" ")[0]) && !(isStudy(keyword) && SHOP.test(c.keyword)));
  const r = rng(`ac:${keyword}`);
  const keywordData: KeywordData = { source: "dataforseo", keyword, db, volume: m.volume, kd: m.kd, cpc: m.cpc, competition: m.competition, intents: m.intents, fetchedAt: at.toISOString() };
  return {
    keyword,
    db,
    serpSource: "serp",
    features: [...new Set([...m.serpFeatures, "people_also_ask"])],
    paa: questionsFor(keyword),
    related: r.sample(ideas.filter((c) => c.kind !== "question").map((c) => c.keyword), 8),
    autocomplete: r.sample(ideas.map((c) => c.keyword), 24),
    competitors,
    fetchedAt: at.toISOString(),
    notes,
    gsc: null,
    keywordData,
  };
}

/** Status of every outbound link of a draft, up to 40. */
export function checkLinks(draft: Draft, at = new Date()): LinkCheck {
  const doc = parseDraft(draft.body, siteDomainOf(draft));
  const urls = [...new Set(doc.links.map((l) => l.url).filter((u) => /^https?:\/\//i.test(u)))].slice(0, 40);
  return { checkedAt: at.toISOString(), results: urls.map((url) => ({ url, status: /old|2024|draft/i.test(url) || DEAD(url) ? 404 : 200, error: null })) };
}

export function checkLive(draft: Draft, at = new Date()): LiveCheck {
  const url = normalizeUrl(draft.url);
  if (!url) throw new AppError("Set the article's URL first (Technical SEO tab).");
  const out = draft.status === "published";
  const r = rng(`live:${url}`);
  return {
    checkedAt: at.toISOString(),
    url,
    status: out ? 200 : 404,
    noindex: out && /noindex/.test(draft.meta.robots ?? ""),
    xRobots: null,
    canonical: out ? (draft.meta.canonical ?? url) : null,
    robotsAllowed: true,
    title: out ? draft.title : "Page not found",
    error: null,
    pagespeed: out ? { performance: r.int(71, 94), lcp: r.int(1700, 2900), cls: Math.round(r.range(0.01, 0.12) * 100) / 100, inp: r.int(90, 240) } : null,
  };
}

const addressOf = (input: string, what: string) => {
  const url = normalizeUrl(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
  if (!url || !new URL(url).hostname.includes(".")) throw new AppError(what);
  return new URL(url);
};

/** The pages that a site's sitemap lists. */
export function loadSitemap(input: string): NonNullable<DraftMeta["sitePages"]> {
  const url = addressOf(input, "Enter a valid sitemap URL.");
  if (!/\.xml$/i.test(url.pathname) && !/sitemap/i.test(url.pathname)) throw new AppError("That URL is not a valid XML sitemap.");
  return siteNodes(url.hostname.replace(/^www\./, ""))
    .filter((n) => !n.answer && !n.hidden && !n.path.includes("?"))
    .slice(0, 160)
    .map((n) => ({ url: `${url.origin}${n.path}`, title: n.name }));
}

const wordsOf = (url: URL) => decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() ?? "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " ").trim();

/** An existing page as a new draft. */
export function importPage(input: string, keyword: string) {
  const url = addressOf(input, "Enter a valid http(s) URL.");
  const about = (wordsOf(url) || keyword).toLowerCase();
  const name = capFirst(about);
  const parts = articleFor(about, url.href, 5);
  const body = [`# ${name}`, "", `${name} explained: who can apply or buy, what it costs and what to check first.`, "", parts.map((p) => markdownOf(p)).join("\n\n")].join("\n");
  return { url: url.href, title: `${name} | ${url.hostname.replace(/^www\./, "")}`, metaDescription: "", canonical: url.href, robots: "index, follow", slug: url.pathname.split("/").filter(Boolean).pop() ?? "", body };
}
