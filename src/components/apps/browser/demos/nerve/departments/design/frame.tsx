"use client";
/** The page frame both Design sidebars sit in, with the search box and the bell they share. */
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Bell, ClipboardList, LayoutGrid, Menu, Search, X } from "lucide-react";
import { hoursOf, isLead, type DailyReport } from "@/lib/demos/nerve-dept-design";
import { Overlay, PlaceContext, useNavigate } from "../../main/host";
import { L, cx } from "../../main/ui";
import { C, Pill, hrs, useData, useMe, useNames, useTeam, weekDay } from "./bits";
import ReportDialog from "./ReportDialog";

export interface Notice { id: string; title: string; body: string; tone: "warn" | "info" | "good"; to: string }

/** The sidebar is a drawer while the window is narrow. */
export function Frame({ side, head, children, at, className, onSearch }: { side: (close: () => void) => ReactNode; head: (menu: ReactNode) => ReactNode; children: ReactNode; at: string; className?: string; onSearch: () => void }) {
  const [open, setOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [at]);
  return (
    <div className="contents" onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") { e.preventDefault(); onSearch(); } }}>
      <div className="hidden h-full shrink-0 @3xl:flex">{side(() => {})}</div>
      {open && <div className="absolute inset-0 z-40 flex bg-black/40 nerve-overlay-in @3xl:hidden" onPointerDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>{side(() => setOpen(false))}</div>}
      <div className={cx("flex min-w-0 flex-1 flex-col", className)}>
        {head(<button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className={cx(L.iconGhost, "-ml-2 !h-10 !w-10 shrink-0 @3xl:hidden")}><Menu className="h-5 w-5" strokeWidth={1.75} /></button>)}
        <main ref={main} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3 @2xl:p-6">{children}</main>
      </div>
    </div>
  );
}

export const SearchButton = ({ onClick, className }: { onClick: () => void; className: string }) => (
  <button type="button" onClick={onClick} className={cx("flex min-w-0 max-w-xs flex-1 items-center gap-2 text-left text-gray-500 @max-3xl:!h-10", className)}>
    <Search className="h-3.5 w-3.5 shrink-0" /><span className="truncate @max-2xl:hidden">Search reports, projects…</span><span className="@2xl:hidden">Search…</span>
    <kbd className="ml-auto rounded border border-gray-200 bg-(--nv-surface) px-1 py-0.5 text-[10px] @max-2xl:hidden">⌘F</kbd>
  </button>
);

