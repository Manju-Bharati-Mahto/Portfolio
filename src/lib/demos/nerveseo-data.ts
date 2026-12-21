import { AppError, compact } from "./nerveseo-format.ts";
import { organicInsights, type Ga4Property, type GscSite, type ProjectGoogleLink } from "./nerveseo-google-data.ts";
import { DEFAULT_PREFS, type UiPrefs } from "./nerveseo-prefs-logic.ts";
import { daysAgo, seedProjects, type Project } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import { googleSnapshot, pctChange, type GoogleSnapshot } from "./nerveseo-reports-google-snapshot.ts";
import type { JobListRow } from "./nerveseo-reports-kinds.ts";
import { aiVisibilitySummaries, seedAiVisibility, type AiVisibilityData } from "./nerveseo-ai-visibility-data.ts";
import { backlinksSummaries, seedBacklinks, type BacklinksData } from "./nerveseo-backlinks-data.ts";
import { contentSummaries, seedContent, type ContentData } from "./nerveseo-content-data.ts";
import { seedKeywords, type KeywordsData } from "./nerveseo-keywords-data.ts";
import { localSummaries, seedLocal, type LocalData } from "./nerveseo-local-data.ts";
import { seedOptimizer, type OptimizerData } from "./nerveseo-optimizer-data.ts";
import { positionTrackingSummaries, seedPositionTracking, type PositionTrackingData } from "./nerveseo-position-tracking-data.ts";
import { seedReports, type ReportsData } from "./nerveseo-reports-data.ts";
import { seedSiteAudit, siteAuditSummaries, type SiteAuditData } from "./nerveseo-site-audit-data.ts";

export type Cadence = "quarter" | "hourly" | "daily" | "weekly";
export type Job = Omit<JobListRow, "project_name" | "project_domain">;
export interface Schedule {
  project_id: string;
  kind: string;
  cadence: Cadence;
  enabled: boolean;
  last_run_at: string | null;
  next_run_at: string;
}
export type Severity = "critical" | "warning" | "success" | "info";
export interface Notice {
  id: string;
  project_id: string | null;
  tool: string;
  severity: Severity;
  title: string;
  body: string;
  href: string | null;
  created_at: string;
  read_at: string | null;
}
export interface UsageEvent {
  id: string;
  endpoint: string;
  reserved_micros: string;
  actual_micros: string | null;
  status: string;
  created_at: string;
}

/** Everything the SEO workspace remembers. One part per tool, so each tool changes only its own. */
export interface SeoData {
  prefs: UiPrefs;
  dark: boolean;
  onboardingHidden: boolean;
  /** Name set in Settings. Null means the name of the demo login. */
  displayName: string | null;
  otherSessions: number;
  budget: number;
  projects: Project[];
  google: Record<string, ProjectGoogleLink>;
  jobs: Job[];
  schedules: Schedule[];
  notices: Notice[];
  usage: UsageEvent[];
  optimizer: OptimizerData;
  content: ContentData;
  keywords: KeywordsData;
  siteAudit: SiteAuditData;
  positionTracking: PositionTrackingData;
  backlinks: BacklinksData;
  local: LocalData;
  aiVisibility: AiVisibilityData;
  reports: ReportsData;
}

const step = { quarter: 15 * 60_000, hourly: 3_600_000, daily: 86_400_000, weekly: 7 * 86_400_000 };
export const nextRun = (cadence: Cadence, from = Date.now()) => new Date(from + step[cadence]).toISOString();

