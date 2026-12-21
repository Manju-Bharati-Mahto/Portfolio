import { hash, rng } from "./nerveseo-engine-random.ts";
import { AppError } from "./nerveseo-format.ts";
import { inspectPage, linkFlags, touchFor } from "./nerveseo-optimizer-crawl-rules.ts";
import { CrawlQueue, MAX_DEPTH, normalizeStartUrl, registrableDomain, timeCapFor } from "./nerveseo-optimizer-crawl-scope.ts";
import { scorePage } from "./nerveseo-optimizer-crawl-score.ts";
import { summarizeCrawl } from "./nerveseo-optimizer-crawl-summary.ts";
import type { Block, CrawlEvent, CrawlRecord, CrawlStatus, LinkStatus, PageResult, Skip } from "./nerveseo-optimizer-crawl-types.ts";
import { articleFor } from "./nerveseo-optimizer-writer.ts";
import { hasFault, siteNodes, type SiteNode } from "./nerveseo-site-audit-site.ts";

/**
 * The live crawler without a network. The pages come from the same invented websites as Site Audit; the
 * checks, the flags and the scores are the real ones. Each step says how long to wait before the next one,
 * so that the screen can play it like a live crawl.
 */
export interface CrawlStep {
  event: CrawlEvent;
  wait: number;
}

const SHARE = { noMeta: 0.18, longTitle: 0.2, noAlt: 0.3, emptyAlt: 0.12, generic: 0.28, secondH1: 0.08, skip: 0.14, thin: 0.12, insecure: 0.08, noCanonical: 0.5, slow: 0.07, dead: 0.16 };
const SEQ = 10;
const LINKS_PER_PAGE = 15;

interface Built {
  title: string;
  description: string;
  robots: string;
  canonical: string;
  blocks: Block[];
  markdown: string;
  words: number;
  h1s: string[];
}

function buildPage(node: SiteNode, all: SiteNode[], origin: string, domain: string, siteName: string): Built {
  const bad = (k: keyof typeof SHARE) => hasFault(domain, node.path, `live-${k}`, SHARE[k], SEQ);
  const r = rng(`live:${domain}${node.path}`);
  const about = node.kind === "home" ? siteName : node.name;
  const url = origin + node.path;
  const title = node.kind === "home" ? siteName : bad("longTitle") ? `${node.name} - everything you need to know before you decide | ${siteName}` : `${node.name} | ${siteName}`;
  const description = bad("noMeta") ? "" : `${about} at ${siteName}: what it is, who it is for, how it works and what to do next. Read the details, the dates and the contact points on one page.`.slice(0, 155);
  const robots = node.hidden === "noindex" ? "noindex, follow" : "";
  const blocks: Block[] = [];
  const md: string[] = [];
  let words = 0;
  const add = (b: Omit<Block, "id">) => {
    const block = { id: `b${blocks.length}`, ...b };
    blocks.push(block);
    return block;
  };
  const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
  const para = (text: string) => {
    const n = count(text);
    words += n;
    md.push(text, "");
    return add({ tag: "p", text, words: n, segs: [{ t: text }] });
  };
  const head = (level: 1 | 2 | 3, text: string) => {
    md.push(`${"#".repeat(level)} ${text}`, "");
    words += count(text);
    return add({ tag: `h${level}`, level, text });
  };
  const link = (text: string, href: string, parent?: string) => add({ tag: "a", text, href, ...(parent ? { parent } : {}) });

  add({ tag: "title", text: title });
  add({ tag: "meta", text: description });
  add({ tag: "head", text: `lang="${node.lang ?? "en"}" · viewport set · robots: ${robots || "index, follow (default)"} · canonical: ${bad("noCanonical") ? "none" : url}` });
  head(1, node.kind === "home" ? `Welcome to ${siteName}` : node.name);
  const children = all.filter((n) => n.parent === node.path && n.path !== node.path);
  const mates = all.filter((n) => n.parent === node.parent && n !== node && !n.hidden).slice(0, 40);
  const passages = articleFor(about.toLowerCase(), url, bad("thin") ? 1 : r.int(6, 9));
  passages.forEach((p, i) => {
    if (i > 0) head(i === 2 && bad("skip") ? 3 : 2, p.heading);
    const body = para(p.text.join(" "));
    if (i === 0) {
      const src = `${origin}/media/${hash(node.path) % 900}-cover.webp`;
      const alt = bad("noAlt") ? null : bad("emptyAlt") ? "" : `${about} at ${siteName}`;
      add({ tag: "img", text: alt ?? "", alt, src });
      md.push(`![${alt ?? ""}](${src})`, "");
    }
    const near = mates.length ? mates[(hash(node.path) + i) % mates.length] : undefined;
    if (near) {
      const text = i === 1 && bad("generic") ? "Read more" : near.name;
      const b = body;
      b.segs = [{ t: `${b.text} ` }];
      const a = link(text, origin + near.path, b.id);
      b.segs.push({ t: text, a: a.id });
      md.push(`[${text}](${origin}${near.path})`, "");
    }
    if (p.list && i % 2 === 1) for (const item of p.list) {
      words += count(item);
      add({ tag: "li", text: item, words: count(item), ordered: p.ordered, segs: [{ t: item }] });
      md.push(`- ${item}`);
    }
    if (p.list && i % 2 === 1) md.push("");
    if (p.table) {
      add({ tag: "table", text: p.heading, rows: p.table });
      md.push(...p.table.map((row, n) => (n === 0 ? `| ${row.join(" | ")} |\n| ${row.map(() => "---").join(" | ")} |` : `| ${row.join(" | ")} |`)), "");
    }
  });
  if (bad("secondH1")) head(1, "Apply today");
  if (children.length) {
    head(2, node.kind === "home" ? "Explore" : "In this section");
    for (const c of children.slice(0, 14)) link(c.name, origin + c.path);
  }
  const gone = all.find((n) => n.answer && "status" in n.answer && n.answer.status === 404);
  if (bad("dead") && gone) link(gone.name, origin + gone.path);
  if (bad("insecure")) link("Our partner portal", `http://partners.${domain}/`);
  link("Follow us", "https://social.example/riverside");
  return { title, description, robots, canonical: bad("noCanonical") ? "" : url, blocks, markdown: md.join("\n"), words, h1s: blocks.filter((b) => b.tag === "h1").map((b) => b.text) };
}

