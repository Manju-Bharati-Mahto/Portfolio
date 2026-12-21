import { AppError } from "@/lib/demos/nerveseo-format";
import { now, runJob } from "./store";
import { aiVisibilityJobs } from "./ai-visibility/jobs";
import { backlinksJobs } from "./backlink-audit/jobs";
import { contentJobs } from "./on-page-checker/jobs";
import { localJobs } from "./local/jobs";
import { positionTrackingJobs } from "./position-tracking/jobs";
import { reportsJobs } from "./reports/jobs";
import { siteAuditJobs } from "./site-audit/jobs";
import type { JobHandlers } from "./job-types";

const HANDLERS: JobHandlers = { ...siteAuditJobs, ...positionTrackingJobs, ...contentJobs, ...backlinksJobs, ...localJobs, ...aiVisibilityJobs, ...reportsJobs };

/** Starts a job by its name. Schedules ("Run now") and Activity ("Retry") use this. */
export function startJob(kind: string, projectId: string | null): string {
  const spec = HANDLERS[kind]?.(projectId);
  if (!spec) throw new AppError("This job type is no longer available.");
  const busy = now().jobs.find((j) => j.kind === kind && j.project_id === projectId && (j.status === "queued" || j.status === "running"));
  return busy?.id ?? runJob(spec);
}