const job = (id: string, project_id: string | null, kind: string, days: number, hour: number, took: number, total: number, message: string, error?: string): Job => {
  const created = daysAgo(days, hour);
  const started = new Date(Date.parse(created) + 4000).toISOString();
  return { id, project_id, kind, status: error ? "failed" : "done", progress: error ? Math.round(total * 0.4) : total, total, message: error ? null : message, error: error ?? null, attempts: error ? 3 : 1, created_at: created, started_at: started, finished_at: new Date(Date.parse(started) + took * 1000).toISOString() };
};
const seedJobs = (): Job[] => [
  job("j1", "riverside", "position-tracking.check", 0, 6, 74, 48, "48 keywords checked"),
  job("j2", "riverside", "site-audit.crawl", 1, 5, 236, 180, "180 pages crawled"),
  job("j3", "riverside", "ai-visibility.run", 1, 8, 51, 24, "24 answers collected"),
  job("j4", "online", "site-audit.crawl", 3, 5, 98, 64, "64 pages crawled"),
  job("j5", "riverside", "backlinks.audit", 4, 4, 133, 420, "420 referring domains scored"),
  job("j6", null, "sensor.snapshot", 0, 5, 38, 20, "20 panel searches checked"),
  job("j7", "riverside", "local.map-scan", 6, 10, 41, 49, "49 grid points checked"),
  job("j8", "riverside", "content.onpage", 8, 9, 87, 12, "12 pages checked"),
  job("j9", "online", "content.onpage", 9, 11, 9, 6, "", "The page took longer than 15 seconds to answer."),
  job("j10", "riverside", "site-audit.crawl", 8, 5, 241, 178, "178 pages crawled"),
];
const schedule = (project_id: string, kind: string, cadence: Cadence, last: number, enabled = true): Schedule => ({ project_id, kind, cadence, enabled, last_run_at: daysAgo(last, 6), next_run_at: nextRun(cadence, Math.max(Date.parse(daysAgo(last, 6)), Date.now() - step[cadence] * 0.8)) });

const notice = (id: string, project_id: string, tool: string, severity: Severity, days: number, hour: number, title: string, body: string, href: string, read = false): Notice => ({ id, project_id, tool, severity, title, body, href, created_at: daysAgo(days, hour), read_at: read ? daysAgo(Math.max(0, days - 1), 10) : null });
const seedNotices = (): Notice[] => [
  notice("a1", "riverside", "position-tracking", "critical", 0, 6, "“mba admission 2026” left the top 10", "Moved from #9 to #14 on Google India (desktop).", "/position-tracking?project=riverside&tab=overview"),
  notice("a2", "riverside", "position-tracking", "success", 0, 6, "“b tech fees” entered the top 3", "Moved from #5 to #3 on Google India (desktop).", "/position-tracking?project=riverside&tab=overview"),
  notice("a3", "riverside", "site-audit", "warning", 1, 5, "Site Audit found 4 new errors", "Broken internal links appeared after the last crawl of riversideuniversity.demo.", "/site-audit?project=riverside"),
  notice("a4", "riverside", "ai-visibility", "info", 1, 8, "AI Visibility check finished", "24 answers collected from 4 AI engines.", "/ai-visibility?project=riverside", true),
  notice("a5", "riverside", "backlink-audit", "warning", 4, 4, "3 new toxic domains", "Review them and add them to your disavow list.", "/backlink-audit?project=riverside", true),
  notice("a6", "online", "on-page-checker", "critical", 9, 11, "On Page SEO Checker could not finish", "One page took longer than 15 seconds to answer.", "/on-page-checker?project=online", true),
  notice("a7", "riverside", "local-map", "success", 6, 10, "Map scan finished for Riverside University", "49 grid points checked for 3 keywords.", "/local/map-rank-tracker?project=riverside", true),
];

const ENDPOINTS: [string, number][] = [["serp/google/organic/live", 0.02], ["dataforseo_labs/google/ranked_keywords/live", 0.11], ["keywords_data/google_ads/search_volume/live", 0.075], ["backlinks/referring_domains/live", 0.06], ["serp/google/maps/live", 0.1], ["backlinks/summary/live", 0.02]];
function seedUsage(): UsageEvent[] {
  return Array.from({ length: 64 }, (_, i) => {
    const [endpoint, cost] = ENDPOINTS[(i * 5 + (i >> 2)) % ENDPOINTS.length];
    const actual = Math.round(cost * (1 + ((i * 7) % 11) / 6) * 1e6);
    return { id: `u${i}`, endpoint, reserved_micros: String(Math.round(actual * 1.25)), actual_micros: String(actual), status: "settled", created_at: daysAgo(Math.floor(i / 2.4), 6 + (i % 11)) };
  });
}

