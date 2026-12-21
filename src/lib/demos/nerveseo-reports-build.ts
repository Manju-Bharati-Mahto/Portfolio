import { getDomainOverview, type DomainOverview } from "./nerveseo-competitive-domain-overview.ts";
import { anchors, backlinks, domainEntity, domainFacts, linkVelocity, referringDomains, toxicity } from "./nerveseo-engine.ts";
import { findProject, listJobRows, projectGoogle, projectSummaries, type ProjectGoogleState, type SeoData } from "./nerveseo-data.ts";
import { getCampaign, listKeywords } from "./nerveseo-position-tracking-data.ts";
import { rankRows } from "./nerveseo-position-tracking-collect.ts";
import { addDays } from "./nerveseo-position-tracking-metrics.ts";
import { daysAgo, type Project } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import type { JobListRow } from "./nerveseo-reports-kinds.ts";
import type { ReportRecord } from "./nerveseo-reports-templates.ts";
import { listCrawls } from "./nerveseo-site-audit-data.ts";

/** The numbers behind a saved report, worked out each time it opens. */

export interface SlimFacts {
  domain: string;
  authorityScore: number;
  organicTraffic: number;
  organicKeywords: number;
  trafficChangePct: number;
  paidTraffic: number;
  backlinks: number;
  referringDomains: number;
  referringIps: number;
  followRatio: number;
  history: { month: string; organicTraffic: number; top10: number; referringDomains: number; backlinks: number; authorityScore: number }[];
}
export interface BacklinkReportData {
  facts: SlimFacts;
  velocity: { date: string; newReferringDomains: number; lostReferringDomains: number }[];
  referring: { domain: string; authorityScore: number; backlinks: number; country: string; firstSeen: string }[];
  anchors: { anchor: string; type: string; referringDomains: number; backlinks: number }[];
  types: { type: string; count: number }[];
  toxicity: { label: string; value: number }[];
  toxicSample: { domain: string; score: number; markers: string[] }[];
}
export interface AuditBrief { id: string; health: number | null; errors: number; warnings: number; notices: number; pages: number; finishedAt: string | null }
export interface RankingRow { keyword: string; position: number | null; previous: number | null; url: string | null }
export interface Rankings { day: string; previousDay: string | null; rows: RankingRow[] }
export interface ProjectReportData {
  template: "project";
  source: "search-console" | "dataforseo";
  fetchedAt: string;
  project: Project;
  google: ProjectGoogleState;
  audit: AuditBrief[];
  rankings: Rankings | null;
  overview: DomainOverview;
  summaries: ToolSummary[];
  competitors: SlimFacts[];
  jobs: JobListRow[];
}
export type ReportData =
  | { template: "domain"; source: "dataforseo"; fetchedAt: string; overview: DomainOverview }
  | ProjectReportData
  | { template: "backlinks"; source: "dataforseo"; fetchedAt: string; backlinks: BacklinkReportData }
  | { template: "comparison"; source: "dataforseo"; fetchedAt: string; domains: SlimFacts[] }
  | { template: "missing"; reason: string };

export function slimFacts(domain: string, db: string): SlimFacts {
  const f = domainFacts(domain, db);
  return {
    domain,
    authorityScore: f.authorityScore,
    organicTraffic: f.organicTraffic,
    organicKeywords: f.organicKeywords,
    trafficChangePct: f.trafficChangePct,
    paidTraffic: f.paidTraffic,
    backlinks: f.backlinks,
    referringDomains: f.referringDomains,
    referringIps: f.referringIps,
    followRatio: f.followRatio,
    history: f.history.map(({ month, organicTraffic, top10, referringDomains: rd, backlinks: bl, authorityScore }) => ({ month, organicTraffic, top10, referringDomains: rd, backlinks: bl, authorityScore })),
  };
}

