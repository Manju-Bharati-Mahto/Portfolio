import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "brand" | "info" | "good" | "warning" | "serious" | "critical";

const tones: Record<Tone, string> = {
  neutral: "bg-(--n-surface-3) text-(--n-text-2)",
  brand: "bg-(--n-brand-soft) text-(--n-brand-ink)",
  info: "bg-(--n-info-soft) text-(--n-link)",
  good: "bg-(--n-good-soft) text-(--n-good-ink)",
  warning: "bg-(--n-warning-soft) text-(--n-warning-ink)",
  serious: "bg-(--n-serious-soft) text-(--n-serious-ink)",
  critical: "bg-(--n-critical-soft) text-(--n-critical-ink)",
};

export function Badge({ tone = "neutral", children, className, title }: { tone?: Tone; children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn("inline-flex h-5 items-center gap-1 rounded px-1.5 text-[12.5px] font-medium whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

const dots: Record<Tone, string> = {
  neutral: "bg-(--n-text-3)",
  brand: "bg-(--n-brand)",
  info: "bg-(--n-link)",
  good: "bg-(--n-good)",
  warning: "bg-(--n-warning)",
  serious: "bg-(--n-serious)",
  critical: "bg-(--n-critical)",
};
export function Dot({ tone = "neutral", className }: { tone?: Tone; className?: string }) {
  return <span className={cn("inline-block h-2 w-2 shrink-0 rounded-full", dots[tone], className)} aria-hidden />;
}

export function Swatch({ color, className, shape = "square" }: { color: string; className?: string; shape?: "square" | "line" | "dot" }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block shrink-0", shape === "line" ? "h-0.5 w-3 rounded" : shape === "dot" ? "h-2.5 w-2.5 rounded-full" : "h-2.5 w-2.5 rounded-sm", className)}
      style={{ background: color }}
    />
  );
}