export function seedSeo(): SeoData {
  const projects = seedProjects();
  return {
    prefs: DEFAULT_PREFS,
    dark: false,
    onboardingHidden: false,
    displayName: null,
    otherSessions: 2,
    budget: 50,
    projects,
    google: { riverside: { gscSite: "sc-domain:riversideuniversity.demo", ga4Property: "properties/100000001", ga4PropertyName: "Riverside University (GA4)" } },
    jobs: seedJobs(),
    schedules: [
      schedule("riverside", "position-tracking.check", "daily", 0),
      schedule("riverside", "site-audit.crawl", "weekly", 1),
      schedule("riverside", "ai-visibility.run", "weekly", 1),
      schedule("riverside", "backlinks.audit", "weekly", 4, false),
      schedule("online", "site-audit.crawl", "weekly", 3),
    ],
    notices: seedNotices(),
    usage: seedUsage(),
    optimizer: seedOptimizer(projects),
    content: seedContent(projects),
    keywords: seedKeywords(projects),
    siteAudit: seedSiteAudit(projects),
    positionTracking: seedPositionTracking(projects),
    backlinks: seedBacklinks(projects),
    local: seedLocal(projects),
    aiVisibility: seedAiVisibility(projects),
    reports: seedReports(projects),
  };
}

/* ── Questions the pages ask ── */

export const listProjects = (d: SeoData) => [...d.projects].sort((a, b) => b.created_at.localeCompare(a.created_at)).sort((a, b) => Number(b.id === "riverside") - Number(a.id === "riverside"));
export const findProject = (d: SeoData, id: string | null | undefined) => d.projects.find((p) => p.id === id) ?? null;
export function getProject(d: SeoData, id: string) {
  const p = findProject(d, id);
  if (!p) throw new AppError("Project not found.");
  return p;
}

