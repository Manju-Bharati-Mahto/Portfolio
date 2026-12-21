"use client";
import { useEffect, useState, type ComponentType, type CSSProperties } from "react";
import { canOpen, isLead } from "@/lib/demos/nerve-dept-design";
import { Toasts, type AppProps } from "../../../kit";
import { PlaceContext, Question } from "../../main/host";
import css from "../../main/nerve.module.css";
import { paint, useLook } from "../../main/shell/theme";
import { useMain } from "../../main/store";
import { cx } from "../../main/ui";
import { MeContext } from "./bits";
import { useDesign } from "./store";
import AdminShell from "./admin/Shell";
import Overview from "./admin/Overview";
import Kra from "./admin/Kra";
import Leaves from "./admin/Leaves";
import LeaveCalendar from "./admin/LeaveCalendar";
import Categories from "./admin/Categories";
import Projects from "./admin/Projects";
import Export from "./admin/Export";
import Team from "./Team";
import Gallery from "./Gallery";
import UserShell from "./user/Shell";
import Dashboard from "./user/Dashboard";
import DailyReports from "./user/DailyReports";
import Analytics from "./user/Analytics";
import Appraisal from "./user/Appraisal";
import Settings from "./user/Settings";
import Help from "./user/Help";

const ADMIN: Record<string, ComponentType> = { "/design/dashboard": Overview, "/design/kra": Kra, "/design/leaves": Leaves, "/design/leave-calendar": LeaveCalendar, "/design/categories": Categories, "/design/projects": Projects, "/design/browse": Gallery, "/design/team": Team, "/admin/export": Export };
const TABS: Record<string, ComponentType> = { dashboard: Dashboard, "daily-reports": DailyReports, analytics: Analytics, "self-appraisal": Appraisal, gallery: Gallery, team: Team, settings: Settings, help: Help };
const TEAM_PAGES = ["/design/sub-admin", "/design/team"];

/** Dark mode for the greys and greens the Design pages use. Light mode only deepens the palest text grey, so it can be read. */
const GREYS = { "--color-gray-50": "var(--nv-canvas)", "--color-gray-100": "var(--nv-line)", "--color-gray-200": "var(--nv-line-strong)", "--color-gray-300": "var(--nv-line-strong)", "--color-gray-400": "var(--nv-faint)", "--color-gray-500": "var(--nv-sub)", "--color-gray-600": "var(--nv-body)", "--color-gray-700": "var(--nv-body)", "--color-gray-800": "var(--nv-ink)", "--color-gray-900": "var(--nv-ink)", "--color-green-200": "rgb(44 109 76)", "--color-green-300": "rgb(55 134 97)", "--color-green-800": "rgb(120 190 145)", "--color-green-700": "rgb(96 178 126)", "--color-orange-700": "rgb(226 140 90)", "--color-amber-700": "rgb(222 160 80)", "--color-amber-800": "rgb(224 172 104)" };
const LIGHT = { "--color-gray-400": "#6f7785", "--color-gray-500": "#5f6776" };

/** Both demo logins are people in the records, found by their login email's place in the team. */
const PERSON: Record<string, string> = { "design@nerve.demo": "arjun", "designer@nerve.demo": "zoya" };

export default function DesignApp({ path, go, account, signOut }: AppProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { primary, resolved } = useLook();
  const id = PERSON[account.email];
  const me = useDesign((s) => s.data.people.find((p) => p.id === id)) ?? useDesign.getState().data.people[0];
  const dark = resolved === "dark";

  const [asked, search = ""] = path.split("?");
  const allowed = canOpen(me, asked);
  useEffect(() => {
    if (!allowed) go(account.start, true);
  }, [allowed, go, account.start]);
  const pathname = allowed ? asked : account.start;

  const wanted = new URLSearchParams(search).get("tab") ?? "dashboard";
  const tab = pathname === "/design/browse" ? "gallery" : TEAM_PAGES.includes(pathname) ? "team" : pathname !== "/design/user" || !TABS[wanted] || (wanted === "team" && !isLead(me.role)) ? "dashboard" : wanted;
  const inAdmin = me.role === "admin" || !(pathname === "/design/user" || pathname === "/design/browse" || TEAM_PAGES.includes(pathname));
  const Page = inAdmin ? ADMIN[pathname] ?? Overview : TABS[tab];

  return (
    <PlaceContext value={{ pathname, search: allowed ? search : "", params: {}, go, root }}>
      <MeContext value={me.id}>
        <div ref={setRoot} data-mode={resolved} className={cx(css.root, "relative flex min-h-0 flex-1 overflow-hidden bg-(--nv-canvas) [container-type:size]")}
          style={{ ...paint(primary, dark), ...(dark ? GREYS : LIGHT), "--dz-fill": dark ? "var(--nerve-primary)" : "var(--bp-700)", "--dz-from": dark ? "var(--bp-200)" : "var(--bp-700)", "--dz-mid": dark ? "var(--bp-300)" : "var(--bp-600)" } as CSSProperties}>
          {inAdmin ? <AdminShell signOut={signOut}><Page key={pathname} /></AdminShell> : <UserShell tab={tab} signOut={signOut}><Page key={tab} /></UserShell>}
          <Question />
          <div className="contents [--toast:20px] [&>div]:z-[80]"><Toasts use={useMain} /></div>
        </div>
      </MeContext>
    </PlaceContext>
  );
}
