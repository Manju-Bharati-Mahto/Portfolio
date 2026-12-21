"use client";

import { type ReactNode, useState } from "react";
import { TipBox } from "./tip-box";
import { useWidth } from "./plot";

export type Slice = { key: string; label: string; value: number; color: string };
const at = (cx: number, cy: number, r: number, t: number) => [cx + r * Math.sin(t * 2 * Math.PI), cy - r * Math.cos(t * 2 * Math.PI)] as const;

function ring(cx: number, cy: number, r0: number, r1: number, a: number, b: number) {
  const end = b - a >= 0.9999 ? a + 0.9999 : b;
  const big = end - a > 0.5 ? 1 : 0;
  const [x1, y1] = at(cx, cy, r1, a), [x2, y2] = at(cx, cy, r1, end), [x3, y3] = at(cx, cy, r0, end), [x4, y4] = at(cx, cy, r0, a);
  return r0 > 0 ? `M${x1},${y1}A${r1},${r1} 0 ${big} 1 ${x2},${y2}L${x3},${y3}A${r0},${r0} 0 ${big} 0 ${x4},${y4}Z` : `M${cx},${cy}L${x1},${y1}A${r1},${r1} 0 ${big} 1 ${x2},${y2}Z`;
}

/** Pie or donut in SVG. Slices are buttons when they open something. */
export function PiePlot({ slices, height, inner = 0, outer = 1, labels, tip, onOpen }: { slices: Slice[]; height: number; inner?: number; outer?: number; labels?: (s: Slice) => string; tip: (s: Slice) => ReactNode; onOpen?: (s: Slice) => void }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const cx = width / 2, cy = height / 2, r = (Math.min(width, height) / 2) * outer - 1;
  const parts = slices.map((s, i) => { const a = slices.slice(0, i).reduce((n, x) => n + x.value, 0) / total; return { s, a, b: a + s.value / total }; });
  const names = labels && width >= 440 && slices.length <= 6;
  return (
    <div ref={box} className="relative h-full w-full">
      {width > 0 && (
        <svg width={width} height={height} className="block overflow-visible" role="group" aria-label={`Share chart. ${slices.map((s) => `${s.label} ${((s.value / total) * 100).toFixed(1)}%`).join(", ")}`} onPointerLeave={() => setActive(null)}>
          {parts.map(({ s, a, b }, i) => {
            const m = (a + b) / 2;
            const [x1, y1] = at(cx, cy, r, m), [x2, y2] = at(cx, cy, r + 14, m);
            const side = x2 >= cx ? 1 : -1;
            return (
              <g key={s.key}>
                <path d={ring(cx, cy, r * inner, r, a, b)} fill={s.color} stroke="var(--surface)" strokeWidth={slices.length > 1 ? 2.5 : 0} className={onOpen ? "cursor-pointer outline-none focus-visible:opacity-70" : "outline-none focus-visible:opacity-70"} role={onOpen ? "button" : "img"} tabIndex={0} aria-label={`${s.label}: ${s.value}`} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={onOpen && (() => onOpen(s))} onKeyDown={onOpen && ((e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(s); } })} />
                {names && <><path d={`M${x1},${y1}L${x2},${y2}h${8 * side}`} stroke={s.color} fill="none" aria-hidden /><text x={x2 + 12 * side} y={y2 + 4} fontSize={12} textAnchor={side > 0 ? "start" : "end"} fill={s.color} aria-hidden>{labels(s)}</text></>}
              </g>
            );
          })}
        </svg>
      )}
      {active != null && parts[active] && (() => { const [x, y] = at(cx, cy, r * 0.8, (parts[active].a + parts[active].b) / 2); return <TipBox x={x} y={y} width={width}>{tip(parts[active].s)}</TipBox>; })()}
    </div>
  );
}
