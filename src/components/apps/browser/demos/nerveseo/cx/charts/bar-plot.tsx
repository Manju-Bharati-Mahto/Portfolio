"use client";

import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { BarPatterns } from "./bar-patterns";
import type { PlotSeries } from "./area-plot";
import { fitLabels, niceTicks, num, useWidth } from "./plot";
import { TipBox } from "./tip-box";

type Row = Record<string, unknown>;
const cut = (s: string, px: number) => { const n = Math.max(3, Math.floor(px / 6.4)); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };

/** Rounds only the far end of a bar. */
function shape(x: number, y: number, w: number, h: number, r: number, end: "top" | "right" | null) {
  const q = Math.max(0, Math.min(r, end === "top" ? h : w, (end === "top" ? w : h) / 2));
  if (!end || q < 0.5) return `M${x},${y}h${w}v${h}h${-w}Z`;
  if (end === "top") return `M${x},${y + h}V${y + q}Q${x},${y} ${x + q},${y}H${x + w - q}Q${x + w},${y} ${x + w},${y + q}V${y + h}Z`;
  return `M${x},${y}H${x + w - q}Q${x + w},${y} ${x + w},${y + q}V${y + h - q}Q${x + w},${y + h} ${x + w - q},${y + h}H${x}Z`;
}

