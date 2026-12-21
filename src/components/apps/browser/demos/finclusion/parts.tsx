"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The app's own outline icons, as it draws them. */
export const icons = {
  plus: "M12 6v6m0 0v6m0-6h6m-6 0H6",
  close: "M6 18L18 6M6 6l12 12",
  edit: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
  pencil: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z",
  mail: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  person: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  cart: "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z",
  check: "M5 13l4 4L19 7",
  bars: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  board: "M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z",
  up: "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
  down: "M13 17h8m0 0V9m0 8l-8-8-4 4-6-6",
  coin: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  globe: "M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9",
  bag: "M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z",
  cross: "M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z",
  play: "M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664zM21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  box: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  clipboard: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  tag: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z",
  shield: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  bank: "M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z",
  arrow: "M14 5l7 7m0 0l-7 7m7-7H3",
  card: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
  cash: "M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z",
  swap: "M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4",
  file: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  photo: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  bin: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  tray: "M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  left: "M15 19l-7-7 7-7",
  right: "M9 5l7 7-7 7",
  top: "M5 10l7-7m0 0l7 7m-7-7v18",
  history: "M12 8v4l3 3M21.540 15.960a9 9 0 1 1-1.320-8.020M21.540 15.960L22 12M17.040 19.040L21.540 15.960",
  bus: "M8 17v2m8-2v2M5 17h14V7a3 3 0 00-3-3H8a3 3 0 00-3 3v10zM5 12h14M8.500 14.500h.01M15.500 14.500h.01",
  bolt: "M13 10V3L4 14h7v7l9-11h-7z",
  cap: "M12 14l9-5-9-5-9 5 9 5zm0 0v7m-6-9.500V17c0 1 3 3 6 3s6-2 6-3v-5.500",
} as const;
export type IconName = keyof typeof icons;
export const Icon = ({ name, className, stroke = "currentColor", width = 2 }: { name: IconName; className?: string; stroke?: string; width?: number }) => (
  <svg className={cn("shrink-0", className)} fill="none" stroke={stroke} viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={width} d={icons[name]} /></svg>
);

const categoryIcons: Record<string, IconName> = { online: "globe", food: "cart", shopping: "bag", medical: "cross", emi: "coin", expense: "clock", income: "up", investment: "bars", fun: "play", savings: "box", transport: "bus", utilities: "bolt", education: "cap" };
export const CategoryIcon = ({ category }: { category: string }) => <Icon name={categoryIcons[category] ?? "tag"} className="h-5 w-5 text-white" />;

/** The dark box every popup in the app sits in. Escape or a click outside closes it. */
export function Popup({ title, size = "text-2xl", width, gap = "mb-6", tools, onClose, className, children }: { title: string; size?: string; width: number; gap?: string; tools?: ReactNode; onClose: () => void; className?: string; children: ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (box.current?.querySelector<HTMLElement>("form input") ?? box.current)?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="popup-container absolute inset-0 z-50 flex items-center justify-center p-4" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        style={{ maxWidth: width }}
        className={cn("popup-content max-h-[90%] w-full overflow-y-auto rounded-lg p-6 shadow-xl !outline-none", className)}
        onKeyDown={(e) => {
          if (e.key === "Escape") return onClose();
          if (e.key !== "Tab") return;
          const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input:not([type=file]), select")];
          const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
          if (document.activeElement !== edge && document.activeElement !== e.currentTarget) return;
          e.preventDefault();
          (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
        }}
      >
        <div className={cn("flex items-center justify-between", gap)}>
          <h2 id={id} className={cn("font-bold text-white", size)}>{title}</h2>
          <div className="flex items-center gap-4">
            {tools}
            <button type="button" aria-label="Close" onClick={onClose} className="text-[#888888] hover:text-white"><Icon name="close" className="h-6 w-6" /></button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A ring chart. Hovering, tapping or tabbing to a slice names it. */
export function Ring({ slices, hole, format, label }: { slices: { name: string; value: number; color: string }[]; hole: number; format: (n: number) => string; label: string }) {
  const total = slices.reduce((n, s) => n + s.value, 0) || 1;
  const r = (1 + hole) / 2;
  const around = 2 * Math.PI * r;
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((n, s) => n + s.value, 0) / total);
  return (
    <div className="group/ring relative aspect-square h-full max-h-full max-w-full">
      <svg viewBox="-1 -1 2 2" className="h-full w-full -rotate-90" role="img" aria-label={`${label}: ${slices.map((s) => `${s.name} ${format(s.value)}`).join(", ")}`}>
        {slices.map((s, i) => (
          <circle key={s.name} r={r} fill="none" stroke={s.color} strokeWidth={1 - hole} strokeDasharray={`${Math.max(0, (s.value / total) * around - 0.018)} ${around}`} strokeDashoffset={-starts[i] * around} className="peer opacity-80 transition-opacity hover:opacity-100">
            <title>{`${s.name[0].toUpperCase()}${s.name.slice(1)}: ${format(s.value)}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
