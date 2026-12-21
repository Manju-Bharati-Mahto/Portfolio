"use client";
import { useState, type ElementType, type ReactNode } from "react";
import { Award, BarChart2, ClipboardList, FolderPlus, HelpCircle, LayoutDashboard, LayoutGrid, LogOut, Palette, Settings, Users, X } from "lucide-react";
import { CAPABILITIES, isLead, leaveDate, reportFor, type Person } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { useNavigate } from "../../../main/host";
import { cx } from "../../../main/ui";
import { Avatar, C, longDay, monthName, shortDay, useData, useMe } from "../bits";
import { Bells, Frame, SearchButton, SearchDialog, type Notice } from "../frame";

export const tabPath = (tab: string) => (tab === "dashboard" ? "/design/user" : `/design/user?tab=${tab}`);

function useNotices(me: Person): Notice[] {
  const data = useData((d) => d);
  const now = today();
  const month = Number(now.slice(5, 7));
  const year = Number(now.slice(0, 4));
  const report = reportFor(data, me.id, now);
  const decided = data.leaves.filter((l) => l.user_id === me.id && l.status !== "pending" && leaveDate(l) >= now);
  const published = data.scores.find((s) => s.user_id === me.id && s.is_final_pushed && s.month === month && s.year === year);
  return [
    ...(report?.is_locked ? [] : [{ id: "report", title: "Today's Report", body: `Submit your daily report for ${longDay(now)}`, tone: "warn" as const, to: tabPath("daily-reports") }]),
    ...decided.map((l) => ({ id: l.id, title: `Leave ${l.status}`, body: `Your request for ${shortDay(leaveDate(l))} was ${l.status}`, tone: l.status === "approved" ? ("good" as const) : ("warn" as const), to: tabPath("daily-reports") })),
    ...(published ? [{ id: "kra", title: "KRA published", body: `Your final score for ${monthName(now)} is ready`, tone: "good" as const, to: tabPath("self-appraisal") }] : []),
    ...(Number(now.slice(8)) >= 20 && !data.selfs.some((s) => s.user_id === me.id && s.month === month && s.year === year) ? [{ id: "appraisal", title: "Self Appraisal Window Open", body: `Submit your KRA appraisal for ${monthName(now)}`, tone: "info" as const, to: tabPath("self-appraisal") }] : []),
    { id: "collab", title: "Log Collaboration", body: "Tag team members you worked with today", tone: "info", to: "/design/user" },
  ];
}

/** The designer's own layout: a white sidebar with rounded buttons, as on the real member dashboard. */
export default function UserShell({ tab, signOut, children }: { tab: string; signOut: () => void; children: ReactNode }) {
  const me = useMe();
  const go = useNavigate();
  const notices = useNotices(me);
  const [searching, setSearching] = useState(false);
  const lead = isLead(me.role);
  const owner = me.role === "task_owner" || me.role === "task_manager";
  const granted = me.capabilities.filter((c) => CAPABILITIES[c] && !(owner && c === "design:assign_projects"));

  const side = (close: () => void) => {
    const item = (label: string, Icon: ElementType, to: string, on = false) => (
      <button key={label} type="button" aria-current={on ? "page" : undefined} onClick={() => { go(to); close(); }}
        className={cx("flex w-full items-center gap-2.5 rounded-xl border-[1.5px] px-3 py-2.5 text-left text-[13px] font-semibold @max-3xl:min-h-11", on ? "border-(--bp-700) bg-linear-135 from-(--nv-surface) to-(--bp-50) text-(--bp-700) shadow-sm" : "border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-800")}><Icon className="h-4 w-4 shrink-0" />{label}</button>
    );
    const group = "mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-gray-500";
    return (
      <aside className="flex h-full w-52 shrink-0 flex-col overflow-y-auto border-r border-gray-100 bg-(--nv-surface) scrollbar-none">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 pb-4 pt-6">
          <span className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-(--dz-fill)"><Palette className="h-4 w-4 text-(--nerve-on-primary)" /></span><span className="text-[16px] font-bold tracking-tight text-gray-800">Nerve</span></span>
          <button type="button" onClick={close} aria-label="Close menu" className={cx(C.icon, "@3xl:hidden")}><X className="h-4 w-4" /></button>
        </div>
        <nav aria-label="Design Portal menu" className="flex-1 space-y-0.5 px-3 py-4">
          <p className={group}>Menu</p>
          {([["dashboard", "Dashboard", LayoutDashboard], ["daily-reports", "Daily Reports", ClipboardList], ["analytics", "Analytics", BarChart2], ["self-appraisal", "Self Appraisal", Award], ["gallery", "Design Gallery", LayoutGrid], ...(lead ? [["team", "My Team", Users]] : [])] as [string, string, ElementType][]).map(([key, label, Icon]) => item(label, Icon, tabPath(key), tab === key))}
          {owner && <div className="pt-4"><p className={group}>Task Owner</p>{item("Assign Projects", FolderPlus, "/design/projects")}</div>}
          {granted.length > 0 && <div className="pt-4"><p className={group}>Granted Access</p>{granted.map((c) => item(CAPABILITIES[c].sidebarLabel, Settings, CAPABILITIES[c].route))}</div>}
          <div className="pt-4">
            <p className={group}>General</p>
            {item("Settings", Settings, tabPath("settings"), tab === "settings")}{item("Help", HelpCircle, tabPath("help"), tab === "help")}
            <button type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-xl border-[1.5px] border-transparent px-3 py-2.5 text-left text-[13px] font-medium text-gray-600 hover:bg-red-50 hover:text-red-700 @max-3xl:min-h-11"><LogOut className="h-4 w-4 shrink-0" /> Logout</button>
          </div>
        </nav>
        <div className="mx-3 mb-4 rounded-2xl bg-linear-135 from-(--dz-from) to-(--dz-mid) p-4 text-white"><p className="text-[12px] font-bold leading-tight">Design Portal</p><p className="mt-1 text-[11px] leading-snug text-white/85">Log your work daily and track your growth.</p></div>
      </aside>
    );
  };
  return (
    <>
      <Frame side={side} at={tab} className="bg-(--bp-50)" onSearch={() => setSearching(true)} head={(menu) => (
        <header className="flex shrink-0 items-center gap-2 border-b border-gray-100 bg-(--nv-surface) px-3 py-2.5 @2xl:gap-4 @2xl:px-6">
          {menu}
          <SearchButton onClick={() => setSearching(true)} className="h-9 rounded-xl border border-gray-100 bg-gray-50 px-3 text-sm hover:border-(--bp-300)" />
          <div className="ml-auto flex items-center gap-3">
            <Bells notices={notices} round>{(close) => <div className="border-t border-gray-100 px-4 py-2.5"><button type="button" onClick={() => { close(); go(tabPath("daily-reports")); }} className={cx(C.small, "w-full !py-2")}>Open Today&apos;s Report</button></div>}</Bells>
            <button type="button" onClick={() => go(tabPath("settings"))} aria-label={`Settings, ${me.full_name}`} className="flex min-h-10 items-center gap-2.5 hover:opacity-80">
              <Avatar person={me} /><span className="text-left @max-2xl:hidden"><span className="block text-[13px] font-semibold leading-tight text-gray-800">{me.full_name}</span><span className="block text-[11px] leading-tight text-gray-500">{me.email}</span></span>
            </button>
          </div>
        </header>
      )}>{children}</Frame>
      {searching && <SearchDialog onClose={() => setSearching(false)} />}
    </>
  );
}
