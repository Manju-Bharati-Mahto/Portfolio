"use client";
import { useCallback, useState, type ComponentType } from "react";
import { Toasts, type AppProps } from "../../../kit";
import { PlaceContext, Question } from "../../main/host";
import css from "../../main/nerve.module.css";
import { paint, useLook } from "../../main/shell/theme";
import { say, useMain } from "../../main/store";
import { cx } from "../../main/ui";
import Activity from "./pages/Activity";
import Allocate from "./pages/Allocate";
import Approvals from "./pages/Approvals";
import Completion from "./pages/Completion";
import Dashboard from "./pages/Dashboard";
import Deliveries from "./pages/Deliveries";
import Frames from "./pages/Frames";
import Institutes from "./pages/Institutes";
import InUse from "./pages/InUse";
import Quotations from "./pages/Quotations";
import Reports from "./pages/Reports";
import Requests from "./pages/Requests";
import Return from "./pages/Return";
import Vendors from "./pages/Vendors";
import Visits from "./pages/Visits";
import WorkOrders from "./pages/WorkOrders";
import Account from "./shell/Account";
import Layout from "./shell/Layout";
import { HOME } from "./shell/menu";

const PAGES: Record<string, ComponentType> = {
  [HOME]: Dashboard, "/branding/ops/frames": Frames, "/branding/ops/in-use": InUse, "/branding/ops/allocate": Allocate, "/branding/ops/return": Return, "/branding/ops/requests": Requests,
  "/branding/ops/quotations": Quotations, "/branding/ops/approvals": Approvals, "/branding/ops/work-orders": WorkOrders, "/branding/ops/visits": Visits, "/branding/ops/completion": Completion, "/branding/ops/deliveries": Deliveries,
  "/branding/ops/vendors": Vendors, "/branding/ops/institutes": Institutes, "/branding/ops/reports": Reports, "/branding/ops/activity": Activity,
  "/branding/account": Account, "/branding/notifications": () => null,
};

export default function OpsApp({ path, go, signOut }: AppProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { primary, resolved } = useLook();
  const [asked, search = ""] = path.split("?");
  // As in the real app, an address this role can't open leads to its own dashboard
  const pathname = asked in PAGES ? asked : HOME;
  const move = useCallback((to: string, replace?: boolean) => {
    if (to.split("?")[0] in PAGES) go(to, replace);
    else say("That page belongs to the branding team. Sign out and use the Branding Admin login (branding@nerve.demo) to see it.");
  }, [go]);
  const Page = PAGES[pathname];
  return (
    <PlaceContext value={{ pathname, search, params: {}, go: move, root }}>
      <div ref={setRoot} data-mode={resolved} style={paint(primary, resolved === "dark")} className={cx(css.root, "relative flex min-h-0 flex-1 overflow-hidden bg-(--nv-canvas) [container-type:size]")}>
        <Layout signOut={signOut}><Page key={pathname} /></Layout>
        <Question />
        <div className="contents [--toast:20px] [&>div]:z-[80]"><Toasts use={useMain} /></div>
      </div>
    </PlaceContext>
  );
}
