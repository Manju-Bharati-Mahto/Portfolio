import { useState } from "react";
import { act, cancelJob, useData } from "../store";
import { Button } from "../ui/button";
import { Spinner } from "../ui/feedback";
import { Bar } from "../ui/progress";

/** Follows the check while it runs. The results show up as soon as it is done. */
export function JobProgress({ jobId, title = "Collecting ideas", unit = "pages" }: { jobId: string; title?: string; unit?: string }) {
  const job = useData().jobs.find((j) => j.id === jobId);
  const [cancelling, setCancelling] = useState(false);
  if (!job) return null;
  const pct = job.total ? Math.round((job.progress / job.total) * 100) : 0;
  return (
    <div className="rounded-lg border border-(--n-border) bg-(--n-surface) px-4 py-3.5 shadow-(--n-shadow-sm)" role="status" aria-live="polite">
      <div className="flex flex-wrap items-center gap-3">
        <Spinner />
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold text-(--n-text)">
            {job.status === "queued" ? "Waiting for a worker…" : title}
            {job.total > 0 && (
              <span className="ml-2 font-normal text-(--n-text-2)">
                {job.progress} of {job.total} {unit} · {pct}%
              </span>
            )}
          </div>
          <div className="truncate text-[13.5px] text-(--n-text-3)">{job.message ?? "Starting"}</div>
        </div>
        <Button
          size="sm"
          variant="ghost"
          loading={cancelling}
          onClick={() => {
            setCancelling(true);
            void act(() => cancelJob(jobId));
          }}
        >
          Cancel
        </Button>
      </div>
      <Bar value={job.status === "queued" ? 2 : Math.max(4, pct)} className="mt-3 h-2" color="var(--n-brand)" />
    </div>
  );
}
