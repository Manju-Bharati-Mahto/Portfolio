import { hash, rng, unit, type Rng } from "./nerveseo-engine.ts";
import { hasFault, siteNodes, siteSize, type SiteNode } from "./nerveseo-site-audit-site.ts";
import { passesMasks } from "./nerveseo-site-audit-url.ts";
import type { AuditConfig, CrawlLink, CrawlOutput, CrawlPage, CwvSummary, ExternalCheck, HtmlFacts, PageData, PageHeaders, PsiMetric, PsiPage, ResourceCheck, SiteFacts } from "./nerveseo-site-audit-types.ts";
import { cwvStatus } from "./nerveseo-site-audit-checks.ts";

/** What is needed to play the same crawl again and get the same result. */
export interface CrawlPlan {
  domain: string;
  siteName: string;
  config: AuditConfig;
  /** Number of this crawl, from 1. The site changes a little from one to the next. */
  seq: number;
  startedAt: string;
  durationMs: number;
  /** Set when somebody stopped it after this many pages */
  stoppedAt: number | null;
}

/** How common each fault is, as a share of the pages. Small numbers: a site that people look after. */
const SHARE = {
  noDescription: 0.05, shortDescription: 0.06, longDescription: 0.07, noH1: 0.025, manyH1: 0.05, shortTitle: 0.05, longTitle: 0.08, titleIsH1: 0.07, fewWords: 0.06, littleText: 0.05,
  noAlt: 0.16, noCanonical: 0.05, noOg: 0.12, noTwitter: 0.2, noSchema: 0.3, badSchema: 0.012, emptyAnchor: 0.07, slow: 0.05, verySlow: 0.008, mixed: 0.012, httpLink: 0.025, plain: 0.015, noLang: 0.01,
  nofollow: 0.02, scripts: 0.02, sameTitle: 0.012, sameText: 0.006, badImage: 0.01, deadLink: 0.02, oldLink: 0.06, deadExternal: 0.012, serverError: 0.004, canonicalOther: 0.015,
};
const EXTERNAL = ["https://www.examboard.example/notices/", "https://www.scholarhub.example/guide", "https://maps.example/place", "https://social.example/page", "https://video.example/channel", "https://careers.example/report-2025"];
const DEAD_EXTERNAL = "https://www.oldpartner.example/programme";

const headers = (gzip: boolean, modified: string): PageHeaders => ({ hsts: "max-age=31536000", csp: null, xcto: "nosniff", xfo: "SAMEORIGIN", referrer: "strict-origin-when-cross-origin", encoding: gzip ? "br" : null, xRobots: null, server: null, cacheControl: "public, max-age=600", lastModified: modified, linkCanonical: null });
const emptyData = (over: Partial<PageData>): PageData => ({ error: null, source: "link", foundOn: null, redirectChain: [], redirectLoop: false, blocked: null, ttfbMs: null, transferBytes: null, truncated: false, headers: null, html: null, ...over });

const pad = (text: string, min: number, extra: string) => (text.length >= min ? text : `${text} ${extra}`.trim());

