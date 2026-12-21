import { ChevronDown, ChevronsLeft, ChevronsRight, Settings, SlidersHorizontal, X } from "lucide-react";
import { Link } from "../router";
import { usePathname } from "../router";
import { type FocusEvent, type MouseEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { activeHref, applyNavPrefs, panelState, setPanel } from "@/lib/demos/nerveseo-prefs-logic";
import { cn } from "@/lib/cn";
import { CustomizeMenuDialog } from "./customize-menu";
import { NAV, NAV_SECTIONS, navSectionPanel, type NavItem, type NavSection } from "./nav";
import { Wordmark } from "./wordmark";
import { useUiPrefs } from "./ui-prefs";

type Group = { id: string; label: string; items: NavItem[] };
type Block = { id: string; label: string; section?: NavSection; groups: Group[] };

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Sidebar({ desktop, mobileOpen, onClose }: { desktop: boolean; mobileOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { prefs, update } = useUiPrefs();
  const drawer = !desktop;
  const [customizing, setCustomizing] = useState(false);
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null);
  const asideRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const el = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (!nav || !el) return;
    const n = nav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top < n.top || r.bottom > n.bottom) nav.scrollTop += r.top - n.top - (n.height - r.height) / 2;
  }, [pathname]);
  const rail = prefs.collapsed || prefs.focus;

  const blocks = useMemo<Block[]>(() => {
    const groups = applyNavPrefs(NAV, prefs.nav);
    const section = (id: string) => NAV.find((g) => g.id === id)?.section;
    const out: Block[] = groups.filter((g) => !section(g.id)).map((g) => ({ id: g.id, label: g.label, groups: [{ ...g, label: "" }] }));
    for (const s of NAV_SECTIONS) {
      const gs = groups.filter((g) => section(g.id) === s.id);
      if (gs.length) out.push({ id: s.id, label: s.label, section: s, groups: gs });
    }
    return out;
  }, [prefs.nav]);

  const settingsHref = "/settings";
  const best = activeHref(pathname, [...blocks.flatMap((b) => b.groups.flatMap((g) => g.items.map((i) => i.href))), settingsHref]);
  const isActive = (href: string) => href === best || (href === settingsHref && pathname.startsWith(settingsHref));

  const sectionCollapsed = (s: NavSection) => panelState(prefs.panels, navSectionPanel(s.id), s.collapsed ? "collapsed" : "open") === "collapsed";
  const toggleSection = (s: NavSection) =>
    update({ panels: setPanel(prefs.panels, navSectionPanel(s.id), sectionCollapsed(s) ? "open" : "collapsed", `${s.label} menu section`, s.collapsed ? "collapsed" : "open") });

  useEffect(() => {
    if (!drawer || !mobileOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("[data-dialog]")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab" && asideRef.current) {
        const els = [...asideRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!els.length) return;
        const [first, last] = [els[0], els[els.length - 1]];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus();
    };
  }, [drawer, mobileOpen, onClose]);

  const tipProps = (label: string) => ({
    onMouseEnter: (e: MouseEvent<HTMLElement>) => showTip(e.currentTarget, label),
    onFocus: (e: FocusEvent<HTMLElement>) => showTip(e.currentTarget, label),
    onBlur: () => setTip(null),
  });
  const showTip = (el: HTMLElement, label: string) => {
    const aside = el.closest("aside");
    if (!rail || !aside || aside.offsetWidth > 100) return;
    const r = el.getBoundingClientRect();
    const box = aside.getBoundingClientRect();
    setTip({ label, top: r.top - box.top + r.height / 2, left: r.right - box.left + 8 });
  };

  const railHide = rail && "@4xl:hidden";
  const railCenter = rail && "@4xl:justify-center @4xl:px-0";
  const footerItem = cn("flex h-8 w-full items-center gap-3 px-5 text-[13.5px] text-(--n-nav-muted) transition-colors hover:bg-(--n-surface-2) hover:text-(--n-text)", railCenter);

  const row = (g: Group, item: NavItem, railOnly?: boolean) => {
    const active = isActive(item.href);
    const Icon = item.icon;
    const pill: ReactNode = item.badge ? (
      <span className="ml-auto shrink-0 rounded bg-(--n-nav-badge) px-1.5 text-[11.5px] font-semibold text-(--n-nav-badge-ink)">{item.badge}</span>
    ) : null;
    const railName = `${item.label}${item.badge ? `, ${item.badge}` : ""}`;
    return (
      <li key={`${g.id}:${item.href}`} className={railOnly ? "hidden @4xl:block" : undefined}>
        <Link
          href={item.href}
          aria-label={rail && desktop ? railName : undefined}
          aria-current={active ? "page" : undefined}
          {...tipProps(item.label)}
          className={cn(
            "group flex h-9 items-center gap-3 px-5 text-[15px] transition-colors",
            active ? "bg-(--n-nav-active) font-medium text-(--n-text)" : "text-(--n-nav-text) hover:bg-(--n-surface-2) hover:text-(--n-text)",
            railCenter,
          )}
        >
          <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-(--n-nav-active-icon)" : "text-(--n-nav-muted) group-hover:text-(--n-nav-text)")} strokeWidth={1.75} />
          <span className={cn("flex min-w-0 flex-1 items-center gap-1.5", railHide)}>
            <span className="truncate">{item.short ?? item.label}</span>
            {pill}
          </span>
        </Link>
      </li>
    );
  };

  return (
    <>
      {mobileOpen && <div className="absolute inset-0 z-40 bg-black/40 @4xl:hidden" onClick={onClose} aria-hidden />}
      <aside
        ref={asideRef}
        role={drawer ? "dialog" : undefined}
        aria-modal={drawer && mobileOpen ? true : undefined}
        inert={drawer && !mobileOpen}
        className={cn(
          "seo-sidebar no-print absolute inset-y-0 left-0 z-50 flex w-[260px] max-w-[85cqw] flex-col bg-(--n-nav-bg) text-(--n-nav-text) transition-[width,transform] duration-200 @4xl:relative @4xl:h-full @4xl:max-w-none @4xl:shrink-0 @4xl:translate-x-0",
          rail ? "@4xl:w-[72px]" : "@4xl:w-[244px]",
          mobileOpen ? "translate-x-0 shadow-(--n-shadow-lg) @4xl:shadow-none" : "-translate-x-full",
        )}
        aria-label="Main navigation"
      >
        <div className={cn("flex h-12 shrink-0 items-center gap-2 border-b border-(--n-border) px-5", railCenter)}>
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2" aria-label="Nerve Signal home">
            {rail && <span className="hidden text-[18px] font-extrabold tracking-tight text-(--n-brand-ink) @4xl:inline">NS</span>}
            <span className={cn(railHide)}><Wordmark workspace="SEO" /></span>
          </Link>
          <button ref={closeRef} type="button" className="-mr-2 ml-auto rounded p-1.5 text-(--n-nav-muted) hover:text-(--n-text) @4xl:hidden" onClick={onClose} aria-label="Close navigation">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav ref={navRef} className="nav-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-2" aria-label="SEO tools" onMouseLeave={() => setTip(null)} onScroll={() => setTip(null)} onClick={(e) => { if (drawer && (e.target as Element).closest("a")) onClose(); }}>
          {blocks.map((b, bi) => {
            const s = b.section;
            const closed = !!s && sectionCollapsed(s);
            const bodyId = `seo-nav-${b.id}`;
            return (
              <div key={b.id} className="mb-2">
                {s ? (
                  <button
                    type="button"
                    onClick={() => toggleSection(s)}
                    aria-expanded={!closed}
                    aria-controls={bodyId}
                    className={cn("group/sec flex w-full items-center gap-2 px-5 pt-3 pb-1.5 text-left text-[12.5px] font-semibold tracking-[0.08em] text-(--n-text) uppercase", railHide)}
                  >
                    <span className="flex-1 truncate">{b.label}</span>
                    <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-(--n-nav-muted) transition-transform group-hover/sec:text-(--n-nav-text)", closed && "-rotate-90")} aria-hidden />
                  </button>
                ) : (
                  b.label && <div className={cn("px-5 pt-3 pb-1.5 text-[12.5px] font-semibold tracking-[0.08em] text-(--n-text) uppercase", railHide)}>{b.label}</div>
                )}
                {rail && bi > 0 && <div className="mx-3 my-2 hidden border-t border-(--n-border) @4xl:block" />}
                <div id={bodyId}>
                  {b.groups.map((g) => {
                    const rows = g.items.filter((i) => !closed || rail || isActive(i.href));
                    if (!rows.length) return null;
                    return (
                      <div key={g.id}>
                        {g.label && !closed && <div className={cn("px-5 pt-2 pb-1 text-[12px] font-medium text-(--n-nav-muted)", railHide)}>{g.label}</div>}
                        <ul>{rows.map((item) => row(g, item, closed && !isActive(item.href)))}</ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="shrink-0 border-t border-(--n-border) py-1.5" onMouseLeave={() => setTip(null)}>
          <button type="button" onClick={() => setCustomizing(true)} className={footerItem} aria-label="Customize menu" {...tipProps("Customize menu")}>
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span className={cn(railHide)}>Customize menu</span>
          </button>
          <Link
            href={settingsHref}
            aria-label="Settings"
            className={cn(footerItem, isActive(settingsHref) && "bg-(--n-nav-active) text-(--n-text)")}
            aria-current={isActive(settingsHref) ? "page" : undefined}
            {...tipProps("Settings")}
          >
            <Settings className={cn("h-4 w-4 shrink-0", isActive(settingsHref) && "text-(--n-nav-active-icon)")} />
            <span className={cn(railHide)}>Settings</span>
          </Link>
          {!prefs.focus && (
            <button
              type="button"
              onClick={() => { setTip(null); void update({ collapsed: !prefs.collapsed }); }}
              className={cn(footerItem, "hidden @4xl:flex")}
              aria-label={prefs.collapsed ? "Expand sidebar" : "Collapse sidebar"}
              {...tipProps(prefs.collapsed ? "Expand sidebar" : "Collapse sidebar")}
            >
              {prefs.collapsed ? <ChevronsRight className="h-4 w-4 shrink-0" /> : <ChevronsLeft className="h-4 w-4 shrink-0" />}
              <span className={cn(railHide)}>Collapse</span>
            </button>
          )}
        </div>
      </aside>
      {tip && (
        <div role="tooltip" className="pointer-events-none absolute z-[60] -translate-y-1/2 rounded-md bg-(--n-nav-tooltip) px-2.5 py-1.5 text-[13px] whitespace-nowrap text-white shadow-(--n-shadow-md)" style={{ top: tip.top, left: tip.left }}>
          {tip.label}
        </div>
      )}
      <CustomizeMenuDialog open={customizing} onClose={() => setCustomizing(false)} />
    </>
  );
}
