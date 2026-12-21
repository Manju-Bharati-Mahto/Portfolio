"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { Overlay } from "../shim/overlay";

/** A panel that slides in from the right of the demo's window. Escape or a press outside closes it. */
export function Drawer({ label, onClose, className, children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => before?.focus();
  }, []);
  return (
    <Overlay>
      <div className="pointer-events-auto absolute inset-0 flex justify-end bg-black/30" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key !== "Escape" || e.defaultPrevented) return;
            e.stopPropagation();
            onClose();
          }}
          className={cn("h-full max-w-[92cqw] overflow-hidden border-l border-border bg-bg text-text shadow-pop outline-none", className)}
        >
          {children}
        </div>
      </div>
    </Overlay>
  );
}
