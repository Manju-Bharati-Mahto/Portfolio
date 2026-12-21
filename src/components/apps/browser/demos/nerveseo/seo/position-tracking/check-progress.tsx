import { RefreshCw } from "lucide-react";
import { useRouter } from "../router";
import { useState, useTransition } from "react";
import { cancelCheckAction, runCheckAction } from "./actions";
import { Button } from "../ui/button";
import { Spinner } from "../ui/feedback";
import { Bar } from "../ui/progress";

type JobState = { id: string; status: string; progress: number; total: number; message: string | null; error?: string | null };

export function CheckProgress({ projectId, job }: { projectId: string; job: JobState }) {
  const router = useRouter();
  const state = job;
  const [pending, start] = useTransition();

  if (state.status === "failed")
    return (
      <div role="alert" className="mb-4 rounded-lg border border-(--n-critical)/30 bg-(--n-critical-soft) px-4 py-3 text-[14px] text-(--n-text-2)">
        <span className="font-semibold text-(--n-text)">The rank check failed.</span> {state.error ?? "Please try again."}
      </div>
    );
  if (!["queued", "running"].includes(state.status)) return null;
  const pct = state.total ? Math.round((state.progress / state.total) * 100) : 0;
  return (
    <div className="mb-4 rounded-lg border border-(--n-link)/25 bg-(--n-info-soft) px-4 py-3" role="status" aria-live="polite">
      <div className="flex flex-wrap items-center gap-3">
        <Spinner />
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold text-(--n-text)">{state.status === "queued" ? "Rank check queued…" : (state.message ?? "Checking rankings…")}</div>
          <div className="text-[13px] text-(--n-text-2)">Reports update automatically when the check completes.</div>
        </div>
        <span className="tabular-nums text-[13.5px] font-medium text-(--n-text-2)">{pct}%</span>
        <Button size="sm" variant="ghost" loading={pending} onClick={() => start(async () => void (await cancelCheckAction(projectId, job.id), router.refresh()))}>
          Cancel
        </Button>
      </div>
      <Bar value={pct} className="mt-2.5 h-1.5" color="var(--n-link)" />
    </div>
  );
}

export function UpdateNowButton({ projectId, disabled }: { projectId: string; disabled?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      {error && <span className="text-[13px] text-(--n-critical-ink)">{error}</span>}
      <Button
        variant="secondary"
        loading={pending}
        disabled={disabled}
        title={disabled ? "A check is already running" : "Check rankings now"}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await runCheckAction(projectId);
            if (!res.ok) setError(res.error);
            router.refresh();
          })
        }
      >
        {!pending && <RefreshCw className="h-3.5 w-3.5" />} Update now
      </Button>
    </span>
  );
}
