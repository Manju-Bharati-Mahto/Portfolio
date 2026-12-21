"use client";
/** The admin's layout. Members open it too, for the pages the admin has let them into. */
import { useMemo, type ReactNode } from "react";
import { ArrowLeft, ArrowLeftRight, Award, BadgeCheck, BarChart2, Boxes, Building2, CalendarDays, CalendarOff, Camera, ChevronsUpDown, ClipboardList, Download, FileBarChart, FolderPlus, Hammer, History, IndianRupee, LayoutDashboard, LogIn, Package, Radio, Search, Settings2, SquareKanban, Store, Undo2, User as UserIcon, Users, type LucideIcon } from "lucide-react";
import { isManager, roleName } from "@/lib/demos/nerve-dept-branding";
import { useLocation, useNavigate } from "../../../main/host";
import { useData, useMe } from "../host";
import { Avatar, L, cx } from "../parts/member";
import { Frame, NavLink, type NavItem } from "./Frame";
import { useNotices } from "./Notices";
import { PersonMenu } from "./PersonMenu";
import { SearchButton } from "./Search";

/** Each address, its title, and who may open it: everyone, the admin only, leads, or people given a permission */
export const OFFICE: Record<string, { title: string; who: "all" | "admin" | "lead" | "manager" | (string & {}) }> = {
  "/branding/my-report": { title: "My Daily Report", who: "file_daily_report" },
  "/branding/dashboard": { title: "Daily Reports", who: "view_team_dashboard" },
  "/branding/kra": { title: "KRA Management", who: "admin" },
  "/branding/leaves": { title: "Leave Requests", who: "admin" },
  "/branding/leave-calendar": { title: "Leave Calendar", who: "leave_calendar" },
  "/branding/categories": { title: "Manage Categories", who: "manage_categories" },
  "/branding/projects": { title: "Assign Projects", who: "assign_projects" },
  "/branding/browse": { title: "Design Gallery", who: "all" },
  "/branding/team": { title: "Kanban Board", who: "view_kanban" },
  "/branding/members": { title: "Team Members", who: "lead" },
  "/branding/members/manage": { title: "Manage Members", who: "lead" },
  "/branding/account": { title: "Account Settings", who: "all" },
  "/branding/notifications": { title: "Notifications", who: "all" },
  "/admin/export": { title: "Export Data", who: "admin" },
};
export function useMayOpen() {
  const { me, admin, lead, can } = useMe();
  return (path: string) => {
    const who = OFFICE[path]?.who;
    if (!who) return false;
    if (admin || who === "all") return true;
    if (who === "admin") return false;
    if (who === "lead") return lead || isManager(me);
    return can(who) || (lead && (who === "assign_projects" || who === "view_kanban"));
  };
}
const MENU: [string, LucideIcon][] = [["/branding/my-report", ClipboardList], ["/branding/dashboard", BarChart2], ["/branding/kra", Award], ["/branding/leaves", CalendarOff], ["/branding/leave-calendar", CalendarDays], ["/branding/categories", Settings2], ["/branding/projects", FolderPlus]];
const WORKSPACE: [string, LucideIcon][] = [["/branding/browse", Search], ["/branding/team", SquareKanban], ["/branding/members", Users], ["/admin/export", Download]];
const OPS: [path: string, label: string, icon: LucideIcon][] = [
  ["dashboard", "Dashboard", LayoutDashboard], ["frames", "Frame Inventory", Boxes], ["in-use", "In Use Frames", Radio], ["allocate", "Allocate / Move", ArrowLeftRight], ["return", "Frame Return", Undo2], ["requests", "Branding Requests", ClipboardList],
  ["quotations", "Quotations", IndianRupee], ["approvals", "Approvals", BadgeCheck], ["work-orders", "Work Orders", Hammer], ["visits", "Vendor Visits", LogIn], ["completion", "Work Completion", Camera], ["deliveries", "Material Delivery", Package],
  ["vendors", "Vendors", Store], ["institutes", "Institutes", Building2], ["reports", "Reports", FileBarChart], ["activity", "Activity Log", History],
];

