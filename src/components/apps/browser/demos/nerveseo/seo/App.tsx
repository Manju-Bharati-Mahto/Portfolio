"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { colorThemeStyle } from "@/lib/demos/nerveseo-color-theme";
import { unread } from "@/lib/demos/nerveseo-data";
import { isFocusShortcut } from "@/lib/demos/nerveseo-prefs-logic";
import { cn } from "@/lib/cn";
import { useSize } from "@/lib/useSize";
import type { AppProps } from "../../kit";
import { RouterProvider } from "./router";
import { matchRoute } from "./routes";
import styles from "./seo.module.css";
import Loading from "./shell/loading";
import { Sidebar } from "./shell/sidebar";
import { Topbar } from "./shell/topbar";
import { useUiPrefs } from "./shell/ui-prefs";
import { useData, useSeo } from "./store";
import { OverlayContext } from "./ui/overlay";
import { toast, Toaster } from "./ui/toast";

/** The width where the real app turns its drawer into a fixed sidebar (Tailwind's @4xl). */
const DESKTOP = 896;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export default function SeoApp({ account, signOut, path, go }: AppProps) {
  const data = useData();
  const { prefs, update, accent } = useUiPrefs();
  const [root, size] = useSize<HTMLDivElement>();
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const main = useRef<HTMLElement>(null);
  const [pathname, query = ""] = path.split("?");
  const route = matchRoute(pathname) ?? matchRoute("/dashboard")!;
  const name = data.displayName ?? account.name;
  const user = useMemo(() => ({ name, email: account.email }), [name, account.email]);
  const desktop = (size?.w ?? DESKTOP) >= DESKTOP;

  // The drawer belongs to the address it was opened on, so going anywhere closes it
  const [openAt, setOpenAt] = useState<string | null>(null);
  const closeMenu = useCallback(() => setOpenAt(null), []);

  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [pathname]);

  // "Reset demo" speaks through the shared store. Show that message in this app's own style.
  useEffect(() => useSeo.subscribe((s, old) => {
    if (s.toasts !== old.toasts) s.toasts.forEach((t) => !old.toasts.includes(t) && toast(t.text, t.bad ? "warning" : "good"));
  }), []);

  return (
    <RouterProvider user={user} path={path} go={go}>
      <OverlayContext.Provider value={layer}>
        <div
          ref={root}
          data-shell="seo"
          data-theme={data.dark ? "dark" : "light"}
          data-focus={prefs.focus ? "on" : "off"}
          data-density={prefs.density}
          style={colorThemeStyle(accent) as CSSProperties}
          className={cn(styles.root, "group/shell relative flex min-h-0 flex-1 overflow-hidden")}
          onKeyDown={(e) => {
            if (isFocusShortcut(e)) {
              e.preventDefault();
              void update({ focus: !prefs.focus });
            } else if (e.key === "Escape" && prefs.focus && !e.defaultPrevented && !typing(e.target)) void update({ focus: false });
          }}
        >
          <Sidebar desktop={desktop} mobileOpen={openAt === path} onClose={closeMenu} />
          <div className="seo-workspace flex min-h-0 min-w-0 flex-1 flex-col">
            <Topbar user={user} unread={unread(data)} onMenu={() => setOpenAt(path)} signOut={signOut} />
            <main ref={main} className="seo-content relative min-h-0 min-w-0 flex-1">
              <Suspense key={pathname} fallback={<Loading />}>
                <route.Page sp={Object.fromEntries(new URLSearchParams(query))} params={route.params} />
              </Suspense>
            </main>
          </div>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-[65]" />
          <Toaster />
        </div>
      </OverlayContext.Provider>
    </RouterProvider>
  );
}