function htmlFor(plan: CrawlPlan, node: SiteNode, url: string, base: string, r: Rng, links: CrawlLink[]): HtmlFacts {
  const { domain, siteName, seq } = plan;
  const bad = (fault: keyof typeof SHARE) => hasFault(domain, node.path, fault, SHARE[fault], seq);
  const brand = ` | ${siteName}`;
  const home = node.kind === "home";
  let title = home ? `${siteName}: programmes, admissions and campus` : pad(`${node.name}${brand}`, 34, "official page");
  if (!home && /example$/.test(domain)) title = pad(`${node.name}${brand}`, 34, "for growing teams");
  if (bad("longTitle")) title = `${node.name}: eligibility, fees, dates, documents, contacts and everything else${brand}`;
  if (bad("shortTitle")) title = node.name.slice(0, 24);
  if (bad("sameTitle")) title = `${siteName} - official website and information`;
  let description: string | null = pad(`${node.name} at ${siteName}. Read the details, the dates that matter and who to ask.`, 90, "Updated by our team every term.").slice(0, 158);
  if (bad("longDescription")) description = `${description} This page also lists the fees, the documents, the contact hours, the steps of the process and the answers to common questions.`;
  if (bad("shortDescription")) description = `${node.name}.`;
  if (bad("noDescription") && !home) description = null;
  let h1 = bad("titleIsH1") ? [title] : [node.name === "Home" ? siteName : node.name];
  if (bad("manyH1")) h1 = [...h1, "Related", "Contact us"];
  if (bad("noH1") && !home) h1 = [];
  const words = bad("fewWords") ? 60 + (hash(node.path) % 120) : node.kind === "article" ? r.int(520, 1450) : node.kind === "hub" ? r.int(230, 520) : r.int(260, 900);
  const internal = links.filter((l) => l.internal);
  const external = links.filter((l) => !l.internal);
  const images = home ? 18 : r.int(1, 9);
  const noAlt = bad("noAlt") ? r.int(1, Math.max(1, images)) : 0;
  const types = home ? ["Organization", "WebSite"] : node.kind === "article" ? ["BlogPosting", "BreadcrumbList"] : /^\/(programs|courses)\/.+/.test(node.path) ? ["Course", "BreadcrumbList"] : ["BreadcrumbList"];
  const schema = home || !bad("noSchema");
  const canonical = bad("noCanonical") ? null : bad("canonicalOther") && node.parent ? `${base}${node.parent}` : url;
  const hreflang = node.lang ? ["en", "hi", "fr", "ar"].filter((l) => !(node.lang === "ar" && l === "fr")).map((l) => ({ lang: l, href: `${base}/international/${l === "en" ? "" : `${l}/`}`, raw: `${base}/international/${l === "en" ? "" : `${l}/`}` })) : [];
  return {
    title, titleCount: 1, description, descriptionCount: description ? 1 : 0, h1, h2: ["Overview", "What you get", "Questions and answers"].slice(0, r.int(1, 3)),
    canonical, canonicals: canonical ? [canonical] : [], canonicalHeader: null,
    metaRobots: node.hidden === "noindex" ? "noindex, follow" : "", noindex: node.hidden === "noindex", nofollow: false,
    hreflang, lang: bad("noLang") ? null : (node.lang ?? "en"), viewport: "width=device-width, initial-scale=1", charset: "utf-8", doctype: true, metaRefresh: null,
    wordCount: words, textRatio: bad("littleText") ? 4 + (hash(node.path) % 50) / 10 : 12 + r.range(0, 22),
    contentHash: bad("sameText") ? hash(`same:${domain}`).toString(16).padStart(16, "0") : `${hash(domain + node.path).toString(16)}${hash(`v:${node.path}:${Math.floor((seq + hash(node.path)) / 9)}`).toString(16)}`.padStart(16, "0"),
    internalLinks: internal.length, externalLinks: external.length, uniqueInternal: new Set(internal.map((l) => l.target)).size, uniqueExternal: new Set(external.map((l) => l.target)).size,
    nofollowInternal: internal.filter((l) => l.nofollow).length, nofollowExternal: external.filter((l) => l.nofollow).length, emptyAnchors: links.filter((l) => !l.anchor).length,
    httpLinks: bad("httpLink") ? r.int(1, 4) : 0, images, imagesMissingAlt: noAlt, missingAltSamples: noAlt ? [`/media/${hash(node.path) % 900}-banner.webp`] : [],
    scripts: bad("scripts") ? r.int(26, 34) : r.int(6, 14), stylesheets: r.int(2, 6), iframes: node.path.includes("tour") ? 1 : 0,
    jsonLd: { count: schema ? types.length : 0, types: schema ? types : [], errors: schema && bad("badSchema") ? ["BreadcrumbList: itemListElement is missing"] : [] }, microdata: [],
    og: bad("noOg") ? { title } : { title, image: `${base}/media/share.png`, url }, twitter: bad("noTwitter") ? {} : { card: "summary_large_image" },
    mixedContent: bad("mixed") ? [`http://www.${domain}/media/seal.png`] : [], frames: false, flash: false, amp: false,
  };
}

