import { createContext, useContext, useEffect, useState } from "react";
import { userOf, type User } from "@/lib/demos/curo";
import { useCuro, useUi } from "./store";

interface App {
  me: string;
  path: string;
  /** Open a page on top of this one */
  push: (path: string) => void;
  /** Swap this page for another, so the back arrow skips it */
  swap: (path: string) => void;
  /** Go to one of the bottom tabs */
  tab: (path: string) => void;
  back: () => void;
  signOut: () => void;
  /** Where sheets, dialogs and messages are drawn: over the whole phone */
  layer: HTMLElement | null;
}
export const AppContext = createContext<App | null>(null);
export const useApp = () => useContext(AppContext)!;
export const useData = () => useCuro((s) => s.data);
export function useMe(): User {
  const { me } = useApp();
  return useCuro((s) => userOf(s.data, me)!);
}
/** The time, kept fresh. Faster for anything that moves. */
export function useNow(every = 20_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}
const parents: [RegExp, string][] = [[/^\/trip\/([^/]+)\/chat/, "/rides/$1"], [/^\/trip\/([^/]+)/, "/rides/$1"], [/^\/rides\/./, "/rides"], [/^\/bookings/, "/home"], [/^\/chat\/dm/, "/nearby"], [/^\/settings\/./, "/settings"], [/^\/(settings|safety|sustainability|rewards|onboarding|zones|admin)/, "/profile"], [/^\/pickup/, "/search"]];
/** Where the back arrow leads when a page was opened straight from its address. */
export function parentOf(path: string) {
  for (const [from, to] of parents) {
    const hit = from.exec(path);
    if (hit) return to.replace("$1", hit[1] ?? "");
  }
  return "/home";
}
/** Moving about, with the back arrow's memory. */
export function travel(path: string, go: (p: string, replace?: boolean) => void) {
  const trail = () => useUi.getState().trail;
  return {
    push: (to: string) => { if (to === path) return; useUi.getState().set({ trail: [...trail(), path].slice(-30) }); go(to); },
    swap: (to: string) => go(to, true),
    tab: (to: string) => { useUi.getState().set({ trail: [] }); if (to !== path) go(to); },
    back: () => {
      const behind = trail().filter((p) => p !== path);
      useUi.getState().set({ trail: behind.slice(0, -1) });
      go(behind[behind.length - 1] ?? parentOf(path), true);
    },
  };
}
