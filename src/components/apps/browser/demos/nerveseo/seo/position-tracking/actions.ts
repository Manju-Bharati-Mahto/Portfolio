import { getProject, latestJob, isActive, putSchedule, type SeoData } from "@/lib/demos/nerveseo-data";
import { AppError } from "@/lib/demos/nerveseo-format";
import * as pt from "@/lib/demos/nerveseo-position-tracking-data";
import { CHECK_JOB, type DeviceMode, type KeywordEntry } from "@/lib/demos/nerveseo-position-tracking-types";
import { act, cancelJob, edit, now, runJob } from "../store";
import { checkSpec } from "./jobs";

export type Cadence = "daily" | "weekly" | "off";
type Settings = { db: string; location: string; device: DeviceMode; competitors: string[] };

const write = (positionTracking: pt.PositionTrackingData) => edit((d) => ({ ...d, positionTracking }));
const tracking = () => now().positionTracking;
function owned(projectId: string) {
  const project = getProject(now(), projectId);
  const campaign = pt.getCampaign(tracking(), projectId);
  if (!campaign) throw new AppError("Set up Position Tracking for this project first.");
  return { project, campaign };
}
function check(projectId: string, quiet = false) {
  const active = latestJob(now(), projectId, CHECK_JOB);
  if (active && isActive(active)) cancelJob(active.id);
  const spec = checkSpec(projectId, quiet);
  return spec ? runJob(spec) : null;
}

export const setupCampaignAction = (projectId: string, input: Settings & { keywords: KeywordEntry[] }) =>
  act(() => {
    write(pt.createCampaign(tracking(), getProject(now(), projectId), input));
    edit((d) => putSchedule(d, { project_id: projectId, kind: CHECK_JOB, cadence: "daily", enabled: true }));
    return { jobId: check(projectId, true) };
  });

export const addKeywordsAction = (projectId: string, entries: KeywordEntry[]) =>
  act(() => {
    owned(projectId);
    const { data, added } = pt.addKeywords(tracking(), projectId, entries);
    write(data);
    return { added, jobId: added ? check(projectId, true) : null };
  });

export const deleteKeywordsAction = (projectId: string, ids: string[]) =>
  act(() => {
    owned(projectId);
    write(pt.removeKeywords(tracking(), projectId, ids));
    return { deleted: ids.length };
  });

export const runCheckAction = (projectId: string) =>
  act(() => {
    owned(projectId);
    const active = latestJob(now(), projectId, CHECK_JOB);
    if (active && isActive(active)) return { jobId: active.id };
    const jobId = check(projectId);
    if (!jobId) throw new AppError("Add at least one keyword to track.");
    return { jobId };
  });

export const cancelCheckAction = (projectId: string, jobId: string) =>
  act(() => {
    owned(projectId);
    cancelJob(jobId);
    return null;
  });

/* ── Tags ── */

export const createTagAction = (projectId: string, name: string) =>
  act(() => {
    owned(projectId);
    const { data, id } = pt.createTag(tracking(), projectId, name);
    write(data);
    return { id };
  });
export const renameTagAction = (projectId: string, tagId: string, name: string) => act(() => (write(pt.renameTag(tracking(), projectId, tagId, name)), null));
export const deleteTagAction = (projectId: string, tagId: string) => act(() => (write(pt.deleteTag(tracking(), projectId, tagId)), null));
export const tagKeywordsAction = (projectId: string, ids: string[], tag: { id?: string; name?: string }, mode: "add" | "remove") =>
  act(() => {
    const { data, id } = pt.tagKeywords(tracking(), projectId, ids, tag, mode);
    write(data);
    return { tagId: id };
  });

/* ── Campaign settings ── */

export const updateCampaignAction = (projectId: string, input: Settings) =>
  act(() => {
    const { project } = owned(projectId);
    const { data, reset, check: needed } = pt.changeCampaign(tracking(), project, input);
    write(data);
    return { jobId: needed ? check(projectId, true) : null, reset };
  });

export async function addCompetitorAction(projectId: string, domain: string) {
  const c = pt.getCampaign(tracking(), projectId);
  if (!c) return { ok: false as const, error: "Set up Position Tracking for this project first." };
  return updateCampaignAction(projectId, { db: c.db, location: c.location, device: c.device, competitors: [...c.competitors, domain] });
}

export const setScheduleAction = (projectId: string, cadence: Cadence) =>
  act(() => {
    owned(projectId);
    edit((d) => putSchedule(d, { project_id: projectId, kind: CHECK_JOB, cadence: cadence === "off" ? "daily" : cadence, enabled: cadence !== "off" }));
    return null;
  });

export const deleteCampaignAction = (projectId: string) =>
  act(() => {
    owned(projectId);
    const active = latestJob(now(), projectId, CHECK_JOB);
    if (active && isActive(active)) cancelJob(active.id);
    edit((d): SeoData => ({ ...d, positionTracking: pt.deleteCampaign(d.positionTracking, projectId), schedules: d.schedules.filter((s) => !(s.project_id === projectId && s.kind === CHECK_JOB)) }));
    return null;
  });

