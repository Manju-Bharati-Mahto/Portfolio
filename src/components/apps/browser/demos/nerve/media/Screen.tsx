"use client";

import type { ComponentType } from "react";
import { navOwner } from "@/lib/demos/nerve-media-config";
import AdminPages from "./pages/admin";
import AiPage from "./pages/ai";
import AnalyticsPage from "./pages/analytics";
import BoardsPage from "./pages/boards";
import CalendarPage from "./pages/calendar";
import CastingPage from "./pages/casting";
import CastingManagePage from "./pages/casting/manage";
import CreatorPages from "./pages/creator";
import DispatchPage from "./pages/dispatch";
import EquipmentPage from "./pages/equipment";
import HomePage from "./pages/home";
import KraPage from "./pages/kra";
import LeavePage from "./pages/leave";
import LibraryPage from "./pages/library";
import MyDayPage from "./pages/my-day";
import NotificationsPage from "./pages/notifications";
import PerformancePage from "./pages/performance";
import PipelinePage from "./pages/pipeline";
import ProfilePage from "./pages/profile";
import ProjectsPage from "./pages/projects";
import ReportsPage from "./pages/reports";
import RequestsPage from "./pages/requests";
import SmcPage from "./pages/smc";
import TeamPage from "./pages/team";

const pages: Record<string, ComponentType<{ path: string }>> = {
  home: HomePage, "my-day": MyDayPage, smc: SmcPage, requests: RequestsPage, dispatch: DispatchPage, projects: ProjectsPage, pipeline: PipelinePage, reports: ReportsPage, boards: BoardsPage,
  casting: CastingPage, "casting-admin": CastingManagePage, library: LibraryPage, equipment: EquipmentPage, calendar: CalendarPage, team: TeamPage, leave: LeavePage, analytics: AnalyticsPage,
  kra: KraPage, performance: PerformancePage, ai: AiPage, creator: CreatorPages, notifications: NotificationsPage, profile: ProfilePage,
};
/** Pages that are not in the menu have their own name for the top bar */
export const pageName = (path: string) => ({ "/media/notifications": "Notifications", "/media/profile": "My profile" })[path.split("?")[0]];

/** The page an address opens. One nobody knows shows Home. */
export function Screen({ path }: { path: string }) {
  const first = path.split("?")[0].split("/")[2] ?? "home";
  const Page = first === "admin" ? AdminPages : pages[navOwner(path)?.key ?? first] ?? HomePage;
  // A fresh start for each page, so a filter left on one never shows up on the next
  return <Page key={path.split("?")[0]} path={path} />;
}
