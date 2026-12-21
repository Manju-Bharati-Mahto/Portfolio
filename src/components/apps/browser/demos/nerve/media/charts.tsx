"use client";

import { useState, type ReactNode } from "react";
import { useSize } from "@/lib/useSize";
import { k } from "./media-context";

export interface Point { label: string; short?: string; value: number; color?: string }

/** Axis steps of 1, 2, 2.5 or 5 times a power of ten, at most five of them. */
const scale = (max: number) => {
  const m = Math.max(1, max);
  for (let p = 1; ; p *= 10) for (const f of [1, 2, 2.5, 5]) { const step = f * p; if (step % 1 === 0 && Math.ceil(m / step) <= 5) return { step, top: step * Math.ceil(m / step) }; }
};
const cut = (text: string, room: number) => (text.length * 5.8 <= room ? text : `${text.slice(0, Math.max(1, Math.floor(room / 5.8) - 1)).trimEnd()}…`);
const steps = (top: number, step: number) => Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

/** Draws at the width it is shown at, with one read-out that follows the pointer or the keyboard. */
function Frame({ height, summary, points, unit, draw }: { height: number; summary: string; points: Point[]; unit: string; draw: (w: number, on: number | null, over: (i: number | null) => void) => { svg: ReactNode; at: (i: number) => [number, number] } }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const w = size?.w ?? 0;
  const [on, setOn] = useState<number | null>(null);
  const drawn = w > 60 ? draw(w, on, setOn) : null;
  const spot = drawn && on !== null && points[on] ? drawn.at(on) : null;
  const step = (n: number) => setOn((i) => Math.max(0, Math.min(points.length - 1, (i ?? (n > 0 ? -1 : points.length)) + n)));
  return (
    <div ref={ref} className={k("chart-fit")} style={{ height, position: "relative" }} role="img" tabIndex={0}
      aria-label={`${summary}. ${points.map((p) => `${p.label}: ${p.value}${unit}`).join(", ")}`}
      onPointerLeave={() => setOn(null)} onBlur={() => setOn(null)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } }}>
      {drawn && <svg className={k("chart")} viewBox={`0 0 ${w} ${height}`} style={{ height, width: "100%", display: "block" }} aria-hidden>{drawn.svg}</svg>}
      {spot && on !== null && <span className={k("chart-tip")} style={{ left: Math.max(50, Math.min(w - 50, spot[0])), top: Math.max(28, spot[1] - 8) }}><b>{points[on].value.toLocaleString("en-IN")}{unit}</b> {points[on].label}</span>}
    </div>
  );
}
const Grid = ({ top, step, y, left, right, unit }: { top: number; step: number; y: (v: number) => number; left: number; right: number; unit: string }) => (
  <>{steps(top, step).map((v) => <g key={v}><line className={k("grid-l")} x1={left} x2={right} y1={y(v)} y2={y(v)} /><text x={left - 6} y={y(v) + 3} textAnchor="end">{v.toLocaleString("en-IN")}{unit === "%" ? "%" : ""}</text></g>)}</>
);

export function BarChart({ data, height = 180, unit = "", label, time }: { data: Point[]; height?: number; unit?: string; label: string; time?: boolean }) {
  return <Frame height={height} summary={label} points={data} unit={unit} draw={(w, on, over) => {
    const { step, top } = scale(Math.max(0, ...data.map((d) => d.value)));
    const names = data.map((d) => d.short ?? d.label), slot = (w - 42) / Math.max(1, data.length);
    // Names that would not fit under their bars get a row each instead
    if (!time && Math.max(...names.map((n) => n.length * 5.8)) + 6 > slot && (height - 24) / data.length >= 13) {
      const lw = Math.min(w * 0.4, Math.max(40, ...data.map((d) => d.label.length * 5.8)) + 10), iw = w - lw - 14, rh = (height - 24) / data.length, bh = Math.min(16, rh * 0.7);
      const x = (v: number) => lw + (iw * v) / top;
      return { at: (i) => [x(data[i].value), 4 + rh * i + rh / 2], svg: <>
        {steps(top, step).map((v) => <g key={v}><line className={k("grid-l")} x1={x(v)} x2={x(v)} y1={4} y2={height - 20} /><text x={x(v)} y={height - 6} textAnchor="middle">{v}{unit === "%" ? "%" : ""}</text></g>)}
        {data.map((d, i) => <g key={i} onPointerEnter={() => over(i)}><rect x={0} y={4 + rh * i} width={w} height={rh} fill="transparent" /><rect className={k("bar-r")} x={lw} y={4 + rh * i + rh / 2 - bh / 2} width={Math.max(1, x(d.value) - lw)} height={bh} rx={2.5} style={{ fill: d.color, opacity: on === null || on === i ? 1 : 0.55 }} /><text x={lw - 8} y={4 + rh * i + rh / 2 + 3.5} textAnchor="end">{cut(d.label, lw - 10)}</text></g>)}
        <line className={k("axis")} x1={lw} x2={lw} y1={4} y2={height - 20} /></> };
    }
    const left = 34, ih = height - 36, y = (v: number) => 10 + ih - (ih * v) / top, bw = Math.min(64, Math.max(3, slot * 0.62)), mid = (i: number) => left + slot * i + slot / 2;
    const every = Math.max(1, Math.ceil((Math.max(...names.map((n) => n.length * 5.8)) + 6) / slot));
    return { at: (i) => [mid(i), y(data[i].value)], svg: <>
      <Grid {...{ top, step, y, left, unit }} right={w - 8} />
      {data.map((d, i) => <g key={i} onPointerEnter={() => over(i)}><rect x={left + slot * i} y={10} width={slot} height={ih} fill="transparent" /><rect className={k("bar-r")} x={mid(i) - bw / 2} y={y(d.value)} width={bw} height={Math.max(1, (ih * d.value) / top)} rx={2.5} style={{ fill: d.color, opacity: on === null || on === i ? 1 : 0.55 }} />{(data.length - 1 - i) % every === 0 && <text x={mid(i)} y={height - 8} textAnchor="middle">{names[i]}</text>}</g>)}
      <line className={k("axis")} x1={left} x2={w - 8} y1={10 + ih} y2={10 + ih} /></> };
  }} />;
}

