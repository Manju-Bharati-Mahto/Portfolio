"use client";
/** The charts of the Design pages: capsule bars, the project gauge and the ring. */
import { useId, useRef, useState, type ReactNode } from "react";
import { round1 } from "@/lib/demos/nerve-dept-design";
import { cx } from "../../main/ui";
import { HATCH } from "./bits";

export interface Capsule {
  id: string; label: string;
  /** How much of the full height the solid part takes, in the chart's own unit */
  value: number; color: string;
  /** What fills the rest of the capsule */
  rest: string;
  tip: ReactNode;
  /** Read out instead of the picture */
  text: string;
  onValue?: () => void; onRest?: () => void; restText?: string;
}
const steps = (max: number, whole: boolean) => {
  const raw = max / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s >= raw && (!whole || Number.isInteger(s))) ?? unit * 10;
  return Array.from({ length: Math.floor(max / step + 1e-9) + 1 }, (_, i) => round1(i * step));
};
export function Capsules({ bars, max, unit = "", height = 190, label, pill }: { bars: Capsule[]; max: number; unit?: string; height?: number; label: string; pill?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ i: number; x: number; flip: boolean } | null>(null);
  const show = (i: number, el: HTMLElement) => {
    const outer = box.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (outer) setTip({ i, x: r.left + r.width / 2 - outer.left, flip: r.left + r.width / 2 > outer.left + outer.width / 2 });
  };
  const top = Math.max(max, 1);
  const every = Math.ceil(bars.length / 16);
  const round = pill ? "rounded-full" : "rounded-t-full";
  return (
    <div ref={box} className="relative" role="group" aria-label={label} onPointerLeave={() => setTip(null)} onBlur={() => setTip(null)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-2" style={{ height }}>
        {steps(top, !unit).map((v) => <div key={v} className="absolute inset-x-0 flex items-center" style={{ bottom: `${(v / top) * 100}%` }}><span className="w-8 shrink-0 translate-y-[0.5px] pr-2 text-right text-[10px] leading-none text-gray-400">{v}{unit}</span><span className="h-0 flex-1 border-t border-dashed border-gray-100" /></div>)}
      </div>
      <div className="relative ml-8 overflow-x-auto pt-2 scrollbar-none">
        <div className="flex" style={{ minWidth: bars.length > 40 ? bars.length * 16 : undefined }}>
          {bars.map((b, i) => {
            const part = Math.max(0, Math.min(1, b.value / top));
            return (
              <div key={b.id} className="flex min-w-0 flex-1 flex-col items-center" onPointerEnter={(e) => show(i, e.currentTarget)} onFocus={(e) => show(i, e.currentTarget)}>
                <div className={cx("relative w-[68%] max-w-11 overflow-hidden", round)} style={{ height, background: b.rest }}>
                  {b.onRest && <button type="button" aria-label={b.restText} onClick={b.onRest} className={cx("absolute inset-0 w-full", round)} />}
                  {part > 0 && (b.onValue
                    ? <button type="button" aria-label={b.text} onClick={b.onValue} className={cx("absolute inset-x-0 bottom-0 w-full", round)} style={{ height: `${part * 100}%`, background: b.color }} />
                    : <span className={cx("absolute inset-x-0 bottom-0", round)} style={{ height: `${part * 100}%`, background: b.color }} />)}
                </div>
                <span className="mt-1.5 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-semibold text-gray-500">{i % every === 0 ? b.label : "\u00a0"}</span>
                {!b.onValue && !b.onRest && <span className="sr-only">{b.text}</span>}
              </div>
            );
          })}
        </div>
      </div>
      {tip && bars[tip.i] && <div role="status" className={cx("pointer-events-none absolute top-3 z-10 w-max max-w-[200px] rounded-xl border border-gray-100 bg-(--nv-surface) px-3 py-2 text-xs shadow-lg", tip.flip ? "-translate-x-[calc(100%+14px)]" : "translate-x-3.5")} style={{ left: tip.x }}>{bars[tip.i].tip}</div>}
    </div>
  );
}
export const Key = ({ color, hatch, children }: { color?: string; hatch?: string; children: ReactNode }) => <span className="flex items-center gap-1.5 whitespace-nowrap"><span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color ?? hatch ?? HATCH }} />{children}</span>;

