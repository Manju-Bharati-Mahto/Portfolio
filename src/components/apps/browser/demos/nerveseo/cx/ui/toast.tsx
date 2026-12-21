"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useCx } from "../store";

export type ToastTone = "good" | "info" | "warning" | "critical";
/** Small confirmations of the visitor's own actions, top right. They go through the demo's own store. */
export function toast(text: string, tone: ToastTone = "good") {
  if (text) useCx.getState().say(text, tone === "critical");
}

export function Toaster() {
  const items = useCx((s) => s.toasts);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none absolute top-[84px] right-4 z-[90] flex w-[min(22rem,calc(100cqw-2rem))] flex-col items-end gap-2">
      {items.map((t) => {
        const Icon = t.bad ? XCircle : CheckCircle2;
        return (
          <div key={t.id} className="cx-toast flex max-w-full items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-[14px] font-medium text-text shadow-pop">
            <Icon className={cn("h-4 w-4 shrink-0", t.bad ? "text-critical-ink" : "text-good-ink")} aria-hidden />
            <span className="min-w-0 break-words">{t.text}</span>
          </div>
        );
      })}
    </div>
  );
}
