"use client";
import { type KraParameter } from "@/lib/demos/nerve-dept-branding-types";
import { cx } from "../parts/member";

import { kraTone, ScorePips } from "../parts/admin"; // @keep

/** One card for each KRA question, with five numbers to choose from. */
/** Half: it sits in half of a wide page, so it takes fewer columns. */
export function KraForm({ params, scores, onChange, half }: { params: KraParameter[]; scores: Record<string, number>; onChange?: (s: Record<string, number>) => void; half?: boolean }) {
  return (
    <div className={cx("grid grid-cols-1 gap-4", half ? "@2xl:grid-cols-2 @5xl:grid-cols-1 @7xl:grid-cols-2" : "@3xl:grid-cols-2 @6xl:grid-cols-3")}>
      {params.map((p) => {
        const v = scores[p.id] || undefined;
        return (
          <div key={p.id} className={cx("flex flex-col rounded-[6px] border p-4 transition-colors", kraTone(v)?.card ?? "border-(--nv-border) bg-(--nv-canvas)")}>
            <p className="text-[13px] font-semibold text-(--nv-ink)">{p.name}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-(--nv-sub)">{p.description}</p>
            <div className="mt-auto pt-4 flex items-center justify-between gap-3">
              <ScorePips value={v} label={onChange ? `${p.name}, score out of 5` : p.name} onSelect={onChange ? (n) => onChange({ ...scores, [p.id]: n }) : undefined} />
              <span className={cx("shrink-0 text-[13px] font-semibold tabular-nums", kraTone(v)?.score ?? "text-(--nv-faint)")}>{v ?? "–"}<span className="text-[12px] font-medium text-(--nv-faint)">/5</span></span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
