"use client";
import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { isLead } from "@/lib/demos/nerve-dept-branding";
import { Toasts, type AppProps } from "../../../kit";
import { PlaceContext, Question } from "../../main/host";
import main from "../../main/nerve.module.css";
import { paint, useLook } from "../../main/shell/theme";
import ThemeModal from "../../main/shell/ThemeModal";
import { say, useMain } from "../../main/store";
import { cx } from "../../main/ui";
import Account from "./admin/Account";
import AssignProjects from "./admin/AssignProjects";
import Categories from "./admin/Categories";
import ExportData from "./admin/ExportData";
import Gallery from "./admin/Gallery";
import Kanban from "./admin/Kanban";
import Kra from "./admin/Kra";
import LeaveCalendar from "./admin/LeaveCalendar";
import Leaves from "./admin/Leaves";
import Overview from "./admin/Overview";
import TeamOverview from "./admin/TeamOverview";
import TeamPanel from "./admin/TeamPanel";
import tones from "./branding.module.css";
import { FrameContext, MeContext, useMe } from "./host";
import Analytics from "./member/Analytics";
import DailyReports from "./member/DailyReports";
import Dashboard from "./member/Dashboard";
import Help from "./member/Help";
import SelfAppraisal from "./member/SelfAppraisal";
import { L } from "./parts/member";
import { MemberShell, TABS, type Tab } from "./shell/MemberShell";
import { NoticePanel, useNotices } from "./shell/Notices";
import { OfficeShell, useMayOpen } from "./shell/OfficeShell";
import { useBranding } from "./store";

const OFFICE: Record<string, ComponentType> = {
  "/branding/my-report": DailyReports, "/branding/dashboard": Overview, "/branding/kra": Kra, "/branding/leaves": Leaves, "/branding/leave-calendar": LeaveCalendar, "/branding/categories": Categories, "/branding/projects": AssignProjects,
  "/branding/browse": Gallery, "/branding/team": Kanban, "/branding/members": TeamOverview, "/branding/members/manage": TeamPanel, "/branding/account": Account, "/admin/export": ExportData,
};
const MEMBER: Partial<Record<Tab, ComponentType>> = { dashboard: Dashboard, "daily-reports": DailyReports, analytics: Analytics, "self-appraisal": SelfAppraisal, gallery: Gallery, team: Kanban, members: TeamPanel, assign: AssignProjects, settings: Account, help: Help };
const LEADS_ONLY: Tab[] = ["team", "members", "assign"];
const USER = "/branding/user";

function Office({ path, home }: { path: string; home: string }) {
  const may = useMayOpen();
  const { admin } = useMe();
  const notices = useNotices(admin);
  const at = path in OFFICE || path === "/branding/notifications" ? path : home;
  const Page = OFFICE[may(at) ? at : home];
  return <OfficeShell notices={notices}>{at === "/branding/notifications" ? <div className={cx(L.card, "overflow-hidden")}><NoticePanel state={notices} /></div> : Page && <Page key={at} />}</OfficeShell>;
}
function Member({ tab }: { tab: Tab }) {
  const notices = useNotices(false);
  const Page = MEMBER[tab];
  return <MemberShell tab={tab} notices={notices}>{Page ? <Page key={tab} /> : <div className={cx(L.card, "overflow-hidden")}><NoticePanel state={notices} /></div>}</MemberShell>;
}

function Place({ path, go, signOut, home }: Omit<AppProps, "account"> & { home: string }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [theme, setTheme] = useState(false);
  const { primary, resolved } = useLook();
  const { me, admin } = useMe();
  const may = useMayOpen();
  const [asked, search = ""] = path.split("?");
  const wanted = new URLSearchParams(search).get("tab") ?? "dashboard";
  const tab = (wanted in TABS && (isLead(me) || !LEADS_ONLY.includes(wanted as Tab)) ? wanted : "dashboard") as Tab;
  // The admin has no member dashboard, and nobody sees a page they were not let into
  const pathname = may(asked) || (asked === USER && !admin) ? asked : home;
  const member = pathname === USER;
  // An address this person may not open is replaced by their start page, in the address box too
  useEffect(() => {
    if (pathname === asked) return;
    if (/^\/branding\/ops(\/|$)/.test(asked)) say("Brand Operations has its own sign-in here. Sign out and choose the Brand Operations login to open it.");
    go(pathname, true);
  }, [asked, pathname, go]);
  const move = useCallback((to: string, replace?: boolean) => {
    if (/^\/branding\/ops(\/|$)/.test(to)) say("Brand Operations has its own sign-in here. Sign out and choose the Brand Operations login to open it.");
    else go(to, replace);
  }, [go]);
  const frame = useMemo(() => ({ signOut, openTheme: () => setTheme(true) }), [signOut]);
  return (
    <PlaceContext value={{ pathname, search: asked === pathname ? search : "", params: {}, go: move, root }}>
      <FrameContext value={frame}>
        <div ref={setRoot} data-mode={resolved} style={paint(primary, resolved === "dark")} className={cx(main.root, tones.tones, "relative flex min-h-0 flex-1 overflow-hidden bg-(--nv-canvas) [container-type:size]")}>
          {member ? <Member tab={tab} /> : <Office path={pathname} home={home} />}
          {theme && <ThemeModal onClose={() => setTheme(false)} />}
          <Question />
          <div className="contents [--toast:20px] [&>div]:z-[80]"><Toasts use={useMain} /></div>
        </div>
      </FrameContext>
    </PlaceContext>
  );
}

export default function App({ account, ...place }: AppProps) {
  const id = useBranding((s) => s.data.users.find((u) => u.login === account.email)?.id) ?? "";
  return <MeContext value={id}><Place {...place} home={account.start} /></MeContext>;
}
