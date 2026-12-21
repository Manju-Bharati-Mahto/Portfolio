import { uid } from "../../../session";
import { findProject, isActive, latestJob } from "@/lib/demos/nerveseo-data";
import { addRun, AUDIT_JOB, listAuditRuns, newToxicDomains, type AuditRun } from "@/lib/demos/nerveseo-backlinks-audit";
import { getAudit, getLinkBuilding, LEVEL_LABEL, putAudit, putLinkBuilding } from "@/lib/demos/nerveseo-backlinks-data";
import { recordCheck, VERIFY_JOB } from "@/lib/demos/nerveseo-backlinks-link-building";
import type { JobHandlers } from "../job-types";
import { notify, now, runJob, type JobSpec } from "../store";

/** Scores every referring domain again and adds the result to the history. */
export function auditSpec(projectId: string | null, trigger: AuditRun["trigger"]): JobSpec | null {
  const project = findProject(now(), projectId);
  if (!project || !getAudit(now(), project.id).settings) return null;
  const total = listAuditRuns(project, addRun(getAudit(now(), project.id), project, "next", trigger))[0].analyzed;
  const stage = (done: number) => {
    const part = done / total;
    if (part < 0.15) return "Collecting referring domains";
    if (part < 0.35) return `Scoring ${total.toLocaleString("en-US")} referring domains`;
    if (part < 0.85) return `Saved ${done.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} domains`;
    return "Comparing with the previous audit";
  };
  return {
    kind: AUDIT_JOB,
    projectId: project.id,
    total,
    seconds: 5,
    message: stage,
    doneMessage: "Audit complete",
    finish: (d) => {
      const audit = addRun(getAudit(d, project.id), project, uid(), trigger);
      // The alert needs the finished result, so it follows in its own change
      setTimeout(() => announce(project.id), 0);
      return putAudit(d, project.id, audit);
    },
  };
}

function announce(projectId: string) {
  const project = findProject(now(), projectId);
  if (!project) return;
  const audit = getAudit(now(), projectId);
  const [latest] = listAuditRuns(project, audit);
  if (!latest) return;
  const alert = { project_id: projectId, tool: "backlink-audit", href: `/backlink-audit?project=${projectId}&tab=audit` };
  if (audit.runs.length === 1)
    return notify({
      ...alert,
      severity: latest.toxic ? "warning" : "success",
      title: `Backlink Audit ready for ${project.domain}`,
      body: `${latest.analyzed.toLocaleString("en-US")} referring domains analyzed: ${latest.toxic} toxic, ${latest.potentiallyToxic} potentially toxic. Overall toxic score ${latest.toxicScore} (${LEVEL_LABEL[latest.level]}).`,
    });
  const fresh = newToxicDomains(project, audit);
  if (fresh.length)
    notify({
      ...alert,
      severity: "warning",
      title: `${fresh.length} new toxic domain${fresh.length === 1 ? "" : "s"} linking to ${project.domain}`,
      body: `${fresh.slice(0, 5).join(", ")}${fresh.length > 5 ? ` and ${fresh.length - 5} more` : ""}. Review them and add to your disavow list if needed.`,
    });
}

/** Looks at the monitored links one after the other, so the list fills in while it works. */
export function verifySpec(projectId: string | null, linkIds?: string[]): JobSpec | null {
  const project = findProject(now(), projectId);
  if (!project || !getLinkBuilding(now(), project.id).settings) return null;
  const links = getLinkBuilding(now(), project.id).links.filter((l) => !linkIds || linkIds.includes(l.id)).reverse();
  const before = new Map(links.map((l) => [l.id, l.status]));
  let at = 0;
  const upTo = (d: ReturnType<typeof now>, done: number) => {
    let state = getLinkBuilding(d, project.id);
    for (; at < Math.min(done, links.length); at++) state = recordCheck(state, links[at].id, project.domain);
    return putLinkBuilding(d, project.id, state);
  };
  return {
    kind: VERIFY_JOB,
    projectId: project.id,
    total: links.length,
    seconds: Math.min(6, 1.5 + links.length * 0.5),
    message: (done) => (links[done] ? `Checking ${links[done].sourceUrl}` : links.length ? "Finishing" : "No links to check"),
    doneMessage: `${links.length} link${links.length === 1 ? "" : "s"} checked`,
    step: upTo,
    finish: (d) => {
      const next = upTo(d, links.length);
      const lost = getLinkBuilding(next, project.id).links.filter((l) => l.status === "lost" && before.get(l.id) === "active");
      if (lost.length)
        setTimeout(() =>
          notify({
            project_id: project.id,
            tool: "link-building",
            severity: "critical",
            title: `${lost.length} monitored backlink${lost.length === 1 ? "" : "s"} to ${project.domain} lost`,
            body: lost.slice(0, 3).map((l) => l.sourceUrl).join(", ") + (lost.length > 3 ? ` and ${lost.length - 3} more` : ""),
            href: `/link-building?project=${project.id}&tab=monitor`,
          }), 0);
      return next;
    },
  };
}

/** Starts the job, or returns the one that is already at work on this project. */
export function startOnce(spec: JobSpec | null): string | null {
  if (!spec) return null;
  const busy = latestJob(now(), spec.projectId ?? "", spec.kind);
  return busy && isActive(busy) ? busy.id : runJob(spec);
}

export const backlinksJobs: JobHandlers = {
  [AUDIT_JOB]: (projectId) => auditSpec(projectId, "scheduled"),
  [VERIFY_JOB]: (projectId) => verifySpec(projectId),
};
