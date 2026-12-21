import { AppError } from "@/lib/demos/nerveseo-format";
import { startJob } from "../jobs";
import { act, cancelJob, now } from "../store";

export const cancelJobAction = (id: string) => act(() => cancelJob(id));

/** Runs a failed or cancelled job again: the same work for the same project. */
export const retryJobAction = (id: string) =>
  act(() => {
    const job = now().jobs.find((j) => j.id === id);
    if (!job || (job.status !== "failed" && job.status !== "cancelled")) throw new AppError("Only failed or cancelled jobs can be retried.");
    return { id: startJob(job.kind, job.project_id) };
  });
