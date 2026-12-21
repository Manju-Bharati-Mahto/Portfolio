import { uid } from "../../../session";
import { getProject, putSchedule } from "@/lib/demos/nerveseo-data";
import { getLinkBuilding, putLinkBuilding } from "@/lib/demos/nerveseo-backlinks-data";
import { addLink, removeLink, saveSetup, saveTemplate, setProspectState, updatePipelineRow, VERIFY_JOB, type LinkBuildingState, type PipelinePatch } from "@/lib/demos/nerveseo-backlinks-link-building";
import type { PipelineRow } from "@/lib/demos/nerveseo-backlinks-types";
import { AppError } from "@/lib/demos/nerveseo-format";
import { act, edit, now, runJob } from "../store";
import { startOnce, verifySpec } from "../backlink-audit/jobs";

/** Works out the new state first, so a mistake in the input changes nothing. */
function update(projectId: string, change: (s: LinkBuildingState) => LinkBuildingState) {
  const next = change(getLinkBuilding(now(), projectId));
  edit((d) => putLinkBuilding(d, projectId, next));
}

export const saveLbSetupAction = (projectId: string, input: { keywords: string[]; competitors: string[] }) =>
  act(() => {
    const project = getProject(now(), projectId);
    update(projectId, (s) => saveSetup(s, project, input));
    return null;
  });

export const saveTemplateAction = (projectId: string, input: { subject: string; body: string; senderName: string }) =>
  act(() => {
    update(projectId, (s) => saveTemplate(s, input));
    return null;
  });

export const setProspectStateAction = (projectId: string, domains: string[], state: PipelineRow["state"] | null) =>
  act(() => {
    const project = getProject(now(), projectId);
    const { next, count } = setProspectState(getLinkBuilding(now(), projectId), project, domains, state);
    update(projectId, () => next);
    return { count };
  });

export const updatePipelineAction = (projectId: string, domain: string, patch: PipelinePatch) =>
  act(() => {
    update(projectId, (s) => updatePipelineRow(s, domain, patch));
    return null;
  });

export const addLinkAction = (projectId: string, input: { sourceUrl: string; prospectDomain?: string | null }) =>
  act(() => {
    const project = getProject(now(), projectId);
    const id = uid();
    update(projectId, (s) => addLink(s, project, id, input));
    if (!now().schedules.some((s) => s.project_id === projectId && s.kind === VERIFY_JOB)) edit((d) => putSchedule(d, { project_id: projectId, kind: VERIFY_JOB, cadence: "daily" }));
    return { id, jobId: runJob(verifySpec(projectId, [id])!) };
  });

export const removeLinkAction = (projectId: string, id: string) =>
  act(() => {
    update(projectId, (s) => removeLink(s, id));
    return null;
  });

export const verifyLinksAction = (projectId: string, linkIds?: string[]) =>
  act(() => {
    getProject(now(), projectId);
    const spec = verifySpec(projectId, linkIds);
    if (!spec) throw new AppError("Set up the Link Building Tool first.");
    return { jobId: linkIds ? runJob(spec) : startOnce(spec) };
  });
