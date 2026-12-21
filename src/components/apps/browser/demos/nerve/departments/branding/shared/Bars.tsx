"use client";
import { useState } from "react";
import { CHART2, cx, evenTicks } from "../parts/member";

/** Upright bars with a scale on the left. Point at a bar, or move to it with Tab, to read it. */
export interface BarItem { key: string; label: string; value: number; tip: string; off?: boolean }
export function Bars({ items, focus, onPick, format = String, height = 240, dashed = true, top }: {
  items: BarItem[]; focus?: string; onPick?: (key: string) => void; format?: (n: number) => string; height?: number; dashed?: boolean;
  /** Writes the value over every bar instead of a scale */
  top?: boolean;
}) {
  const [over, setOver] = useState<string | null>(null);
  const ticks = evenTicks(Math.max(...items.map((i) => i.value), 0)), max = ticks[ticks.length - 1];
  const at = Math.max(0, items.findIndex((i) => i.key === (over ?? focus))), shown = items[at];
  const skip = Math.ceil(items.length / 8), tall = (v: number) => `${(v / max) * 100}%`;
  const Tag = onPick ? "button" : "div";
  return (
    <div className="w-full">
      <div className="flex" style={{ height }}>
        {!top && <div className="relative w-9 shrink-0 text-[12px] text-(--nv-sub) tabular-nums" aria-hidden="true">{ticks.map((t) => <span key={t} className="absolute right-2 translate-y-1/2" style={{ bottom: tall(t) }}>{t}</span>)}</div>}
        <div className="relative flex-1 min-w-0" onMouseLeave={() => setOver(null)}>
          {ticks.map((t) => <span key={t} className="absolute inset-x-0 border-t border-(--nv-raised)" style={{ bottom: tall(t) }} aria-hidden="true" />)}
          <div className="absolute inset-0 flex items-end">
            {items.map((i) => {
              const on = shown?.key === i.key;
              return (
                <Tag key={i.key} {...(onPick ? { type: "button" as const, onClick: () => onPick(i.key) } : {})} onMouseEnter={() => setOver(i.key)} onFocus={() => setOver(i.key)} aria-label={i.tip} role={onPick ? undefined : "img"}
                  className={cx("relative flex-1 h-full min-w-0 flex flex-col justify-end items-center", items.length > 14 ? "px-px @2xl:px-0.5" : "px-1.5 @2xl:px-2.5", onPick && "cursor-pointer")}>
                  {top && <span className="text-[11px] font-semibold text-(--nv-ink) mb-1 whitespace-nowrap">{format(i.value)}</span>}
                  {i.off ? <span className="w-full max-w-14 rounded-t-[6px] bg-(--nv-raised) h-5" />
                    : <span className="w-full max-w-14 rounded-t-[6px] transition-colors duration-150" style={{ height: i.value > 0 ? tall(i.value) : 4, minHeight: 4, background: on && i.value > 0 ? CHART2.highlight : CHART2.bar }} />}
                </Tag>
              );
            })}
          </div>
          {!top && shown && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {dashed && shown.value > 0 && <span className="absolute left-0 border-t border-dashed border-(--nv-faint)" style={{ bottom: tall(shown.value), width: `${((at + 0.5) / items.length) * 100}%` }} />}
              <span className="absolute mb-2" style={{ bottom: `min(${shown.off ? "20px" : tall(shown.value)}, calc(100% - 28px))`, ...(at > items.length * 0.7 ? { right: `${(1 - (at + 1) / items.length) * 100}%` } : at < items.length * 0.3 ? { left: `${(at / items.length) * 100}%` } : { left: `${((at + 0.5) / items.length) * 100}%`, transform: "translateX(-50%)" }) }}>
                <span className="block bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] text-[12px] font-medium rounded-[5px] px-2.5 py-1 shadow-md whitespace-nowrap">{shown.tip}</span>
              </span>
            </div>
          )}
        </div>
      </div>
      <div className={cx("flex pt-2 text-[12px] text-(--nv-sub)", !top && "pl-9")} aria-hidden="true">
        {items.map((i, n) => <span key={i.key} title={i.label} className={cx("flex-1 min-w-0 text-center leading-tight", items.length > 14 ? (n % skip ? "invisible" : "overflow-visible whitespace-nowrap") : "px-0.5 break-words line-clamp-2", shown?.key === i.key && "text-(--nv-ink) font-medium")}>{i.label}</span>)}
      </div>
    </div>
  );
}
