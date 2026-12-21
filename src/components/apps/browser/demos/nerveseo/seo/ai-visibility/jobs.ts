import { addResults, aiContextFor, collectAnswers, latestAiVisibility, listPrompts, nextRunNumber } from "@/lib/demos/nerveseo-ai-visibility-data";
import { engineName, LIVE_ENGINES, type EngineId } from "@/lib/demos/nerveseo-ai-visibility-meta";
import { findProject } from "@/lib/demos/nerveseo-data";
import { uid } from "../../../session";
import type { JobHandlers } from "../job-types";
import { notify, now, type JobSpec } from "../store";

export const AI_JOB = "ai-visibility.run";

/** Asks each engine every prompt. The answers come in while it works. */
export function liveCheckSpec(projectId: string | null, engines: EngineId[] = LIVE_ENGINES.map((e) => e.id)): JobSpec | null {
  const d = now();
  const project = findProject(d, projectId);
  const prompts = project ? listPrompts(d, project.id).map((p) => p.prompt) : [];
  if (!project || !prompts.length) return null;
  const run = nextRunNumber(d, project.id);
  const answers = collectAnswers(aiContextFor(d, project), prompts, engines, run, uid(), new Date().toISOString());
  return {
    kind: AI_JOB,
    projectId: project.id,
    total: answers.length,
    seconds: 5,
    message: (done) => {
      const a = answers[Math.min(done, answers.length - 1)];
      return `${engineName(a.engine)}: ${a.prompt}`;
    },
    doneMessage: `${answers.length} answers collected`,
    step: (x, done) => addResults(x, project.id, run, answers.slice(0, done)),
    finish: (x) => {
      const next = addResults(x, project.id, run, answers);
      const n = latestAiVisibility(next, project);
      setTimeout(
        () =>
          void notify({
            project_id: project.id,
            tool: "ai-visibility",
            severity: "success",
            title: `AI visibility check finished for ${project.domain}`,
            body: n ? `Score ${n.score}/100. Mentioned in ${n.mentioned} of ${n.answers} answers in the last 7 days.` : `${answers.length} answers collected.`,
            href: `/ai-visibility?project=${project.id}&tab=live`,
          }),
        0,
      );
      return next;
    },
  };
}

export const aiVisibilityJobs: JobHandlers = { [AI_JOB]: (projectId) => liveCheckSpec(projectId) };
