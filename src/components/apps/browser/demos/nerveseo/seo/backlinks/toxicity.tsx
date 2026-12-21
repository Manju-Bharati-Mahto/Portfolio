import { MARKER_INFO, POTENTIAL_MIN, TOXIC_MIN, type AuditLevel } from "@/lib/demos/nerveseo-backlinks-types";
import { cn } from "@/lib/cn";
import { Tooltip } from "../ui/tooltip";

export const toxicTone = (score: number) => (score >= TOXIC_MIN ? "critical" : score >= POTENTIAL_MIN ? "warning" : "good");
export const toxicLabel = (score: number) => (score >= TOXIC_MIN ? "Toxic" : score >= POTENTIAL_MIN ? "Potentially toxic" : "Non-toxic");
export const LEVEL_META: Record<AuditLevel, { label: string; color: string; ink: string }> = {
  low: { label: "Low", color: "var(--n-good)", ink: "text-(--n-good-ink)" },
  medium: { label: "Medium", color: "var(--n-warning)", ink: "text-(--n-warning-ink)" },
  high: { label: "High", color: "var(--n-critical)", ink: "text-(--n-critical-ink)" },
};

export function ToxicityScore({ score }: { score: number }) {
  const tone = toxicTone(score);
  return (
    <Tooltip content={`${toxicLabel(score)} (${score}/100). Toxic ≥ ${TOXIC_MIN}, potentially toxic ${POTENTIAL_MIN}–${TOXIC_MIN - 1}.`}>
      <span className="inline-flex items-center gap-2">
        <span
          className={cn(
            "tabular-nums inline-flex h-5 min-w-8 items-center justify-center rounded px-1 text-[13px] font-semibold",
            tone === "critical" ? "bg-(--n-critical-soft) text-(--n-critical-ink)" : tone === "warning" ? "bg-(--n-warning-soft) text-(--n-warning-ink)" : "bg-(--n-good-soft) text-(--n-good-ink)",
          )}
        >
          {score}
        </span>
        <span className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-(--n-surface-3) @2xl:block" aria-hidden>
          <span className="block h-full rounded-full" style={{ width: `${score}%`, background: tone === "critical" ? "var(--n-critical)" : tone === "warning" ? "var(--n-warning)" : "var(--n-good)" }} />
        </span>
      </span>
    </Tooltip>
  );
}

export function MarkerChips({ markers, max = 3 }: { markers: string[]; max?: number }) {
  if (!markers.length) return <span className="text-[13px] text-(--n-text-3)">None</span>;
  const shown = markers.slice(0, max);
  const rest = markers.slice(max);
  return (
    <span className="inline-flex max-w-[320px] flex-wrap gap-1">
      {shown.map((m) => (
        <Tooltip key={m} content={MARKER_INFO[m] ?? m}>
          <span className="inline-flex h-5 items-center rounded border border-(--n-border) bg-(--n-surface-2) px-1.5 text-[12px] whitespace-nowrap text-(--n-text-2)">{m}</span>
        </Tooltip>
      ))}
      {rest.length > 0 && (
        <Tooltip content={rest.map((m) => `${m}: ${MARKER_INFO[m] ?? ""}`).join(" · ")}>
          <span className="inline-flex h-5 items-center rounded bg-(--n-surface-3) px-1.5 text-[12px] text-(--n-text-2)">+{rest.length}</span>
        </Tooltip>
      )}
    </span>
  );
}