const nameOf = (domain: string) => domain.split(".")[0].replace(/(university|college|online)/g, " $1").replace(/[-_]+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase());

/** Checks the address like the real form does. */
export function startAddress(input: string): string {
  const url = normalizeStartUrl(input);
  if (!url) throw new AppError("Enter a valid website URL.");
  return url;
}

export function* crawlSteps(id: string, input: string, maxPages: number, startedAt: string): Generator<CrawlStep> {
  const startUrl = startAddress(input);
  const domain = registrableDomain(startUrl)!;
  const origin = new URL(startUrl).origin;
  const siteName = nameOf(domain);
  const all = siteNodes(domain);
  const nodeAt = (url: string): SiteNode => {
    const u = new URL(url);
    const path = u.pathname + u.search;
    return all.find((n) => n.path === path || n.path === `${path}/`) ?? { path, name: (path.split("/").filter(Boolean).pop() ?? siteName).replace(/\.[a-z]+$/, "").replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase()), parent: "/", depth: 1, kind: "page" };
  };
  yield { event: { type: "start", id, startUrl, domain, maxPages, maxDepth: MAX_DEPTH, crawlDelayMs: 500, robots: "found", startedAt, timeCapMs: timeCapFor(maxPages) }, wait: 500 };
  const queue = new CrawlQueue(domain, MAX_DEPTH);
  queue.offer(startUrl, 0, null);
  const checked = new Set<string>();

  const statusOf = (href: string): LinkStatus => {
    const base: LinkStatus = { url: href, status: 200, redirects: 0, finalUrl: href, error: null, ms: 90 + (hash(`ms:${href}`) % 420), method: "HEAD" };
    if (registrableDomain(href) !== domain || new URL(href).origin !== origin) return /partners\./.test(href) ? { ...base, status: null, finalUrl: null, error: "The connection timed out" } : base;
    const n = nodeAt(href);
    if (!n.answer) return checked.has(href) ? { ...base, method: "known" } : base;
    if ("blocked" in n.answer) return { ...base, status: null, finalUrl: null, ms: null, method: "skipped", note: "Not checked: robots.txt disallows it" };
    if (n.answer.status === 404 || n.answer.status === 500) return { ...base, status: n.answer.status, method: "GET" };
    const next = nodeAt(origin + ("to" in n.answer ? n.answer.to : "/"));
    return { ...base, redirects: next.answer && "to" in next.answer ? 2 : 1, finalUrl: origin + (next.answer && "to" in next.answer ? next.answer.to : next.path) };
  };

  let index = 0;
  while (index < maxPages) {
    const at = queue.take();
    if (!at) return;
    const node = nodeAt(at.url);
    if (node.answer && "blocked" in node.answer) {
      yield { event: { type: "skip", skip: { url: at.url, reason: "Disallowed by robots.txt" } }, wait: 60 };
      continue;
    }
    yield { event: { type: "fetching", url: at.url, depth: at.depth, done: index }, wait: 320 + (hash(at.url) % 260) };
    const slow = hasFault(domain, node.path, "live-slow", SHARE.slow, SEQ);
    const ttfbMs = slow ? 1850 + (hash(at.url) % 900) : 120 + (hash(at.url) % 480);
    const base = { index, url: at.url, depth: at.depth, from: at.from, timing: { ttfbMs, totalMs: ttfbMs + 90 + (hash(`t:${at.url}`) % 240) }, contentType: "text/html" };
    if (node.answer) {
      if ("to" in node.answer) {
        const to = origin + node.answer.to;
        const known = !queue.offer(to, at.depth, at.from);
        yield { event: { type: "skip", skip: { url: at.url, reason: `Redirects to ${to}${known ? ", which was already crawled" : ", which is now in the queue"}` } }, wait: 60 };
        continue;
      }
      const status = "status" in node.answer ? node.answer.status : 500;
      yield { event: { type: "page", page: { ...base, finalUrl: at.url, status, redirects: 0, title: "", words: null, blocks: [], error: `HTTP ${status}` } }, wait: 120 };
      yield { event: { type: "flag", page: index, flag: { rule: "http-error", severity: "critical", label: `HTTP ${status}: ${at.url}`, blockId: null } }, wait: 60 };
      yield { event: { type: "score", page: index, score: { score: null, status: null, keyword: "", top: [], counts: null }, linksChecked: 0 }, wait: 300 };
      index++;
      continue;
    }
    checked.add(at.url);
    const page = buildPage(node, all, origin, domain, siteName);
    yield { event: { type: "page", page: { ...base, finalUrl: at.url, status: 200, redirects: 0, title: page.title, words: page.words, blocks: page.blocks, error: null } }, wait: 160 };
    const flags = inspectPage({ url: at.url, status: 200, title: page.title, metaDescription: page.description, lang: node.lang ?? "en", viewport: true, noindex: !!page.robots, robots: page.robots, canonical: page.canonical || null, h1Count: page.h1s.length, words: page.words, ttfbMs }, page.blocks);
    let links = 0;
    for (const b of page.blocks) {
      const status = b.tag === "a" && b.href && links < LINKS_PER_PAGE ? statusOf(b.href) : null;
      if (status) links++;
      const own = [...flags.filter((f) => f.blockId === b.id), ...(status ? linkFlags(b.id, status) : [])];
      if (b.tag === "a" && !own.length && !status) continue;
      for (const flag of own) yield { event: { type: "flag", page: index, flag }, wait: 0 };
      yield { event: { type: "touch", page: index, touch: touchFor(b, own, status) }, wait: own.length ? 70 : 24 };
    }
    for (const flag of flags.filter((f) => f.blockId === null)) yield { event: { type: "flag", page: index, flag }, wait: 0 };
    const added: { url: string; depth: number; from: number }[] = [];
    if (at.depth < MAX_DEPTH) for (const b of page.blocks) {
      const q = b.tag === "a" && b.href ? queue.offer(b.href, at.depth + 1, index) : null;
      if (q) added.push({ url: q.url, depth: q.depth, from: index });
    }
    if (added.length) yield { event: { type: "queue", added, queued: queue.size }, wait: 0 };
    const score = scorePage({ url: at.url, title: page.title, metaDescription: page.description, canonical: page.canonical || null, robots: page.robots, schema: "", markdown: page.markdown, h1: page.h1s[0] });
    yield { event: { type: "score", page: index, score, linksChecked: links }, wait: 260 };
    index++;
  }
}

