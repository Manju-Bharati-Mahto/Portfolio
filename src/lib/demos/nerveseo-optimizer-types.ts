export type ModuleId =
  | "search-intent"
  | "content-quality"
  | "on-page"
  | "serp-ai"
  | "topical"
  | "eeat"
  | "links-ux"
  | "internal-linking"
  | "conversion"
  | "media-ux"
  | "schema"
  | "technical"
  | "ux"
  | "workflow"
  | "reporting"
  | "ai-optimization"
  | "content-planning";

export type CategoryId = "intent" | "quality" | "topical" | "onpage" | "eeat" | "serp" | "linking" | "technical";

export type Priority = "critical" | "high" | "medium";
export type Severity = "critical" | "high" | "medium" | "low";
export type Status = "pass" | "warn" | "fail" | "na";
export type Stage = "Pre-Writing" | "Pre-Publish" | "Reporting" | "Monitoring";

export type Intent = "informational" | "commercial" | "transactional" | "navigational" | "local";
export type ContentFormat = "how-to" | "guide" | "listicle" | "comparison" | "review" | "landing" | "news";
export type PageType = "blog" | "guide" | "how-to" | "listicle" | "comparison" | "review" | "landing" | "news" | "course";
export type Funnel = "awareness" | "consideration" | "decision";

export type EvidenceSource = "content" | "serp" | "competitors" | "autocomplete" | "ai" | "live-url" | "search-console" | "keyword-data";

export type Person = { name?: string; bio?: string; credentials?: string; url?: string };

export type DraftMeta = {
  db?: string;
  pageType?: PageType;
  funnel?: Funnel;
  author?: Person;
  organization?: { name?: string; url?: string; logo?: string };
  publishedAt?: string;
  modifiedAt?: string;
  canonical?: string;
  robots?: string;
  featuredImage?: string;
  cta?: { text?: string; url?: string };
  competitors?: string[];
  sitePages?: { url: string; title: string }[];
  sitemapUrl?: string;
  schema?: string;
  checklist?: Record<string, boolean>;
  brief?: Brief | null;
};

export type DraftInput = {
  title: string;
  keyword: string;
  keywords: string[];
  metaDescription: string;
  slug: string;
  url: string;
  body: string;
  meta: DraftMeta;
};