export function Bells({ notices, round, children }: { notices: Notice[]; round?: boolean; children?: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const go = useNavigate();
  return (
    <div className="relative" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Notifications, ${notices.length}`} className={cx(round ? "relative flex h-9 w-9 items-center justify-center rounded-full border border-gray-100 bg-gray-50 text-gray-500 hover:bg-gray-100" : cx(L.iconGhost, "relative"), "@max-3xl:!h-10 @max-3xl:!w-10")}>
        <Bell className="h-4 w-4" strokeWidth={1.75} />
        {notices.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-(--dz-fill) px-1 text-[10px] font-bold text-(--nerve-on-primary)">{notices.length}</span>}
      </button>
      {open && (
        <div tabIndex={-1} className="absolute right-0 top-11 z-50 w-80 max-w-[calc(100cqw-1.5rem)] overflow-hidden rounded-2xl border border-gray-200 bg-(--nv-surface) shadow-xl outline-hidden animate-scale-in @max-2xl:-right-16">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2"><p className="text-sm font-semibold text-gray-800">Notifications</p><button type="button" onClick={() => setOpen(false)} aria-label="Close" className={C.icon}><X className="h-3.5 w-3.5" /></button></div>
          <div className="max-h-72 divide-y divide-gray-100 overflow-y-auto">
            {notices.map((n) => (
              <button key={n.id} type="button" onClick={() => { setOpen(false); go(n.to); }} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-gray-50">
                <span className={cx("mt-1.5 h-2 w-2 shrink-0 rounded-full", { warn: "bg-amber-500", good: "bg-green-500", info: "bg-(--nerve-primary)" }[n.tone])} />
                <span><span className="block text-[13px] font-medium text-gray-800">{n.title}</span><span className="mt-0.5 block text-xs text-gray-500">{n.body}</span></span>
              </button>
            ))}
            {!notices.length && <p className="px-4 py-6 text-center text-sm text-gray-500">All clear. Nothing is waiting for you.</p>}
          </div>
          {children?.(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** Looks through reports and projects. A designer finds their own reports; the admin finds everyone's. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const me = useMe();
  const team = useTeam();
  const go = useNavigate();
  const { root } = useContext(PlaceContext);
  const { name } = useNames();
  const reports = useData((d) => d.reports);
  const projects = useData((d) => d.projects);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState<DailyReport | null>(null);
  const all = me.role === "admin";
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    const newest = reports.filter((r) => r.rows.length && (all || r.user_id === me.id)).sort((a, b) => b.report_date.localeCompare(a.report_date));
    return {
      reports: newest.filter((r) => !q || r.report_date.includes(q) || weekDay(r.report_date).toLowerCase().includes(q) || (all && name(r.user_id).toLowerCase().includes(q)) || r.rows.some((w) => `${w.type_of_work} ${w.specific_work}`.toLowerCase().includes(q))).slice(0, q ? 6 : 5),
      projects: projects.filter((p) => !q || `${p.name} ${p.description}`.toLowerCase().includes(q)).slice(0, 4),
    };
  }, [query, reports, projects, all, me.id, name]);
  if (shown) return <ReportDialog report={shown} who={team.find((t) => t.id === shown.user_id)} onClose={onClose} />;
  const move = (step: number) => {
    const hits = [...(root?.querySelectorAll<HTMLElement>("[data-hit]") ?? [])];
    const now = hits.indexOf(document.activeElement as HTMLElement);
    hits[Math.max(0, Math.min(hits.length - 1, now + step))]?.focus();
  };
  const row = "flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 focus:bg-gray-50";
  const head = "px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-gray-500";
  return (
    <Overlay onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }} className="absolute inset-0 z-50 flex items-start justify-center bg-black/30 px-3 pt-12 outline-hidden nerve-overlay-in @2xl:pt-20">
      <div className="flex max-h-[calc(100cqh-5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-(--nv-surface) shadow-2xl" onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); } }}>
        <h2 className="sr-only">Search</h2>
        <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-4 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reports, projects, work types…" aria-label="Search" className="h-9 min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-hidden placeholder:text-gray-400" />
          <button type="button" onClick={onClose} aria-label="Close search" className={C.icon}><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pb-2">
          {!!found.reports.length && <p className={head}>Reports</p>}
          {found.reports.map((r) => (
            <button key={r.id} type="button" data-hit className={row} onClick={() => { if (all) setShown(r); else { onClose(); go(`/design/user?tab=daily-reports&date=${r.report_date}`); } }}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-green-100"><ClipboardList className="h-3.5 w-3.5 text-green-700" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-gray-800">{all && `${name(r.user_id)}, `}{weekDay(r.report_date)}</span><span className="block truncate text-xs text-gray-500">{[...new Set(r.rows.map((w) => w.specific_work || w.type_of_work))].slice(0, 2).join(" · ")} · {hrs(hoursOf(r.rows))}</span></span>
              <Pill tone={r.is_locked ? "good" : "warn"}>{r.is_locked ? "Submitted" : "Draft"}</Pill>
            </button>
          ))}
          {!!found.projects.length && <p className={head}>Projects</p>}
          {found.projects.map((p) => (
            <button key={p.id} type="button" data-hit className={row} onClick={() => { onClose(); go(all || isLead(me.role) ? "/design/team?tab=projects" : "/design/user?tab=daily-reports"); }}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50"><LayoutGrid className="h-3.5 w-3.5 text-blue-600" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-gray-800">{p.name}</span><span className="block truncate text-xs text-gray-500">{p.description || "No description"}</span></span>
              <Pill tone={p.status === "active" ? "good" : p.status === "completed" ? "info" : "warn"}>{p.status === "active" ? "Running" : p.status === "completed" ? "Done" : "On hold"}</Pill>
            </button>
          ))}
          {!found.reports.length && !found.projects.length && <p className={C.empty}>No results for &ldquo;{query}&rdquo;</p>}
        </div>
        <p className="shrink-0 border-t border-gray-100 px-4 py-2 text-[11px] text-gray-500 @max-2xl:hidden">Up and down arrows to move, Enter to open, Esc to close</p>
      </div>
    </Overlay>
  );
}
