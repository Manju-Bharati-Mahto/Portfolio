import { getProject, putSchedule } from "@/lib/demos/nerveseo-data";
import { AUDIT_JOB, auditSettings, disavowText, listAuditDomains, listOrphanEntries, setDomainsList, updateRemoveEntry, type AuditSettings } from "@/lib/demos/nerveseo-backlinks-audit";
import { getAudit, putAudit } from "@/lib/demos/nerveseo-backlinks-data";
import type { AuditList, RemoveStatus } from "@/lib/demos/nerveseo-backlinks-types";
import { AppError, downloadBlob } from "@/lib/demos/nerveseo-format";
import { act, edit, now } from "../store";
import { auditSpec, startOnce } from "./jobs";

const start = (projectId: string, trigger: "setup" | "manual") => {
  const jobId = startOnce(auditSpec(projectId, trigger));
  if (!jobId) throw new AppError("Set up Backlink Audit first.");
  return { jobId };
};

/** Saves the setup, turns the weekly schedule on or off and starts an audit. */
export const saveAuditSetupAction = (projectId: string, input: AuditSettings) =>
  act(() => {
    getProject(now(), projectId);
    const settings = auditSettings(input);
    const first = !getAudit(now(), projectId).runs.length;
    edit((d) => putSchedule(putAudit(d, projectId, { ...getAudit(d, projectId), settings }), { project_id: projectId, kind: AUDIT_JOB, cadence: "weekly", enabled: settings.weekly }));
    return start(projectId, first ? "setup" : "manual");
  });

export const runAuditAction = (projectId: string) =>
  act(() => {
    getProject(now(), projectId);
    return start(projectId, "manual");
  });

export const setListAction = (projectId: string, domains: string[], list: AuditList | null) =>
  act(() => {
    getProject(now(), projectId);
    const { next, count } = setDomainsList(getAudit(now(), projectId), domains, list);
    edit((d) => putAudit(d, projectId, next));
    return { count };
  });

export const updateRemoveAction = (projectId: string, domain: string, patch: { contact?: string; status?: RemoveStatus; note?: string }) =>
  act(() => {
    const next = updateRemoveEntry(getAudit(now(), projectId), domain, patch);
    edit((d) => putAudit(d, projectId, next));
    return null;
  });

/** The text of disavow.txt as the lists stand now. */
export function currentDisavow(projectId: string) {
  const project = getProject(now(), projectId);
  const audit = getAudit(now(), projectId);
  const rows = listAuditDomains(project, audit);
  return { domain: project.domain, text: disavowText(project.domain, [...rows, ...listOrphanEntries(rows, audit)].filter((r) => r.list === "disavow")) };
}
export function downloadDisavow(projectId: string) {
  const { domain, text } = currentDisavow(projectId);
  downloadBlob(`disavow-${domain}.txt`, new Blob([text], { type: "text/plain;charset=utf-8" }));
}
