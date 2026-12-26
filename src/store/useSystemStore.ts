import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { tints, wallpapers, type WallpaperId } from "@/config/themes";
import type { Size } from "@/lib/geometry";
import { soundManager } from "@/lib/soundManager";

export const MOBILE_MAX = 767;

export type Phase = "off" | "starting" | "welcome" | "desktop" | "shutdown";
export const iconSizes = ["large", "medium", "small"] as const;
export type IconSize = (typeof iconSizes)[number];
export const sortOrders = ["default", "name", "type"] as const;
export type SortBy = (typeof sortOrders)[number];
export type Flyout = "start" | "volume" | "network" | "clock" | "overflow" | "editor";

/** What is remembered between visits. */
interface Preferences {
  wallpaper: WallpaperId;
  tint: string;
  intensity: number;
  transparency: boolean;
  iconSize: IconSize;
  sortBy: SortBy;
  volume: number;
  muted: boolean;
}

interface SystemState extends Preferences {
  phase: Phase;
  restarting: boolean;
  viewport: Size;
  flyout: Flyout | null;
  busy: boolean;
  refreshKey: number;
  binEmpty: boolean;

  setPhase: (phase: Phase) => void;
  powerDown: (restarting: boolean) => void;
  setViewport: (viewport: Size) => void;
  setFlyout: (flyout: Flyout | null) => void;
  toggleFlyout: (flyout: Flyout) => void;
  showBusy: () => void;
  refresh: () => void;
  emptyBin: () => void;
  setPreferences: (change: Partial<Omit<Preferences, "volume" | "muted">>) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

const defaults: Preferences = {
  wallpaper: "harmony",
  tint: "#74b8fc",
  intensity: 42,
  transparency: true,
  iconSize: "medium",
  sortBy: "default",
  volume: 0.6,
  muted: false,
};

/** Saved data can be old or edited by hand, so every field is checked before use. */
function sanitize(saved: unknown): Preferences {
  const s = (saved && typeof saved === "object" ? saved : {}) as Partial<Record<keyof Preferences, unknown>>;
  const oneOf = <T,>(value: unknown, allowed: readonly T[], fallback: T) => (allowed.includes(value as T) ? (value as T) : fallback);
  const between = (value: unknown, lo: number, hi: number, fallback: number) => (typeof value === "number" && value >= lo && value <= hi ? value : fallback);
  return {
    wallpaper: oneOf(s.wallpaper, wallpapers.map((w) => w.id), defaults.wallpaper),
    tint: oneOf(s.tint, tints.map((t) => t.color), defaults.tint),
    intensity: between(s.intensity, 10, 85, defaults.intensity),
    transparency: s.transparency !== false,
    iconSize: oneOf(s.iconSize, iconSizes, defaults.iconSize),
    sortBy: oneOf(s.sortBy, sortOrders, defaults.sortBy),
    volume: between(s.volume, 0, 1, defaults.volume),
    muted: s.muted === true,
  };
}

let busyTimer: ReturnType<typeof setTimeout> | undefined;

export const useSystemStore = create<SystemState>()(
  persist(
    (set, get) => ({
      ...defaults,
      phase: "off",
      restarting: false,
      viewport: { w: 1280, h: 800 },
      flyout: null,
      busy: false,
      refreshKey: 0,
      binEmpty: false,

      setPhase: (phase) => set({ phase }),
      powerDown: (restarting) => {
        soundManager.play("shutdown");
        set({ phase: "shutdown", restarting, flyout: null, binEmpty: false });
      },
      setViewport: (viewport) => set({ viewport }),
      setFlyout: (flyout) => set({ flyout }),
      toggleFlyout: (flyout) => {
        soundManager.play("click");
        set((s) => ({ flyout: s.flyout === flyout ? null : flyout }));
      },
      showBusy: () => {
        clearTimeout(busyTimer);
        set({ busy: true });
        busyTimer = setTimeout(() => set({ busy: false }), 450);
      },
      refresh: () => {
        soundManager.play("click");
        set((s) => ({ refreshKey: s.refreshKey + 1 }));
      },
      emptyBin: () => {
        soundManager.play("recycle");
        set({ binEmpty: true });
      },
      setPreferences: (change) => set(change),
      setVolume: (volume) => {
        soundManager.setOutput(volume, false);
        set({ volume, muted: false });
      },
      toggleMute: () => {
        const { muted, volume } = get();
        soundManager.setOutput(volume, !muted);
        set({ muted: !muted });
        if (muted) soundManager.play("ding");
      },
    }),
    {
      name: "win7-portfolio",
      storage: createJSONStorage(() => localStorage),
      // OSRoot rehydrates after mount, so the server and first client render always match.
      skipHydration: true,
      partialize: ({ wallpaper, tint, intensity, transparency, iconSize, sortBy, volume, muted }): Preferences => ({ wallpaper, tint, intensity, transparency, iconSize, sortBy, volume, muted }),
      merge: (saved, current) => ({ ...current, ...sanitize(saved) }),
      onRehydrateStorage: () => (s) => {
        if (s) soundManager.setOutput(s.volume, s.muted);
      },
    },
  ),
);

export const selectIsMobile = (s: Pick<SystemState, "viewport">) => s.viewport.w <= MOBILE_MAX;
