import type { Project } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import type { SeoData } from "./nerveseo-data.ts";
import { timeAgo } from "./nerveseo-format.ts";
import { AUDIT_JOB, effectiveStats, emptyAudit, listAuditDomains, listAuditRuns, type AuditState } from "./nerveseo-backlinks-audit.ts";
import { emptyLinkBuilding, linkBuildingCounts, VERIFY_JOB, type LinkBuildingState } from "./nerveseo-backlinks-link-building.ts";
import { seedAudits, seedLinkBuilding } from "./nerveseo-backlinks-seed.ts";

/** Everything the backlinks pages remember, by project id. A project that is missing here has not used the tool yet. */
export interface BacklinksData {
  audits: Record<string, AuditState>;
  linkBuilding: Record<string, LinkBuildingState>;
}
export const seedBacklinks = (projects: Project[]): BacklinksData => ({ audits: seedAudits(projects), linkBuilding: seedLinkBuilding(projects) });

const NO_AUDIT = emptyAudit();
const NO_LINKS = emptyLinkBuilding();
export const getAudit = (d: Pick<SeoData, "backlinks">, projectId: string) => d.backlinks.audits[projectId] ?? NO_AUDIT;
export const getLinkBuilding = (d: Pick<SeoData, "backlinks">, projectId: string) => d.backlinks.linkBuilding[projectId] ?? NO_LINKS;
export const putAudit = (d: SeoData, projectId: string, next: AuditState): SeoData => ({ ...d, backlinks: { ...d.backlinks, audits: { ...d.backlinks.audits, [projectId]: next } } });
export const putLinkBuilding = (d: SeoData, projectId: string, next: LinkBuildingState): SeoData => ({ ...d, backlinks: { ...d.backlinks, linkBuilding: { ...d.backlinks.linkBuilding, [projectId]: next } } });

export const LEVEL_LABEL = { low: "Low", medium: "Medium", high: "High" } as const;

export interface AuditNumbers {
  /** 0 to 100. Whitelisted and disavowed domains do not count. */
  toxicityScore: number;
  level: "low" | "medium" | "high";
  toxic: number;
  potentiallyToxic: number;
  nonToxic: number;
  total: number;
  auditedAt: string;
  /** The most toxic domains first, as the report lists them */
  sample: { domain: string; score: number; markers: string[] }[];
}
/** The numbers of a project's latest Backlink Audit as they stand now, or null when none has run. Reports uses this. */
export function latestAuditNumbers(d: Pick<SeoData, "backlinks">, project: Pick<Project, "id" | "domain">): AuditNumbers | null {
  const audit = getAudit(d, project.id);
  const last = audit.runs.at(-1);
  if (!last) return null;
  const rows = listAuditDomains(project, audit);
  const s = effectiveStats(rows);
  return {
    toxicityScore: s.score,
    level: s.level,
    toxic: s.toxic,
    potentiallyToxic: s.potentially,
    nonToxic: s.nonToxic,
    total: s.analyzed,
    auditedAt: last.createdAt,
    sample: rows.filter((r) => r.list !== "whitelist" && r.list !== "disavow").slice(0, 10).map((r) => ({ domain: r.domain, score: r.toxicity, markers: r.markers })),
  };
}

const running = (d: SeoData, projectId: string, kind: string) => d.jobs.find((j) => j.project_id === projectId && j.kind === kind && (j.status === "queued" || j.status === "running"));

function auditSummary(project: Project, d: SeoData): ToolSummary {
  const widget = { tool: "backlink-audit", label: "Backlink Audit", href: `/backlink-audit?project=${project.id}` };
  const audit = getAudit(d, project.id);
  const job = running(d, project.id, AUDIT_JOB);
  const now = latestAuditNumbers(d, project);
  if (!now)
    return job
      ? { ...widget, state: "running", note: job.message ?? "Auditing referring domains…" }
      : { ...widget, state: "empty", cta: audit.settings ? "Run audit" : "Set up", note: "Find toxic backlinks and build a disavow file." };
  const runs = listAuditRuns(project, audit);
  const [latest, prev] = runs;
  const lists = Object.values(audit.lists);
  return {
    ...widget,
    state: job ? "running" : "ready",
    headline: { label: `Toxic score · ${LEVEL_LABEL[now.level]}`, value: String(now.toxicityScore), delta: prev?.toxicScore ? Math.round(((now.toxicityScore - prev.toxicScore) / prev.toxicScore) * 1000) / 10 : null, upIsGood: false },
    stats: [
      { label: "Toxic domains", value: String(now.toxic) },
      { label: "Disavowed", value: String(lists.filter((l) => l.list === "disavow").length) },
      { label: "Last audit", value: timeAgo(latest.createdAt) },
    ],
    spark: runs.length > 1 ? runs.slice(0, 12).reverse().map((r) => r.toxic) : undefined,
    updatedAt: latest.createdAt,
    note: latest.newToxic ? `${latest.newToxic} new toxic domain${latest.newToxic === 1 ? "" : "s"} in the last audit` : undefined,
  };
}

function linkBuildingSummary(project: Project, d: SeoData): ToolSummary {
  const widget = { tool: "link-building", label: "Link Building", href: `/link-building?project=${project.id}` };
  const state = getLinkBuilding(d, project.id);
  if (!state.settings) return { ...widget, state: "empty", cta: "Set up", note: "Find link prospects and monitor the links you earn." };
  const c = linkBuildingCounts(state);
  const sent = c.byStatus.sent + c.byStatus.replied + c.byStatus.acquired;
  return {
    ...widget,
    state: running(d, project.id, VERIFY_JOB) ? "running" : "ready",
    headline: { label: "Active links", value: `${c.links.active}${state.links.length ? ` / ${state.links.length}` : ""}` },
    stats: [
      { label: "Prospects", value: Math.max(0, (state.settings.prospectCount ?? 0) - state.pipeline.length).toLocaleString("en-US") },
      { label: "In progress", value: String(c.inProgress) },
      { label: "Acquired", value: String(c.byStatus.acquired) },
    ],
    updatedAt: c.lastCheck ?? state.settings.updatedAt,
    note: c.links.lost ? `${c.links.lost} monitored link${c.links.lost === 1 ? "" : "s"} lost` : `${sent} outreach email${sent === 1 ? "" : "s"} sent`,
  };
}

/** What Home and Projects show about the backlinks tools. */
export const backlinksSummaries = (project: Project, data: SeoData): ToolSummary[] => [auditSummary(project, data), linkBuildingSummary(project, data)];
