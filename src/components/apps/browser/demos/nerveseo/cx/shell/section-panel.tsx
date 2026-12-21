"use client";

import { useChange } from "../shim/synced";
import { ChevronDown } from "lucide-react";
import Link from "../shim/link";
import { usePathname, useSearchParams } from "../shim/nav";
import { type ReactNode, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { keepParams, pickActive, type SectionGroup } from "./cx-nav";

export type { SectionGroup, SectionItem, SectionPanelData } from "./cx-nav";

export function SectionPanel({
  title,
  icons,
  groups,
  keep = ["brand"],
  children,
  className,
}: {
  title: string;
  icons?: ReactNode;
  groups: SectionGroup[];
  keep?: string[];
  children?: ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search.toString()), [search]);
  const items = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const active = pickActive(pathname, params, items);
  const activeLabel = items.find((i) => i.href === active)?.label;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toggled, setToggled] = useState<Record<number, boolean>>({});
  useChange(`${pathname}?${search}`, () => setMobileOpen(false));

  return (
    <aside
      data-section-panel=""
      data-focus-hide=""
      aria-label={`${title} navigation`}
      className={cn(
        "no-print shrink-0 border-b border-border bg-surface clg:sticky clg:top-0 clg:h-[calc(100cqh-3rem)] clg:w-[208px] clg:overflow-y-auto clg:border-r clg:border-b-0",
        "scroll-thin",
        className,
      )}
    >
      <div className="flex h-11 items-center gap-1 px-4 clg:h-12">
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left clg:pointer-events-none"
          aria-expanded={mobileOpen}
        >
          <span className="text-[12.5px] font-semibold tracking-[0.08em] text-text uppercase">{title}</span>
          {activeLabel && <span className="truncate text-[13.5px] text-text-3 clg:hidden">· {activeLabel}</span>}
          <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 text-text-3 transition-transform clg:hidden", mobileOpen && "rotate-180")} />
        </button>
        {icons && <div className="flex shrink-0 items-center gap-0.5 text-text-2 [&_a]:rounded [&_a]:p-1 [&_a:hover]:bg-surface-3 [&_button]:rounded [&_button]:p-1 [&_button:hover]:bg-surface-3">{icons}</div>}
      </div>
      <nav className={cn("pb-3", mobileOpen ? "block" : "hidden clg:block")}>
        {groups.map((g, gi) => {
          const holdsActive = g.items.some((i) => i.href === active);
          const open = toggled[gi] ?? (!g.collapsed || holdsActive);
          const collapsible = !!g.label && !!g.collapsed;
          return (
            <div key={g.label ?? gi} className={cn(gi > 0 && g.label && "mt-1")}>
              {g.label &&
                (collapsible ? (
                  <button
                    type="button"
                    onClick={() => setToggled((t) => ({ ...t, [gi]: !open }))}
                    aria-expanded={open}
                    className={cn("flex w-full items-center gap-2 px-4 py-2 text-left text-[12px] font-semibold tracking-[0.08em] text-text uppercase hover:bg-surface-2", holdsActive && "bg-[var(--cx-group-bg)]")}
                  >
                    <span className="flex-1">{g.label}</span>
                    <ChevronDown className={cn("h-3.5 w-3.5 text-text-3 transition-transform", !open && "-rotate-90")} />
                  </button>
                ) : (
                  <div className={cn("px-4 py-2 text-[12px] font-semibold tracking-[0.08em] text-text uppercase", holdsActive && "bg-[var(--cx-group-bg)]")}>{g.label}</div>
                ))}
              {open && (
                <ul>
                  {g.items.map((i) => {
                    const on = i.href === active;
                    return (
                      <li key={i.href}>
                        <Link
                          href={keepParams(i.href, params, keep)}
                          aria-current={on ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-2 border-l-[3px] py-1.5 pr-3 pl-[17px] text-[14px] leading-snug transition-colors",
                            on ? "border-[var(--cx-active-ink)] bg-[var(--cx-active-bg)] font-medium text-[var(--cx-active-ink)]" : "border-transparent text-text-2 hover:bg-surface-2 hover:text-text",
                          )}
                        >
                          <span className="min-w-0 flex-1">{i.label}</span>
                          {i.badge && <span className="shrink-0 rounded bg-surface-3 px-1.5 text-[11.5px] font-semibold text-text-3">{i.badge}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
        {children && <div className="px-4 pt-2">{children}</div>}
      </nav>
    </aside>
  );
}

export function SectionLayout({ panel, children }: { panel: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col clg:flex-row clg:items-start">
      {panel}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
