"use client";

import { ReportsPanelIcons } from "../../parts/reports/panel-icons";
import { CX_REPORTS_PANEL } from "../../shell/cx-nav";
import { SectionLayout, SectionPanel } from "../../shell/section-panel";
import { Redirect, usePathname, useQuery } from "../../shim/nav";
import DashboardPage from "../dashboards/board";
import DashboardsPage from "../dashboards/page";
import CallsAnalyticsPage from "./calls/page";
import ClassificationsPage from "./classifications/page";
import CsatReportPage from "./csat/page";
import CustomReportsPage from "./custom/page";
import DownloadCentrePage from "./download/page";
import EmotionsPage from "./emotions/page";
import InstagramReportPage from "./instagram/page";
import MediaTypePage from "./media-type/page";
import MyDashboardPage from "./my-dashboard/page";
import OneClickReportPage from "./one-click/page";
import QueuingReportPage from "./queuing/page";
import SentimentPage from "./sentiment/page";
import ShareOfVoicePage from "./share-of-voice/page";
import TaskReportPage from "./tasks/page";
import TicketingPage from "./ticketing/page";
import TwitterReportPage from "./twitter/page";

const PAGES: Record<string, () => React.ReactNode> = {
  "share-of-voice": ShareOfVoicePage, sentiment: SentimentPage, emotions: EmotionsPage, "media-type": MediaTypePage, twitter: TwitterReportPage, instagram: InstagramReportPage, classifications: ClassificationsPage,
  tasks: TaskReportPage, csat: CsatReportPage, ticketing: TicketingPage, queuing: QueuingReportPage, "my-dashboard": MyDashboardPage, calls: CallsAnalyticsPage,
  custom: CustomReportsPage, "one-click": OneClickReportPage, download: DownloadCentrePage,
};
/** Old links had one page with a `tab` and a `days` setting. */
const LEGACY: Record<string, { path: string; tab?: string }> = {
  trend: { path: "/cx/reports/ticketing" }, sla: { path: "/cx/reports/ticketing", tab: "sla" }, performance: { path: "/cx/reports/ticketing", tab: "performance" }, tat: { path: "/cx/reports/ticketing", tab: "tat" },
  mine: { path: "/cx/reports/my-dashboard" }, downloads: { path: "/cx/reports/download" },
};
const DAY = 86_400_000;
function landing(sp: Record<string, string | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (v && k !== "tab" && k !== "days") p.set(k, v);
  const target = LEGACY[sp.tab ?? ""] ?? { path: "/cx/reports/share-of-voice" };
  if (target.tab) p.set("tab", target.tab);
  const days = Number(sp.days);
  if ([7, 30, 90].includes(days) && !p.has("from")) {
    const to = Date.now();
    p.set("from", new Date(to - (days - 1) * DAY).toISOString().slice(0, 10));
    p.set("to", new Date(to).toISOString().slice(0, 10));
  }
  const qs = p.toString();
  return qs ? `${target.path}?${qs}` : target.path;
}

/** /cx/reports/... inside the reports menu, and /cx/dashboards/... on its own. */
export default function Reports() {
  const [, , area, page] = usePathname().split("/");
  const sp = useQuery();
  if (area === "dashboards") return page ? <DashboardPage key={page} id={decodeURIComponent(page)} /> : <DashboardsPage />;
  const Report = Object.hasOwn(PAGES, page ?? "") ? PAGES[page] : null;
  if (!Report) return <Redirect to={landing(page ? {} : sp)} />;
  return (
    <SectionLayout panel={<SectionPanel {...CX_REPORTS_PANEL} icons={<ReportsPanelIcons />} keep={["brand", "from", "to", "media", "scope", "basis"]} />}>
      <Report key={page} />
    </SectionLayout>
  );
}
