import { ArrowRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { useOverlay } from "../ui/overlay";

export type Flash = { title: string; before?: number | null; after?: number | null; status?: string; error?: boolean; detail?: string };

const listeners = new Set<(f: Flash) => void>();
/** Shows what an action did to the score. */
export function flashScore(f: Flash) {
  for (const l of listeners) l(f);
}

export function ScoreFlash() {
  const layer = useOverlay();
  const [f, setF] = useState<Flash | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const on = (next: Flash) => {
      setF(next);
      clearTimeout(t);
      t = setTimeout(() => setF(null), next.error ? 9000 : 6500);
    };
    listeners.add(on);
    return () => {
      listeners.delete(on);
      clearTimeout(t);
    };
  }, []);

  if (!f || !layer) return null;
  const delta = f.before != null && f.after != null ? Math.round((f.after - f.before) * 10) / 10 : null;
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={cn("pointer-events-auto absolute right-4 bottom-4 z-[70] w-[min(24rem,calc(100%-2rem))] rounded-lg border bg-(--n-surface) p-3 text-(--n-text) shadow-(--n-shadow-md)", f.error ? "border-(--n-critical)/40" : "border-(--n-border)")}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className={cn("text-[14px] font-semibold", f.error ? "text-(--n-critical-ink)" : "text-(--n-text)")}>{f.title}</div>
          {f.after !== undefined && (
            <div className="mt-1 flex items-center gap-2 text-[14px] text-(--n-text-2)">
              <span className="tabular-nums">{f.before?.toFixed(1) ?? "n/a"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-(--n-text) tabular-nums">{f.after?.toFixed(1) ?? "n/a"}/10</span>
              {delta != null && delta !== 0 && <span className={cn("rounded px-1 text-[12.5px] font-semibold", delta > 0 ? "bg-(--n-good-soft) text-(--n-good-ink)" : "bg-(--n-critical-soft) text-(--n-critical-ink)")}>{delta > 0 ? `+${delta}` : delta}</span>}
              {f.status && <span className="text-(--n-text-3)">· {f.status}</span>}
            </div>
          )}
          {f.detail && <div className="mt-1 text-[13.5px] whitespace-pre-line text-(--n-text-2)">{f.detail}</div>}
        </div>
        <button type="button" onClick={() => setF(null)} className="rounded p-0.5 text-(--n-text-3) hover:text-(--n-text)" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>,
    layer,
  );
}
