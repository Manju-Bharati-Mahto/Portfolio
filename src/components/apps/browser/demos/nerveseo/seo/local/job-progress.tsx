import { Loader2, X } from "lucide-react";
import { useState } from "react";
import { act, cancelJob, useData } from "../store";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { cn } from "@/lib/cn";

/** Follows a job while it runs. The page shows the result as soon as it is done. */
export function JobProgress({ jobId, title, className, cancellable = true }: { jobId: string; title: string; className?: string; cancellable?: boolean }) {
  const job = useData().jobs.find((j) => j.id === jobId);
  const [cancelling, setCancelling] = useState(false);
  if (!job) return null;
  const pct = job.total > 0 ? Math.min(100, Math.round((job.progress / job.total) * 100)) : null;
  return (
    <Card className={cn("px-4 py-3.5", className)}>
      <div className="flex items-center gap-3" role="status" aria-live="polite">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-(--n-brand)" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-[14.5px] font-semibold text-(--n-text)">{title}</span>
            <span className="tabular-nums text-[13px] text-(--n-text-3)">{job.status === "queued" ? "Queued…" : pct != null ? `${job.progress.toLocaleString()} / ${job.total.toLocaleString()} · ${pct}%` : "Working…"}</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-(--n-surface-3)">
            <div className={cn("h-full rounded-full bg-(--n-brand) transition-[width] duration-500", pct == null && "w-1/3 animate-pulse")} style={pct != null ? { width: `${Math.max(3, pct)}%` } : undefined} />
          </div>
          {job.message && <div className="mt-1 truncate text-[13px] text-(--n-text-3)">{job.message}</div>}
        </div>
        {cancellable && (
          <Button
            size="sm"
            variant="ghost"
            loading={cancelling}
            aria-label="Cancel job"
            onClick={() => {
              setCancelling(true);
              void act(() => cancelJob(jobId));
            }}
          >
            <X className="h-3.5 w-3.5" /> Cancel
          </Button>
        )}
      </div>
    </Card>
  );
}
