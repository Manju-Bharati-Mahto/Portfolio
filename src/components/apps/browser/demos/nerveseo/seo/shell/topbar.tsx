import { Bell, Check, Focus, LogOut, Menu as MenuIcon, Moon, Palette, RotateCcw, Search, Settings, SlidersHorizontal, Sun, X } from "lucide-react";
import { Link } from "../router";
import { useRouter } from "../router";
import { useEffect, useMemo, useRef, useState } from "react";
import { classifyQuery } from "@/lib/demos/nerveseo-format";
import { cn } from "@/lib/cn";
import { createPortal } from "react-dom";
import { useFloating, useOverlay } from "../ui/overlay";
import { Menu, MenuItem } from "../ui/dialog";
import { Segmented } from "../ui/tabs";
import { restorePanels } from "@/lib/demos/nerveseo-prefs-logic";
import { OptimizerTabs } from "../optimizer/module-tabs";
import { CustomizeMenuDialog } from "./customize-menu";
import { ALL_TOOLS, POPULAR_TOOLS, SEARCH_ONLY } from "./nav";
import { ColorThemePicker } from "./color-theme-picker";
import { edit, useData } from "../store";
import { useUiPrefs } from "./ui-prefs";

type Suggestion = { label: string; sub: string; href: string };

const SEO_PAGES = [...ALL_TOOLS, ...SEARCH_ONLY];

const iconBtn = "rounded-md p-2 text-(--n-text-2) hover:bg-(--n-surface-3) hover:text-(--n-text)";

export function GlobalSearch({ className }: { className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const layer = useOverlay();
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current?.querySelector("input")?.focus();
      }
    };
    const onDoc = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && !listRef.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDoc);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDoc);
    };
  }, []);

  const suggestions = useMemo<Suggestion[]>(() => {
    const value = q.trim();
    if (!value) return POPULAR_TOOLS.map((t) => ({ label: t.label, sub: t.description, href: t.href }));
    const c = classifyQuery(value);
    const enc = encodeURIComponent(c.value);
    const out: Suggestion[] = [];
    const extra: Suggestion[] = [];
    if (c.kind === "domain" || c.kind === "url") {
      const domain = c.kind === "url" ? new URL(c.value).hostname.replace(/^www\./, "") : c.value;
      const d = encodeURIComponent(domain);
      out.push(
        { label: `Domain Overview · ${domain}`, sub: "Authority, traffic, keywords and backlinks", href: `/domain-overview?q=${d}` },
        { label: `Organic Research · ${domain}`, sub: "Rankings, pages and competitors", href: `/organic-research?q=${d}` },
        { label: `Backlink Analytics · ${domain}`, sub: "Referring domains, anchors, velocity", href: `/backlink-analytics?q=${d}` },
      );
    } else {
      out.push(
        { label: `Keyword Overview · ${c.value}`, sub: "Volume, difficulty, intent, SERP", href: `/keyword-overview?q=${enc}` },
        { label: `Keyword Magic Tool · ${c.value}`, sub: "Thousands of related keyword ideas", href: `/keyword-magic-tool?q=${enc}` },
        { label: `Topic Research · ${c.value}`, sub: "Content ideas and questions", href: `/topic-research?q=${enc}` },
      );
      extra.push({ label: `Content brief · ${c.value}`, sub: "Pre-Publish Optimizer brief from the top-ranking pages", href: `/optimizer/content-planning?q=${enc}` });
    }
    const needle = value.toLowerCase();
    const byLabel = SEO_PAGES.filter((t) => t.label.toLowerCase().includes(needle));
    if (c.kind !== "domain" && !byLabel.some((t) => t.href === "/optimizer")) extra.push({ label: "Optimize a draft", sub: "Score and fix content before you publish it", href: "/optimizer" });
    const byText = SEO_PAGES.filter((t) => !byLabel.includes(t) && `${t.description} ${t.group}`.toLowerCase().includes(needle));
    const page = (t: (typeof SEO_PAGES)[number]) => ({ label: t.label, sub: t.description, href: t.href });
    return [...out, ...byLabel.map(page), ...extra, ...byText.map(page)].slice(0, 8);
  }, [q]);

  useFloating(open && suggestions.length > 0, inputRef, listRef, { matchWidth: true, maxHeight: 480 });
  const go = (s?: Suggestion) => {
    const target = s ?? suggestions[active];
    if (!target) return;
    setOpen(false);
    setQ("");
    router.push(target.href);
  };

  return (
    <div ref={ref} className={cn("relative w-full max-w-xl", className)}>
      <Search className={cn("pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2", "text-(--n-text-3)")} />
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => (setQ(e.target.value), setOpen(true), setActive(0))}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, suggestions.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === "Enter") { e.preventDefault(); go(); }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder={"Search a domain, URL or keyword"}
        className={cn(
          "h-9 w-full rounded-lg pr-14 pl-9 text-[14.5px] focus:outline-none",
          "border border-(--n-border) bg-(--n-surface-2) placeholder:text-(--n-text-3) focus:border-(--n-brand) focus:bg-(--n-surface) focus:ring-2 focus:ring-(--n-brand)/20",
        )}
        aria-label="Global search"
        role="combobox"
        aria-expanded={open}
        aria-controls="global-search-list"
      />
      <kbd className={cn("pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border px-1.5 text-[11.5px] @2xl:block", "border-(--n-border) bg-(--n-surface) text-(--n-text-3)")}>⌘K</kbd>
      {open && layer && suggestions.length > 0 && createPortal(
        <ul ref={listRef} id="global-search-list" role="listbox" className="pointer-events-auto absolute scroll-thin min-w-72 overflow-y-auto overscroll-contain rounded-lg border border-(--n-border) bg-(--n-surface) py-1 text-(--n-text) shadow-(--n-shadow-md)">
          {!q.trim() && <li className="px-3 pt-1 pb-1.5 text-[12px] font-semibold tracking-wide text-(--n-text-3) uppercase">Popular tools</li>}
          {suggestions.map((s, i) => (
            <li key={s.href + s.label} role="option" aria-selected={i === active}>
              <button onMouseEnter={() => setActive(i)} onClick={() => go(s)} className={cn("flex w-full flex-col px-3 py-1.5 text-left", i === active && "bg-(--n-surface-3)")}>
                <span className="text-[14px] text-(--n-text)">{s.label}</span>
                <span className="text-[12.5px] text-(--n-text-3)">{s.sub}</span>
              </button>
            </li>
          ))}
        </ul>,
        layer,
      )}
    </div>
  );
}