/** One or more lines over the same points. Hovering reads out the first line. */
export function LineChart({ series, height = 180, area, unit = "", label }: { series: { name: string; color: string; data: Point[] }[]; height?: number; area?: boolean; unit?: string; label: string }) {
  const main = series[0].data;
  return <Frame height={height} summary={label} points={main} unit={unit} draw={(w, on, over) => {
    const { step, top } = scale(Math.max(0, ...series.flatMap((s) => s.data.map((d) => d.value))));
    const left = 34, n = main.length, iw = w - left - 8, ih = height - 36;
    const x = (i: number) => left + (n < 2 ? iw / 2 : (iw * i) / (n - 1)), y = (v: number) => 10 + ih - (ih * v) / top;
    const every = Math.max(1, Math.ceil((Math.max(...main.map((p) => (p.short ?? p.label).length * 5.8)) + 8) / (iw / Math.max(1, n - 1))));
    const line = (d: Point[]) => d.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
    return { at: (i) => [x(i), y(main[i].value)], svg: <>
      <Grid {...{ top, step, y, left, unit }} right={w - 8} /><line className={k("axis")} x1={left} x2={w - 8} y1={10 + ih} y2={10 + ih} />
      {series.map((s) => <g key={s.name}>{area && <path d={`${line(s.data)} L ${x(n - 1)} ${10 + ih} L ${left} ${10 + ih} Z`} fill={s.color} opacity=".1" />}<path d={line(s.data)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />{s.data.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r={on === i ? 4.5 : 2.6} fill={s.color} />)}</g>)}
      {main.map((p, i) => <g key={i}>{(n - 1 - i) % every === 0 && <text x={Math.min(w - 20, Math.max(left + 8, x(i)))} y={height - 8} textAnchor="middle">{p.short ?? p.label}</text>}<rect x={x(i) - iw / Math.max(1, n - 1) / 2} y={0} width={iw / Math.max(1, n - 1)} height={height - 24} fill="transparent" onPointerEnter={() => over(i)} /></g>)}</> };
  }} />;
}

export function Donut({ data, size = 150, center, centerSub, label }: { data: { label: string; value: number; color: string }[]; size?: number; center?: string; centerSub?: string; label: string }) {
  const [on, setOn] = useState<number | null>(null);
  const r = size / 2, inner = r * 0.62, total = data.reduce((n, d) => n + d.value, 0) || 1;
  const starts = data.map((_, i) => -Math.PI / 2 + (data.slice(0, i).reduce((n, d) => n + d.value, 0) / total) * Math.PI * 2);
  const at = (rad: number, a: number) => `${(r + rad * Math.cos(a)).toFixed(2)} ${(r + rad * Math.sin(a)).toFixed(2)}`;
  return (
    <svg className={k("chart")} viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size, flex: `0 0 ${size}px` }} role="img" aria-label={`${label}. ${data.map((d) => `${d.label}: ${d.value}`).join(", ")}`} onPointerLeave={() => setOn(null)}>
      {data.map((d, i) => { const a = starts[i], b = a + Math.min(0.99999, d.value / total) * Math.PI * 2, big = b - a > Math.PI ? 1 : 0; return <path key={d.label} d={`M${at(r, a)} A${r} ${r} 0 ${big} 1 ${at(r, b)} L${at(inner, b)} A${inner} ${inner} 0 ${big} 0 ${at(inner, a)} Z`} fill={d.color} opacity={on === null || on === i ? 1 : 0.45} onPointerEnter={() => setOn(i)} />; })}
      <text x={r} y={r - 2} textAnchor="middle" style={{ fontSize: 19, fontWeight: 700, fill: "var(--tx)" }}>{on === null ? center : data[on].value}</text>
      <text x={r} y={r + 13} textAnchor="middle" style={{ fontSize: 9 }}>{on === null ? centerSub : cut(data[on].label, inner * 2 - 10)}</text>
    </svg>
  );
}
export function Spark({ values, color = "var(--brand-500)" }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values), min = Math.min(...values), range = max - min || 1;
  return <svg className={k("spark")} viewBox="0 0 82 26" role="img" aria-label={`From ${values[0]} to ${values.at(-1)}`}><path d={values.map((v, i) => `${i ? "L" : "M"}${((i / (values.length - 1)) * 82).toFixed(1)} ${(24 - ((v - min) / range) * 21).toFixed(1)}`).join(" ")} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
export const Legend = ({ items }: { items: { c: string; l: string }[] }) => <div className={k("legend")}>{items.map((i) => <span key={i.l}><i style={{ background: i.c }} />{i.l}</span>)}</div>;
