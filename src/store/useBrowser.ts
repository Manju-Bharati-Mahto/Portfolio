import { create } from "zustand";
import { HOME, goTo, pageFor, step, swap, type Trail } from "@/lib/browser";
import { useWindowStore } from "./useWindowStore";

export interface Tab extends Trail {
  id: number;
  /** Goes up on refresh, which reloads the page in it */
  loads: number;
}

interface BrowserStore {
  /** Never empty */
  tabs: Tab[];
  active: number;
  /** Opens an address from outside the browser: in its own tab, or the one that already shows it. */
  openTab: (address: string) => void;
  go: (tab: number, address: string, replace?: boolean) => void;
  move: (tab: number, by: 1 | -1) => void;
  reload: (tab: number) => void;
  select: (tab: number) => void;
  close: (tab: number) => void;
}

const MAX_TABS = 8;
let nextId = 1;
const newTab = (address: string): Tab => ({ id: nextId++, stops: [address], at: 0, loads: 0 });
export const addressOf = (t: Tab) => t.stops[t.at];

/** Two addresses share a tab if they are the same demo, or exactly the same page. */
function same(a: string, b: string) {
  const [x, y] = [pageFor(a), pageFor(b)];
  return x.kind === "demo" && y.kind === "demo" ? x.demo === y.demo : a === b;
}

export const useBrowser = create<BrowserStore>()((set, get) => {
  const patch = (id: number, change: (t: Tab) => Partial<Tab>) => set((s) => ({ tabs: s.tabs.map((t) => (t.id === id ? { ...t, ...change(t) } : t)) }));
  return {
    tabs: [newTab(HOME)],
    active: 1,
    openTab: (address) => {
      const { tabs, active, go } = get();
      const open = tabs.find((t) => same(addressOf(t), address));
      if (open) return set({ active: open.id });
      const current = tabs.find((t) => t.id === active);
      if (current && addressOf(current) === HOME && address !== HOME) return go(active, address);
      const tab = newTab(address);
      set({ tabs: [...tabs.slice(-(MAX_TABS - 1)), tab], active: tab.id });
    },
    go: (id, address, replace) => patch(id, (t) => (replace ? swap(t, address) : goTo(t, address))),
    move: (id, by) => patch(id, (t) => step(t, by)),
    reload: (id) => patch(id, (t) => ({ loads: t.loads + 1 })),
    select: (active) => set({ active }),
    close: (id) => {
      const { tabs, active } = get();
      const i = tabs.findIndex((t) => t.id === id);
      const rest = tabs.filter((t) => t.id !== id);
      if (!rest.length) rest.push(newTab(HOME));
      set({ tabs: rest, active: active === id ? rest[Math.min(i, rest.length - 1)].id : active });
    },
  };
});

/** Closing the window closes its tabs, so Internet Explorer always opens on the home page. Minimizing keeps them. */
useWindowStore.subscribe((now, before) => {
  if (!before.windows.browser || now.windows.browser) return;
  const tab = newTab(HOME);
  useBrowser.setState({ tabs: [tab], active: tab.id });
});
