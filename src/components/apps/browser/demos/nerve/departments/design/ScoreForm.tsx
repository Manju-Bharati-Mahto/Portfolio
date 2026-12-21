"use client";
import { MAX_SCORE, type KraParameter, type Scores } from "@/lib/demos/nerve-dept-design";

/** One slider per KRA parameter, from 0 to 5. Read only, it is a bar. */
export default function ScoreForm({ params, scores, onChange, tone = "var(--bp-700)" }: { params: KraParameter[]; scores: Scores; onChange?: (s: Scores) => void; tone?: string }) {
  return (
    <div className="space-y-4">
      {params.map((p) => {
        const score = scores[p.id];
        return (
          <div key={p.id}>
            <div className="mb-1 flex items-start justify-between gap-3">
              <div><p className="text-sm font-medium text-gray-800">{p.name}</p><p className="text-xs text-gray-500">{p.description}</p></div>
              <span className="shrink-0 text-right text-sm font-semibold tabular-nums text-(--bp-700)">{score === undefined ? "None" : Math.round(score * 10) / 10}<span className="font-normal text-gray-500">/{MAX_SCORE}</span></span>
            </div>
            {onChange
              ? <input type="range" min={0} max={MAX_SCORE} step={1} aria-label={p.name} value={score ?? 0} onChange={(e) => onChange({ ...scores, [p.id]: Number(e.target.value) })} className="block h-6 w-full cursor-pointer accent-(--dz-fill) @max-3xl:h-10" />
              : <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${((score ?? 0) / MAX_SCORE) * 100}%`, background: tone }} /></div>}
          </div>
        );
      })}
    </div>
  );
}
