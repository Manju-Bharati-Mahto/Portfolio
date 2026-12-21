import { Link } from "../router";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Tooltip } from "../ui/tooltip";

export function LinkSegmented({ items, className }: { items: { href: string; label: ReactNode; active: boolean; count?: ReactNode; title?: string }[]; className?: string }) {
  return (
    <div className={cn("scroll-thin inline-flex max-w-full overflow-x-auto rounded-md border border-(--n-border-strong) bg-(--n-surface) p-0.5", className)} role="tablist">
      {items.map((it, i) => {
        const link = (
          <Link
            key={i}
            href={it.href}
            role="tab"
            aria-selected={it.active}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors",
              it.active ? "bg-(--n-brand-soft) text-(--n-brand-ink)" : "text-(--n-text-2) hover:bg-(--n-surface-3) hover:text-(--n-text)",
            )}
          >
            {it.label}
            {it.count != null && <span className={cn("tabular-nums text-[12.5px]", it.active ? "text-(--n-brand-ink)/80" : "text-(--n-text-3)")}>{it.count}</span>}
          </Link>
        );
        return it.title ? (
          <Tooltip key={i} content={it.title} side="bottom">
            {link}
          </Tooltip>
        ) : (
          link
        );
      })}
    </div>
  );
}
