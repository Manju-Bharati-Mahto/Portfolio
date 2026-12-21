"use client";
import { useState, type ElementType, type ReactNode } from "react";
import { ArrowLeft, Award, BarChart2, CalendarDays, CalendarOff, Download, FolderPlus, LogOut, Paintbrush, Search, Settings2, User, Users, X } from "lucide-react";
import { canOpen } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { useLocation, useNavigate } from "../../../main/host";
import { Logo } from "../../../main/shell/Logo";
import ThemeModal, { ModeToggle } from "../../../main/shell/ThemeModal";
import { L, cx } from "../../../main/ui";
import { Avatar, many, monthName, useData, useMe } from "../bits";
import { Bells, Frame, SearchButton, SearchDialog, type Notice } from "../frame";
import ProfileModal from "../ProfileModal";

type Entry = [path: string, label: string, icon: ElementType];
const MENU: Entry[] = [["/design/dashboard", "Daily Reports", BarChart2], ["/design/kra", "KRA Management", Award], ["/design/leaves", "Leave Requests", CalendarOff], ["/design/leave-calendar", "Leave Calendar", CalendarDays], ["/design/categories", "Manage Categories", Settings2], ["/design/projects", "Assign Projects", FolderPlus]];
const WORKSPACE: Entry[] = [["/design/browse", "Design Gallery", Search], ["/design/team", "Team Members", Users], ["/admin/export", "Export Data", Download]];

/** The admin's pages. Someone with a granted page sees the same frame, holding only what they were given. */
export default function AdminShell({ signOut, children }: { signOut: () => void; children: ReactNode }) {
  const me = useMe();
  const { pathname } = useLocation();
  const go = useNavigate();
  const pending = useData((d) => d.leaves).filter((l) => l.status === "pending").length;
  const [open, setOpen] = useState<"search" | "theme" | "profile" | null>(null);
  const admin = me.role === "admin";
  const role = admin ? "Admin" : "Granted access";
  const notices: Notice[] = admin ? [
    ...(pending ? [{ id: "leaves", title: `${many(pending, "Leave Request")} Pending`, body: "Review in Leave Requests", tone: "warn" as const, to: "/design/leaves" }] : []),
    ...(Number(today().slice(8)) >= 20 ? [{ id: "kra", title: "KRA Appraisal Window Open", body: `Publish ${monthName(today())} scores`, tone: "info" as const, to: "/design/kra" }] : []),
  ] : [];

  const side = (close: () => void) => {
    const item = ([path, label, Icon]: Entry) => {
      const on = pathname === path;
      return <button key={path} type="button" aria-current={on ? "page" : undefined} onClick={() => { go(path); close(); }} className={cx(L.nav, "@max-3xl:!h-11", on ? L.navOn : L.navOff)}><Icon className={on ? L.navIconOn : L.navIcon} strokeWidth={1.75} /><span className="flex-1 truncate">{label}</span></button>;
    };
    const act = (label: string, Icon: ElementType, run: () => void) => <button type="button" onClick={() => { close(); run(); }} className={cx(L.nav, L.navOff, "@max-3xl:!h-11")}><Icon className={L.navIcon} strokeWidth={1.75} /> {label}</button>;
    return (
      <aside className="flex h-full w-56 shrink-0 flex-col overflow-y-auto border-r border-(--nv-border) bg-(--nv-raised) scrollbar-none">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-(--nv-border) px-4"><Logo className="w-[150px]" /><button type="button" onClick={close} aria-label="Close menu" className={cx(L.iconGhost, "@3xl:hidden")}><X className="h-4 w-4" /></button></div>
        <nav aria-label="Design menu" className="flex-1 px-3 pb-4">
          {!admin && <div className="mt-3">{act("Back to my dashboard", ArrowLeft, () => go("/design/user"))}</div>}
          <p className={L.navGroup}>Menu</p><div className="space-y-0.5">{MENU.filter(([p]) => canOpen(me, p)).map(item)}</div>
          {admin && <><p className={L.navGroup}>Workspace</p><div className="space-y-0.5">{WORKSPACE.map(item)}</div></>}
          <p className={L.navGroup}>Account</p><div className="space-y-0.5">{act("My Profile", User, () => setOpen("profile"))}{act("Logout", LogOut, signOut)}</div>
        </nav>
        <div className="mx-3 mb-4 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) p-3"><p className="text-[12px] font-semibold leading-tight text-(--nv-ink)">{admin ? "Design Admin" : "Granted access"}</p><p className="mt-1 text-[11px] leading-snug text-(--nv-sub)">{admin ? "Review reports, scores and team activity." : "Pages the Design Admin has opened for you."}</p></div>
      </aside>
    );
  };
  return (
    <>
      <Frame side={side} at={pathname} onSearch={() => setOpen("search")} head={(menu) => (
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-(--nv-border) bg-(--nv-surface) px-4 @2xl:gap-3 @2xl:px-6">
          {menu}
          <SearchButton onClick={() => setOpen("search")} className="h-8 rounded-[6px] border border-(--nv-border) bg-(--nv-canvas) px-3 text-[13px] hover:border-(--nv-faint)" />
          <div className="ml-auto flex items-center gap-0.5">
            <Bells notices={notices} /><ModeToggle className="@max-3xl:!h-10 @max-3xl:!w-9" />
            <button type="button" onClick={() => setOpen("theme")} aria-label="Appearance" title="Appearance: colour mode and primary colour" className={cx(L.iconGhost, "@max-3xl:!h-10 @max-3xl:!w-9")}><Paintbrush className="h-4 w-4" strokeWidth={1.75} /></button>
            <button type="button" onClick={() => setOpen("profile")} aria-label={`My profile, ${me.full_name}`} className="ml-1 flex min-h-10 items-center gap-2 hover:opacity-80">
              <Avatar person={me} size={28} tone="bg-(--nerve-primary-soft) text-(--nerve-primary-text)" />
              <span className="text-left @max-2xl:hidden"><span className="block text-[13px] font-semibold leading-tight text-(--nv-ink)">{me.full_name}</span><span className="block text-[11px] leading-tight text-(--nv-sub)">{role}</span></span>
            </button>
          </div>
        </header>
      )}>{children}</Frame>
      {open === "search" && <SearchDialog onClose={() => setOpen(null)} />}
      {open === "theme" && <ThemeModal onClose={() => setOpen(null)} />}
      {open === "profile" && <ProfileModal onClose={() => setOpen(null)} />}
    </>
  );
}
