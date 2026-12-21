"use client";
import { useEffect, useState, type ComponentType } from "react";
import { Toasts, type AppProps } from "../../../kit";
import { PlaceContext, Question } from "../../main/host";
import css from "../../main/nerve.module.css";
import { paint, useLook } from "../../main/shell/theme";
import { useMain } from "../../main/store";
import { cx } from "../../main/ui";
import Archive from "./desk/Archive";
import Blogs from "./desk/Blogs";
import Board from "./desk/Board";
import Home from "./desk/Home";
import Leads from "./desk/Leads";
import MyWork from "./desk/MyWork";
import PublicLeadForm from "./desk/PublicLeadForm";
import Review from "./desk/Review";
import Settings from "./desk/Settings";
import Tracker from "./desk/Tracker";
import AdminDashboard from "./home/AdminDashboard";
import LeadDashboard from "./home/LeadDashboard";
import TeamPanel from "./home/TeamPanel";
import UserDashboard from "./home/UserDashboard";
import { MeContext } from "./hooks";
import QrDashboard from "./qr/Dashboard";
import QrDetail from "./qr/Detail";
import AddEntry from "./shared/AddEntry";
import AskAI from "./shared/AskAI";
import Browse from "./shared/Browse";
import Export from "./shared/Export";
import Newsletter from "./shared/Newsletter";
import Layout from "./shell/Layout";
import { useContent } from "./store";

/** The real addresses. The ones marked "all" are open to writers too. */
const ROUTES: [path: string, page: ComponentType, who?: "all"][] = [
  ["/content/dashboard", AdminDashboard], ["/content/sub-admin", LeadDashboard], ["/content/team", TeamPanel], ["/content/user", UserDashboard, "all"],
  ["/content/desk", Home], ["/content/desk/board", Board], ["/content/desk/leads", Leads, "all"], ["/content/desk/my-work", MyWork, "all"], ["/content/desk/review", Review], ["/content/desk/tracker", Tracker],
  ["/content/desk/blogs", Blogs, "all"], ["/content/desk/archive", Archive], ["/content/desk/settings", Settings], ["/lead/:token", PublicLeadForm],
  ["/qr", QrDashboard], ["/qr/:qrId", QrDetail],
  ["/add", AddEntry, "all"], ["/browse", Browse, "all"], ["/admin/export", Export, "all"], ["/ai/query", AskAI, "all"], ["/ai/newsletter", Newsletter, "all"],
];

function find(pathname: string, head: boolean) {
  const parts = pathname.split("/");
  for (const [path, page, who] of ROUTES) {
    const want = path.split("/");
    if (!head && !who) continue;
    if (want.length !== parts.length || !want.every((w, i) => (w.startsWith(":") ? !!parts[i] : w === parts[i]))) continue;
    return { page, path, params: Object.fromEntries(want.flatMap((w, i) => (w.startsWith(":") ? [[w.slice(1), parts[i]]] : []))) };
  }
  return null;
}

export default function ContentApp({ path, go, account, signOut }: AppProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { primary, resolved } = useLook();
  const me = useContent((s) => s.data.people.find((p) => p.email === account.email));
  const [pathname, search = ""] = path.split("?");
  const found = find(pathname, me?.role === "admin");
  // An address that isn't this person's opens their start page, and the address bar says so
  const lost = !found;
  useEffect(() => { if (lost) go(account.start, true); }, [lost, go, account.start]);
  if (!found || !me) return null;
  const Page = found.page;
  return (
    <PlaceContext value={{ pathname, search, params: found.params, go, root }}>
      <MeContext value={me.id}>
        <div ref={setRoot} data-mode={resolved} style={paint(primary, resolved === "dark")} className={cx(css.root, "relative flex min-h-0 flex-1 overflow-hidden bg-(--nv-canvas) [container-type:size]")}>
          {found.path === "/lead/:token" ? <Page key={path} /> : <Layout signOut={signOut}><Page key={pathname} /></Layout>}
          <Question />
          <div className="contents [--toast:20px] [&>div]:z-[80]"><Toasts use={useMain} /></div>
        </div>
      </MeContext>
    </PlaceContext>
  );
}
