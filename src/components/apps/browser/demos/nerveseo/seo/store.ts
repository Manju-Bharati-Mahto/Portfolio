import { createDemo, uid } from "../../session";
import { AppError } from "@/lib/demos/nerveseo-format";
import { addNotice, seedSeo, type Job, type Notice, type SeoData } from "@/lib/demos/nerveseo-data";

export const useSeo = createDemo(seedSeo);

/** The whole workspace's data, for a page. */
export const useData = () => useSeo((s) => s.data);
/** The same, for an action that runs after a click. */
export const now = () => useSeo.getState().data;
export const edit = (change: (d: SeoData) => SeoData) => useSeo.getState().change(change);

export type ActionResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };
/**
 * The real app's buttons call the server and wait for an answer. Here the "server" is the store above,
 * and the answer has the same shape, so the screens work the same way.
 */
export async function act<T>(run: () => T): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: run() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message };
    throw e;
  }
}

export const notify = (n: Omit<Notice, "id" | "created_at" | "read_at">) => edit((d) => addNotice(d, { ...n, id: uid() }));

/* ── Background jobs ── */

export interface JobSpec {
  kind: string;
  projectId: string | null;
  /** How many units the progress bar counts, such as pages or keywords */
  total: number;
  /** How long it seems to take. Keep it short: nobody waits minutes for a demo. */
  seconds?: number;
  message?: (done: number, total: number) => string;
  /** Runs at each step, for screens that fill in while the job works */
  step?: (d: SeoData, done: number, total: number) => SeoData;
  /** Writes the result. The job is marked as done in the same change. */
  finish: (d: SeoData) => SeoData;
  doneMessage?: string;
  /** Runs when somebody cancels it */
  cancelled?: (d: SeoData) => SeoData;
}
const specs = new Map<string, JobSpec>();
const patch = (id: string, change: Partial<Job>) => (d: SeoData): SeoData => ({ ...d, jobs: d.jobs.map((j) => (j.id === id ? { ...j, ...change } : j)) });
const STEPS = 12;

/** Adds a job to Activity and works through it. Resetting the demo or deleting the project stops it. */
export function runJob(spec: JobSpec): string {
  const id = uid();
  specs.set(id, spec);
  const stamp = new Date().toISOString();
  edit((d) => ({ ...d, jobs: [{ id, project_id: spec.projectId, kind: spec.kind, status: "queued", progress: 0, total: spec.total, message: null, error: null, attempts: 1, created_at: stamp, started_at: null, finished_at: null }, ...d.jobs] }));
  let at = 0;
  const tick = () => {
    const job = now().jobs.find((j) => j.id === id);
    if (!job || job.status === "cancelled") return;
    if (at < STEPS) {
      const done = Math.round((spec.total * at) / STEPS);
      edit((d) => (spec.step ? spec.step(d, done, spec.total) : d));
      edit(patch(id, { status: "running", started_at: job.started_at ?? new Date().toISOString(), progress: done, message: spec.message?.(done, spec.total) ?? `${done} of ${spec.total}` }));
      at++;
      setTimeout(tick, ((spec.seconds ?? 4) * 1000) / STEPS);
    } else {
      edit((d) => patch(id, { status: "done", progress: spec.total, message: spec.doneMessage ?? null, finished_at: new Date().toISOString() })(spec.finish(d)));
      specs.delete(id);
    }
  };
  setTimeout(tick, 350);
  return id;
}
export function cancelJob(id: string) {
  const job = now().jobs.find((j) => j.id === id);
  if (!job || (job.status !== "queued" && job.status !== "running")) throw new AppError("Only queued or running jobs can be cancelled.");
  const spec = specs.get(id);
  edit((d) => patch(id, { status: "cancelled", finished_at: new Date().toISOString() })(spec?.cancelled ? spec.cancelled(d) : d));
}
