import { Link } from "../router";
import { usePathname, useSearchParams } from "../router";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/cn";

export type TabItem = { href: string; label: ReactNode; count?: ReactNode; match?: string };

export function TabsNav({ items, param = "tab", className }: { items: TabItem[]; param?: string; className?: string }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const currentTab = search.get(param);
  const tabOf = (href: string) => new URL(href, "http://x").searchParams.get(param);
  const onPath = (href: string) => new URL(href, "http://x").pathname === pathname;
  let activeIndex = items.findIndex((it) => onPath(it.href) && tabOf(it.href) === currentTab);
  if (activeIndex < 0) activeIndex = items.findIndex((it) => onPath(it.href) && !tabOf(it.href));
  if (activeIndex < 0 && !currentTab) activeIndex = items.findIndex((it) => onPath(it.href));
  return (
    <nav className={cn("scroll-thin flex gap-1 overflow-x-auto border-b border-(--n-border)", className)} aria-label="Sections">
      {items.map((item, i) => {
        const url = new URL(item.href, "http://x");
        const tab = url.searchParams.get(param);
        const active = i === activeIndex;
        const merged = new URLSearchParams(search.toString());
        url.searchParams.forEach((v, k) => merged.set(k, v));
        if (!tab) merged.delete(param);
        return (
          <Link
            key={item.href}
            href={`${url.pathname}?${merged.toString()}`}
            className={cn(
              "relative flex items-center gap-1.5 rounded-[10px] px-3 py-2.5 text-[14px] font-medium whitespace-nowrap transition-colors",
              active ? "text-(--n-text)" : "text-(--n-text-2) hover:text-(--n-text)",
            )}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
            {item.count != null && <span className="rounded bg-(--n-surface-3) px-1.5 text-[12px] text-(--n-text-2)">{item.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Tabs({
  tabs,
  className,
  initial,
  variant = "underline",
}: {
  tabs: { id: string; label: ReactNode; content: ReactNode }[];
  className?: string;
  initial?: string;
  variant?: "underline" | "pill";
}) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  return (
    <div className={className}>
      <div role="tablist" className={cn("scroll-thin flex gap-1 overflow-x-auto", variant === "underline" ? "border-b border-(--n-border) px-4" : "px-4 pb-2")}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={cn(
              "rounded-[10px] text-[13.5px] font-medium whitespace-nowrap transition-colors",
              variant === "underline"
                ? cn("px-2.5 py-2", active === t.id ? "text-(--n-text)" : "text-(--n-text-2) hover:text-(--n-text)")
                : cn("rounded-md px-2.5 py-1", active === t.id ? "bg-(--n-brand-soft) text-(--n-brand-ink)" : "text-(--n-text-2) hover:bg-(--n-surface-3)"),
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tabs.find((t) => t.id === active)?.content}</div>
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, className, size = "sm" }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string; size?: "sm" | "md" }) {
  return (
    <div className={cn("inline-flex max-w-full flex-wrap items-stretch rounded-md border border-(--n-border-strong) bg-(--n-surface)", className)} data-ui="segmented" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("flex shrink-0 items-center justify-center rounded-[inherit] px-2.5 py-1 font-medium whitespace-nowrap transition-colors", size === "sm" ? "min-h-7 text-[13px]" : "min-h-8 text-[14px]", value === o.value ? "bg-(--n-brand-soft) text-(--n-brand-ink)" : "text-(--n-text-2) hover:text-(--n-text)")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
