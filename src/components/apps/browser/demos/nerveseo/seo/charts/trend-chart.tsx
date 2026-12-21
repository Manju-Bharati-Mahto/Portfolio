import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useSize } from "@/lib/useSize";
import { Segmented } from "../ui/tabs";
import { formatAxis, formatValue, type AxisFormat, type ValueFormat } from "./format";
import { ChartLegend, ChartTable, ChartTooltip } from "./parts";
import { smooth, ticksFor } from "./scale";
import { series as seriesColor } from "./theme";

export type TrendSeries = { key: string; label: string; color?: string; dashed?: boolean };
type Range = { id: string; label: string; points: number };
export type Domain = [number | "auto" | "dataMin" | "dataMax", number | "auto" | "dataMin" | "dataMax"];

const LEFT = 52;
const [TOP, RIGHT, BOTTOM] = [8, 12, 24];
const num = (v: unknown) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

/** Lines or areas over time, with one scale. Hover, or use the arrow keys, to read a point. */
export function TrendChart({
  data,
  xKey,
  series,
  height = 240,
  type = "line",
  yFormat = "compact",
  xFormat = "monthShort",
  ranges,
  defaultRange,
  reversed,
  yDomain,
  showLegend,
  markers,
  className,
  label,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  series: TrendSeries[];
  height?: number;
  type?: "line" | "area" | "stacked";
  yFormat?: ValueFormat;
  xFormat?: AxisFormat;
  ranges?: Range[];
  defaultRange?: string;
  /** Rank positions: 1 at the top */
  reversed?: boolean;
  yDomain?: Domain;
  showLegend?: boolean;
  markers?: { x: string; label: string }[];
  className?: string;
  appearance?: "default" | "soft";
  label?: string;
}) {
  const id = `trend-${useId().replace(/[^\w]/g, "")}`;
  const [ref, size] = useSize<HTMLDivElement>();
  const [range, setRange] = useState(defaultRange ?? ranges?.[ranges.length - 1]?.id);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [at, setAt] = useState<number | null>(null);
  const colored = series.map((s, i) => ({ ...s, color: s.color ?? seriesColor(i) }));
  const points = ranges?.find((r) => r.id === range)?.points;
  const rows = useMemo(() => (points ? data.slice(-points) : data), [data, points]);
  const shown = colored.filter((s) => !hidden.has(s.key));
  const legend = showLegend ?? series.length > 1;
  const toggle = (k: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(k)) next.delete(k);
      else if (next.size < series.length - 1) next.add(k);
      return next;
    });

  const w = size?.w ?? 480;
  const values = shown.map((s, i) => rows.map((r) => {
    const v = num(r[s.key]);
    if (type !== "stacked" || v === null) return v;
    return shown.slice(0, i + 1).reduce((n, x) => n + (num(r[x.key]) ?? 0), 0);
  }));
  const all = values.flat().filter((v): v is number => v !== null);
  const [dataMin, dataMax] = all.length ? [Math.min(...all), Math.max(...all)] : [0, 1];
  const edge = (v: Domain[0] | undefined, fallback: number) => (typeof v === "number" ? v : v === "dataMin" ? dataMin : v === "dataMax" ? dataMax : fallback);
  const low = edge(yDomain?.[0], reversed ? 1 : 0);
  const high = Math.max(edge(yDomain?.[1], dataMax), low + 1e-9);
  const ticks = reversed ? [low, ...ticksFor(low, high).filter((t) => t > low)] : typeof yDomain?.[1] === "number" ? ticksFor(low, high).filter((t) => t <= high) : ticksFor(low, high);
  const top = Math.max(ticks[ticks.length - 1], typeof yDomain?.[1] === "number" ? high : 0);
  const x = (i: number) => LEFT + (rows.length < 2 ? (w - LEFT - RIGHT) / 2 : (i / (rows.length - 1)) * (w - LEFT - RIGHT));
  const y = (v: number) => {
    const part = (v - ticks[0]) / (top - ticks[0] || 1);
    return TOP + (reversed ? part : 1 - part) * (height - TOP - BOTTOM);
  };
  const base = height - BOTTOM;
  const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((w - LEFT) / 62))));
  const last = rows.length - 1;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - b.left - LEFT) / (w - LEFT - RIGHT)) * last))));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(last, (at ?? (e.key === "ArrowLeft" ? last + 1 : -1)) + (e.key === "ArrowLeft" ? -1 : 1))));
  };
  const spot = at !== null && at <= last ? at : null;

  return (
    <div className={className}>
      {(legend || ranges) && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          {legend ? <ChartLegend items={colored} hidden={hidden} onToggle={toggle} /> : <span />}
          {ranges && <Segmented options={ranges.map((r) => ({ value: r.id, label: r.label }))} value={range ?? ""} onChange={setRange} />}
        </div>
      )}
      <div ref={ref} tabIndex={0} role="group" aria-label={`${label ?? series.map((s) => s.label).join(", ")}. Line chart. Use the left and right arrow keys to read each point.`} className="relative touch-pan-y" style={{ height }} onPointerMove={onMove} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={onKey}>
        <svg width={w} height={height} className="block" aria-hidden>
          <defs>
            {colored.map((s, i) => (
              <linearGradient key={s.key} id={`${id}-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                <stop offset="95%" stopColor={s.color} stopOpacity={0.015} />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <path d={`M${LEFT} ${y(t).toFixed(1)}H${w - RIGHT}`} stroke="var(--n-chart-grid)" strokeDasharray="4 7" strokeOpacity={0.75} />
              <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--n-chart-text)" className="tabular-nums">{formatValue(t, yFormat === "position" ? "raw" : yFormat)}</text>
            </g>
          ))}
          <path d={`M${LEFT} ${base}H${w - RIGHT}`} stroke="var(--n-chart-axis)" />
          {rows.map((r, i) => (last - i) % every === 0 && (
            <text key={i} x={Math.min(x(i), w - 4)} y={height - 5} textAnchor={i === last && rows.length > 1 ? "end" : "middle"} fontSize="12" fill="var(--n-chart-text)">{formatAxis(r[xKey], xFormat)}</text>
          ))}
          {markers?.map((m) => {
            const i = rows.findIndex((r) => r[xKey] === m.x);
            return i < 0 ? null : (
              <g key={`${m.x}${m.label}`}>
                <path d={`M${x(i)} ${TOP}V${base}`} stroke="var(--n-text-3)" strokeOpacity={0.5} />
                <text x={x(i) + (x(i) > w * 0.7 ? -4 : 4)} y={TOP + 11} textAnchor={x(i) > w * 0.7 ? "end" : "start"} fontSize="11" fill="var(--n-text-3)">{m.label}</text>
              </g>
            );
          })}
          {spot !== null && <path d={`M${x(spot)} ${TOP}V${base}`} stroke="var(--n-chart-axis)" />}
          {shown.map((s, si) => {
            // A missing value breaks the line instead of drawing through it
            const runs: [number, number][][] = [[]];
            values[si].forEach((v, i) => (v === null ? runs.push([]) : runs[runs.length - 1].push([x(i), y(v)])));
            return runs.filter((r) => r.length).map((run, ri) => (
              <g key={`${s.key}-${ri}`}>
                {run.length > 1 && !reversed && <path d={`${smooth(run)}L${run[run.length - 1][0]} ${base}L${run[0][0]} ${base}Z`} fill={`url(#${id}-${colored.indexOf(s)})`} />}
                <path d={smooth(run)} fill="none" stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dashed ? "5 4" : undefined} strokeLinejoin="round" strokeLinecap="round" />
                {rows.length <= 40 && run.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3.5} fill="var(--n-surface)" stroke={s.color} strokeWidth={2.5} />)}
              </g>
            ));
          })}
          {spot !== null && shown.map((s, si) => {
            const v = values[si][spot];
            return v === null ? null : <circle key={s.key} cx={x(spot)} cy={y(v)} r={5} fill="var(--n-surface)" stroke={s.color} strokeWidth={2.5} />;
          })}
        </svg>
        {spot !== null && (
          <div className="pointer-events-none absolute top-1 z-10" style={x(spot) > w / 2 ? { right: w - x(spot) + 12 } : { left: x(spot) + 12 }}>
            <ChartTooltip label={formatAxis(rows[spot][xKey], xFormat === "monthShort" ? "month" : xFormat)} rows={shown.map((s) => ({ label: s.label, color: s.color, value: formatValue(rows[spot][s.key], yFormat) }))} />
          </div>
        )}
        <ChartTable head={["", ...colored.map((s) => s.label)]} rows={rows.map((r) => [formatAxis(r[xKey], xFormat === "monthShort" ? "month" : xFormat), ...colored.map((s) => formatValue(r[s.key], yFormat))])} />
      </div>
    </div>
  );
}

export const MONTH_RANGES: Range[] = [
  { id: "6m", label: "6M", points: 6 },
  { id: "1y", label: "1Y", points: 12 },
  { id: "2y", label: "2Y", points: 24 },
];
export const DAY_RANGES: Range[] = [
  { id: "7d", label: "7D", points: 7 },
  { id: "30d", label: "30D", points: 30 },
  { id: "90d", label: "90D", points: 90 },
];
