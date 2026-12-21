"use client";

import { ChartNoAxesCombined, ChevronsLeft, ChevronsRight, CircleCheckBig, Clock4, LayoutGrid, ListChecks, MessagesSquare, Radar, SlidersHorizontal, Workflow } from "lucide-react";
import Link from "../shim/link";
import { usePathname, useSearchParams } from "../shim/nav";
import { useMemo, useRef, useState } from "react";
import { applyNavPrefs, PINNED_GROUP_ID } from "../model/ui/prefs-logic";
import { cn } from "@/lib/cn";
import { useCx } from "../store";
import { Overlay, useOverlay } from "../shim/overlay";
import { CX_NAV, cxTabFor, keepParams, pickActive, type CxNavItem, type CxTab } from "./cx-nav";
import { cxLabel } from "./cx-labels";
import { CustomizeMenuDialog } from "./customize-menu";
import { useUiPrefs } from "./ui-prefs";

const NAV_ICONS: Record<string, CxNavItem["icon"]> = {
  "/cx/inbox": MessagesSquare,
  "/cx/inbox/queued": Clock4,
  "/cx/listening/platforms": Radar,
  "/cx/settings": SlidersHorizontal,
  "/cx/reports": ChartNoAxesCombined,
  "/cx/tasks?view=mine": CircleCheckBig,
  "/cx/tasks?view=all": ListChecks,
  "/cx/ab-testing": Workflow,
};

type Group = { id: string; label: string; items: CxNavItem[] };

export function useCxSidebar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const params = useMemo(() => new URLSearchParams(search.toString()), [search]);
  const { prefs } = useUiPrefs();
  const tab: CxTab = cxTabFor(pathname);
  const dashboards = useCx((s) => s.data.reports.dashboards);

  const groups = useMemo<Group[]>(() => {
    const ids = new Set(CX_NAV.filter((g) => g.tab === tab).map((g) => g.id));
    const out = applyNavPrefs(CX_NAV, prefs.nav).filter((g) => (g.id === PINNED_GROUP_ID || ids.has(g.id)) && g.items.length) as Group[];
    if (tab === "dashboard" && dashboards.length)
      out.push({ id: "dashboard-saved", label: "Saved dashboards", items: dashboards.map((d) => ({ href: `/cx/dashboards/${d.id}`, label: d.name, icon: LayoutGrid, description: "Saved dashboard" })) });
    return out;
  }, [tab, prefs.nav, dashboards]);

  const active = pickActive(pathname, params, groups.flatMap((g) => g.items));
  const href = (h: string) => keepParams(h, params);
  return { tab, groups, active, href };
}

export function CxSidebarNav({ onNavigate, rail }: { onNavigate?: () => void; rail?: boolean }) {
  const { groups, active, href } = useCxSidebar();
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null);
  const ref = useRef<HTMLElement>(null);
  const host = useOverlay();
  const showTip = (el: HTMLElement, label: string) => {
    if (!rail || !ref.current || ref.current.offsetWidth > 100) return;
    const r = el.getBoundingClientRect();
    const box = host?.getBoundingClientRect();
    if (box) setTip({ label, top: r.top - box.top + r.height / 2, left: r.right - box.left + 8 });
  };
  return (
    <nav ref={ref} className="nav-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-2" onMouseLeave={() => setTip(null)}>
      {groups.map((g, gi) => (
        <div key={g.id} className="mb-2">
          {g.label && <div className="cx-rail-hide px-5 pt-3 pb-1.5 text-[12.5px] font-semibold tracking-[0.08em] text-text uppercase">{cxLabel(g.label)}</div>}
          {rail && gi > 0 && <div className="cx-rail-only mx-3 my-2 border-t border-border" />}
          <ul>
            {g.items.map((item) => {
              const on = item.href === active;
              const Icon = NAV_ICONS[item.href] ?? item.icon;
              return (
                <li key={`${g.id}:${item.href}`}>
                  <Link
                    href={href(item.href)}
                    onClick={onNavigate}
                    aria-label={cxLabel(item.label)}
                    aria-current={on ? "page" : undefined}
                    onMouseEnter={(e) => showTip(e.currentTarget, cxLabel(item.label))}
                    onFocus={(e) => showTip(e.currentTarget, cxLabel(item.label))}
                    onBlur={() => setTip(null)}
                    className={cn(
                      "cx-rail-center flex h-9 items-center gap-3 px-5 text-[15px] transition-colors",
                      on ? "bg-[var(--cx-active-bg)] font-medium text-[var(--cx-active-ink)]" : "text-text-2 hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    <Icon className={cn("h-[18px] w-[18px] shrink-0", on ? "text-[var(--cx-active-ink)]" : "text-text-3")} strokeWidth={1.65} />
                    <span className="cx-rail-hide truncate">{cxLabel(item.label)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {tip && (
        <Overlay><div role="tooltip" className="pointer-events-none absolute z-[80] -translate-y-1/2 rounded-md bg-[#1d2233] px-2.5 py-1.5 text-[13px] whitespace-nowrap text-white shadow-pop" style={{ top: tip.top, left: tip.left }}>
          {tip.label}
        </div></Overlay>
      )}
    </nav>
  );
}

export function CxSidebar() {
  const { prefs, update } = useUiPrefs();
  const [customizing, setCustomizing] = useState(false);
  const footerBtn = "cx-rail-center flex h-8 w-full items-center gap-3 px-5 text-[13.5px] text-text-3 hover:bg-surface-2 hover:text-text";
  return (
    <>
      <aside
        className="cx-sidebar no-print z-20 hidden min-h-0 shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 clg:flex"
        aria-label="CX navigation"
      >
        <CxSidebarNav rail />
        <div className="shrink-0 border-t border-border py-1.5">
          <button type="button" onClick={() => setCustomizing(true)} className={footerBtn} title="Customize menu" aria-label="Customize menu">
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span className="cx-rail-hide">Customize menu</span>
          </button>
          {!prefs.focus && (
            <button type="button" onClick={() => update({ collapsed: !prefs.collapsed })} className={footerBtn} aria-label={prefs.collapsed ? "Expand sidebar" : "Collapse sidebar"} title={prefs.collapsed ? "Expand sidebar" : "Collapse sidebar"}>
              {prefs.collapsed ? <ChevronsRight className="h-4 w-4 shrink-0" /> : <ChevronsLeft className="h-4 w-4 shrink-0" />}
              <span className="cx-rail-hide">Collapse</span>
            </button>
          )}
        </div>
      </aside>
      <CustomizeMenuDialog open={customizing} onClose={() => setCustomizing(false)} />
    </>
  );
}
