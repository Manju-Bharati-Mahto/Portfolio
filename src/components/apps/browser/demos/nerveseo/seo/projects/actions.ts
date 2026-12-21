import { uid } from "../../../session";
import { AppError, rootDomain } from "@/lib/demos/nerveseo-format";
import { getProject, nextRun, type Cadence } from "@/lib/demos/nerveseo-data";
import { editProject, newProject, type ProjectInput } from "@/lib/demos/nerveseo-projects";
import { startJob } from "../jobs";
import { act, edit, now } from "../store";

export const createProjectAction = (input: ProjectInput) =>
  act(() => {
    const p = newProject(now().projects, uid(), input);
    edit((d) => ({ ...d, projects: [p, ...d.projects] }));
    return { id: p.id, domain: p.domain };
  });

export const updateProjectAction = (id: string, input: Partial<ProjectInput>) =>
  act(() => {
    const next = editProject(getProject(now(), id), input);
    edit((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? next : p)) }));
    return { id };
  });

export const deleteProjectAction = (id: string) =>
  act(() => {
    getProject(now(), id);
    // Its jobs, schedules and alerts go with it, so no count elsewhere still includes them
    edit((d) => ({
      ...d,
      projects: d.projects.filter((p) => p.id !== id),
      jobs: d.jobs.filter((j) => j.project_id !== id),
      schedules: d.schedules.filter((s) => s.project_id !== id),
      notices: d.notices.filter((n) => n.project_id !== id),
    }));
    return null;
  });

export const updateScheduleAction = (projectId: string, kind: string, patch: { enabled?: boolean; cadence?: Cadence; runNow?: boolean }) =>
  act(() => {
    if (!now().schedules.some((s) => s.project_id === projectId && s.kind === kind)) throw new AppError("Schedule not found.");
    if (patch.runNow) startJob(kind, projectId);
    edit((d) => ({
      ...d,
      schedules: d.schedules.map((s) => {
        if (s.project_id !== projectId || s.kind !== kind) return s;
        const cadence = patch.cadence ?? s.cadence;
        return { ...s, cadence, enabled: patch.enabled ?? s.enabled, next_run_at: patch.cadence || patch.runNow ? nextRun(cadence) : s.next_run_at, last_run_at: patch.runNow ? new Date().toISOString() : s.last_run_at };
      }),
    }));
    return null;
  });

export const addCompetitorAction = (projectId: string, domain: string) =>
  act(() => {
    const p = getProject(now(), projectId);
    const d = rootDomain(domain);
    if (d === p.domain) throw new AppError("That is the project's own domain.");
    const next = editProject(p, { competitors: [...p.competitors, d] });
    edit((s) => ({ ...s, projects: s.projects.map((x) => (x.id === projectId ? next : x)) }));
    return { competitors: next.competitors };
  });