export function OfficeShell({ notices, children }: { notices: ReturnType<typeof useNotices>; children: ReactNode }) {
  const { me, admin } = useMe();
  const { pathname } = useLocation();
  const go = useNavigate();
  const may = useMayOpen();
  const pending = useData((d) => d.leaves.filter((l) => l.status === "pending").length);
  const role = admin ? "Admin" : roleName(me.role);
  const account = admin ? "/branding/account" : "/branding/user?tab=settings";
  const item = ([to, icon]: [string, LucideIcon]): NavItem => ({
    to, icon, label: OFFICE[to].title, on: pathname === to || (to === "/branding/members" && pathname === "/branding/members/manage"),
    ...(to === "/branding/leaves" && pending ? { dot: "amber" as const, hint: `${pending} pending leave request${pending === 1 ? "" : "s"}` } : {}),
  });
  const groups = [
    { name: "Main menu", items: MENU.filter(([to]) => may(to)).map(item) },
    { name: "Workspace", items: WORKSPACE.filter(([to]) => may(to)).map(item) },
    { name: "BrandOps", items: OPS.filter(([p]) => admin || me.capabilities.some((c) => c === `brandops:${p.replaceAll("-", "_")}`)).map(([p, label, icon]) => ({ to: `/branding/ops/${p}`, label, icon })) },
  ];
  const pages = useMemo(() => Object.entries(OFFICE).map(([to, p]) => ({ to, label: p.title })), []);
  const face = <Avatar url={me.avatar_url} name={me.full_name} size="sm" />;
  return (
    <Frame title={OFFICE[pathname]?.title ?? "Dashboard"} home={admin ? "/branding/dashboard" : "/branding/user"} groups={groups} moreName="Other" notices={notices}
      noticesPage={admin ? "/branding/notifications" : "/branding/user?tab=notifications"} onNoticesPage={pathname === "/branding/notifications"}
      more={[{ to: account, label: "Account", icon: UserIcon, on: pathname === "/branding/account" }]}
      first={!admin && <div className="mt-2"><NavLink item={{ to: "/branding/user", label: "Back to my dashboard", icon: ArrowLeft }} onGo={() => {}} /></div>}
      person={(close) => (
        <button type="button" onClick={() => { close(); go(account); }} className="w-full flex items-center gap-2.5 p-2 rounded-[6px] bg-(--nv-surface) border border-(--nv-border) hover:border-(--nv-faint) transition-colors text-left cursor-pointer">
          {face}
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-(--nv-ink) truncate">{me.full_name}</span><span className="block text-[11px] text-(--nv-sub) truncate">{role}</span></span>
          <ChevronsUpDown className="w-3.5 h-3.5 text-(--nv-faint) shrink-0" strokeWidth={1.75} />
        </button>
      )}
      actions={<SearchButton pages={pages.filter((p) => may(p.to))} projectsTo={may("/branding/projects") ? "/branding/projects" : "/branding/team"} reportsTo={(id) => (may("/branding/dashboard") ? `/branding/dashboard?person=${id}` : "/branding/user?tab=daily-reports")} />}
      corner={(
        <PersonMenu button={face} role={role} place="right-0 top-10 w-64 max-w-[calc(100cqw-2rem)]" buttonClass={(open) => cx("grid place-items-center rounded-full p-0.5 transition-shadow cursor-pointer", open ? "ring-2 ring-[var(--nerve-primary-soft-border)]" : "hover:ring-2 hover:ring-(--nv-border)")}
          entries={[{ icon: UserIcon, label: "My profile", run: () => go(account) }, { icon: LayoutDashboard, label: "My dashboard", run: () => go(admin ? "/branding/dashboard" : "/branding/user") }]} />
      )}>
      <div key={pathname} className={cx(L.font, "nerve-page-in space-y-4 min-h-full flex flex-col")}>{children}</div>
    </Frame>
  );
}
