"use client";
import { useContext, useEffect, useMemo, useRef, useState, type ElementType, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, BarChart3, Calendar, ChevronsUpDown, ClipboardList, Download, FileText, Film, HardDrive, History, Inbox, Laugh, LayoutDashboard, LogOut, MapPin, Menu, MessageSquare, Newspaper, Paintbrush, Search, Send, Settings, Sparkles, UserCog, Users, X } from "lucide-react";
import { computeOutreachAlerts, portalView } from "@/lib/demos/nerve-main-outreach";
import { PlaceContext, useAuth, useNavigate } from "../host";
import { PORTAL_LABEL, useOutreachPortal, type OutreachPortal } from "../portal";
import { useMain } from "../store";
import { L, cx } from "../ui";
import { Logo } from "./Logo";
import ProfileModal from "./ProfileModal";
import ThemeModal, { ModeToggle } from "./ThemeModal";

type Entry = [path: string, label: string, icon: ElementType, badge?: OutreachPortal];
type Section = [heading: string, entries: Entry[]];

const MENU: Section[] = [
  ["", [["/super-admin/overview", "Overview", LayoutDashboard], ["/super-admin/dashboard", "Dashboard", BarChart3], ["/super-admin/users", "All users", Users], ["/super-admin/settings", "Settings", Settings]]],
  ["Content", [["/browse", "Browse all", Search], ["/admin/export", "Export data", Download]]],
  ["Outreach", [
    ["/outreach/dashboard", "Outreach Dashboard", LayoutDashboard], ["/outreach/campaigns", "Campaigns", Send], ["/outreach/calendar", "Calendar", Calendar], ["/outreach/analytics", "Analytics", BarChart3],
    ["/outreach/alerts", "Alerts", AlertTriangle, "outreach"], ["/outreach/states", "State", MapPin], ["/outreach/pages", "All Pages", FileText], ["/outreach/creators", "Creators", Users], ["/outreach/meme", "Meme Pages", Laugh],
  ]],
  ["Video workflow", [
    ["/outreach/video/dashboard", "Video Dashboard", BarChart3], ["/outreach/video/users", "Workflow Users", UserCog], ["/outreach/video/drive", "Google Drive", HardDrive], ["/outreach/video/review", "Review Queue", Inbox],
    ["/outreach/video/all", "All Videos", Film], ["/outreach/video/calendar", "Event Calendar", Calendar], ["/outreach/video/editor-log", "Editor Video Log", ClipboardList], ["/outreach/video/activity", "Activity Logs", History],
  ]],
  ["AI", [["/ai/query", "Ask AI", MessageSquare], ["/ai/newsletter", "Newsletter", Newspaper]]],
];
/** Inside Meme Pages the menu holds only that portal, with a way back. */
const MEME_MENU: Section[] = [
  ["", [["/outreach/dashboard", "Back to Outreach", ArrowLeft]]],
  ["Meme Pages", [
    ["/outreach/meme/dashboard", "Dashboard", LayoutDashboard], ["/outreach/meme/campaigns", "Campaigns", Send], ["/outreach/meme/calendar", "Calendar", Calendar], ["/outreach/meme/analytics", "Analytics", BarChart3],
    ["/outreach/meme/alerts", "Alerts", AlertTriangle, "meme"], ["/outreach/meme/states", "State", MapPin], ["/outreach/meme/pages", "All Pages", FileText], ["/outreach/meme/creators", "Creators", Users], ["/outreach/meme/ai", "AI", Sparkles],
  ]],
];

function AlertsBadge({ portal }: { portal: OutreachPortal }) {
  const data = useMain((s) => s.data);
  const count = useMemo(() => {
    const { campaigns, pages, creators, posts } = portalView(data, portal);
    return computeOutreachAlerts(campaigns, pages, creators, posts, undefined, new Set(data.dismissed)).length;
  }, [data, portal]);
  if (!count) return null;
  return <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white"><span className="sr-only">Alerts waiting: </span>{count > 99 ? "99+" : count}</span>;
}

