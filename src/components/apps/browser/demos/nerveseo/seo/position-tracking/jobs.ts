import { uid } from "../../../session";
import { addNotice, findProject } from "@/lib/demos/nerveseo-data";
import { evaluateAlerts } from "@/lib/demos/nerveseo-position-tracking-alerts";
import { finishCheck } from "@/lib/demos/nerveseo-position-tracking-data";
import { CHECK_JOB } from "@/lib/demos/nerveseo-position-tracking-types";
import type { JobHandlers } from "../job-types";
import { now, type JobSpec } from "../store";

/** Checks every keyword of a campaign. `quiet` skips the alert rules, as the first collection does. */
export function checkSpec(projectId: string, quiet = false): JobSpec | null {
  const campaign = now().positionTracking.campaigns[projectId];
  const keywords = now().positionTracking.keywords[projectId]?.length ?? 0;
  if (!campaign || !keywords) return null;
  const both = campaign.device === "both";
  const total = keywords * (both ? 2 : 1);
  return {
    kind: CHECK_JOB,
    projectId,
    total,
    seconds: 4,
    message: (done) => (done === 0 ? "Checking rankings" : done >= total ? "Updating reports" : `Checked ${done} of ${total} keyword${both ? "/device pairs" : "s"}`),
    doneMessage: `${keywords} keywords checked`,
    finish: (d) => {
      const checked = { ...d, positionTracking: finishCheck(d.positionTracking, projectId) };
      const project = findProject(checked, projectId);
      if (quiet || !project) return checked;
      const { data, alerts } = evaluateAlerts(checked, project);
      return alerts.reduceRight((all, a) => addNotice(all, { ...a, id: uid(), project_id: projectId, tool: "position-tracking" }), data);
    },
  };
}

export const positionTrackingJobs: JobHandlers = { [CHECK_JOB]: (id) => (id ? checkSpec(id) : null) };
