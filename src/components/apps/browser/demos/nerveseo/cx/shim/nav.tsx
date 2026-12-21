"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";

/** The real app's router calls, pointed at the desktop browser's own address bar and history. */
interface Nav {
  path: string;
  go: (path: string, replace?: boolean) => void;
}
const NavContext = createContext<Nav>({ path: "/cx/inbox", go: () => {} });

export const NavProvider = ({ path, go, children }: Nav & { children: ReactNode }) => {
  const value = useMemo(() => ({ path, go }), [path, go]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
};
export const useGo = () => useContext(NavContext).go;
const clean = (path: string) => path.split("#")[0];

export function usePathname() {
  return clean(useContext(NavContext).path).split("?")[0].replace(/\/+$/, "") || "/";
}
export function useSearchParams() {
  const qs = clean(useContext(NavContext).path).split("?")[1] ?? "";
  return useMemo(() => new URLSearchParams(qs), [qs]);
}
/** The query as a plain object, the way a server page receives it. */
export function useQuery(): Record<string, string | undefined> {
  const params = useSearchParams();
  return useMemo(() => Object.fromEntries(params), [params]);
}
/** Anything outside this demo cannot be opened from here. */
export const isOutside = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href);
interface Options { scroll?: boolean }
export function useRouter() {
  const { path, go } = useContext(NavContext);
  return useMemo(() => {
    const full = (href: string) => (href.startsWith("?") ? `${clean(path).split("?")[0]}${href}` : href);
    const move = (href: string, replace?: boolean) => {
      if (!isOutside(href) && !href.startsWith("#")) go(full(href), replace);
    };
    return {
      push: (href: string, _options?: Options) => move(href),
      replace: (href: string, _options?: Options) => move(href, true),
      /** Pages read the store directly, so there is nothing to fetch again. */
      refresh: () => {},
      prefetch: (_href: string) => {},
    };
  }, [path, go]);
}
/** Sends the visitor on, as a server redirect does, without leaving a step in the history. */
export function Redirect({ to }: { to: string }) {
  const go = useGo();
  useEffect(() => {
    go(to, true);
  }, [go, to]);
  return null;
}
