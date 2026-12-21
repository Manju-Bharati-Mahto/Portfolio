"use client";
import { useState } from "react";
import { fmtHours } from "../host";
import { CATEGORY_COLORS } from "./Bits";
import { L } from "../parts/member";

/** A ring split by value. Point at a slice or its name to read it. */
const R = 70, STROKE = 26, C = 2 * Math.PI * R;

export function Donut({ data, format = fmtHours }: { data: { name: string; value: number }[]; format?: (n: number) => string }) {
  const [over, setOver] = useState<number | null>(null);
  const total = data.reduce((n, d) => n + d.value, 0);
  const colour = (i: number) => CATEGORY_COLORS[i % CATEGORY_COLORS.length];
  const shown = over === null ? null : data[over];
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  const starts = data.map((_, i) => data.slice(0, i).reduce((n, d) => n + (total ? (d.value / total) * C : 0), 0));
  return (
    <div className="flex flex-col @2xl:flex-row items-center gap-5">
      <div className="relative shrink-0 w-[200px] h-[200px]" onMouseLeave={() => setOver(null)}>
        <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90" role="img" aria-label={data.map((d) => `${d.name} ${format(d.value)}`).join(", ")}>
          <circle cx={100} cy={100} r={R} fill="none" stroke="var(--nv-raised)" strokeWidth={STROKE} />
          {data.map((d, i) => {
            const len = total ? (d.value / total) * C : 0, gap = data.length > 1 ? Math.min(3, len / 3) : 0, start = starts[i];
            return <circle key={d.name} cx={100} cy={100} r={R} fill="none" stroke={colour(i)} strokeWidth={over === i ? STROKE + 6 : STROKE} strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-start}
              onMouseEnter={() => setOver(i)} className="transition-[stroke-width,opacity] duration-150 cursor-pointer" style={{ opacity: over !== null && over !== i ? 0.35 : 1 }} />;
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center pointer-events-none text-center px-10">
          {shown ? <span><span className="block text-[11px] font-semibold leading-tight" style={{ color: colour(over!) }}>{shown.name}</span><span className="block text-[18px] font-semibold text-(--nv-ink)">{format(shown.value)}</span><span className="block text-[11px] text-(--nv-sub)">{pct(shown.value)}%</span></span>
            : <span><span className={L.eyebrow}>Total</span><span className="block text-[20px] font-semibold text-(--nv-ink)">{format(total)}</span></span>}
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 min-w-0">
        {data.map((d, i) => (
          <li key={d.name}>
            <button type="button" onMouseEnter={() => setOver(i)} onMouseLeave={() => setOver(null)} onFocus={() => setOver(i)} onBlur={() => setOver(null)} onClick={() => setOver(over === i ? null : i)}
              className="flex items-center gap-2 h-8 cursor-pointer" style={{ opacity: over !== null && over !== i ? 0.45 : 1 }}>
              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: colour(i) }} />
              <span className="text-[12px] font-medium text-(--nv-sub)">{d.name}</span>
              <span className="text-[12px] font-semibold text-(--nv-ink) tabular-nums">{format(d.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