export function backlinkReport(domain: string): BacklinkReportData {
  const facts = slimFacts(domain, domainEntity(domain).homeDb);
  const rds = referringDomains(domain);
  const links = backlinks(domain);
  const types = new Map<string, number>();
  for (const b of links) types.set(b.type, (types.get(b.type) ?? 0) + 1);
  // The lists are samples, so the counts are scaled up to the totals above them
  const linkScale = facts.backlinks / Math.max(1, links.length);
  const domainScale = facts.referringDomains / Math.max(1, rds.length);
  const scored = rds.map((r) => ({ domain: r.domain, ...toxicity(r) }));
  const band = (min: number, max: number) => Math.round(scored.filter((s) => s.score >= min && s.score <= max).length * domainScale);
  return {
    facts,
    velocity: linkVelocity(domain, 90),
    referring: [...rds].sort((a, b) => b.authorityScore - a.authorityScore).slice(0, 10),
    anchors: anchors(domain).slice(0, 10),
    types: [...types].map(([type, n]) => ({ type, count: Math.round(n * linkScale) })).sort((a, b) => b.count - a.count),
    toxicity: [
      { label: "Non-toxic (0–44)", value: band(0, 44) },
      { label: "Potentially toxic (45–59)", value: band(45, 59) },
      { label: "Toxic (60–100)", value: band(60, 100) },
    ],
    toxicSample: scored.filter((s) => s.score >= 45).sort((a, b) => b.score - a.score).slice(0, 8),
  };
}

function trackedRankings(d: SeoData, p: Project): Rankings | null {
  const c = getCampaign(d.positionTracking, p.id);
  const tracked = listKeywords(d.positionTracking, p.id).filter((k) => !k.pending);
  if (!c?.lastDay || !tracked.length) return null;
  const before = addDays(c.lastDay, -1);
  const previousDay = c.firstDay && before >= c.firstDay ? before : null;
  const device = c.device === "mobile" ? "mobile" : "desktop";
  const at = (day: string) => new Map(rankRows(c, p.domain, tracked, [day], device).map((r) => [r.keyword_id, { position: r.positions[p.domain] ?? null, url: r.urls[p.domain] ?? null }]));
  const now = at(c.lastDay);
  const then = previousDay ? at(previousDay) : null;
  const rows = tracked.map((k) => ({ keyword: k.keyword, position: now.get(k.id)?.position ?? null, previous: then?.get(k.id)?.position ?? null, url: now.get(k.id)?.url ?? null }));
  return { day: c.lastDay, previousDay, rows: rows.sort((a, b) => (a.position ?? 999) - (b.position ?? 999) || a.keyword.localeCompare(b.keyword)) };
}

export function loadReportData(d: SeoData, report: ReportRecord): ReportData {
  const fetchedAt = daysAgo(0, 6);
  const source = "dataforseo" as const;
  if (report.template === "domain") return { template: "domain", source, fetchedAt, overview: getDomainOverview(report.subject, report.db) };
  if (report.template === "backlinks") return { template: "backlinks", source, fetchedAt, backlinks: backlinkReport(report.subject) };
  if (report.template === "comparison") return { template: "comparison", source, fetchedAt, domains: [report.subject, ...(report.options.competitors ?? [])].slice(0, 5).map((x) => slimFacts(x, report.db)) };
  const project = findProject(d, report.project_id);
  if (!project) return { template: "missing", reason: "The project for this report was deleted." };
  const google = projectGoogle(d, project);
  return {
    template: "project",
    source: google.state === "ready" ? "search-console" : source,
    fetchedAt,
    project,
    google,
    audit: listCrawls(d.siteAudit, project.id, 12).map((c) => ({ id: c.id, health: c.health, errors: c.errors, warnings: c.warnings, notices: c.notices, pages: c.pages_crawled, finishedAt: c.finished_at ?? c.started_at })),
    rankings: trackedRankings(d, project),
    overview: getDomainOverview(project.domain, project.country),
    summaries: projectSummaries(d, project),
    competitors: [project.domain, ...project.competitors].slice(0, 6).map((x) => slimFacts(x, project.country)),
    jobs: listJobRows(d, { projectId: project.id, limit: 10 }),
  };
}
