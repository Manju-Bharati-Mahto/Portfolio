"use client";

import type { ReactNode } from "react";

/** The read-out beside the pointed-at mark. It stays inside the chart and speaks to screen readers. */
export function TipBox({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = x < width / 2;
  return (
    <div aria-live="polite" className="pointer-events-none absolute z-10 w-max max-w-[min(260px,80%)]" style={{ top: Math.max(0, y), ...(left ? { left: x + 12 } : { right: width - x + 12 }) }}>
      {children}
    </div>
  );
}
