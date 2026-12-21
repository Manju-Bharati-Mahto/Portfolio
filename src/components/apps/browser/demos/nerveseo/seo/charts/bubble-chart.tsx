import { useState } from "react";
import { useSize } from "@/lib/useSize";
import { formatValue, type ValueFormat } from "./format";
import { ChartTable, ChartTooltip } from "./parts";
import { ticksFor } from "./scale";

type Point = { label: string; x: number; y: number; z?: number; highlight?: boolean };
interface Axis {
  ticks: number[];
  at: (v: number) => number;
}
/** Places a value between 0 and 1, on a plain or a logarithmic scale. */
function axis(values: number[], log?: boolean): Axis {
  const above = values.filter((v) => v > 0);
  if (log && above.length) {
    const [lo, hi] = [Math.floor(Math.log10(Math.min(...above))), Math.ceil(Math.log10(Math.max(...above)))];
    const top = hi === lo ? hi + 1 : hi;
    const ticks: number[] = [];
    for (let e = lo; e <= top; e++) for (const m of top - lo > 2 ? [1] : [1, 2, 5]) if (e < top || m === 1) ticks.push(m * 10 ** e);
    return { ticks, at: (v) => (Math.log10(Math.max(v, 10 ** lo)) - lo) / (top - lo) };
  }
  const ticks = ticksFor(0, Math.max(...values, 1));
  return { ticks, at: (v) => v / ticks[ticks.length - 1] };
}

/** Positioning map: the highlighted site in blue, everyone else in grey, sized by a third number. */
export function BubbleChart({ points, xLabel, yLabel, zLabel, xFormat = "compact", yFormat = "compact", height = 300, log }: { points: Point[]; xLabel: string; yLabel: string; zLabel?: string; xFormat?: ValueFormat; yFormat?: ValueFormat; height?: number; log?: boolean }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const [on, setOn] = useState<string | null>(null);
  const w = size?.w ?? 480;
  const [left, right, top, bottom] = [64, 44, 26, 40];
  const [xs, ys] = [axis(points.map((p) => p.x), log), axis(points.map((p) => p.y), log)];
  const px = (v: number) => left + xs.at(v) * (w - left - right);
  const py = (v: number) => height - bottom - ys.at(v) * (height - top - bottom);
  const zs = points.map((p) => p.z ?? 1);
  const [zMin, zMax] = [Math.min(...zs), Math.max(...zs)];
  const radius = (z: number) => Math.sqrt((60 + ((z - zMin) / (zMax - zMin || 1)) * 840) / Math.PI);
  // Only the biggest are named on the chart, so the names do not collide
  const named = new Set([...points].sort((a, b) => (b.z ?? b.y) - (a.z ?? a.y)).slice(0, 6).map((p) => p.label));
  const ordered = [...points].sort((a, b) => Number(!!a.highlight) - Number(!!b.highlight) || (b.z ?? 0) - (a.z ?? 0));
  const focus = points.find((p) => p.label === on);
  return (
    <div ref={ref} className="relative" style={{ height }}>
      <svg width={w} height={height} className="block overflow-visible" aria-hidden>
        {xs.ticks.map((t) => <g key={t}><path d={`M${px(t)} ${top}V${height - bottom}`} stroke="var(--n-chart-grid)" /><text x={px(t)} y={height - bottom + 16} textAnchor="middle" fontSize="12" fill="var(--n-chart-text)">{formatValue(t, xFormat)}</text></g>)}
        {ys.ticks.map((t) => <g key={t}><path d={`M${left} ${py(t)}H${w - right}`} stroke="var(--n-chart-grid)" /><text x={left - 8} y={py(t) + 4} textAnchor="end" fontSize="12" fill="var(--n-chart-text)">{formatValue(t, yFormat)}</text></g>)}
        <path d={`M${left} ${height - bottom}H${w - right}`} stroke="var(--n-chart-axis)" />
        <text x={(left + w - right) / 2} y={height - 6} textAnchor="middle" fontSize="12" fill="var(--n-chart-text)">{xLabel}</text>
        <text transform={`translate(14 ${(top + height - bottom) / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="var(--n-chart-text)">{yLabel}</text>
        {ordered.map((p) => {
          const r = radius(p.z ?? 1);
          return (
            <g key={p.label} onPointerEnter={() => setOn(p.label)} onPointerLeave={() => setOn(null)}>
              <circle cx={px(p.x)} cy={py(p.y)} r={r} fill={p.highlight ? "var(--n-series-1)" : "var(--n-text-3)"} fillOpacity={p.highlight ? 0.85 : 0.45} stroke="var(--n-surface)" strokeWidth={2} />
              {(p.highlight || named.has(p.label)) && <text x={px(p.x)} y={py(p.y) - r - 5} textAnchor={px(p.x) > w - 90 ? "end" : "middle"} fontSize={p.highlight ? 12 : 11.5} fontWeight={p.highlight ? 600 : 400} fill={p.highlight ? "var(--n-text)" : "var(--n-text-2)"}>{p.label}</text>}
            </g>
          );
        })}
      </svg>
      {focus && (
        <div className="pointer-events-none absolute z-10" style={px(focus.x) > w / 2 ? { right: w - px(focus.x) + 14, top: Math.max(0, py(focus.y) - 40) } : { left: px(focus.x) + 14, top: Math.max(0, py(focus.y) - 40) }}>
          <ChartTooltip label={focus.label} rows={[{ label: xLabel, color: "transparent", value: formatValue(focus.x, xFormat) }, { label: yLabel, color: "transparent", value: formatValue(focus.y, yFormat) }, ...(zLabel && focus.z != null ? [{ label: zLabel, color: "transparent", value: formatValue(focus.z) }] : [])]} />
        </div>
      )}
      <ChartTable head={["Site", xLabel, yLabel]} rows={points.map((p) => [p.label, formatValue(p.x, xFormat), formatValue(p.y, yFormat)])} />
    </div>
  );
}
