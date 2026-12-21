"use client";
import { useContext, useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { CalendarClock, Camera, ChevronsUpDown, ClipboardCheck, Download, History, Inbox, LayoutDashboard, ListTodo, LogOut, Menu, MessageSquare, Newspaper, Paintbrush, PenLine, PlusCircle, QrCode, Search, Settings2, Table2, User, Users, X } from "lucide-react";
import { PlaceContext, useNavigate } from "../../../main/host";
import { Logo } from "../../../main/shell/Logo";
import ThemeModal, { ModeToggle } from "../../../main/shell/ThemeModal";
import { L, cx } from "../../../main/ui";
import { useMe } from "../hooks";
import ProfileModal from "./ProfileModal";

type Section = [heading: string, entries: [path: string, label: string, icon: ElementType][]];
const DESK = "/content/desk";
const AI: Section = ["AI", [["/ai/query", "Ask AI", MessageSquare], ["/ai/newsletter", "Newsletter", Newspaper]]];
const ACCOUNT: Section = ["Account", [["profile", "My Profile", User]]];
const HEAD_MENU: Section[] = [
  ["Content Admin", [["/content/dashboard", "Dashboard", LayoutDashboard], ["/browse", "Browse", Search], ["/add", "Add entry", PlusCircle]]],
  ["Content Desk", [
    [DESK, "Desk", CalendarClock], [`${DESK}/board`, "Live board", Table2], [`${DESK}/leads`, "Leads", Inbox], [`${DESK}/review`, "Review", ClipboardCheck], [`${DESK}/tracker`, "Photos & tracker", Camera],
    [`${DESK}/blogs`, "Blogs", PenLine], [`${DESK}/archive`, "Past work", History], [`${DESK}/my-work`, "My work", ListTodo], [`${DESK}/settings`, "Desk settings", Settings2],
  ]],
  ["Team", [["/content/team", "Team members", Users], ["/admin/export", "Export data", Download]]], AI, ["Tools", [["/qr", "QR Codes", QrCode]]], ACCOUNT,
];
const WRITER_MENU: Section[] = [
  ["Content Team", [["/content/user", "My Dashboard", LayoutDashboard], ["/add", "Add entry", PlusCircle], ["/browse", "Browse", Search], ["/admin/export", "Export data", Download]]],
  ["Content Desk", [[`${DESK}/my-work`, "My work", ListTodo], [`${DESK}/leads`, "Leads", Inbox], [`${DESK}/blogs`, "Blogs", PenLine]]], AI, ACCOUNT,
];

function Sidebar({ signOut, onMove, openProfile }: { signOut: () => void; onMove: () => void; openProfile: () => void }) {
  const { pathname } = useContext(PlaceContext);
  const me = useMe();
  const go = useNavigate();
  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-(--nv-border) bg-(--nv-raised) p-3">
      <div className="flex shrink-0 items-center justify-between pb-0.5 pl-1 pt-1.5">
        <Logo className="w-[155px]" />
        <button type="button" onClick={onMove} aria-label="Close menu" className={cx(L.iconGhost, "!h-10 !w-10 @3xl:hidden")}><X className="h-4 w-4" /></button>
      </div>
      <nav aria-label="Nerve menu" className="scrollbar-none -mx-1 mt-2 flex-1 overflow-y-auto px-1 pb-2">
        {(me.manager ? HEAD_MENU : WRITER_MENU).map(([heading, entries]) => (
          <div key={heading}>
            <p className={L.navGroup}>{heading}</p>
            <div className="space-y-0.5">
              {entries.map(([path, label, Icon]) => {
                const on = pathname === path || (path === "/qr" && pathname.startsWith("/qr/"));
                return (
                  <button key={path} type="button" aria-current={on ? "page" : undefined} className={cx(L.nav, "@max-3xl:!h-11", on ? L.navOn : L.navOff)} onClick={() => { if (path === "profile") openProfile(); else { go(path); onMove(); } }}>
                    <Icon className={on ? L.navIconOn : L.navIcon} strokeWidth={1.75} /><span className="flex-1 truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-1.5 border-t border-(--nv-border) pt-3">
        <button type="button" onClick={openProfile} title="View profile" className="flex min-w-0 flex-1 items-center gap-2 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) p-2 text-left hover:border-(--nv-faint)">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-(--nerve-primary) text-[12px] font-semibold uppercase text-(--nerve-on-primary)">{me.name.charAt(0)}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-(--nv-ink)">{me.name}</span><span className="block truncate text-[11px] text-(--nv-sub)">{me.manager ? "Content Admin" : "Content Team"}</span></span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-(--nv-faint)" strokeWidth={1.75} />
        </button>
        <button type="button" onClick={signOut} title="Sign out" aria-label="Sign out" className={cx(L.iconGhost, "shrink-0 @max-3xl:!h-10 @max-3xl:!w-10")}><LogOut className="h-4 w-4" strokeWidth={1.75} /></button>
      </div>
    </aside>
  );
}

/** On a phone every control in a page is tall enough for a finger. */
export const TOUCH = "@max-3xl:[&_button]:min-h-10 @max-3xl:[&_select]:min-h-10 @max-3xl:[&_input:not([type=checkbox],[type=radio],[type=range])]:min-h-10";

export default function Layout({ signOut, children }: { signOut: () => void; children: ReactNode }) {
  const { pathname } = useContext(PlaceContext);
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState<"profile" | "theme" | null>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => { main.current?.scrollTo(0, 0); }, [pathname]);
  const side = <Sidebar signOut={signOut} onMove={() => setMenu(false)} openProfile={() => { setMenu(false); setModal("profile"); }} />;
  return (
    <>
      <div className="hidden h-full @3xl:flex">{side}</div>
      {menu && <div className="absolute inset-0 z-40 flex bg-black/40 nerve-overlay-in @3xl:hidden" onPointerDown={(e) => { if (e.target === e.currentTarget) setMenu(false); }} onKeyDown={(e) => { if (e.key === "Escape") setMenu(false); }}>{side}</div>}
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
            <button type="button" onClick={() => setModal("theme")} title="Appearance" aria-label="Appearance" className={cx(L.iconGhost, "@max-3xl:!h-10 @max-3xl:!w-10")}><Paintbrush className="h-4 w-4" strokeWidth={1.75} /></button>
          </div>
        </header>
        <div className={cx("px-4 py-6 @2xl:px-6 @3xl:py-8", TOUCH, pathname === "/ai/query" && "flex min-h-[460px] flex-1 flex-col")}>{children}</div>
      </main>
      {modal === "profile" && <ProfileModal onClose={() => setModal(null)} />}
      {modal === "theme" && <ThemeModal onClose={() => setModal(null)} />}
    </>
  );
}
