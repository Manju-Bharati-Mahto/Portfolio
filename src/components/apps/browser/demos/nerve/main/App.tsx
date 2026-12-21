"use client";
import { useCallback, useState, type ComponentType } from "react";
import { Toasts, type AppProps } from "../../kit";
import { PlaceContext, Question } from "./host";
import css from "./nerve.module.css";
import { PortalContext } from "./portal";
import Layout from "./shell/Layout";
import { paint, useLook } from "./shell/theme";
import { activeProfile, say, useMain } from "./store";
import { cx } from "./ui";
import Overview from "./admin/Overview";
import AdminDashboard from "./admin/Dashboard";
import Users from "./admin/Users";
import Settings from "./admin/Settings";
import Browse from "./admin/Browse";
import Export from "./admin/Export";
import OutreachDashboard from "./outreach/Dashboard";
import Campaigns from "./outreach/Campaigns";
import CampaignDetail from "./outreach/CampaignDetail";
import OutreachCalendar from "./outreach/Calendar";
import Analytics from "./outreach/Analytics";
import Alerts from "./outreach/Alerts";
import States from "./outreach/States";
import AllPages from "./outreach/AllPages";
import PageDetail from "./outreach/PageDetail";
import Creators from "./outreach/Creators";
import CreatorDetail from "./outreach/CreatorDetail";
import OutreachAI from "./outreach/AI";
import VideoDashboard from "./video/Dashboard";
import VideoUsers from "./video/Users";
import Drive from "./video/Drive";
import Review from "./video/Review";
import AllVideos from "./video/AllVideos";
import Scheduled from "./video/Scheduled";
import Published from "./video/Published";
import SocialPages from "./video/SocialPages";
import Queue from "./video/Queue";
import EventCalendar from "./video/Calendar";
import EventDetail from "./video/EventDetail";
import VideoDetail from "./video/Detail";
import EditorLog from "./video/EditorLog";
import Activity from "./video/Activity";
import AIQuery from "./ai/AIQuery";
import Newsletter from "./ai/Newsletter";

const HOME = "/super-admin/overview";
/** The real addresses. A part that starts with ":" is handed to the page by name. */
const OUTREACH: [path: string, page: ComponentType][] = [
  ["dashboard", OutreachDashboard], ["campaigns", Campaigns], ["campaigns/:campaignId", CampaignDetail], ["calendar", OutreachCalendar], ["analytics", Analytics], ["alerts", Alerts],
  ["states", States], ["pages", AllPages], ["pages/:pageId", PageDetail], ["creators", Creators], ["creators/:creatorId", CreatorDetail], ["ai", OutreachAI],
];
const ROUTES: [path: string, page: ComponentType][] = [
  [HOME, Overview], ["/super-admin/dashboard", AdminDashboard], ["/super-admin/users", Users], ["/super-admin/settings", Settings], ["/browse", Browse], ["/admin/export", Export],
  ["/ai/query", AIQuery], ["/ai/newsletter", Newsletter],
  ["/outreach/video/dashboard", VideoDashboard], ["/outreach/video/users", VideoUsers], ["/outreach/video/drive", Drive], ["/outreach/video/review", Review], ["/outreach/video/all", AllVideos],
  ["/outreach/video/queue", Queue], ["/outreach/video/scheduled", Scheduled], ["/outreach/video/published", Published], ["/outreach/video/social-pages", SocialPages], ["/outreach/video/calendar", EventCalendar], ["/outreach/video/events/:eventId", EventDetail], ["/outreach/video/videos/:videoId", VideoDetail],
  ["/outreach/video/editor-log", EditorLog], ["/outreach/video/activity", Activity],
  ...OUTREACH.map(([p, page]) => [`/outreach/${p}`, page] as [string, ComponentType]), ...OUTREACH.map(([p, page]) => [`/outreach/meme/${p}`, page] as [string, ComponentType]),
];

function find(pathname: string) {
  const parts = pathname.split("/");
  for (const [path, page] of ROUTES) {
    const want = path.split("/");
    if (want.length !== parts.length || !want.every((w, i) => (w.startsWith(":") ? !!parts[i] : w === parts[i]))) continue;
    return { page, path, params: Object.fromEntries(want.flatMap((w, i) => (w.startsWith(":") ? [[w.slice(1), decodeURIComponent(parts[i])]] : []))) };
  }
  return null;
}

/** Departments with a sign-in of their own. The Super Admin's links to them say so instead of leading nowhere. */
const elsewhere: [RegExp, string][] = [
  [/^\/(branding|design|content)(\/|$)/, "That department has its own workspace. Sign out and choose its login to see it."],
  [/^\/media(\/|$)/, "Media Ops has its own app. Sign out and choose the Media Ops login to see it."],
];

export default function App({ path, go, signOut }: AppProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { primary, resolved } = useLook();
  const [asked, search = ""] = path.split("?");
  const pathname = asked === "/outreach/meme" ? "/outreach/meme/dashboard" : asked;
  const profile = useMain(activeProfile);
  const manager = profile?.role === "outreach_manager";
  const found = manager && !pathname.startsWith("/outreach/") ? null : find(pathname);
  const fallback = manager ? "/outreach/dashboard" : HOME;
  const move = useCallback((to: string, replace?: boolean) => {
    const wanted = to === "/content/team" ? "/super-admin/users" : to;
    const closed = elsewhere.find(([where]) => where.test(wanted));
    if (closed) say(closed[1]);
    else go(wanted, replace);
  }, [go]);
  if (!profile || (!manager && profile.role !== "super_admin")) return <p>This demo profile has changed. Use Reset demo to restore it.</p>;
  const Page = found?.page ?? (manager ? OutreachDashboard : Overview);
  return (
    <PlaceContext value={{ pathname: found ? pathname : fallback, search, params: found?.params ?? {}, go: move, root }}>
      <PortalContext value={pathname.startsWith("/outreach/meme/") ? "meme" : "outreach"}>
        {/* A size container, so a dialog's height limit is measured against this window */}
        <div ref={setRoot} data-mode={resolved} style={paint(primary, resolved === "dark")} className={cx(css.root, "relative flex min-h-0 flex-1 overflow-hidden bg-(--nv-canvas) [container-type:size]")}>
          <Layout signOut={signOut}><Page key={pathname} /></Layout>
          <Question />
          <div className="contents [--toast:20px] [&>div]:z-[80]"><Toasts use={useMain} /></div>
        </div>
      </PortalContext>
    </PlaceContext>
  );
}
