import { addTargets, listTargets, liveSuggestions, ONPAGE_JOB, removeTargets, setIdeaDone } from "@/lib/demos/nerveseo-content-data";
import { getProject, putSchedule } from "@/lib/demos/nerveseo-data";
import { AppError } from "@/lib/demos/nerveseo-format";
import { uid } from "../../../session";
import { startJob } from "../jobs";
import { act, edit, now } from "../store";

export const addTargetsAction = (projectId: string, pairs: { url: string; keyword: string; origin?: string }[]) =>
  act(() => {
    if (pairs.length > 200) throw new AppError("Add at most 200 rows at a time.");
    const { data, added, skipped } = addTargets(now(), getProject(now(), projectId), pairs, uid);
    edit(() => data);
    return { added, skipped };
  });
export const removeTargetsAction = (projectId: string, ids: string[]) => act(() => edit((d) => removeTargets(d, projectId, ids)));
export async function discoverLiveAction(projectId: string) {
  // Reading the home page takes a moment in the real app
  await new Promise((r) => setTimeout(r, 900));
  return act(() => liveSuggestions(now(), getProject(now(), projectId)));
}
export const startRunAction = (projectId: string) =>
  act(() => {
    if (!listTargets(now(), projectId).length) throw new AppError("Add at least one page and keyword first.");
    return startJob(ONPAGE_JOB, projectId);
  });
export const toggleIdeaAction = (targetId: string, ideaId: string, done: boolean) => act(() => edit((d) => setIdeaDone(d, targetId, ideaId, done)));
export const setWeeklyAction = (projectId: string, enabled: boolean) => act(() => edit((d) => putSchedule(d, { project_id: projectId, kind: ONPAGE_JOB, cadence: "weekly", enabled })));
