import { create } from "zustand";
import { apps, type AppId, type DialogSpec } from "@/config/apps.registry";
import { MAX_WINDOWS, Z_MIN, bringToFront, fitInside, place, topmost, type Rect, type Snap } from "@/lib/geometry";
import { soundManager } from "@/lib/soundManager";
import { useSystemStore } from "./useSystemStore";

export interface WindowState extends Rect {
  id: string;
  app: AppId;
  title: string;
  z: number;
  minimized: boolean;
  snap: Snap;
  param?: string;
  dialog?: DialogSpec;
}

/**
 * Windows are keyed by id, and an action only replaces the entries it changes.
 * A component that selects `s.windows[id]` therefore re-renders for its own window
 * and no other. `order` changes only when a window opens or closes.
 */
interface WindowStore {
  windows: Record<string, WindowState>;
  order: string[];
  zIndexCounter: number;
  snapPreview: Snap;
  peek: boolean;

  /** `max` opens it maximized, or maximizes it if it is already open. */
  open: (app: AppId, options?: { param?: string; title?: string; max?: boolean }) => void;
  openDialog: (title: string, dialog: DialogSpec) => void;
  close: (id: string) => void;
  closeAll: () => void;
  focus: (id: string) => void;
  minimize: (id: string) => void;
  setSnap: (id: string, snap: Snap) => void;
  setRect: (id: string, rect: Rect) => void;
  toggleFromTaskbar: (id: string) => void;
  showDesktop: () => void;
  setSnapPreview: (snap: Snap) => void;
  setPeek: (peek: boolean) => void;
}

export const selectActiveId = (s: Pick<WindowStore, "windows">) => topmost(s.windows);

/** Phones show one window at a time. True if a newer window (not a dialog) is on top of this one. */
export const selectIsCovered = (s: Pick<WindowStore, "windows">, id: string) =>
  Object.values(s.windows).some((w) => !w.minimized && !w.dialog && w.z > (s.windows[id]?.z ?? Infinity));

/** Windows hidden by "Show desktop", so a second click can bring them back. */
let hiddenByPeek: string[] = [];

export const useWindowStore = create<WindowStore>()((set, get) => {
  const patch = (id: string, change: Partial<WindowState>) =>
    set((s) => (s.windows[id] ? { windows: { ...s.windows, [id]: { ...s.windows[id], ...change } } } : s));

  const without = (s: WindowStore, id: string) => {
    const windows = { ...s.windows };
    delete windows[id];
    return { windows, order: s.order.filter((x) => x !== id) };
  };

  const spawn = (win: Pick<WindowState, "id" | "app" | "title" | "param" | "dialog">, max = false) => {
    const { setFlyout, viewport } = useSystemStore.getState();
    setFlyout(null);
    set((s) => {
      // Far more than anyone opens, but the z-index range is finite: drop the rearmost.
      const full = s.order.length >= MAX_WINDOWS;
      const rearmost = full ? Object.values(s.windows).reduce((a, b) => (b.z < a.z ? b : a)).id : "";
      const { windows, order } = full ? without(s, rearmost) : s;
      const step = win.dialog ? 0 : (order.filter((id) => !windows[id].dialog).length % 6) * 26;
      const next: WindowState = { ...win, ...place(apps[win.app].size, viewport, step), z: 0, minimized: false, snap: max ? "max" : null };
      const raised = bringToFront({ ...windows, [win.id]: next }, s.zIndexCounter, win.id);
      return { windows: raised.windows, zIndexCounter: raised.counter, order: [...order, win.id] };
    });
  };

  return {
    windows: {},
    order: [],
    zIndexCounter: Z_MIN,
    snapPreview: null,
    peek: false,

    open: (app, { param, title, max = false } = {}) => {
      const id = param ? `${app}:${param}` : app;
      if (get().windows[id]) {
        get().focus(id);
        if (max) get().setSnap(id, "max");
        return;
      }
      soundManager.play("open");
      spawn({ id, app, param, title: title ?? apps[app].title }, max && apps[app].resizable);
      useSystemStore.getState().showBusy();
    },
    openDialog: (title, dialog) => {
      soundManager.play("ding");
      const id = `dialog:${title}`;
      if (get().windows[id]) {
        patch(id, { dialog });
        get().focus(id);
      } else spawn({ id, app: "dialog", title, dialog });
    },
    close: (id) => {
      soundManager.play("close");
      set((s) => without(s, id));
    },
    closeAll: () => {
      hiddenByPeek = [];
      set({ windows: {}, order: [], zIndexCounter: Z_MIN, peek: false, snapPreview: null });
    },
    focus: (id) => {
      const s = get();
      const win = s.windows[id];
      const system = useSystemStore.getState();
      if (system.flyout) system.setFlyout(null);
      if (!win || selectActiveId(s) === id) return;
      if (win.minimized) soundManager.play("maximize");
      const raised = bringToFront(s.windows, s.zIndexCounter, id);
      set({ windows: raised.windows, zIndexCounter: raised.counter });
    },
    minimize: (id) => {
      soundManager.play("minimize");
      patch(id, { minimized: true });
    },
    setSnap: (id, snap) => {
      const win = get().windows[id];
      if (!win || win.snap === snap) return;
      soundManager.play(snap ? "maximize" : "minimize");
      patch(id, { snap });
    },
    setRect: (id, rect) => patch(id, fitInside(rect, useSystemStore.getState().viewport)),
    toggleFromTaskbar: (id) => {
      if (selectActiveId(get()) === id) get().minimize(id);
      else get().focus(id);
    },
    showDesktop: () => {
      const { windows } = get();
      const visible = Object.values(windows).filter((w) => !w.minimized).map((w) => w.id);
      const target = visible.length ? visible : hiddenByPeek.filter((id) => windows[id]);
      const minimized = visible.length > 0;
      hiddenByPeek = visible;
      if (target.length) soundManager.play(minimized ? "minimize" : "maximize");
      const next = { ...windows };
      for (const id of target) next[id] = { ...next[id], minimized };
      set({ windows: next, peek: false });
    },
    setSnapPreview: (snapPreview) => {
      if (get().snapPreview !== snapPreview) set({ snapPreview });
    },
    setPeek: (peek) => set({ peek }),
  };
});
