"use client";
/** The member's own layout: one address with tabs. Leads see their board and team here too. */
import { useState, type ReactNode } from "react";
import { Award, BarChart2, Calendar, ChevronsUpDown, ClipboardList, Download, FolderPlus, HelpCircle, Layers, LayoutGrid, Plus, Settings, SquareKanban, User, Users } from "lucide-react";
import { CAPABILITIES } from "@/lib/demos/nerve-dept-branding-types";
import { nameOf, reportsFor, roleName } from "@/lib/demos/nerve-dept-branding";
import { Link, useNavigate } from "../../../main/host";
import { say } from "../../../main/store";
import { saveCsv, useMe } from "../host";
import { Avatar, cx, Kebab, L } from "../parts/member";
import { branding } from "../store";
import { NewReportDialog } from "../member/NewReportDialog";
import { TodaySchedule } from "../member/TodaySchedule";
import { Frame, type NavItem } from "./Frame";
import type { Notices } from "./Notices";
import { useMayOpen } from "./OfficeShell";
import { PersonMenu } from "./PersonMenu";
import { SearchButton, useTodayDot } from "./Search";

export const TABS = { dashboard: "Dashboard", "daily-reports": "Daily Reports", analytics: "Analytics", "self-appraisal": "Self Appraisal", gallery: "Design Gallery", team: "Kanban Board", members: "Team Members", assign: "Assign Projects", settings: "Account Settings", notifications: "Notifications", help: "Help Center" };
export type Tab = keyof typeof TABS;
export const tabAddress = (tab: Tab) => (tab === "dashboard" ? "/branding/user" : `/branding/user?tab=${tab}`);

export function MemberShell({ tab, notices, children }: { tab: Tab; notices: Notices; children: ReactNode }) {
  const { me, lead } = useMe();
  const go = useNavigate();
  const may = useMayOpen();
  const today = useTodayDot();
  const [schedule, setSchedule] = useState(false);
  const [adding, setAdding] = useState(false);
  const exportMine = () => {
    const d = branding(), reports = reportsFor(d, { userIds: [me.id] });
    if (!reports.length) return say("There are no reports to export yet.", true);
    saveCsv("my-branding-reports", [["Report date", "User", "Sr no", "Type of work", "Sub category", "Specific work", "Time taken", "Collaborators", "Submitted at"],
      ...reports.flatMap((r) => r.rows.map((x) => [r.report_date, me.full_name, x.sr_no, x.type_of_work, x.sub_category, x.specific_work, x.time_taken, x.collaborative_colleagues.map((id) => nameOf(d, id)).join("; "), r.submitted_at ?? "Draft"]))]);
  };
  const item = (key: Tab, icon: NavItem["icon"], extra?: Partial<NavItem>): NavItem => ({ to: tabAddress(key), icon, label: key === "settings" ? "Account" : TABS[key], on: tab === key, ...extra });
  const shared = CAPABILITIES.filter((c) => !(lead && c.key === "branding:view_kanban") && me.capabilities.includes(c.key) && may(c.route) && c.key !== "branding:file_daily_report");
  const groups = [
    { name: "Main navigation", items: [
      item("dashboard", LayoutGrid), item("daily-reports", ClipboardList, today), item("analytics", BarChart2), item("self-appraisal", Award), item("gallery", Layers),
      ...(lead ? [item("team", SquareKanban), item("members", Users), item("assign", FolderPlus)] : []),
    ] },
    { name: "Shared with me", items: shared.map((c) => ({ to: c.route, label: c.sidebarLabel, icon: c.key === "branding:view_kanban" ? SquareKanban : BarChart2 })) },
    { name: "BrandOps", items: me.capabilities.filter((c) => c.startsWith("brandops:")).map((c) => ({ to: `/branding/ops/${c.slice(9)}`, label: c.slice(9).replaceAll("_", " ").replace(/^./, (x) => x.toUpperCase()), icon: Layers })) },
  ];
  return (
    <Frame title={TABS[tab]} home="/branding/user" groups={groups} moreName="Support" notices={notices} noticesPage={tabAddress("notifications")} onNoticesPage={tab === "notifications"}
      more={[item("settings", User), item("help", HelpCircle)]}
      person={(close) => (
        <PersonMenu role={roleName(me.role)} place="left-0 right-0 bottom-[calc(100%+4px)]"
          buttonClass={(open) => cx("w-full flex items-center gap-2.5 h-12 px-2.5 rounded-[6px] border bg-(--nv-surface) transition-colors cursor-pointer", open ? "border-(--nv-faint)" : "border-(--nv-border) hover:bg-(--nv-canvas)")}
          button={<>
            <Avatar url={me.avatar_url} name={me.full_name} size="sm" />
            <span className="min-w-0 flex-1 text-left"><span className="block text-[13px] font-semibold text-(--nv-ink) truncate">{me.full_name}</span><span className="block text-[12px] text-(--nv-sub) truncate">{me.email}</span></span>
            <ChevronsUpDown className="w-4 h-4 text-(--nv-faint) shrink-0" strokeWidth={1.75} />
          </>}
          entries={[
            { icon: User, label: "Account settings", run: () => { close(); go(tabAddress("settings")); } }, { icon: Calendar, label: "Today's schedule", run: () => { close(); setSchedule(true); } },
            { icon: Download, label: "Export my reports (CSV)", run: exportMine }, { icon: HelpCircle, label: "Help center", run: () => { close(); go(tabAddress("help")); } },
          ]} />
      )}
      actions={<>
        <button type="button" onClick={() => setAdding(true)} className={cx(L.btn, L.btnPrimary, L.btnSm, "mr-1")} aria-label="New report" title="Start a new report entry"><Plus className="w-4 h-4" strokeWidth={1.75} /><span className="hidden @2xl:inline">New report</span></button>
        <SearchButton pages={[...groups[0].items, ...groups[1].items].map((i) => ({ to: i.to, label: i.label }))} reportsTo={() => tabAddress("daily-reports")} projectsTo={tabAddress("daily-reports")} />
      </>}
      corner={<>
        <Kebab size="sm" className="ml-1.5" items={[{ label: "Export my reports (CSV)", onClick: exportMine }, { label: "Today's schedule", onClick: () => setSchedule(true) }, { label: "Help center", onClick: () => go(tabAddress("help")) }]} />
        <Link to={tabAddress("settings")} className={cx(L.iconGhost, "ml-1 @max-2xl:hidden", tab === "settings" && "bg-(--nv-raised) text-(--nv-ink)")} aria-label="Settings" title="Settings"><Settings className="w-4 h-4" strokeWidth={1.75} /></Link>
      </>}>
      <div key={tab} className="nerve-page-in">{children}</div>
      {schedule && <TodaySchedule onClose={() => setSchedule(false)} onOpenReports={() => { setSchedule(false); go(tabAddress("daily-reports")); }} />}
      {adding && <NewReportDialog onClose={() => setAdding(false)} onDone={() => { setAdding(false); go(tabAddress("daily-reports")); }} />}
    </Frame>
  );
}