function linksOf(plan: CrawlPlan, node: SiteNode, all: SiteNode[], children: Map<string, SiteNode[]>, byPath: Map<string, SiteNode>, sourceId: number, base: string): CrawlLink[] {
  const bad = (fault: keyof typeof SHARE) => hasFault(plan.domain, node.path, fault, SHARE[fault], plan.seq);
  const out: CrawlLink[] = [];
  const to = (n: SiteNode | undefined, anchor?: string, nofollow = false) => {
    if (n) out.push({ sourceId, target: base + n.path, anchor: anchor ?? n.name, internal: true, nofollow, rel: nofollow ? "nofollow" : "", kind: "a" });
  };
  const ext = (target: string, anchor: string, nofollow = false) => out.push({ sourceId, target, anchor, internal: false, nofollow, rel: nofollow ? "nofollow noopener" : "noopener", kind: "a" });
  to(all[0], plan.siteName);
  for (const hub of all) if (hub.kind === "hub") to(hub);
  for (const p of ["/about/contact/", "/about/careers/", "/about/privacy-policy/", "/international/"]) to(byPath.get(p));
  if (node.kind === "home") for (const p of ["/search/", "/account/login/"]) to(byPath.get(p));
  if (node.parent && node.kind !== "hub") to(byPath.get(node.parent), "Back to overview");
  for (const c of children.get(node.path) ?? []) if (!c.answer || node.kind !== "hub" || ("status" in c.answer && c.answer.status === 302) || c.path.includes("2024")) to(c);
  // "Related" links between neighbours in the same list, so that most pages have more than one way in.
  const mates = node.parent ? (children.get(node.parent) ?? []).filter((m) => !m.answer && !m.hidden) : [];
  const at = mates.indexOf(node);
  if (at >= 0 && mates.length > 3 && node.depth < 3) for (const k of [1, 2]) to(mates[(at + k) % mates.length]);
  if (node.lang) for (const l of ["", "hi/", "fr/", "ar/"]) to(byPath.get(`/international/${l}`));
  const odd = (status: number) => all.filter((n) => n.answer && "status" in n.answer && n.answer.status === status);
  if (bad("deadLink")) to(odd(404)[hash(node.path) % 2]);
  if (bad("oldLink")) to(odd(301)[hash(node.path) % 3]);
  if (bad("emptyAnchor")) to(all[1], "");
  if (bad("nofollow")) to(byPath.get("/about/contact/"), "Contact", true);
  ext(EXTERNAL[3], "Follow us", true);
  if (unit(`ext:${node.path}`) < 0.3) ext(EXTERNAL[hash(node.path) % EXTERNAL.length], "Read more");
  if (bad("deadExternal")) ext(DEAD_EXTERNAL, "Our partner");
  return out;
}

function siteFacts(plan: CrawlPlan, pages: CrawlPage[], exhausted: boolean, base: string): SiteFacts {
  const { domain, config } = plan;
  const host = new URL(base).host;
  const inMap = pages.filter((p) => p.inSitemap).length;
  const sitemap = `${base}/sitemap.xml`;
  const whole = plan.stoppedAt == null;
  const robots = `User-agent: *\nDisallow: /search/\nDisallow: /account/\n\nSitemap: ${sitemap}`;
  return {
    host, origin: base,
    homepage: { url: `https://${domain}/`, finalUrl: `${base}/`, status: 200, chain: [{ url: `https://${domain}/`, status: 301 }] },
    robots: { url: `${base}/robots.txt`, status: 200, found: true, bytes: robots.length, sitemaps: [sitemap], crawlDelay: null, error: null, excerpt: robots },
    sitemaps: [{ url: sitemap, status: 200, kind: "urlset", urls: inMap, bytes: 480 + inMap * 142, errors: [], fromRobots: true }],
    sitemapUrlCount: inMap,
    llms: { url: `${base}/llms.txt`, status: 404, found: false, bytes: 0, firstLine: null, problems: [] },
    https: { supported: true, error: null, httpRedirects: true, httpStatus: 301, httpLocation: `${base}/` },
    tls: { protocol: "TLSv1.3", validTo: new Date(Date.parse(plan.startedAt) + (41 + (hash(domain) % 40)) * 86_400_000).toISOString(), issuer: "Demo Certificate Authority", subject: `*.${domain}`, error: null },
    www: { altHost: domain, status: 301, location: `${base}/`, ok: true, note: `${domain} redirects to ${host}` },
    scopeNote: config.subdomains ? `All hosts of ${domain}` : `${domain} (and www.)`,
    frontierExhausted: exhausted, probed: whole, throttled: null, blockedMore: 0, externalChecked: config.checkExternal && whole ? EXTERNAL.length + 1 : 0, resourcesChecked: whole ? 64 + (hash(domain) % 60) : 0,
    effectiveDelayMs: config.delayMs, backoffEvents: 0, userAgent: `Mozilla/5.0 (${config.device === "mobile" ? "Linux; Android 14; " : ""}compatible; NerveSignalBot/1.0)`,
  };
}

