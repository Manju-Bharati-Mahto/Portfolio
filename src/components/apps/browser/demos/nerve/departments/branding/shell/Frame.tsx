"use client";
/** The frame around every page: sidebar, notification drawer, header and the page itself. The admin and the member fill it differently. */
import { useContext, useState, type ReactNode } from "react";
import { Bell, LogOut, Menu, Paintbrush, PanelLeftClose, type LucideIcon } from "lucide-react";
import { Link, PlaceContext, useNavigate } from "../../../main/host";
import { Logo } from "../../../main/shell/Logo";
import { ModeToggle } from "../../../main/shell/ThemeModal";
import { useFrame } from "../host";
import { cx, L } from "../parts/member";
import { NoticePanel, type Notices } from "./Notices";

export interface NavItem { to: string; label: string; icon: LucideIcon; on?: boolean; dot?: "amber" | "green"; hint?: string }
export function NavLink({ item, onGo }: { item: NavItem; onGo: () => void }) {
  return (
    <Link to={item.to} onClick={onGo} className={cx(L.nav, item.on ? L.navOn : L.navOff)} aria-current={item.on ? "page" : undefined}>
      <item.icon className={item.on ? L.navIconOn : L.navIcon} strokeWidth={1.75} />
      <span className="truncate flex-1">{item.label}</span>
      {item.dot && <span className="shrink-0 flex items-center" title={item.hint}><span className={cx("w-1.5 h-1.5 rounded-full", item.dot === "green" ? "bg-(--nv-22c55e)" : "bg-(--nv-f59e0b)")} /><span className="sr-only">{item.hint}</span></span>}
    </Link>
  );
}

interface Props {
  title: ReactNode;
  home: string;
  groups: { name: string; items: NavItem[] }[];
  /** Items under the bell in the last group */
  more: NavItem[];
  moreName: string;
  notices: Notices;
  noticesPage: string;
  onNoticesPage: boolean;
  person: (close: () => void) => ReactNode;
  actions?: ReactNode;
  corner?: ReactNode;
  first?: ReactNode;
  children: ReactNode;
}
export function Frame({ title, home, groups, more, moreName, notices, noticesPage, onNoticesPage, person, actions, corner, first, children }: Props) {
  const { root } = useContext(PlaceContext);
  const { signOut, openTheme } = useFrame();
  const go = useNavigate();
  const [menu, setMenu] = useState(false);
  const [bell, setBell] = useState(false);
  const close = () => { setMenu(false); setBell(false); };
  // A narrow window has no room for a drawer beside the menu, so the notifications get a page
  const ring = () => { if ((root?.clientWidth ?? 1000) < 768) { close(); go(noticesPage); } else setBell((v) => !v); };
  const day = new Date();
  const bellOn = bell || onNoticesPage;
  return (
    <div className="relative flex h-full w-full min-w-0 bg-(--nv-surface) overflow-hidden">
      {menu && <div className="@3xl:hidden absolute inset-0 bg-(--nv-ink)/30 z-40 nerve-overlay-in" onClick={() => setMenu(false)} aria-hidden="true" />}
      <aside className={cx("w-56 bg-(--nv-raised) border-r border-(--nv-border) flex flex-col h-full shrink-0 p-3 absolute inset-y-0 z-50 transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] @3xl:static", menu ? "left-0" : "-left-56 @max-3xl:invisible")}>
        <div className="relative shrink-0 flex justify-start pl-1 pt-1.5 pb-0.5">
          <Logo className="w-[155px] @3xl:w-[175px]" />
          <button type="button" onClick={() => setMenu(false)} className={cx(L.iconGhost, "@3xl:hidden absolute right-0 top-0")} aria-label="Close menu"><PanelLeftClose className="w-4 h-4" strokeWidth={1.75} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto scrollbar-none -mx-1 px-1 pb-2 mt-2" aria-label="Main">
          {first}
          {groups.filter((g) => g.items.length).map((g) => (
            <div key={g.name}><p className={L.navGroup}>{g.name}</p><div className="space-y-0.5">{g.items.map((item) => <NavLink key={item.to} item={item} onGo={close} />)}</div></div>
          ))}
          <p className={L.navGroup}>{moreName}</p>
          <div className="space-y-0.5">
            <button type="button" onClick={ring} aria-expanded={bell} aria-controls="branding-notices" className={cx(L.nav, bellOn ? L.navOn : L.navOff)}>
              <Bell className={bellOn ? L.navIconOn : L.navIcon} strokeWidth={1.75} />
              <span className="truncate flex-1 text-left">Notifications</span>
              {notices.unread.length > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-[5px] bg-(--nv-b45309) text-white text-[11px] font-semibold grid place-items-center tabular-nums">{notices.unread.length}</span>}
            </button>
            {more.map((item) => <NavLink key={item.to} item={item} onGo={close} />)}
            <button type="button" onClick={signOut} className={cx(L.nav, L.navOff)}><LogOut className={L.navIcon} strokeWidth={1.75} /><span>Logout</span></button>
          </div>
        </nav>
        <div className="shrink-0 pt-3 border-t border-(--nv-border) relative">{person(close)}</div>
      </aside>

      {bell && <div className="absolute inset-0 z-30" onClick={() => setBell(false)} aria-hidden="true" />}
      <aside id="branding-notices" aria-label="Notifications" inert={!bell} onKeyDown={(e) => { if (e.key === "Escape") setBell(false); }}
        className={cx("absolute inset-y-0 left-0 @3xl:left-56 z-40 w-80 max-w-[calc(100cqw-3.5rem)] bg-(--nv-surface) border-r border-(--nv-border) shadow-[8px_0_24px_-12px_rgba(16,24,40,0.25)] flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]", bell ? "translate-x-0" : "-translate-x-[170%] invisible")}>
        <NoticePanel state={notices} onClose={() => setBell(false)} />
      </aside>

      <div className="flex-1 h-full flex flex-col overflow-hidden min-w-0 bg-(--nv-surface)">
        <header className="h-12 shrink-0 flex items-center justify-between gap-3 px-4 @2xl:px-6 border-b border-(--nv-border) bg-(--nv-surface) z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button type="button" onClick={() => setMenu(true)} className={cx(L.iconGhost, "@3xl:hidden -ml-2")} aria-label="Open menu"><Menu className="w-4 h-4" strokeWidth={1.75} /></button>
            <nav className="flex items-center gap-1.5 text-[13px] min-w-0" aria-label="Breadcrumb">
              <Link to={home} className="hidden @3xl:inline text-(--nv-sub) hover:text-(--nv-ink) transition-colors">Workspace</Link>
              <span className="hidden @3xl:inline text-(--nv-border)" aria-hidden="true">/</span>
              <span className="font-medium text-(--nv-ink) truncate" aria-current="page">{title}</span>
            </nav>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <span className="hidden @3xl:inline-flex items-center gap-2 text-[12px] text-(--nv-sub) mr-2 whitespace-nowrap" title={day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}>
              <span>{day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
              <span className="text-(--nv-line-strong)" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-(--nv-22c55e)" aria-hidden="true" />Workspace live</span>
            </span>
            {actions}
            <ModeToggle />
            <button type="button" onClick={openTheme} className={L.iconGhost} aria-label="Appearance" title="Appearance: colour mode and main colour"><Paintbrush className="w-4 h-4" strokeWidth={1.75} /></button>
            {corner}
          </div>
        </header>
        <main className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain bg-(--nv-canvas) px-4 @2xl:px-6 pt-5 pb-8">{children}</main>
      </div>
    </div>
  );
}
