export type Severity = "error" | "warning" | "notice";
export const CATEGORIES = ["Crawlability", "HTTPS", "International SEO", "Performance", "Internal linking", "Markup", "Content", "Core Web Vitals"] as const;
export type Category = (typeof CATEGORIES)[number];

export type CrawlSource = "website" | "sitemap" | "both";
export type AuditConfig = {
  startUrl: string;
  limit: number;
  source: CrawlSource;
  device: "desktop" | "mobile";
  subdomains: boolean;
  allow: string[];
  disallow: string[];
  delayMs: number;
  checkExternal: boolean;
  schedule: "off" | "daily" | "weekly";
};

export type CrawlStatus = "running" | "done" | "stopped" | "failed";

export type RedirectStep = { url: string; status: number };

export type HtmlFacts = {
  title: string | null;
  titleCount: number;
  description: string | null;
  descriptionCount: number;
  h1: string[];
  h2: string[];
  canonical: string | null;
  canonicals: string[];
  canonicalHeader: string | null;
  metaRobots: string;
  noindex: boolean;
  nofollow: boolean;
  hreflang: { lang: string; href: string | null; raw: string }[];
  lang: string | null;
  viewport: string | null;
  charset: string | null;
  doctype: boolean;
  metaRefresh: string | null;
  wordCount: number;
  textRatio: number;
  contentHash: string;
  internalLinks: number;
  externalLinks: number;
  uniqueInternal: number;
  uniqueExternal: number;
  nofollowInternal: number;
  nofollowExternal: number;
  emptyAnchors: number;
  httpLinks: number;
  images: number;
  imagesMissingAlt: number;
  missingAltSamples: string[];
  scripts: number;
  stylesheets: number;
  iframes: number;
  jsonLd: { count: number; types: string[]; errors: string[] };
  microdata: string[];
  og: Record<string, string>;
  twitter: Record<string, string>;
  mixedContent: string[];
  frames: boolean;
  flash: boolean;
  amp: boolean;
};

export type PageHeaders = {
  hsts: string | null;
  csp: string | null;
  xcto: string | null;
  xfo: string | null;
  referrer: string | null;
  encoding: string | null;
  xRobots: string | null;
  server: string | null;
  cacheControl: string | null;
  lastModified: string | null;
  linkCanonical: string | null;
};

export type PageData = {
  error: string | null;
  source: "start" | "link" | "sitemap" | "redirect";
  foundOn: string | null;
  redirectChain: RedirectStep[];
  redirectLoop: boolean;
  blocked: "robots" | null;
  challenge?: boolean;
  ttfbMs: number | null;
  transferBytes: number | null;
  truncated: boolean;
  headers: PageHeaders | null;
  html: HtmlFacts | null;
  resolvedFinal?: string | null;
  resolvedStatus?: number | null;
  resolvedHops?: number;
};

export type PsiMetric = { value: number | null; status: "good" | "ni" | "poor" | null };
export type PsiPage = {
  url: string;
  strategy: "mobile" | "desktop";
  ok: boolean;
  error?: string;
  score: number | null;
  lab: { lcp: PsiMetric; cls: PsiMetric; tbt: PsiMetric; fcp: PsiMetric; si: PsiMetric };
  field: { lcp: PsiMetric; inp: PsiMetric; cls: PsiMetric; fcp: PsiMetric; ttfb: PsiMetric; overall: string | null } | null;
  origin: { lcp: PsiMetric; inp: PsiMetric; cls: PsiMetric; overall: string | null } | null;
  fetchedAt: string;
};
export type CwvSummary = {
  status: "ok" | "partial" | "unavailable" | "disabled";
  note: string | null;
  strategy: "mobile" | "desktop";
  pages: PsiPage[];
  measuredAt: string;
};

export type SiteFacts = {
  host: string;
  origin: string;
  homepage: { url: string; finalUrl: string | null; status: number | null; chain: RedirectStep[] };
  robots: { url: string; status: number | null; found: boolean; bytes: number; sitemaps: string[]; crawlDelay: number | null; error: string | null; excerpt: string };
  sitemaps: { url: string; status: number | null; kind: "urlset" | "index" | "invalid" | "missing"; urls: number; bytes: number; errors: string[]; fromRobots: boolean }[];
  sitemapUrlCount: number;
  llms: { url: string; status: number | null; found: boolean; bytes: number; firstLine: string | null; problems: string[] };
  https: { supported: boolean; error: string | null; httpRedirects: boolean | null; httpStatus: number | null; httpLocation: string | null };
  tls: { protocol: string | null; validTo: string | null; issuer: string | null; subject: string | null; error: string | null } | null;
  www: { altHost: string; status: number | null; location: string | null; ok: boolean | null; note: string };
  scopeNote: string;
  frontierExhausted: boolean;
  probed: boolean;
  throttled?: string | null;
  blockedMore: number;
  externalChecked: number;
  resourcesChecked: number;
  effectiveDelayMs: number;
  backoffEvents?: number;
  userAgent: string;
};

export type ThemeKey = "crawlability" | "https" | "international" | "cwv" | "performance" | "linking" | "markup";
export type CrawlStats = {
  byCheck: Record<string, number>;
  pagesByCheck: Record<string, number>;
  breakdown: { healthy: number; broken: number; issues: number; redirected: number; blocked: number };
  themes: Record<ThemeKey, number | null>;
  pages: number;
  htmlPages: number;
  fetched?: number;
  pagesWithErrors?: number;
  pagesWithWarnings?: number;
  durationMs: number;
};

export type LiveProgress = {
  phase: string;
  crawled: number;
  discovered: number;
  queued: number;
  limit: number;
  broken: number;
  redirects: number;
  recent: { url: string; status: number | null; ms: number | null }[];
  startedAt: string;
};

/* What one crawl brings back, before it is judged */

export type CrawlPage = {
  id: number;
  url: string;
  finalUrl: string | null;
  status: number | null;
  depth: number | null;
  contentType: string | null;
  responseMs: number | null;
  sizeBytes: number | null;
  inSitemap: boolean;
  data: PageData;
};
export type CrawlLink = { sourceId: number; target: string; anchor: string; internal: boolean; nofollow: boolean; rel?: string; kind: "a" | "img" | "script" | "css" };
export type ResourceCheck = { url: string; kind: "image" | "script" | "css" | "file"; status: number | null; error: string | null; blocked: boolean; checked: boolean; pages: number[] };
export type ExternalCheck = { url: string; status: number | null; error: string | null; code: string | null; finalUrl: string | null };
export type ExtraCheck = { url: string; status: number | null; location: string | null; error: string | null };
export type CrawlOutput = {
  pages: CrawlPage[];
  links: CrawlLink[];
  resources: Map<string, ResourceCheck>;
  external: Map<string, ExternalCheck>;
  extras: Map<string, ExtraCheck>;
  site: SiteFacts;
  sitemapForeign: string[];
  stopped: boolean;
  durationMs: number;
};