/** The addresses one crawl visits, in order: inside the masks, up to the page limit. */
export function frontier(plan: Pick<CrawlPlan, "domain" | "config" | "seq">): { nodes: SiteNode[]; exhausted: boolean; base: string } {
  const base = `https://www.${plan.domain}`;
  const { config } = plan;
  const size = siteSize(plan.domain, plan.seq);
  const found = siteNodes(plan.domain).slice(0, size).filter((n) => (n.kind === "home" || passesMasks(base + n.path, config.allow, config.disallow)) && (config.source !== "sitemap" || (!n.answer && !n.hidden)) && (config.source !== "website" || n.hidden !== "orphan"));
  return { nodes: found.slice(0, config.limit), exhausted: found.length <= config.limit, base };
}

export function crawlSite(plan: CrawlPlan): CrawlOutput {
  const { domain, config, seq } = plan;
  const { nodes: every, exhausted, base } = frontier(plan);
  const nodes = plan.stoppedAt == null ? every : every.slice(0, plan.stoppedAt);
  const byPath = new Map(nodes.map((n) => [n.path, n]));
  const children = new Map<string, SiteNode[]>();
  for (const n of nodes) if (n.parent) children.set(n.parent, [...(children.get(n.parent) ?? []), n]);
  const links: CrawlLink[] = [];
  const slow = config.device === "mobile" ? 1.25 : 1;

  const pages = nodes.map((node, i): CrawlPage => {
    const id = i + 1;
    const url = base + node.path;
    const r = rng(`page:${domain}:${node.path}`);
    const bad = (fault: keyof typeof SHARE) => hasFault(domain, node.path, fault, SHARE[fault], seq);
    const source: PageData["source"] = node.kind === "home" ? "start" : config.source === "sitemap" || node.hidden === "orphan" ? "sitemap" : "link";
    const foundOn = source === "link" && node.parent ? base + node.parent : null;
    const depth = source === "sitemap" ? null : node.depth;
    const row = { id, url, finalUrl: null, depth, contentType: "text/html; charset=utf-8", inSitemap: !node.answer && !node.hidden && node.kind !== "page" ? true : (!node.answer && node.hidden !== "noindex" && unit(`map:${url}`) < 0.93) };
    const ms = Math.round((180 + r.range(0, 420) + unit(`${url}:${seq}`) * 120) * slow * (bad("verySlow") ? 8 : bad("slow") ? 2.8 : 1));
    const answer = node.answer ?? (bad("serverError") && node.depth > 1 ? { status: 500 as const } : undefined);
    if (answer && "blocked" in answer) return { ...row, status: null, contentType: null, responseMs: null, sizeBytes: null, inSitemap: false, data: emptyData({ source, foundOn, blocked: "robots" }) };
    if (answer && "to" in answer) return { ...row, finalUrl: base + answer.to, status: answer.status, contentType: null, responseMs: Math.round(ms / 3), sizeBytes: 0, inSitemap: false, data: emptyData({ source, foundOn, redirectChain: [{ url, status: answer.status }] }) };
    if (answer) return { ...row, status: answer.status, responseMs: ms, sizeBytes: 6200, data: emptyData({ source, foundOn, ttfbMs: Math.round(ms * 0.7), transferBytes: 2400, headers: headers(true, plan.startedAt) }) };
    const mine = linksOf(plan, node, nodes, children, byPath, id, base);
    links.push(...mine);
    const size = r.int(26_000, 118_000);
    return {
      ...row, finalUrl: url, status: 200, responseMs: ms, sizeBytes: size,
      data: emptyData({ source, foundOn, ttfbMs: Math.round(ms * 0.62), transferBytes: Math.round(size * 0.24), headers: headers(!bad("plain"), plan.startedAt), html: htmlFor(plan, node, url, base, r, mine) }),
    };
  });

  const live = pages.filter((p) => p.data.html);
  const resources = new Map<string, ResourceCheck>();
  for (const p of live)
    if (hasFault(domain, new URL(p.url).pathname, "badImage", SHARE.badImage, seq)) {
      const url = `${base}/media/${hash(p.url) % 900}-old.jpg`;
      resources.set(url, { url, kind: "image", status: 404, error: null, blocked: false, checked: plan.stoppedAt == null, pages: [p.id] });
    }
  const external = new Map<string, ExternalCheck>();
  if (config.checkExternal && plan.stoppedAt == null) {
    for (const url of EXTERNAL) external.set(url, { url, status: 200, error: null, code: null, finalUrl: null });
    external.set(DEAD_EXTERNAL, { url: DEAD_EXTERNAL, status: 404, error: null, code: null, finalUrl: null });
  }
  return { pages, links, resources, external, extras: new Map(), site: siteFacts(plan, pages, exhausted, base), sitemapForeign: [], stopped: plan.stoppedAt != null, durationMs: plan.durationMs };
}