function Sidebar({ signOut, onMove, openProfile }: { signOut: () => void; onMove: () => void; openProfile: () => void }) {
  const { pathname } = useContext(PlaceContext);
  const portal = useOutreachPortal();
  const { profile } = useAuth();
  const manager = profile.role === "outreach_manager";
  const menu = manager ? MENU.filter(([, entries]) => entries.every(([path]) => path.startsWith("/outreach/"))) : MENU;
  const go = useNavigate();
  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-(--nv-border) bg-(--nv-raised) p-3">
      <div className="flex shrink-0 items-center justify-between pb-0.5 pl-1 pt-1.5">
        <Logo className="w-[155px]" />
        <button type="button" onClick={onMove} aria-label="Close menu" className={cx(L.iconGhost, "@3xl:hidden")}><X className="h-4 w-4" /></button>
      </div>
      <nav aria-label={portal === "meme" ? `${PORTAL_LABEL.meme} menu` : "Nerve menu"} className="scrollbar-none -mx-1 mt-2 flex-1 overflow-y-auto px-1 pb-2">
        {(portal === "meme" ? MEME_MENU : menu).map(([heading, entries]) => (
          <div key={heading}>
            {heading && <p className={L.navGroup}>{heading}</p>}
            <div className="space-y-0.5">
              {entries.map(([path, label, Icon, badge]) => {
                const on = pathname === path;
                return (
                  <button key={path} type="button" aria-current={on ? "page" : undefined} className={cx(L.nav, "@max-3xl:!h-11", on ? L.navOn : L.navOff)} onClick={() => { go(path); onMove(); }}>
                    <Icon className={on ? L.navIconOn : L.navIcon} strokeWidth={1.75} /><span className="flex-1 truncate">{label}</span>{badge && <AlertsBadge portal={badge} />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-1.5 border-t border-(--nv-border) pt-3">
        <button type="button" onClick={openProfile} title="View profile" className="flex min-w-0 flex-1 items-center gap-2 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) p-2 text-left hover:border-(--nv-faint)">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-(--nerve-primary) text-[12px] font-semibold uppercase text-(--nerve-on-primary)">{profile.full_name.charAt(0)}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-(--nv-ink)">{profile.full_name}</span><span className="block truncate text-[11px] text-(--nv-sub)">{manager ? "Outreach Manager" : "Super Admin"}</span></span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-(--nv-faint)" strokeWidth={1.75} />
        </button>
        <button type="button" onClick={signOut} title="Sign out" aria-label="Sign out" className={cx(L.iconGhost, "shrink-0")}><LogOut className="h-4 w-4" strokeWidth={1.75} /></button>
      </div>
    </aside>
  );
}

export default function Layout({ signOut, children }: { signOut: () => void; children: ReactNode }) {
  const { pathname } = useContext(PlaceContext);
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState<"profile" | "theme" | null>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [pathname]);
  // The chat keeps its message box in view, so it fills the space instead of growing past it
  const tall = pathname === "/ai/query";
  const side = <Sidebar signOut={signOut} onMove={() => setMenu(false)} openProfile={() => { setMenu(false); setModal("profile"); }} />;
  return (
    <>
      <div className="hidden h-full @3xl:flex">{side}</div>
      {menu && (
        <div className="absolute inset-0 z-40 flex bg-black/40 nerve-overlay-in @3xl:hidden" onPointerDown={(e) => { if (e.target === e.currentTarget) setMenu(false); }} onKeyDown={(e) => { if (e.key === "Escape") setMenu(false); }}>{side}</div>
      )}
      <main ref={main} className="flex min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
        <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-(--nv-border) bg-(--nv-surface) px-4 @2xl:px-6">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu} className={cx(L.iconGhost, "-ml-2 !h-10 !w-10 @3xl:hidden")}><Menu className="h-5 w-5" strokeWidth={1.75} /></button>
            <span className="text-[13px] font-medium text-(--nv-ink)">Workspace</span>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-(--nv-sub)">
            <span className="whitespace-nowrap">{new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")}</span>
            <span aria-hidden="true" className="@max-2xl:hidden">·</span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap @max-2xl:hidden"><span className="h-1.5 w-1.5 rounded-full bg-(--nv-16a34a)" />Workspace live</span>
            <ModeToggle />
            <button type="button" onClick={() => setModal("theme")} title="Appearance" aria-label="Appearance" className={L.iconGhost}><Paintbrush className="h-4 w-4" strokeWidth={1.75} /></button>
          </div>
        </header>
        <div className={cx("px-4 py-6 @2xl:px-6 @3xl:py-8", tall && "flex min-h-[460px] flex-1 flex-col")}>{children}</div>
      </main>
      {modal === "profile" && <ProfileModal onClose={() => setModal(null)} />}
      {modal === "theme" && <ThemeModal onClose={() => setModal(null)} />}
    </>
  );
}
