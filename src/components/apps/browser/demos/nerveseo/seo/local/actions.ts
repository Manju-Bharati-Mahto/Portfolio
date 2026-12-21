import { getProject, putSchedule } from "@/lib/demos/nerveseo-data";
import { AppError } from "@/lib/demos/nerveseo-format";
import { getProfile, removeScan, runningScan, saveProfile, setRescan, type ScanSettings } from "@/lib/demos/nerveseo-local-data";
import type { BusinessProfile } from "@/lib/demos/nerveseo-local-profile-schema";
import { uid } from "../../../session";
import { act, edit, now, runJob } from "../store";
import { MAP_JOB, scanSpec } from "./jobs";

export const saveProfileAction = (projectId: string, input: BusinessProfile) => act(() => edit((d) => saveProfile(d, projectId, input)));

export const startScanAction = (projectId: string, input: ScanSettings) =>
  act(() => {
    getProject(now(), projectId);
    if (!getProfile(now(), projectId)) throw new AppError("Add your business profile first: the scan needs a location and category.");
    if (runningScan(now(), projectId)) throw new AppError("A scan is already running.");
    const scanId = uid();
    const spec = scanSpec(projectId, input, scanId);
    if (!spec) throw new AppError("The scan could not start.");
    return { scanId, jobId: runJob(spec) };
  });

export const deleteScanAction = (projectId: string, scanId: string) => act(() => edit((d) => removeScan(d, projectId, scanId)));

export const scanScheduleAction = (projectId: string, { enabled, ...settings }: ScanSettings & { enabled: boolean }) =>
  act(() => {
    if (enabled && !settings.keywords.length) throw new AppError("Run a scan first so the schedule knows which keywords to track.");
    edit((d) => putSchedule(enabled ? setRescan(d, projectId, settings) : d, { project_id: projectId, kind: MAP_JOB, cadence: "weekly", enabled }));
  });