/** Two thirds of a circle: finished, under way, and waiting. */
export function Gauge({ completed, active, waiting }: { completed: number; active: number; waiting: number }) {
  const hatch = useId();
  const total = Math.max(completed + active + waiting, 1);
  const [cx0, cy0, r, w, from, sweep] = [90, 94, 68, 22, -210, 240];
  const point = (deg: number) => [cx0 + r * Math.cos((deg * Math.PI) / 180), cy0 + r * Math.sin((deg * Math.PI) / 180)].map((n) => n.toFixed(2));
  const arc = (a: number, b: number) => `M ${point(a).join(" ")} A ${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${point(b).join(" ")}`;
  const a1 = from + (completed / total) * sweep;
  const a2 = a1 + (active / total) * sweep;
  const end = from + sweep;
  const fills = [completed && "var(--bp-400)", active && "var(--bp-700)", waiting && "hatch"].filter(Boolean) as string[];
  const cap = (deg: number, fill: string) => <circle cx={point(deg)[0]} cy={point(deg)[1]} r={w / 2} fill={fill === "hatch" ? "var(--bp-100)" : fill} />;
  return (
    <svg width="180" height="134" viewBox="0 0 180 134" role="img" aria-label={`${Math.round((completed / total) * 100)}% of projects finished: ${completed} completed, ${active} in progress, ${waiting} on hold`}>
      <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--bp-300)" strokeWidth="3.5" /></pattern></defs>
      <path d={arc(from, end)} fill="none" stroke="var(--bp-100)" strokeWidth={w} strokeLinecap="round" />
      {!!fills.length && cap(from, fills[0])}{!!fills.length && cap(end, fills[fills.length - 1])}
      {completed > 0 && <path d={arc(from, a1)} fill="none" stroke="var(--bp-400)" strokeWidth={w} />}
      {active > 0 && <path d={arc(a1, a2)} fill="none" stroke="var(--bp-700)" strokeWidth={w} />}
      {waiting > 0 && <path d={arc(a2, end)} fill="none" stroke={`url(#${hatch})`} strokeWidth={w} />}
      <text x={cx0} y={cy0 - 3} textAnchor="middle" fontSize="28" fontWeight="700" fill="var(--bp-700)">{Math.round((completed / total) * 100)}%</text>
      <text x={cx0} y={cy0 + 16} textAnchor="middle" fontSize="11" fill="var(--nv-sub)">Projects ended</text>
    </svg>
  );
}

/** The ring of hours by type of work. Point at or choose a part to read it. */
export function Ring({ data, colors }: { data: { name: string; value: number }[]; colors: string[] }) {
  const [over, setOver] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const on = over ?? picked;
  const total = data.reduce((s, d) => s + d.value, 0);
  const at = data.map((_, i) => data.slice(0, i).reduce((s, d) => s + d.value, 0) / (total || 1));
  const [r, w] = [66, 28];
  const round = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-5 @2xl:flex-row">
      <div className="relative h-[200px] w-[220px] shrink-0 rounded-2xl border border-gray-100 bg-linear-135 from-(--nv-surface) to-(--bp-50)">
        <svg viewBox="0 0 220 200" className="h-full w-full" aria-hidden="true">
          {data.map((d, i) => {
            const length = Math.max(0.5, (d.value / (total || 1)) * round - (data.length > 1 ? 3 : 0));
            return <circle key={d.name} cx="110" cy="100" r={r} fill="none" stroke={colors[i % colors.length]} strokeWidth={on === i ? w + 6 : w} strokeDasharray={`${length} ${round}`} strokeDashoffset={-at[i] * round} transform="rotate(-90 110 100)" opacity={on !== null && on !== i ? 0.5 : 1} className="cursor-pointer transition-[stroke-width,opacity] duration-200"
              onPointerEnter={() => setOver(i)} onPointerLeave={() => setOver(null)} onClick={() => setPicked(picked === i ? null : i)} />;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="max-w-[90px] text-[11px] font-semibold leading-tight text-gray-500">{on === null ? "Total" : data[on]?.name}</span>
          <span className="text-xl font-extrabold text-(--bp-700)">{round1(on === null ? total : data[on]?.value ?? 0)}h</span>
          {on !== null && <span className="text-[10px] font-semibold text-gray-500">{Math.round(((data[on]?.value ?? 0) / (total || 1)) * 100)}% of total</span>}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {data.map((d, i) => (
          <button key={d.name} type="button" aria-pressed={picked === i} onClick={() => setPicked(picked === i ? null : i)} className={cx("flex items-center gap-2 rounded-md px-1 py-1 @max-3xl:min-h-10", on !== null && on !== i && "opacity-55")}>
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colors[i % colors.length] }} /><span className={C2}>{d.name}</span><span className="text-xs font-bold text-(--bp-700)">{round1(d.value)}h</span>
          </button>
        ))}
      </div>
    </div>
  );
}
const C2 = "text-xs font-semibold text-(--bp-600)";
