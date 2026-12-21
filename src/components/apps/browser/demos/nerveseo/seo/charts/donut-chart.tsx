import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatValue, type ValueFormat } from "./format";
import { series as seriesColor } from "./theme";

/** Parts of a whole. The sixth part onwards is folded into "Other", and the list always shows the values. */
export function DonutChart({ data, size = 150, centerValue, centerLabel, format = "compact", legend = "right", className }: { data: { label: string; value: number; color?: string }[]; size?: number; centerValue?: string; centerLabel?: string; format?: ValueFormat; legend?: "right" | "bottom" | "none"; className?: string }) {
  const [on, setOn] = useState<number | null>(null);
  const rows = data.length > 6 ? [...data.slice(0, 5), { label: "Other", value: data.slice(5).reduce((s, d) => s + d.value, 0), color: "var(--n-text-3)" }] : data;
  const parts = rows.map((d, i) => ({ ...d, color: d.color ?? seriesColor(i) }));
  const total = parts.reduce((s, d) => s + d.value, 0) || 1;
  const width = size * 0.16;
  const r = (size - width) / 2;
  const around = 2 * Math.PI * r;
  const gap = parts.filter((p) => p.value > 0).length > 1 ? 2 : 0;
  const before = parts.map((_, i) => parts.slice(0, i).reduce((s, d) => s + d.value, 0));
  const focus = on === null ? null : parts[on];
  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", legend === "bottom" && "flex-col", className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }} onPointerLeave={() => setOn(null)}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label={parts.map((p) => `${p.label}: ${formatValue(p.value, format)}`).join(", ")}>
          {parts.map((p, i) => {
            const long = (p.value / total) * around;
            return long <= 0 ? null : <circle key={p.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={width} strokeDasharray={`${Math.max(1, long - gap)} ${around}`} strokeDashoffset={-(before[i] / total) * around} opacity={on === null || on === i ? 1 : 0.45} onPointerEnter={() => setOn(i)} />;
          })}
        </svg>
        {(centerValue || centerLabel || focus) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="text-[19px] font-semibold text-(--n-text)">{focus ? formatValue(focus.value, format) : centerValue}</span>
            <span className="max-w-full truncate text-[12px] text-(--n-text-3)">{focus ? focus.label : centerLabel}</span>
          </div>
        )}
      </div>
      {legend !== "none" && (
        <ul className="grid min-w-44 flex-1 gap-1.5 text-[13.5px]">
          {parts.map((d, i) => (
            <li key={d.label} className="flex items-center gap-2" onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)}>
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: d.color }} aria-hidden />
              <span className="flex-1 truncate text-(--n-text-2)">{d.label}</span>
              <span className="tabular-nums text-(--n-text-3)">{((d.value / total) * 100).toFixed(1)}%</span>
              <span className="w-14 text-right font-medium tabular-nums text-(--n-text)">{formatValue(d.value, format)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