export function listJobRows(d: SeoData, f: { status?: string | null; module?: string | null; projectId?: string | null; limit?: number } = {}): JobListRow[] {
  return d.jobs
    .filter((j) => (!f.status || j.status === f.status) && (!f.module || j.kind.startsWith(`${f.module}.`)) && (!f.projectId || j.project_id === f.projectId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, f.limit ?? 100)
    .map((j) => {
      const p = findProject(d, j.project_id);
      return { ...j, project_name: p?.name ?? null, project_domain: p?.domain ?? null };
    });
}
/** The newest job of one kind for a project, as "is it still running?" needs it. */
export const latestJob = (d: SeoData, projectId: string, kind: string) => d.jobs.filter((j) => j.project_id === projectId && j.kind === kind).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
export const isActive = (j: Pick<Job, "status"> | null | undefined) => j?.status === "queued" || j?.status === "running";
export function jobCounts(d: SeoData) {
  const day = new Date(Date.now() - 86_400_000).toISOString();
  const n = (status: string, recent = false) => d.jobs.filter((j) => j.status === status && (!recent || j.created_at > day)).length;
  return { queued: n("queued"), running: n("running"), failed24h: n("failed", true), done24h: n("done", true), total: d.jobs.length };
}
export const jobModules = (d: SeoData) => [...new Set(d.jobs.map((j) => j.kind.split(".")[0]))].sort();
export const projectSchedules = (d: SeoData, id: string) => d.schedules.filter((s) => s.project_id === id).sort((a, b) => a.kind.localeCompare(b.kind));
export const scheduleCounts = (d: SeoData) => ({ enabled: d.schedules.filter((s) => s.enabled).length, total: d.schedules.length });
/** Adds a schedule, or changes the one that is there. */
export const putSchedule = (d: SeoData, s: Pick<Schedule, "project_id" | "kind"> & Partial<Schedule>): SeoData => {
  const old = d.schedules.find((x) => x.project_id === s.project_id && x.kind === s.kind);
  const next: Schedule = { cadence: "daily", enabled: true, last_run_at: null, next_run_at: nextRun(s.cadence ?? old?.cadence ?? "daily"), ...old, ...s };
  return { ...d, schedules: old ? d.schedules.map((x) => (x === old ? next : x)) : [...d.schedules, next] };
};
export const addNotice = (d: SeoData, n: Omit<Notice, "created_at" | "read_at">): SeoData => ({ ...d, notices: [{ ...n, created_at: new Date().toISOString(), read_at: null }, ...d.notices] });
export const unread = (d: SeoData) => d.notices.filter((n) => !n.read_at).length;

/* ── Google ── */

/** The properties the signed-in person could link, one pair per project. */
export const gscSites = (d: SeoData): GscSite[] => d.projects.map((p) => ({ siteUrl: `sc-domain:${p.domain}`, permissionLevel: "siteOwner" }));
export const ga4Properties = (d: SeoData): Ga4Property[] => d.projects.map((p, i) => ({ property: `properties/${100000001 + i}`, name: `${p.name} (GA4)`, account: "Riverside" }));
export const getProjectGoogle = (d: SeoData, id: string): ProjectGoogleLink => d.google[id] ?? { gscSite: null, ga4Property: null, ga4PropertyName: null };
export const linkedGoogleProjects = (d: SeoData) => d.projects.filter((p) => d.google[p.id]?.gscSite || d.google[p.id]?.ga4Property).length;
export type ProjectGoogleState = { state: "not-linked" } | { state: "ready"; snapshot: GoogleSnapshot; fetchedAt: string; site: string | null; property: string | null };
export function projectGoogle(d: SeoData, p: Project, days = 28): ProjectGoogleState {
  const link = getProjectGoogle(d, p.id);
  if (!link.gscSite && !link.ga4Property) return { state: "not-linked" };
  return { state: "ready", snapshot: googleSnapshot(organicInsights(p.domain, p.country, link.gscSite, link.ga4Property, days)), fetchedAt: daysAgo(0, 6), site: link.gscSite, property: link.ga4PropertyName ?? link.ga4Property };
}
const googleSummary = (p: Project, d: SeoData): ToolSummary => {
  const widget = { tool: "organic-traffic-insights", label: "Organic Traffic Insights", href: `/organic-traffic-insights?project=${p.id}` };
  const link = getProjectGoogle(d, p.id);
  if (!link.gscSite && !link.ga4Property) return { ...widget, state: "empty", cta: "Link properties" };
  const data = organicInsights(p.domain, p.country, link.gscSite, link.ga4Property, 28);
  if (data.gsc)
    return {
      ...widget,
      state: "ready",
      headline: { label: "Clicks (28 days)", value: compact(data.gsc.totals.clicks), delta: pctChange(data.gsc.totals.clicks, data.gsc.previous.clicks), deltaUnit: "percent", upIsGood: true },
      stats: [
        { label: "Impressions", value: compact(data.gsc.totals.impressions) },
        { label: "Avg. position", value: data.gsc.totals.position.toFixed(1) },
        ...(data.ga4 ? [{ label: "Organic sessions", value: compact(data.ga4.organic.sessions) }] : []),
      ],
      spark: data.gsc.daily.map((x) => x.clicks),
      updatedAt: daysAgo(0, 6),
    };
  const g = data.ga4!;
  return {
    ...widget,
    state: "ready",
    headline: { label: "Organic sessions (28 days)", value: compact(g.organic.sessions), delta: pctChange(g.organic.sessions, g.organicPrevious.sessions), deltaUnit: "percent", upIsGood: true },
    stats: [{ label: "Engagement", value: `${Math.round(g.organic.engagementRate * 100)}%` }, { label: "Key events", value: compact(g.organic.keyEvents) }],
    spark: g.daily.map((x) => x.organic),
    updatedAt: daysAgo(0, 6),
  };
};

/** Every tool's widget for one project, in the real app's order. */
export const projectSummaries = (d: SeoData, p: Project): ToolSummary[] => [
  ...siteAuditSummaries(p, d),
  ...positionTrackingSummaries(p, d),
  googleSummary(p, d),
  ...contentSummaries(p, d),
  ...backlinksSummaries(p, d),
  ...localSummaries(p, d),
  ...aiVisibilitySummaries(p, d),
];

/* ── Home ── */

export interface DataSourceRow { id: string; name: string; connected: boolean; detail: string; href: string }
export const dataSources = (linked: number): DataSourceRow[] => [
  { id: "google", name: "Search Console & GA4", connected: linked > 0, detail: `${linked} project${linked === 1 ? "" : "s"} linked`, href: "/organic-traffic-insights" },
  { id: "dataforseo", name: "DataForSEO", connected: true, detail: "Live index data", href: "/settings?tab=integrations" },
  { id: "ai", name: "AI engines", connected: true, detail: "ChatGPT, Gemini, Perplexity, Claude", href: "/settings?tab=integrations" },
  { id: "pagespeed", name: "PageSpeed Insights", connected: true, detail: "API key set", href: "/settings?tab=integrations" },
  { id: "crawler", name: "Crawler & Google News", connected: true, detail: "Free sources on", href: "/settings?tab=integrations" },
  { id: "demo", name: "Demo engine", connected: true, detail: "Invented sample data", href: "/settings?tab=integrations" },
];
export interface OnboardingStep { id: string; label: string; description: string; done: boolean; href?: string; cta: string }
export function onboardingSteps(d: SeoData, projects: Project[], summaries: ToolSummary[][]): OnboardingStep[] {
  const widget = (tool: string) => summaries.flat().some((s) => s.tool === tool && s.state !== "empty" && s.state !== "error");
  const first = projects[0];
  const at = (path: string) => (first ? `${path}?project=${first.id}` : path);
  return [
    { id: "project", label: "Create your first project", description: "A project groups the tools that monitor one website.", done: projects.length > 0, cta: "Create project" },
    { id: "audit", label: "Run a Site Audit", description: "Crawl your site and find technical SEO issues.", done: widget("site-audit"), href: at("/site-audit"), cta: "Start audit" },
    { id: "tracking", label: "Set up Position Tracking", description: "Track daily Google rankings for your target keywords.", done: widget("position-tracking"), href: at("/position-tracking"), cta: "Track keywords" },
    { id: "competitors", label: "Add competitors", description: "Benchmark your visibility and backlinks against rivals.", done: projects.some((p) => p.competitors.length > 0), href: first ? `/projects/${first.id}?tab=settings` : "/projects", cta: "Add competitors" },
    { id: "google", label: "Link Search Console & GA4", description: "See your clicks, queries, positions and organic sessions on the project dashboard and in reports.", done: linkedGoogleProjects(d) > 0, href: at("/organic-traffic-insights"), cta: "Link Google" },
  ];
}

/* ── Data usage ── */

const thisMonth = () => new Date().toISOString().slice(0, 7);
export const monthEvents = (d: SeoData) => d.usage.filter((u) => u.created_at.startsWith(thisMonth()));
export const monthlySpend = (d: SeoData) => monthEvents(d).reduce((s, u) => s + Number(u.reserved_micros), 0) / 1e6;
export function dailySpend(d: SeoData) {
  const month = thisMonth();
  return Array.from({ length: new Date().getUTCDate() }, (_, i) => {
    const day = `${month}-${String(i + 1).padStart(2, "0")}`;
    const rows = d.usage.filter((u) => u.created_at.startsWith(day));
    return { day, reserved: rows.reduce((s, u) => s + Number(u.reserved_micros), 0) / 1e6, actual: rows.reduce((s, u) => s + Number(u.actual_micros ?? 0), 0) / 1e6, calls: rows.length };
  });
}
export function spendByEndpoint(d: SeoData) {
  const rows = monthEvents(d);
  return [...new Set(rows.map((u) => u.endpoint))]
    .map((endpoint) => {
      const mine = rows.filter((u) => u.endpoint === endpoint);
      return { endpoint, calls: mine.length, reserved: mine.reduce((s, u) => s + Number(u.reserved_micros), 0) / 1e6, actual: mine.reduce((s, u) => s + Number(u.actual_micros ?? 0), 0) / 1e6 };
    })
    .sort((a, b) => b.reserved - a.reserved);
}
/** A paid look-up adds to this month's spend, the way the real app reserves money before it asks. */
export const spend = (d: SeoData, id: string, endpoint: string, usd: number): SeoData => ({ ...d, usage: [{ id, endpoint, reserved_micros: String(Math.round(usd * 1.25e6)), actual_micros: String(Math.round(usd * 1e6)), status: "settled", created_at: new Date().toISOString() }, ...d.usage] });
