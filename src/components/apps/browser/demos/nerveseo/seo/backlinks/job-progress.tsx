import { cn } from "@/lib/cn";
import { useData } from "../store";
import { Card } from "../ui/card";
import { Callout, Spinner } from "../ui/feedback";

/** Follows a background job while it waits and works. */
export function JobProgress({ jobId, title, className }: { jobId: string; title: string; className?: string }) {
  const job = useData().jobs.find((j) => j.id === jobId);
  if (!job) return null;
  if (job.status === "failed")
    return (
      <Callout tone="critical" title={`${title} failed`} className={className}>
        {job.error || "The job stopped unexpectedly. Try running it again."}
      </Callout>
    );
  if (job.status === "done" || job.status === "cancelled") return null;
  const pct = job.total ? Math.round((job.progress / job.total) * 100) : null;
  return (
    <Card className={cn("px-4 py-3", className)}>
      <div className="flex items-center gap-3">
        <Spinner />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[14px]">
            <span className="font-medium text-(--n-text)">{title}</span>
            <span className="tabular-nums text-(--n-text-3)">{job.status === "queued" ? "Queued" : pct != null ? `${pct}%` : "Running"}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-(--n-surface-3)">
            <div className={cn("h-full rounded-full bg-(--n-brand) transition-all", pct == null && "w-1/3 animate-pulse")} style={pct != null ? { width: `${Math.max(4, pct)}%` } : undefined} />
          </div>
          <div className="mt-1 truncate text-[13px] text-(--n-text-3)">{job.message || (job.status === "queued" ? "Waiting for a worker…" : "Working…")}</div>
        </div>
      </div>
    </Card>
  );
}