export function WorkspaceSwitch() {
  const item = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("rounded-md px-2.5 py-1 text-[13.5px] font-semibold transition-colors", active ? "bg-(--n-brand) text-white shadow-(--n-shadow-sm)" : "text-(--n-text-2) hover:text-(--n-text)")}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Workspace" className="flex shrink-0 items-center gap-0.5 rounded-lg border border-(--n-border) bg-(--n-surface-2) p-0.5">
      {item("/dashboard", "SEO", true)}
      {item("/cx/inbox", "CX", false)}
    </nav>
  );
}

const setDark = (dark: boolean) => edit((d) => ({ ...d, dark }));
export function ThemeToggle({ className }: { className?: string }) {
  const { dark } = useData();
  return (
    <button type="button" onClick={() => setDark(!dark)} className={cn(iconBtn, className)} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

const SHORTCUT = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘\\" : "Ctrl+\\";

export function FocusToggle() {
  const { prefs, update } = useUiPrefs();
  if (prefs.focus)
    return (
      <button
        onClick={() => update({ focus: false })}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-(--n-brand)/40 bg-(--n-brand-soft) px-2.5 text-[13.5px] font-semibold text-(--n-brand-ink) hover:border-(--n-brand)"
        title={`Exit focus mode (${SHORTCUT})`}
        aria-label="Exit focus mode"
      >
        <Focus className="h-3.5 w-3.5" />
        <span className="hidden @2xl:inline">Focus mode</span>
        <X className="h-3.5 w-3.5" />
      </button>
    );
  return (
    <button onClick={() => update({ focus: true })} className={cn("hidden @2xl:block", iconBtn)} title={`Focus mode (${SHORTCUT})`} aria-label="Turn on focus mode">
      <Focus className="h-4 w-4" />
    </button>
  );
}

export function DisplayMenu() {
  const { prefs, update } = useUiPrefs();
  const { dark } = useData();
  const [customizing, setCustomizing] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const hiddenCount = Object.values(prefs.panels).filter((p) => p.state === "hidden").length;
  return (
    <>
      <Menu
        align="right"
        className="w-72"
        trigger={(open) => (
          <button className={cn(iconBtn, open && "bg-(--n-surface-3) text-(--n-text)")} aria-label="Display options" aria-expanded={open} title="Display options">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        )}
      >
        {(close) => (
          <div className="text-[14px]">
            <div className="px-3 pt-1 pb-1.5 text-[12px] font-semibold tracking-wide text-(--n-text-3) uppercase">Display</div>
            <button type="button" onClick={() => (close(), update({ focus: !prefs.focus }))} className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-(--n-surface-3)">
              <Focus className="h-4 w-4 text-(--n-text-3)" />
              <span className="flex-1">Focus mode</span>
              {prefs.focus ? <Check className="h-4 w-4 text-(--n-brand-ink)" /> : <kbd className="rounded border border-(--n-border) px-1 text-[11.5px] text-(--n-text-3)">{SHORTCUT}</kbd>}
            </button>
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <span className="text-(--n-text-2)">Density</span>
              <Segmented size="sm" value={prefs.density} onChange={(v) => update({ density: v })} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <span className="text-(--n-text-2)">Theme</span>
              <Segmented size="sm" value={dark ? "dark" : "light"} onChange={(v) => setDark(v === "dark")} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
            </div>
            <MenuItem icon={<Palette className="h-4 w-4 text-(--n-text-3)" />} onClick={() => (close(), setColorOpen(true))}>Color theme<span className="ml-auto h-3.5 w-3.5 rounded-full" style={{ background: prefs.colorTheme }} /></MenuItem>
            <div className="my-1 border-t border-(--n-border)" />
            <MenuItem icon={<SlidersHorizontal className="h-4 w-4 text-(--n-text-3)" />} onClick={() => (close(), setCustomizing(true))}>
              Customize menu…
            </MenuItem>
            {hiddenCount > 0 && (
              <MenuItem icon={<RotateCcw className="h-4 w-4 text-(--n-text-3)" />} onClick={() => (close(), void update({ panels: restorePanels(prefs.panels) }))}>
                Show all hidden panels ({hiddenCount})
              </MenuItem>
            )}
          </div>
        )}
      </Menu>
      <ColorThemePicker open={colorOpen} onClose={() => setColorOpen(false)} />
      <CustomizeMenuDialog open={customizing} onClose={() => setCustomizing(false)} />
    </>
  );
}

export function AlertsBell({ unread }: { unread: number }) {
  return (
    <Link href="/alerts" className={cn("relative", iconBtn)} aria-label={`Alerts${unread ? `, ${unread} unread` : ""}`} title="Alerts">
      <Bell className="h-4 w-4" />
      {unread > 0 && <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-(--n-critical) px-1 text-[11px] font-semibold text-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

interface Person { name: string; email: string }
export function AccountMenu({ user, signOut }: { user: Person; signOut: () => void }) {
  return (
    <Menu
      align="right"
      trigger={() => (
        <button type="button" className="ml-1 flex items-center gap-2 rounded-md p-1 hover:bg-(--n-surface-3)" aria-label="Account menu">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-(--n-brand) text-[13px] font-semibold text-white uppercase">{user.name[0]}</span>
        </button>
      )}
    >
      <div className="border-b border-(--n-border) px-3 py-2">
        <div className="text-[14px] font-medium text-(--n-text)">{user.name}</div>
        <div className="truncate text-[13px] text-(--n-text-3)">{user.email}</div>
      </div>
      <MenuItem href="/settings" icon={<Settings className="h-4 w-4 text-(--n-text-3)" />}>
        Account settings
      </MenuItem>
      <MenuItem onClick={signOut} icon={<LogOut className="h-4 w-4 text-(--n-text-3)" />}>
        Sign out
      </MenuItem>
    </Menu>
  );
}

export function Topbar({ user, unread, onMenu, signOut }: { user: Person; unread: number; onMenu: () => void; signOut: () => void }) {
  return (
    <header className="seo-topbar no-print relative z-30 border-b border-(--n-border) bg-(--n-surface)">
      <div className="flex h-[72px] items-center gap-1.5 px-4 @2xl:gap-2 @2xl:px-6">
        <button type="button" onClick={onMenu} className={cn(iconBtn, "@4xl:hidden")} aria-label="Open navigation" aria-haspopup="dialog">
          <MenuIcon className="h-5 w-5" />
        </button>
        <WorkspaceSwitch />
        <GlobalSearch className="min-w-0" />
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <DisplayMenu />
          <ThemeToggle className="hidden @2xl:block" />
          <AlertsBell unread={unread} />
          <AccountMenu user={user} signOut={signOut} />
        </div>
      </div>
      <OptimizerTabs />
    </header>
  );
}
