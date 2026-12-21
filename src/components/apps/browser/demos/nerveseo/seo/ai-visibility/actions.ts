import { aiContextFor, checkNames, freshPrompts, listPrompts, putNames, putPrompts, putReadiness } from "@/lib/demos/nerveseo-ai-visibility-data";
import { suggestPrompts } from "@/lib/demos/nerveseo-ai-visibility-engine";
import { LIVE_ENGINES } from "@/lib/demos/nerveseo-ai-visibility-meta";
import { getProject, isActive, latestJob } from "@/lib/demos/nerveseo-data";
import { AppError } from "@/lib/demos/nerveseo-format";
import { uid } from "../../../session";
import { act, edit, now, runJob } from "../store";
import { AI_JOB, liveCheckSpec } from "./jobs";

function add(projectId: string, prompts: string[], source: "suggested" | "custom") {
  const tracked = listPrompts(now(), projectId);
  const fresh = freshPrompts(tracked, prompts);
  const createdAt = new Date().toISOString();
  edit((d) => putPrompts(d, projectId, [...tracked, ...fresh.map((prompt) => ({ id: uid(), prompt, source, createdAt }))]));
  return fresh.length;
}

export const addPromptsAction = (projectId: string, prompts: string[], source: "suggested" | "custom" = "custom") =>
  act(() => {
    const added = add(projectId, prompts, source);
    if (!added) throw new AppError("Those prompts are already tracked.");
    return { added };
  });
export const suggestPromptsAction = (projectId: string) =>
  act(() => {
    const d = now();
    const project = getProject(d, projectId);
    const known = new Set(listPrompts(d, projectId).map((p) => p.prompt));
    const fresh = suggestPrompts(aiContextFor(d, project), project).filter((p) => !known.has(p));
    if (!fresh.length) throw new AppError("All suggested prompts are already tracked.");
    return { added: add(projectId, fresh, "suggested") };
  });
export const removePromptsAction = (projectId: string, ids: string[]) =>
  act(() =>
    edit((d) =>
      putPrompts(
        d,
        projectId,
        listPrompts(d, projectId).filter((p) => !ids.includes(p.id)),
      ),
    ),
  );
export const saveCompetitorNamesAction = (projectId: string, names: string[]) => act(() => edit((d) => putNames(d, projectId, checkNames(names))));
export async function runReadinessAction(projectId: string) {
  // Reading robots.txt and the homepage takes a moment in the real app
  await new Promise((r) => setTimeout(r, 900));
  return act(() => edit((d) => putReadiness(d, getProject(d, projectId))));
}
export const runLiveCheckAction = (projectId: string, engines?: string[]) =>
  act(() => {
    const running = latestJob(now(), projectId, AI_JOB);
    if (running && isActive(running)) return { jobId: running.id };
    const chosen = LIVE_ENGINES.map((e) => e.id).filter((id) => !engines?.length || engines.includes(id));
    if (!chosen.length) throw new AppError("None of the selected engines is connected.");
    const spec = liveCheckSpec(projectId, chosen);
    if (!spec) throw new AppError("Add prompts to track first.");
    return { jobId: runJob(spec) };
  });
