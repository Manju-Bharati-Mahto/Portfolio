"use client";

import "@fontsource-variable/manrope";
import "./cx.css";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { AppProps } from "../../kit";
import { isFocusShortcut } from "./model/ui/prefs-logic";
import { colorThemeStyle } from "./model/ui/color-theme";
import { CxHeader } from "./shell/cx-header";
import { CxMenu } from "./shell/cx-menu";
import { CxSidebar } from "./shell/cx-sidebar";
import { UiPrefsProvider, useUiPrefs } from "./shell/ui-prefs";
import { NavProvider, Redirect, usePathname } from "./shim/nav";
import { OverlayProvider } from "./shim/overlay";
import { useCx } from "./store";
import { Skeleton } from "./ui/feedback";
import { Toaster } from "./ui/toast";

/** Each area is its own download, so opening the inbox does not fetch every report. The first match wins. */
const areas = [
  [/^\/cx\/(settings|activity|plan|profile|notifications|listening\/topics)(\/|$)/, lazy(() => import("./pages/settings"))],
  [/^\/cx\/(reports|dashboards)(\/|$)/, lazy(() => import("./pages/reports"))],
  [/^\/cx\/(publishing|compose|ab-testing)(\/|$)/, lazy(() => import("./pages/publish"))],
  [/^\/cx\/analytics(\/|$)/, lazy(() => import("./pages/social"))],
  [/^\/cx\/(listening|crisis|command)(\/|$)/, lazy(() => import("./pages/listening"))],
  [/^\/cx\/(inbox|ticket|bookmarks|tasks|contacts|knowledge|ask)(\/|$)/, lazy(() => import("./pages/inbox"))],
] as const;

function Loading() {
  return (
    <div data-ui="page" aria-busy="true">
      <Skeleton className="mb-5 h-8 w-56" />
      <div className="grid gap-4 csm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      <Skeleton className="mt-5 h-72" />
    </div>
  );
}

function Pages() {
  const path = usePathname();
  const Area = areas.find(([match]) => match.test(path))?.[1];
  return Area ? <Suspense fallback={<Loading />}><Area /></Suspense> : <Redirect to="/cx/inbox" />;
}

function Shell({ user, signOut }: { user: { name: string; email: string }; signOut: () => void }) {
  const { prefs, update, accent } = useUiPrefs();
  const theme = useCx((s) => s.data.theme);
  const unread = useCx((s) => s.data.notices.filter((n) => !n.read).length);
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  const main = useRef<HTMLElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isFocusShortcut(e)) return;
      e.preventDefault();
      void update({ focus: !prefs.focus });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [prefs.focus, update]);
  return (
    <div className="cx-frame">
      <div style={colorThemeStyle(accent)} className="cx-shell group/shell" data-shell="cx" data-theme={theme} data-focus={prefs.focus ? "on" : "off"} data-density={prefs.density} data-rail={prefs.focus || prefs.collapsed ? "on" : "off"}>
        <OverlayProvider value={overlay}>
          <CxHeader user={user} unread={unread} onMenu={() => setMenuOpen(true)} logoutAction={signOut} />
          <div className="flex min-h-0 min-w-0 flex-1">
            <CxSidebar />
            <main ref={main} className="min-w-0 flex-1"><Pages /></main>
          </div>
          <CxMenu open={menuOpen} onClose={closeMenu} />
          <div ref={setOverlay} className="cx-overlay" />
          <Toaster />
        </OverlayProvider>
      </div>
    </div>
  );
}

/** The CX workspace: Engage, Analyze, Publish and Dashboards, with the address bar as its router. */
export default function CxApp({ account, signOut, path, go }: AppProps) {
  const current = useCx((s) => s.data.me);
  const target = useCx((s) => s.data.agents.find((a) => a.email === account.email)?.id ?? "u-sana");
  useEffect(() => {
    if (current !== target) useCx.getState().change((data) => ({ ...data, me: target }));
  }, [current, target]);
  if (current !== target) return <Loading />;
  return (
    <NavProvider path={path} go={go}>
      <UiPrefsProvider><Shell user={{ name: account.name, email: account.email }} signOut={signOut} /></UiPrefsProvider>
    </NavProvider>
  );
}
