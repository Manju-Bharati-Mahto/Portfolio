"use client";
import { useState } from "react";
import { squares } from "@/lib/demos/nerve-dept-branding-views";
import { fmtHours } from "../host";
import { CHART2, cx, L } from "../parts/member";

/** A hundred squares, one for each percent of the time. */
export function Waffle({ data }: { data: { name: string; value: number }[] }) {
  const [over, setOver] = useState<number | null>(null);
  const rows = [...data].sort((a, b) => b.value - a.value), total = rows.reduce((n, d) => n + d.value, 0);
  const counts = squares(rows.map((r) => r.value)), active = over === null ? null : rows[over];
  const colour = (i: number) => CHART2.series[i % CHART2.series.length];
  return (
    <div className="h-full flex flex-col">
      <div className="flex items-baseline justify-between gap-3 flex-wrap"><h3 className={L.cardTitle}>Time Distribution</h3><span className={L.eyebrow}>{rows.length} work {rows.length === 1 ? "type" : "types"}</span></div>
      <p className={cx(L.meta, "mt-1 mb-4 truncate")}>{active && over !== null ? <><b className="font-semibold text-(--nv-ink)">{active.name}</b> · {fmtHours(active.value)} · {counts[over]} of every 100 squares</> : <><b className="font-semibold text-(--nv-ink)">{fmtHours(total)}</b> logged · one square is 1% of the period</>}</p>
      <div className="grid grid-cols-[repeat(10,minmax(0,1fr))] @2xl:grid-cols-[repeat(20,minmax(0,1fr))] gap-1 @2xl:gap-2" role="img" aria-label={`Share of the period by work type: ${rows.map((r, i) => `${r.name} ${counts[i]}%`).join(", ")}`} onMouseLeave={() => setOver(null)}>
        {counts.flatMap((n, i) => Array.from({ length: n }, (_, k) => <span key={`${i}-${k}`} onMouseEnter={() => setOver(i)} className="aspect-square rounded-[7px] transition-opacity duration-150" style={{ background: colour(i), opacity: over !== null && over !== i ? 0.18 : 1 }} />))}
      </div>
      <ul className="mt-5 grid grid-cols-1 @2xl:grid-cols-2 gap-x-5 gap-y-0.5">
        {rows.map((r, i) => (
          <li key={r.name}>
            <button type="button" onMouseEnter={() => setOver(i)} onMouseLeave={() => setOver(null)} onClick={() => setOver(over === i ? null : i)} title={r.name} className={cx("w-full flex items-baseline gap-2 rounded-[6px] px-2 py-1.5 text-left transition-colors cursor-pointer hover:bg-(--nv-canvas)", over === i && "bg-(--nv-canvas)")} style={{ opacity: over !== null && over !== i ? 0.45 : 1 }}>
              <span className="w-2.5 h-2.5 rounded-[6px] shrink-0 relative top-[1px]" style={{ background: colour(i) }} />
              <span className="text-[12px] font-medium truncate text-(--nv-body)">{r.name}</span>
              <span className="ml-auto shrink-0 text-[12px] font-semibold text-(--nv-ink) tabular-nums">{fmtHours(r.value)}<span className="text-[11px] font-normal text-(--nv-sub) ml-1.5">{counts[i]}%</span></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
