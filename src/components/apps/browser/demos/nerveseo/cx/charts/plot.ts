import { useEffect, useRef, useState } from "react";

/** The width of the box a chart sits in, so the SVG is drawn at real pixels and text keeps its size. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((es) => setWidth(Math.floor(es[0]?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Round axis steps (1, 2, 2.5, 5 times a power of ten); whole numbers only unless the data is tiny. */
export function niceTicks(min: number, max: number, count = 5) {
  const span = max - min || 1;
  const raw = span / (count - 1);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw && (s >= 10 || Number.isInteger(s))) ?? 10 * pow);
  const lo = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let v = lo; v < max + step * 0.999; v += step) out.push(Math.round(v * 100) / 100);
  if (out.length < 2) out.push(lo + step);
  return out;
}

type Pt = { x: number; y: number };
/** A smooth line that never overshoots the points (the "monotone" curve of the real charts). */
export function smooth(p: Pt[]) {
  if (!p.length) return "";
  if (p.length === 1) return `M${p[0].x},${p[0].y}`;
  if (p.length === 2) return `M${p[0].x},${p[0].y}L${p[1].x},${p[1].y}`;
  const n = p.length;
  const h = p.slice(1).map((q, i) => q.x - p[i].x || 1);
  const s = p.slice(1).map((q, i) => (q.y - p[i].y) / h[i]);
  const m = p.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    if (s[i - 1] * s[i] <= 0) return 0;
    const mid = (s[i - 1] * h[i] + s[i] * h[i - 1]) / (h[i - 1] + h[i]);
    return Math.sign(s[i]) * Math.min(Math.abs(mid), 2 * Math.abs(s[i - 1]), 2 * Math.abs(s[i]));
  });
  m[0] = (3 * s[0] - m[1]) / 2;
  m[n - 1] = (3 * s[n - 2] - m[n - 2]) / 2;
  return p.slice(1).reduce((d, q, i) => `${d}C${p[i].x + h[i] / 3},${p[i].y + (m[i] * h[i]) / 3} ${q.x - h[i] / 3},${q.y - (m[i + 1] * h[i]) / 3} ${q.x},${q.y}`, `M${p[0].x},${p[0].y}`);
}

/** Which labels fit without touching, always keeping the first. */
export function fitLabels(labels: string[], at: (i: number) => number, gap: number) {
  const out: number[] = [];
  let edge = -Infinity;
  labels.forEach((l, i) => {
    const half = (l.length * 6.4) / 2;
    if (at(i) - half < edge + (out.length ? gap : 0)) return;
    out.push(i);
    edge = at(i) + half;
  });
  return out;
}
export const num = (v: unknown) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
