import { checkSettings, getProfile, listScans, newScan, putScan, rescanSettings, scanGrid, scanNumbers, type ScanSettings } from "@/lib/demos/nerveseo-local-data";
import { findProject } from "@/lib/demos/nerveseo-data";
import { uid } from "../../../session";
import type { JobHandlers } from "../job-types";
import { notify, now, type JobSpec } from "../store";

export const MAP_JOB = "local.map-scan";

/** Looks at every grid point for every keyword, and fills in the scan that is already in the list. */
export function scanSpec(projectId: string | null, input?: ScanSettings, id = uid()): JobSpec | null {
  const d = now();
  const project = findProject(d, projectId);
  const profile = project && getProfile(d, project.id);
  if (!project || !profile) return null;
  const s = checkSettings(input ?? rescanSettings(d, project.id, profile));
  const scan = newScan(d, project, profile, id, s);
  const cells = s.grid * s.grid;
  const total = cells * s.keywords.length;
  const current = (x: typeof d) => listScans(x, project.id).find((y) => y.id === id);
  return {
    kind: MAP_JOB,
    projectId: project.id,
    total,
    seconds: 4,
    message: (done) => `Checking “${s.keywords[Math.min(Math.floor(done / cells), s.keywords.length - 1)]}”`,
    doneMessage: `${total} grid points checked`,
    step: (x) => (current(x)?.status === "running" ? x : putScan(x, { ...scan, status: "running" })),
    cancelled: (x) => putScan(x, { ...scan, status: "cancelled", finished_at: new Date().toISOString() }),
    finish: (x) => {
      const finished = { ...scan, status: "done" as const, finished_at: new Date().toISOString(), results: scanGrid(project, profile, scan) };
      const n = scanNumbers(finished);
      setTimeout(
        () =>
          void notify({
            project_id: project.id,
            tool: "local-map",
            severity: "success",
            title: `Map scan finished for ${profile.name}`,
            body: `Share of local voice ${n.solv ?? 0}%, average rank ${n.avgRank ?? "20+"}.`,
            href: `/local/map-rank-tracker?project=${project.id}&scan=${id}`,
          }),
        0,
      );
      return putScan(x, finished);
    },
  };
}

export const localJobs: JobHandlers = { [MAP_JOB]: (projectId) => scanSpec(projectId) };
