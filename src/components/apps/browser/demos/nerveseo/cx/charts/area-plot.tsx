"use client";

import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { fitLabels, niceTicks, num, smooth, useWidth } from "./plot";
import { TipBox } from "./tip-box";

export type PlotSeries = { key: string; label: string; color: string; dashed?: boolean };
type Row = Record<string, unknown>;

/** Line and area chart in SVG. `tip` draws the read-out, `onOpen` gets the series (when a point was hit) and the row. */
export function AreaPlot({ data, xKey, series, height, tickX, tickY, domain, reversed, stacked, soft = true, fill = 0.1, dots, yWidth = 52, yLabel, gap = 24, markers, tip, onOpen }: {
  data: Row[]; xKey: string; series: PlotSeries[]; height: number; tickX: (v: unknown) => string; tickY: (v: number) => string;
  domain?: [number | string, number | string]; reversed?: boolean; stacked?: boolean; soft?: boolean; fill?: number; dots?: boolean; yWidth?: number; yLabel?: string; gap?: number;
  markers?: { x: string; label: string }[]; tip: (row: Row, index: number) => ReactNode; onOpen?: (key: string | undefined, row: Row) => void;
}) {
  const [box, width] = useWidth<HTMLDivElement>();
  const id = `area-${useId().replace(/:/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  const left = yWidth + (yLabel ? 8 : 0), right = 12, top = 8, bottom = 30;
  const w = Math.max(10, width - left - right), h = height - top - bottom;
  const base = data.map(() => 0);
  const tops = series.map((s) => data.map((d, i) => {
    const v = num(d[s.key]);
    if (!stacked) return v == null ? null : { from: 0, to: v };
    const from = base[i];
    base[i] += v ?? 0;
    return { from, to: base[i] };
  }));
  const all = tops.flat().filter((v) => v != null).map((v) => v.to);
  const lo = typeof domain?.[0] === "number" ? domain[0] : domain?.[0] === "dataMin" ? Math.min(...all, Infinity) : reversed ? 1 : Math.min(0, ...all);
  const hi = typeof domain?.[1] === "number" ? domain[1] : Math.max(lo + 1, ...all);
  const ticks = niceTicks(Number.isFinite(lo) ? lo : 0, hi);
  const min = reversed ? Math.max(1, ticks[0]) : ticks[0], max = typeof domain?.[1] === "number" ? domain[1] : ticks[ticks.length - 1];
  const x = (i: number) => left + (data.length < 2 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v: number) => { const t = (v - min) / (max - min || 1); return top + (reversed ? t : 1 - t) * h; };
  const names = data.map((d) => tickX(d[xKey]));
  const shown = fitLabels(names, x, gap);
  const near = (clientX: number, el: Element) => {
    const at = clientX - el.getBoundingClientRect().left - left;
    return Math.max(0, Math.min(data.length - 1, Math.round((at / w) * (data.length - 1 || 1))));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setActive((a) => Math.max(0, Math.min(data.length - 1, a == null ? 0 : a + (e.key === "ArrowRight" ? 1 : -1))));
    } else if ((e.key === "Enter" || e.key === " ") && active != null && onOpen) {
      e.preventDefault();
      onOpen(undefined, data[active]);
    }
  };
  const summary = `Chart of ${names.length} points${names.length ? `, ${names[0]} to ${names[names.length - 1]}` : ""}. ${series.map((s) => { const v = data.map((d) => num(d[s.key]) ?? 0); return `${s.label}: latest ${tickY(v[v.length - 1] ?? 0)}, highest ${tickY(Math.max(0, ...v))}`; }).join(". ")}. Use the arrow keys to read each point.`;
  const row = active == null ? undefined : data[active];
  return (
    <div ref={box} className="relative h-full w-full outline-none focus-visible:ring-2 focus-visible:ring-brand" role="group" tabIndex={0} aria-label={summary} onKeyDown={onKey} onBlur={() => setActive(null)}>
      {width > 0 && (
        <svg width={width} height={height} aria-hidden className={onOpen ? "block cursor-pointer" : "block"} onPointerMove={(e) => data.length && setActive(near(e.clientX, e.currentTarget))} onPointerLeave={() => setActive(null)} onClick={(e) => data.length && onOpen?.(undefined, data[near(e.clientX, e.currentTarget)])}>
          <defs>{series.map((s, i) => <linearGradient key={s.key} id={`${id}-${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={s.color} stopOpacity={0.28} /><stop offset="95%" stopColor={s.color} stopOpacity={0.015} /></linearGradient>)}</defs>
          {ticks.filter((t) => t >= min && t <= max).map((t) => (
            <g key={t}>
              <line x1={left} x2={left + w} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeDasharray={soft ? "4 7" : undefined} strokeOpacity={soft ? 0.55 : 1} />
              <text x={left - 8} y={y(t) + 4} textAnchor="end" fontSize={12} fill="var(--chart-text)">{tickY(t)}</text>
            </g>
          ))}
          <line x1={left} x2={left + w} y1={top + h} y2={top + h} stroke="var(--chart-axis)" />
          {shown.map((i) => <text key={i} x={x(i)} y={top + h + 20} textAnchor={i === 0 && data.length > 1 ? "start" : i === data.length - 1 && data.length > 1 ? "end" : "middle"} fontSize={12} fill="var(--chart-text)">{names[i]}</text>)}
          {yLabel && <text transform={`translate(14 ${top + h / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="var(--chart-text)">{yLabel}</text>}
          {markers?.map((m) => { const i = data.findIndex((d) => String(d[xKey]) === m.x); return i < 0 ? null : <g key={m.x + m.label}><line x1={x(i)} x2={x(i)} y1={top} y2={top + h} stroke="var(--text-3)" strokeOpacity={0.5} /><text x={x(i) + 5} y={top + 12} fontSize={11} fill="var(--text-3)">{m.label}</text></g>; })}
          {active != null && <line x1={x(active)} x2={x(active)} y1={top} y2={top + h} stroke="var(--chart-axis)" />}
          {series.map((s, k) => {
            const runs: { x: number; y: number; y0: number; i: number }[][] = [[]];
            tops[k].forEach((v, i) => (v == null ? runs.push([]) : runs[runs.length - 1].push({ x: x(i), y: y(v.to), y0: y(v.from), i })));
            return (
              <g key={s.key}>
                {runs.filter((r) => r.length).map((r) => (
                  <g key={r[0].i}>
                    {fill > 0 && r.length > 1 && <path d={`${smooth(r)}L${r[r.length - 1].x},${r[r.length - 1].y0}${stacked ? smooth(r.map((p) => ({ x: p.x, y: p.y0 })).reverse()).replace("M", "L") : `L${r[0].x},${r[0].y0}`}Z`} fill={soft ? `url(#${id}-${k})` : s.color} fillOpacity={soft ? 1 : fill} />}
                    <path d={smooth(r)} fill="none" stroke={s.color} strokeWidth={soft ? 2.5 : 2} strokeDasharray={s.dashed ? "5 4" : undefined} />
                    {r.map((p) => {
                      const on = p.i === active;
                      if (!on && !(dots ?? data.length <= 40) && r.length > 1) return null;
                      return <g key={p.i} onClick={onOpen && ((e) => { e.stopPropagation(); onOpen(s.key, data[p.i]); })}>{onOpen && <circle cx={p.x} cy={p.y} r={9} fill="transparent" />}<circle cx={p.x} cy={p.y} r={on ? 5 : 3.5} fill="var(--surface)" stroke={s.color} strokeWidth={2.5} /></g>;
                    })}
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
      )}
      {row && active != null && series.length > 0 && <TipBox x={x(active)} y={top + 4} width={width}>{tip(row, active)}</TipBox>}
    </div>
  );
}
