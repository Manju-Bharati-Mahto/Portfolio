import { CircleCheck, CircleDashed, CircleX, Ban } from "lucide-react";
import { JOB_STATUS, jobPercent, type JobListRow } from "@/lib/demos/nerveseo-reports-kinds";
import { cn } from "@/lib/cn";
import { Badge } from "../ui/badge";
import { Spinner } from "../ui/feedback";

export function JobStatusBadge({ status, className }: { status: JobListRow["status"]; className?: string }) {
  const s = JOB_STATUS[status] ?? { label: status, tone: "neutral" as const };
  const icon =
    status === "running" ? (
      <Spinner className="h-3 w-3 border-[1.5px] border-current border-r-transparent" />
    ) : status === "done" ? (
      <CircleCheck className="h-3 w-3" />
    ) : status === "failed" ? (
      <CircleX className="h-3 w-3" />
    ) : status === "cancelled" ? (
      <Ban className="h-3 w-3" />
    ) : (
      <CircleDashed className="h-3 w-3" />
    );
  return (
    <Badge tone={s.tone} className={className}>
      {icon}
      {s.label}
    </Badge>
  );
}

export function JobProgress({ job, className }: { job: Pick<JobListRow, "progress" | "total" | "status">; className?: string }) {
  const p = jobPercent(job);
  const indeterminate = job.status === "running" && job.total === 0;
  const color = job.status === "failed" ? "var(--n-critical)" : job.status === "done" ? "var(--n-good)" : job.status === "cancelled" ? "var(--n-text-3)" : "var(--n-brand)";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="h-1.5 w-full min-w-16 overflow-hidden rounded-full bg-(--n-surface-3)" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn("h-full rounded-full transition-[width] duration-500", indeterminate && "animate-pulse")} style={{ width: `${indeterminate ? 35 : p}%`, background: color }} />
      </div>
      <span className="tabular-nums w-9 shrink-0 text-right text-[12.5px] text-(--n-text-3)">{job.status === "queued" || indeterminate ? "–" : `${p}%`}</span>
    </div>
  );
}