export function stopReasonFor(pages: number, maxPages: number, stopped: boolean) {
  if (stopped) return "Stopped before finishing";
  if (pages >= maxPages) return `Page limit reached (${maxPages})`;
  return pages <= 1 ? "No crawlable internal links were found on the start page" : "Every reachable URL within depth 3 was crawled";
}

/** Runs a whole crawl at once, for the stored example. */
export function runCrawl(id: string, input: string, maxPages: number, at: Date, seconds: number): CrawlRecord {
  const pages: PageResult[] = [];
  const skips: Skip[] = [];
  for (const { event: e } of crawlSteps(id, input, maxPages, at.toISOString())) {
    if (e.type === "page") pages.push({ ...e.page, touches: [], flags: [], score: null, linksChecked: 0 });
    else if (e.type === "touch") pages[e.page].touches.push(e.touch);
    else if (e.type === "flag") pages[e.page].flags.push(e.flag);
    else if (e.type === "score") [pages[e.page].score, pages[e.page].linksChecked] = [e.score, e.linksChecked];
    else if (e.type === "skip") skips.push(e.skip);
  }
  return recordOf({ id, input, maxPages, pages, skips, status: "done", createdAt: at, finishedAt: new Date(at.getTime() + seconds * 1000) });
}

export function recordOf(c: { id: string; input: string; maxPages: number; pages: PageResult[]; skips: Skip[]; status: Extract<CrawlStatus, "done" | "cancelled">; createdAt: Date; finishedAt: Date }): CrawlRecord {
  const startUrl = startAddress(c.input);
  return { id: c.id, startUrl, domain: registrableDomain(startUrl)!, status: c.status, maxPages: c.maxPages, pages: c.pages, skips: c.skips, summary: summarizeCrawl(c.pages, c.skips, c.finishedAt.getTime() - c.createdAt.getTime(), stopReasonFor(c.pages.length, c.maxPages, c.status === "cancelled")), createdAt: c.createdAt.toISOString(), finishedAt: c.finishedAt.toISOString() };
}
