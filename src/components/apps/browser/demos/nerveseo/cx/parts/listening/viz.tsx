import { TrendingUp } from "lucide-react";
import Link from "../../shim/link";
import type { TrendingIssue } from "../../model/listening/insights";
import { WEEKDAYS } from "../../model/listening/insights";
import { num } from "../../base/format";
import { cn } from "@/lib/cn";

export function Heatmap({ grid, unit = "mentions", tzLabel = "UTC" }: { grid: number[][]; unit?: string; tzLabel?: string }) {
  const max = Math.max(1, ...grid.flat());
  return (
    <div className="scroll-thin overflow-x-auto">
      <div className="grid min-w-[560px] grid-cols-[34px_repeat(24,minmax(0,1fr))] gap-[2px] text-[11.5px] text-text-3">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="text-center tabular-nums">{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</span>
        ))}
        {grid.map((row, d) => (
          <div key={d} className="contents">
            <span className="self-center">{WEEKDAYS[d]}</span>
            {row.map((v, h) => (
              <span
                key={h}
                title={`${WEEKDAYS[d]} ${String(h).padStart(2, "0")}:00 to ${String((h + 1) % 24).padStart(2, "0")}:00 ${tzLabel}: ${num(v)} ${unit}`}
                className="h-5 rounded-[3px] border border-border/60"
                style={{ background: v ? `color-mix(in srgb, var(--seq-500) ${Math.round(12 + (v / max) * 88)}%, transparent)` : "var(--surface-2)" }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-2 text-[12px] text-text-3">
        <span>Fewer</span>
        {[15, 40, 65, 100].map((p) => (
          <span key={p} className="h-3 w-5 rounded-[3px]" style={{ background: `color-mix(in srgb, var(--seq-500) ${p}%, transparent)` }} />
        ))}
        <span>More ({tzLabel})</span>
      </div>
    </div>
  );
}

export function TrendingList({ issues, brandId, empty }: { issues: TrendingIssue[]; brandId: string; empty?: string }) {
  if (!issues.length) return <p className="px-4 py-6 text-center text-[14px] text-text-3">{empty ?? "Nothing is trending above 3× its normal rate."}</p>;
  const max = Math.max(...issues.map((i) => i.count));
  return (
    <ul className="divide-y divide-border">
      {issues.map((t) => (
        <li key={t.term} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[14.5px] font-medium text-text">
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-serious-ink" aria-hidden />
              <Link href={`/cx/listening/platforms?brand=${brandId}${t.source ? `&source=${t.source}` : ""}&q=${encodeURIComponent(t.term)}`} className="truncate hover:underline">{t.term}</Link>
            </div>
            <div className="mt-1 h-1.5 rounded bg-surface-3">
              <div className="h-1.5 rounded bg-[var(--series-2)]" style={{ width: `${(t.count / max) * 100}%` }} />
            </div>
            <div className="mt-1 text-[13px] text-text-3">
              {num(t.mentions)} mentions{t.tickets ? `, ${num(t.tickets)} tickets` : ""} · baseline {t.baseline.toFixed(1)} per window
            </div>
          </div>
          <span className={cn("rounded px-2 py-0.5 text-[13px] font-semibold tabular-nums", t.isNew ? "bg-brand-soft text-brand-ink" : "bg-serious-soft text-serious-ink")}>{t.isNew ? "New" : `${(t.ratio ?? 0).toFixed(1)}×`}</span>
        </li>
      ))}
    </ul>
  );
}

export function Change({ value, upIsGood = true }: { value: number | null; upIsGood?: boolean }) {
  if (value == null || !Number.isFinite(value)) return <span className="text-text-3">n/a</span>;
  const good = value === 0 ? null : value > 0 === upIsGood;
  return <span className={cn("tabular-nums", good == null ? "text-text-2" : good ? "text-good-ink" : "text-critical-ink")}>{value > 0 ? "+" : ""}{Math.round(value)}%</span>;
}