/** Column or bar chart in SVG, grouped or stacked. `pal` holds every series (hidden ones too) so colours stay put. */
export function BarPlot({ data, xKey, series, pal = series, height, horizontal, stacked, tickX, tickY, domain, patterned = true, yWidth = 52, catWidth = 120, catGap = 0.22, maxBar = 24, radius = 4, yLabel, slant, valueLabels, highlight, onOpen, tip }: {
  data: Row[]; xKey: string; series: PlotSeries[]; pal?: PlotSeries[]; height: number; horizontal?: boolean; stacked?: boolean; tickX: (v: unknown) => string; tickY: (v: number) => string;
  domain?: [number | string, number | string]; patterned?: boolean; yWidth?: number; catWidth?: number; catGap?: number; maxBar?: number; radius?: number; yLabel?: string; slant?: boolean;
  valueLabels?: (v: number) => string; highlight?: string; onOpen?: (key: string, row: Row) => void; tip: (row: Row, index: number) => ReactNode;
}) {
  const [box, width] = useWidth<HTMLDivElement>();
  const id = `bar-${useId().replace(/:/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  const left = horizontal ? Math.min(catWidth, width * 0.4) : yWidth + (yLabel ? 8 : 0);
  const right = valueLabels && horizontal ? 52 : 12, top = valueLabels && !horizontal ? 18 : 8, bottom = slant && !horizontal ? 64 : 30;
  const w = Math.max(10, width - left - right), h = height - top - bottom;
  const values = data.map((d) => series.map((s) => num(d[s.key]) ?? 0));
  const peak = Math.max(0, ...values.map((v) => (stacked ? v.reduce((a, b) => a + Math.max(0, b), 0) : Math.max(0, ...v))));
  const low = Math.min(0, ...values.flat());
  const ticks = typeof domain?.[1] === "number" ? [0, 0.25, 0.5, 0.75, 1].map((t) => t * (domain[1] as number)) : niceTicks(low, peak || 1);
  const min = ticks[0], max = ticks[ticks.length - 1];
  const len = horizontal ? w : h, span = horizontal ? h : w;
  const at = (v: number) => ((v - min) / (max - min || 1)) * len;
  const band = span / Math.max(1, data.length);
  const lanes = stacked ? 1 : Math.max(1, series.length);
  const thick = Math.max(1.5, Math.min(maxBar, (band * (1 - catGap) - 2 * (lanes - 1)) / lanes));
  const mid = (i: number) => (horizontal ? top : left) + band * (i + 0.5);
  const names = data.map((d) => tickX(d[xKey]));
  const shown = horizontal || slant ? data.map((_, i) => i) : fitLabels(names, mid, 8);
  const near = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = horizontal ? e.clientY - r.top - top : e.clientX - r.left - left;
    const i = Math.floor(p / band);
    return i >= 0 && i < data.length ? i : null;
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (step) {
      e.preventDefault();
      setActive((a) => Math.max(0, Math.min(data.length - 1, a == null ? 0 : a + step)));
    } else if ((e.key === "Enter" || e.key === " ") && active != null && series[0] && onOpen) {
      e.preventDefault();
      onOpen(series[0].key, data[active]);
    }
  };
  const summary = `Bar chart. ${names.slice(0, 12).map((n, i) => `${n}: ${series.map((s, k) => `${series.length > 1 ? `${s.label} ` : ""}${tickY(values[i][k])}`).join(", ")}`).join(". ")}. Use the arrow keys to read each bar.`;
  return (
    <div ref={box} className="relative h-full w-full outline-none focus-visible:ring-2 focus-visible:ring-brand" role="group" tabIndex={0} aria-label={summary} onKeyDown={onKey} onBlur={() => setActive(null)}>
      {width > 0 && (
        <svg width={width} height={height} aria-hidden className="block" onPointerMove={(e) => setActive(near(e))} onPointerLeave={() => setActive(null)}>
          {patterned && <BarPatterns id={id} colors={pal.map((s) => s.color)} />}
          {ticks.map((t) => {
            const p = horizontal ? left + at(t) : top + h - at(t);
            return (
              <g key={t}>
                {horizontal ? <line x1={p} x2={p} y1={top} y2={top + h} stroke="var(--chart-grid)" /> : <line x1={left} x2={left + w} y1={p} y2={p} stroke="var(--chart-grid)" />}
                <text x={horizontal ? p : left - 8} y={horizontal ? top + h + 20 : p + 4} textAnchor={horizontal ? "middle" : "end"} fontSize={12} fill="var(--chart-text)">{tickY(t)}</text>
              </g>
            );
          })}
          {active != null && (horizontal ? <rect x={left} y={top + band * active} width={w} height={band} fill="var(--surface-3)" opacity={0.6} /> : <rect x={left + band * active} y={top} width={band} height={h} fill="var(--surface-3)" opacity={0.6} />)}
          {horizontal ? <line x1={left + at(0)} x2={left + at(0)} y1={top} y2={top + h} stroke="var(--chart-axis)" /> : <line x1={left} x2={left + w} y1={top + h - at(0)} y2={top + h - at(0)} stroke="var(--chart-axis)" />}
          {shown.map((i) => horizontal
            ? <text key={i} x={left - 8} y={mid(i) + 4} textAnchor="end" fontSize={12} fill="var(--chart-text)">{cut(names[i], left - 10)}</text>
            : slant
              ? <text key={i} transform={`translate(${mid(i)} ${top + h + 16}) rotate(-35)`} textAnchor="end" fontSize={12} fill="var(--chart-text)">{cut(names[i], 78)}</text>
              : <text key={i} x={mid(i)} y={top + h + 20} textAnchor="middle" fontSize={12} fill="var(--chart-text)">{names[i]}</text>)}
          {yLabel && !horizontal && <text transform={`translate(14 ${top + h / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="var(--chart-text)">{yLabel}</text>}
          {data.map((d, i) => {
            let sum = 0;
            const last = values[i].reduce((a, v, k) => (v > 0 ? k : a), -1);
            return (
              <g key={i} opacity={highlight && String(d[xKey]) !== highlight ? 0.35 : 1}>
                {series.map((s, k) => {
                  const v = values[i][k];
                  const from = stacked ? sum : 0;
                  if (stacked) sum += v;
                  const a = at(Math.min(from, from + v)), size = Math.abs(at(from + v) - at(from));
                  const cross = mid(i) - (lanes * thick + (lanes - 1) * 2) / 2 + (stacked ? 0 : k * (thick + 2));
                  if (!size) return null;
                  const round = !stacked || k === last;
                  const path = horizontal ? shape(left + a, cross, size, thick, radius, round ? "right" : null) : shape(cross, top + h - a - size, thick, size, radius, round ? "top" : null);
                  return (
                    <g key={s.key}>
                      <path d={path} fill={patterned ? `url(#${id}-${pal.findIndex((p) => p.key === s.key)})` : s.color} stroke={patterned ? s.color : stacked ? "var(--surface)" : "none"} strokeWidth={patterned ? 1.2 : 2} className={onOpen && "cursor-pointer"} onClick={onOpen && (() => onOpen(s.key, d))} />
                      {valueLabels && series.length === 1 && <text x={horizontal ? left + a + size + 6 : mid(i)} y={horizontal ? mid(i) + 4 : top + h - a - size - 6} textAnchor={horizontal ? "start" : "middle"} fontSize={12} fill="var(--text-2)">{valueLabels(v)}</text>}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      )}
      {active != null && data[active] && series.length > 0 && <TipBox x={horizontal ? left + w * 0.5 : mid(active)} y={horizontal ? mid(active) - top : top + 4} width={width}>{tip(data[active], active)}</TipBox>}
    </div>
  );
}