export type Draft = DraftInput & {
  id: string;
  status: "draft" | "published";
  score: number | null;
  baselineScore: number | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

export type CompetitorPage = {
  url: string;
  domain: string;
  position: number | null;
  title: string;
  metaDescription: string;
  h1: string;
  headings: { level: number; text: string }[];
  words: number;
  format: ContentFormat | null;
  hasFaq: boolean;
  tables: number;
  lists: number;
  images: number;
  hasVideo: boolean;
  schemaTypes: string[];
  questions: string[];
  text: string;
  error: string | null;
};

export type GscPerformance = {
  source: "search-console";
  site: string;
  project: { id: string; name: string };
  url: string;
  start: string;
  end: string;
  page: { clicks: number; impressions: number; ctr: number; position: number } | null;
  queries: { query: string; clicks: number; impressions: number; ctr: number; position: number }[];
  keywordPages?: { url: string; clicks: number; impressions: number; position: number }[];
  fetchedAt: string;
};

export type KeywordData = {
  source: "dataforseo";
  keyword: string;
  db: string;
  volume: number | null;
  kd: number | null;
  cpc: number | null;
  competition: number | null;
  intents: Exclude<Intent, "local">[];
  fetchedAt: string;
};

export type Research = {
  keyword: string;
  db: string;
  serpSource: "serp" | "urls" | "none";
  features: string[];
  paa: string[];
  related: string[];
  autocomplete: string[];
  competitors: CompetitorPage[];
  fetchedAt: string;
  notes: string[];
  gsc?: GscPerformance | null;
  keywordData?: KeywordData | null;
};

export type AiReview = {
  model: string;
  reviewedAt: string;
  bodyHash: string;
  bodyLength?: number;
  intent: { dominant: Intent; match: number; reason: string };
  peopleFirst: { score: number; reason: string };
  originality: { score: number; reason: string };
  informationGain: { score: number; reason: string };
  experience: { score: number; reason: string };
  completeness: { score: number; missing: string[] };
  entities: string[];
  claims: { text: string; risk: "high" | "medium" | "low"; reason: string }[];
  recommendations: { title: string; why: string; how: string; module: ModuleId; priority: Severity }[];
};

export type LinkCheck = { checkedAt: string; results: { url: string; status: number | null; error: string | null }[] };
export type LiveCheck = {
  checkedAt: string;
  url: string;
  status: number | null;
  noindex: boolean;
  xRobots: string | null;
  canonical: string | null;
  robotsAllowed: boolean | null;
  title: string;
  error: string | null;
  pagespeed?: { performance: number | null; lcp: number | null; cls: number | null; inp: number | null } | null;
};

export type ResearchBundle = { research: Research | null; ai: AiReview | null; links: LinkCheck | null; live: LiveCheck | null };

export type Brief = {
  keyword: string;
  db: string;
  intent: Intent;
  format: ContentFormat;
  funnel: Funnel;
  audience: string;
  titleIdeas: string[];
  metaDescription: string;
  outline: { level: 2 | 3; text: string; notes?: string }[];
  entities: string[];
  questions: string[];
  coverage: string[];
  wordRange: [number, number] | null;
  sources: string[];
  generatedBy: "ai" | "research";
  createdAt: string;
  competitors?: BriefCompetitor[];
  serpFeatures?: string[];
};

export type BriefCompetitor = { title: string; domain: string; url: string; position: number | null; words: number; format: ContentFormat | null };

export type InsertPosition = "start" | "after-h1" | "after-intro" | "before-conclusion" | "end" | { afterHeading: string };

export type Fix =
  | { kind: "set"; field: "title" | "metaDescription" | "slug" | "url" | "keyword"; value: string }
  | { kind: "meta"; patch: Partial<DraftMeta> }
  | { kind: "replace"; find: string; replace: string; all?: boolean; last?: boolean }
  | { kind: "insert"; markdown: string; position: InsertPosition }
  | { kind: "set-h1"; text: string }
  | { kind: "link"; phrase: string; url: string }
  | { kind: "alt"; src: string; alt: string }
  | { kind: "batch"; fixes: Fix[] };

export type AiTask = "title" | "meta" | "intro" | "conclusion" | "section" | "faq" | "rewrite" | "claims" | "cta";

export type FixOption = {
  id: string;
  label: string;
  description: string;
  fix?: Fix;
  ai?: { task: AiTask; instruction: string; target?: string };
  safe: boolean;
};

export type EvidenceItem = { label: string; detail?: string; tone?: "good" | "warning" | "critical" | "neutral"; href?: string };

export type Finding = {
  feature: string;
  status: Status;
  score: number | null;
  summary: string;
  how?: string;
  items?: EvidenceItem[];
  metrics?: { label: string; value: string }[];
  fixes?: FixOption[];
  blocker?: string;
  sources: EvidenceSource[];
  severity: Severity | null;
};

export type CategoryScore = { id: CategoryId; label: string; weight: number; score: number | null; checks: number; measured: number };

export type PublishStatus = "ready" | "needs-improvement" | "blocked";

export type Report = {
  overall: number | null;
  weighted: number | null;
  cap: { value: number; reason: string } | null;
  categories: CategoryScore[];
  findings: Finding[];
  counts: { critical: number; high: number; medium: number; low: number; passed: number; na: number; total: number };
  blockers: { feature: string; message: string }[];
  status: PublishStatus;
  readiness: number;
  topRecommendation: { feature: string; text: string } | null;
  intent: IntentProfile;
  words: number;
  analyzedAt: string;
};

export type IntentProfile = {
  keyword: Intent;
  keywordSignals: string[];
  serp: Intent | null;
  serpFormats: Partial<Record<ContentFormat, number>>;
  dataforseo?: Intent | null;
  ai: Intent | null;
  dominant: Intent;
  format: ContentFormat;
  formatSignals: string[];
  contentIntent: Intent;
};

export type ReportSummary = Pick<Report, "overall" | "status" | "readiness"> & {
  categories: Record<CategoryId, number | null>;
  counts: Report["counts"];
  blockers: number;
};
