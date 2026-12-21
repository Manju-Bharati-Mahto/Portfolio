import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/cn";
import { useSize } from "@/lib/useSize";
import { useRouter } from "../router";
import { BarPatterns } from "./bar-patterns";
import { formatAxis, formatValue, type AxisFormat, type ValueFormat } from "./format";
import { ChartLegend, ChartTable, ChartTooltip } from "./parts";
import { ticksFor } from "./scale";
import { series as seriesColor } from "./theme";
import type { Domain } from "./trend-chart";

export type BarSeries = { key: string; label: string; color?: string };
const num = (v: unknown) => Number(v) || 0;

/** A bar with only its far end rounded. */
function bar(x: number, y: number, w: number, h: number, end: "top" | "right" | null) {
  const r = Math.min(4, w / 2, h / 2);
  if (end === "top") return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
  if (end === "right") return `M${x} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x}Z`;
  return `M${x} ${y}h${w}v${h}h${-w}Z`;
}

/** Columns or horizontal bars, side by side or stacked, with the app's hatched fill. */
export function BarChart({
  data,
  xKey,
  series,
  layout = "columns",
  stacked,
  height = 240,
  yFormat = "compact",
  xFormat = "raw",
  showLegend,
  valueLabels,
  categoryWidth = 120,
  highlight,
  yDomain,
  className,
  patterned = true,
  hrefKey,
  seriesParam,
  label,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  series: BarSeries[];
  layout?: "columns" | "bars";
  stacked?: boolean;
  height?: number;
  yFormat?: ValueFormat;
  xFormat?: AxisFormat;
  showLegend?: boolean;
  valueLabels?: boolean;
  categoryWidth?: number;
  highlight?: string;
  yDomain?: Domain;
  className?: string;
  patterned?: boolean;
  /** Key on each row holding an address: clicking the bar goes there */
  hrefKey?: string;
  seriesParam?: string;
  label?: string;
}) {
  const router = useRouter();
  const id = `bars-${useId().replace(/[^\w]/g, "")}`;
  const [ref, size] = useSize<HTMLDivElement>();
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [at, setAt] = useState<number | null>(null);
  const colored = series.map((s, i) => ({ ...s, color: s.color ?? seriesColor(i), i }));
  const shown = colored.filter((s) => !hidden.has(s.key));
  const legend = showLegend ?? series.length > 1;
  const across = layout === "bars";
  const toggle = (k: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(k)) next.delete(k);
      else if (next.size < series.length - 1) next.add(k);
      return next;
    });
  const open = (row: number, key: string) => {
    const href = hrefKey ? (data[row]?.[hrefKey] as string | undefined) : undefined;
    if (href) router.push(seriesParam ? `${href}${href.includes("?") ? "&" : "?"}${seriesParam}=${encodeURIComponent(key)}` : href);
  };

  const w = size?.w ?? 480;
  const narrowLabel = Math.min(categoryWidth, w * 0.42);
  const left = across ? narrowLabel : 52;
  const top = valueLabels && !across ? 18 : 6;
  const right = valueLabels && across ? 48 : 12;
  const bottom = 24;
  const peak = Math.max(...data.map((r) => (stacked ? shown.reduce((n, s) => n + num(r[s.key]), 0) : Math.max(0, ...shown.map((s) => num(r[s.key]))))), 0);
  const fixed = typeof yDomain?.[1] === "number" ? yDomain[1] : null;
  const ticks = ticksFor(0, fixed ?? (peak || 1)).filter((t) => fixed === null || t <= fixed);
  const max = fixed ?? ticks[ticks.length - 1];
  const length = across ? w - left - right : height - top - bottom;
  const band = (across ? height - top - bottom : w - left - right) / Math.max(1, data.length);
  const groups = stacked ? 1 : Math.max(1, shown.length);
  const thick = Math.max(2, Math.min(24, (band * 0.78 - (groups - 1) * 2) / groups));
  const inset = (band - thick * groups - (groups - 1) * 2) / 2;
  const every = across ? 1 : Math.max(1, Math.ceil((data.length * 46) / (w - left)));
  const last = data.length - 1;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const p = across ? e.clientY - b.top - top : e.clientX - b.left - left;
    const i = Math.floor(p / band);
    setAt(i >= 0 && i <= last ? i : null);
  };
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (e.key === "Enter" && at !== null && shown[0]) return open(at, shown[0].key);
    if (!step) return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(last, (at ?? (step < 0 ? last + 1 : -1)) + step)));
  };
  const spot = at !== null && at <= last ? at : null;
  const cut = (s: string) => {
    const fit = Math.floor((narrowLabel - 10) / 6.4);
    return s.length > fit ? `${s.slice(0, Math.max(1, fit - 1))}…` : s;
  };

  return (
    <div className={className}>
      {legend && <ChartLegend items={colored} hidden={hidden} onToggle={toggle} className="mb-2" />}
      <div ref={ref} tabIndex={0} role="group" aria-label={`${label ?? series.map((s) => s.label).join(", ")}. Bar chart. Use the arrow keys to read each bar.`} className="relative touch-pan-y" style={{ height }} onPointerMove={onMove} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={onKey}>
        <svg width={w} height={height} className="block" aria-hidden>
          {patterned && <BarPatterns id={id} colors={colored.map((s) => s.color)} />}
          {spot !== null && (across ? <rect x={left} y={top + spot * band} width={length} height={band} fill="var(--n-surface-3)" opacity={0.6} /> : <rect x={left + spot * band} y={top} width={band} height={length} fill="var(--n-surface-3)" opacity={0.6} />)}
          {ticks.map((t) => {
            const p = (t / (max || 1)) * length;
            return across ? (
              <g key={t}><path d={`M${left + p} ${top}V${height - bottom}`} stroke="var(--n-chart-grid)" /><text x={left + p} y={height - 6} textAnchor="middle" fontSize="12" fill="var(--n-chart-text)">{formatValue(t, yFormat)}</text></g>
            ) : (
              <g key={t}><path d={`M${left} ${top + length - p}H${w - right}`} stroke="var(--n-chart-grid)" /><text x={left - 8} y={top + length - p + 4} textAnchor="end" fontSize="12" fill="var(--n-chart-text)" className="tabular-nums">{formatValue(t, yFormat)}</text></g>
            );
          })}
          <path d={across ? `M${left} ${top}V${height - bottom}` : `M${left} ${height - bottom}H${w - right}`} stroke="var(--n-chart-axis)" />
          {data.map((r, i) => {
            const name = formatAxis(r[xKey], xFormat);
            const faded = highlight !== undefined && String(r[xKey]) !== highlight;
            const tops = shown.map((_, j) => (stacked ? shown.slice(0, j).reduce((n, s) => n + num(r[s.key]), 0) : 0));
            const lastShown = shown.reduce((n, s, j) => (num(r[s.key]) > 0 ? j : n), 0);
            return (
              <g key={i} opacity={faded ? 0.4 : 1}>
                {across ? <text x={left - 8} y={top + band * (i + 0.5) + 4} textAnchor="end" fontSize="12" fill="var(--n-chart-text)"><title>{name}</title>{cut(name)}</text> : i % every === 0 && <text x={left + band * (i + 0.5)} y={height - 5} textAnchor="middle" fontSize="12" fill="var(--n-chart-text)">{name}</text>}
                {shown.map((s, j) => {
                  const long = Math.max(0, (Math.min(num(r[s.key]), max) / (max || 1)) * length);
                  if (long <= 0) return null;
                  const from = (tops[j] / (max || 1)) * length;
                  const side = inset + (stacked ? 0 : j * (thick + 2));
                  const rounded = !stacked || j === lastShown;
                  const d = across ? bar(left + from, top + i * band + side, long, thick, rounded ? "right" : null) : bar(left + i * band + side, top + length - from - long, thick, long, rounded ? "top" : null);
                  return <path key={s.key} d={d} fill={patterned ? `url(#${id}-${s.i})` : s.color} stroke={patterned ? s.color : stacked ? "var(--n-surface)" : "none"} strokeWidth={patterned ? 1.2 : 2} className={cn(hrefKey && "")} onClick={() => open(i, s.key)} />;
                })}
                {valueLabels && shown.length === 1 && (() => {
                  const long = (num(r[shown[0].key]) / (max || 1)) * length;
                  return across ? <text x={left + long + 6} y={top + band * (i + 0.5) + 4} fontSize="12" fill="var(--n-text-2)">{formatValue(r[shown[0].key], yFormat)}</text> : <text x={left + band * (i + 0.5)} y={top + length - long - 5} textAnchor="middle" fontSize="12" fill="var(--n-text-2)">{formatValue(r[shown[0].key], yFormat)}</text>;
                })()}
              </g>
            );
          })}
        </svg>
        {spot !== null && (
          <div className="pointer-events-none absolute z-10" style={across ? { top: Math.min(top + (spot + 1) * band, height - 60), right: 8 } : left + band * (spot + 0.5) > w / 2 ? { top: 0, right: w - left - band * spot + 6 } : { top: 0, left: left + band * (spot + 1) + 6 }}>
            <ChartTooltip label={formatAxis(data[spot][xKey], xFormat === "monthShort" ? "month" : xFormat)} rows={shown.map((s) => ({ label: s.label, color: s.color, value: formatValue(data[spot][s.key], yFormat) }))} />
          </div>
        )}
        <ChartTable head={["", ...colored.map((s) => s.label)]} rows={data.map((r) => [formatAxis(r[xKey], xFormat), ...colored.map((s) => formatValue(r[s.key], yFormat))])} />
      </div>
    </div>
  );
}
