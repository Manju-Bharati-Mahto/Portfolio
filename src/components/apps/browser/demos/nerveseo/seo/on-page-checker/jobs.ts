import { findProject, latestJob } from "@/lib/demos/nerveseo-data";
import { addRun, latestRun, listTargets, ONPAGE_JOB, runResults } from "@/lib/demos/nerveseo-content-data";
import { uid } from "../../../session";
import type { JobHandlers } from "../job-types";
import { notify, now, type JobSpec } from "../store";

/** Reads every page of the project and compares it with the top 10 for its keyword. */
function onPageSpec(projectId: string | null): JobSpec | null {
  const project = findProject(now(), projectId);
  if (!project) return null;
  const targets = listTargets(now(), project.id);
  if (!targets.length) return null;
  const created_at = new Date().toISOString();
  return {
    kind: ONPAGE_JOB,
    projectId: project.id,
    total: targets.length,
    seconds: 5,
    message: (done) => {
      const t = targets[Math.min(done, targets.length - 1)];
      return done % 2 ? `Benchmarking the top 10 for “${t.keyword}”` : `Fetching ${t.url}`;
    },
    doneMessage: `${targets.length} pages checked`,
    finish: (d) => {
      setTimeout(() => announce(project.id), 0);
      return addRun(d, project.id, { id: uid(), targets, created_at, finished_at: new Date().toISOString() });
    },
  };
}

function announce(projectId: string) {
  const d = now();
  const project = findProject(d, projectId);
  const run = latestRun(d, projectId);
  if (!project || !run || latestJob(d, projectId, ONPAGE_JOB)?.status !== "done") return;
  const results = runResults(d, project, run);
  const ideas = results.flatMap((r) => r.ideas);
  const failed = results.filter((r) => !r.page).length;
  void notify({
    project_id: projectId,
    tool: "on-page-checker",
    severity: failed ? "warning" : "success",
    title: `On Page SEO Checker: ${ideas.length} ideas for ${results.length} page${results.length === 1 ? "" : "s"}`,
    body: `${ideas.filter((i) => i.priority === "high").length} high-priority ideas.${failed ? ` ${failed} page(s) could not be fetched.` : ""}`,
    href: `/on-page-checker?project=${projectId}`,
  });
}

export const contentJobs: JobHandlers = { [ONPAGE_JOB]: onPageSpec };
