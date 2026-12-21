export type BlockTag = "title" | "meta" | "head" | "h1" | "h2" | "h3" | "p" | "li" | "a" | "img" | "table";

export type Block = {
  id: string;
  tag: BlockTag;
  text: string;
  level?: number;
  href?: string;
  src?: string;
  alt?: string | null;
  parent?: string;
  segs?: { t: string; a?: string }[];
  rows?: string[][];
  ordered?: boolean;
  words?: number;
  truncated?: boolean;
};

export type TouchKind = "link" | "heading" | "image" | "text" | "meta";
export type TouchAction = "fetched" | "flagged" | "ok";
export type FlagSeverity = "critical" | "high" | "medium" | "low";

export type FlagRule =
  | "http-error"
  | "noindex"
  | "canonical-other"
  | "title-missing"
  | "title-length"
  | "meta-missing"
  | "meta-length"
  | "lang-missing"
  | "viewport-missing"
  | "h1-missing"
  | "h1-multiple"
  | "heading-skip"
  | "heading-empty"
  | "thin-content"
  | "long-paragraph"
  | "img-alt-missing"
  | "img-alt-empty"
  | "img-mixed"
  | "anchor-generic"
  | "anchor-empty"
  | "link-insecure"
  | "link-broken"
  | "link-redirect"
  | "link-error"
  | "slow-response";

export type Flag = { rule: FlagRule; severity: FlagSeverity; label: string; blockId: string | null };

export type Touch = { blockId: string; kind: TouchKind; action: TouchAction; label: string; rule?: FlagRule };

export type LinkStatus = {
  url: string;
  status: number | null;
  redirects: number;
  finalUrl: string | null;
  error: string | null;
  ms: number | null;
  method: "HEAD" | "GET" | "known" | "skipped";
  note?: string;
};

export type PageScore = {
  score: number | null;
  status: "ready" | "needs-improvement" | "blocked" | null;
  keyword: string;
  top: { feature: string; name: string; severity: FlagSeverity | null; text: string }[];
  counts: { critical: number; high: number; medium: number; low: number; passed: number } | null;
};

export type PageResult = {
  index: number;
  url: string;
  finalUrl: string;
  depth: number;
  from: number | null;
  status: number | null;
  timing: { ttfbMs: number | null; totalMs: number | null };
  redirects: number;
  title: string;
  contentType: string | null;
  words: number | null;
  blocks: Block[];
  touches: Touch[];
  flags: Flag[];
  score: PageScore | null;
  error: string | null;
  linksChecked: number;
};

export type CrawlSummary = {
  pages: number;
  ok: number;
  errors: number;
  skipped: number;
  flags: number;
  byRule: { rule: FlagRule; label: string; severity: FlagSeverity; count: number }[];
  bySeverity: Record<FlagSeverity, number>;
  avgScore: number | null;
  worst: { index: number; url: string; score: number | null; flags: number }[];
  durationMs: number;
  stopReason: string | null;
};

export type CrawlStatus = "running" | "done" | "cancelled" | "failed";

export type Skip = { url: string; reason: string };

export type CrawlRecord = {
  id: string;
  startUrl: string;
  domain: string;
  status: CrawlStatus;
  maxPages: number;
  pages: PageResult[];
  skips: Skip[];
  summary: CrawlSummary | null;
  createdAt: string;
  finishedAt: string | null;
};
export type CrawlListItem = Pick<CrawlRecord, "id" | "startUrl" | "domain" | "status" | "createdAt" | "finishedAt"> & { pages: number; flags: number; avgScore: number | null };

export type CrawlEvent =
  | { type: "start"; id: string; startUrl: string; domain: string; maxPages: number; maxDepth: number; crawlDelayMs: number; robots: "found" | "missing"; startedAt: string; timeCapMs: number }
  | { type: "queue"; added: { url: string; depth: number; from: number }[]; queued: number }
  | { type: "fetching"; url: string; depth: number; done: number }
  | { type: "page"; page: Omit<PageResult, "touches" | "flags" | "score" | "linksChecked"> }
  | { type: "touch"; page: number; touch: Touch }
  | { type: "flag"; page: number; flag: Flag }
  | { type: "score"; page: number; score: PageScore; linksChecked: number }
  | { type: "skip"; skip: Skip }
  | { type: "summary"; summary: CrawlSummary }
  | { type: "done"; id: string; status: CrawlStatus; saved: boolean }
  | { type: "error"; message: string };