const metric = (key: Parameters<typeof cwvStatus>[0], value: number): PsiMetric => ({ value, status: cwvStatus(key, value) });
/** Core Web Vitals of the start page and the pages most others link to. */
export function measureCwv(urls: string[], strategy: "mobile" | "desktop", run: string, measuredAt: string): CwvSummary {
  const heavy = strategy === "mobile" ? 1.7 : 1;
  const pages = urls.slice(0, 6).map((url): PsiPage => {
    const r = rng(`cwv:${url}:${strategy}`);
    const again = rng(`cwv:${url}:${run}`);
    const v = (lo: number, hi: number, digits = 0) => Number((r.range(lo, hi) * again.range(0.95, 1.05)).toFixed(digits));
    const lcp = v(1200, 2500) * heavy;
    const cls = v(0.01, 0.13, 3);
    const tbt = v(50, 240) * heavy;
    const fcp = v(800, 1500) * heavy;
    const si = v(1500, 3200) * heavy;
    const lab = { lcp: metric("lcp", Math.round(lcp)), cls: metric("cls", cls), tbt: metric("tbt", Math.round(tbt)), fcp: metric("fcp", Math.round(fcp)), si: metric("si", Math.round(si)) };
    const good = { good: 1, ni: 0.62, poor: 0.25 };
    const part = (m: PsiMetric, w: number) => w * good[m.status ?? "ni"];
    const score = Math.round((part(lab.lcp, 25) + part(lab.cls, 25) + part(lab.tbt, 30) + part(lab.fcp, 10) + part(lab.si, 10)) * again.range(0.93, 0.99));
    const enough = unit(`field:${url}`) < 0.7;
    const field = { lcp: metric("lcp", Math.round(lcp * 1.08)), inp: metric("inp", Math.round(v(90, 240) * heavy ** 0.4)), cls: metric("cls", Number((cls * 0.9).toFixed(3))), fcp: metric("fcp", Math.round(fcp * 1.1)), ttfb: metric("ttfb", v(300, 850)) };
    const overall = [field.lcp, field.inp, field.cls].every((m) => m.status === "good") ? "FAST" : [field.lcp, field.inp, field.cls].some((m) => m.status === "poor") ? "SLOW" : "AVERAGE";
    const origin = rng(`cwv-origin:${new URL(url).host}:${strategy}`);
    return { url, strategy, ok: true, score, lab, field: enough ? { ...field, overall } : null, origin: { lcp: metric("lcp", Math.round(origin.range(1700, 2600) * heavy ** 0.5)), inp: metric("inp", Math.round(origin.range(110, 220))), cls: metric("cls", Number(origin.range(0.03, 0.11).toFixed(2))), overall: "AVERAGE" }, fetchedAt: measuredAt };
  });
  return { status: "ok", note: null, strategy, pages, measuredAt };
}
