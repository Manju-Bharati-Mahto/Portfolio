import { useOptimistic, useTransition } from "react";
import { setWeeklyAction } from "./actions";

export function WeeklyToggle({ projectId, enabled, next }: { projectId: string; enabled: boolean; next: string | null }) {
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(enabled);
  return (
    <label
        title={on && next ? `Next re-check ${next}` : "Fetch all pages again every week and refresh ideas"}
        className="inline-flex h-8.5 items-center gap-2 rounded-md border border-(--n-border-strong) bg-(--n-surface) px-3 text-[14px] text-(--n-text-2) shadow-(--n-shadow-sm) select-none">
        <input
          type="checkbox"
          className="h-3.5 w-3.5 accent-[var(--n-brand)]"
          checked={on}
          onChange={(e) => {
            const v = e.target.checked;
            start(async () => {
              setOn(v);
              await setWeeklyAction(projectId, v);
            });
          }}
        />
        Weekly re-check
      </label>
  );
}
