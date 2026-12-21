import { act, cancelJob, edit, now, runJob } from "../store";
import { findProject, getProject, isActive, latestJob, putSchedule } from "@/lib/demos/nerveseo-data";
import { AppError } from "@/lib/demos/nerveseo-format";
import { CRAWL_KIND, parseConfig, type ConfigInput } from "@/lib/demos/nerveseo-site-audit-config";
import { getCrawl } from "@/lib/demos/nerveseo-site-audit-data";
import { crawlSpec, cwvSpec } from "./jobs";

function save(projectId: string, input: ConfigInput) {
  const project = getProject(now(), projectId);
  const config = parseConfig(project, input);
  const on = config.schedule !== "off";
  edit((d) => {
    const projects = d.projects.map((p) => (p.id === project.id ? { ...p, settings: { ...p.settings, siteAudit: config } } : p));
    return putSchedule({ ...d, projects }, { project_id: project.id, kind: CRAWL_KIND, cadence: config.schedule === "daily" ? "daily" : "weekly", enabled: on });
  });
  return config;
}

export const saveAuditSettings = (projectId: string, input: ConfigInput) => act(() => ({ config: save(projectId, input) }));

export const startAudit = (projectId: string, input?: ConfigInput) =>
  act(() => {
    if (input) save(projectId, input);
    const active = latestJob(now(), projectId, CRAWL_KIND);
    if (active && isActive(active)) return { jobId: active.id };
    const spec = crawlSpec(projectId);
    if (!spec) throw new AppError("Project not found.");
    return { jobId: runJob(spec) };
  });

export const stopAudit = (projectId: string, jobId: string) =>
  act(() => {
    if (!findProject(now(), projectId)) throw new AppError("Project not found.");
    cancelJob(jobId);
    return null;
  });

export const remeasureCwv = (projectId: string, crawlId: string) =>
  act(() => {
    const crawl = getCrawl(now().siteAudit, projectId, crawlId);
    if (!crawl || crawl.details_pruned) throw new AppError("Crawl not found.");
    return { jobId: runJob(cwvSpec(projectId, crawlId)) };
  });
