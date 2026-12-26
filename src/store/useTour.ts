import { create } from "zustand";
import { demoUrl } from "@/config/demos";
import { TOUR_KEY, tourDemo, tourSteps, type TourStepId } from "@/config/tour";
import { browse } from "@/lib/actions";
import { useBrief } from "./useBrief";
import { useSystemStore } from "./useSystemStore";
import { useWindowStore } from "./useWindowStore";

interface TourStore {
  /** The balloon that offers the tour is showing. */
  offered: boolean;
  /** Index into tourSteps, or null when no tour is running. */
  step: number | null;
  /** Offers the tour, once per visitor. */
  greet: () => void;
  start: () => void;
  go: (step: number) => void;
  end: () => void;
}

/** What each step puts on screen. */
const show: Record<TourStepId, () => void> = {
  projects: () => useWindowStore.getState().open("projects"),
  demo: () => (tourDemo() ? browse(demoUrl(tourDemo()!)) : useWindowStore.getState().open("projects")),
  media: () => useWindowStore.getState().open("hobbies"),
  why: () => useWindowStore.getState().open("portfolio"),
  finish: () => useSystemStore.getState().setFlyout("start"),
};

const remember = () => {
  try {
    localStorage.setItem(TOUR_KEY, "seen");
  } catch {
    // Private windows can refuse storage. The tour then simply offers itself again next time.
  }
};

const seen = () => {
  try {
    return localStorage.getItem(TOUR_KEY) === "seen";
  } catch {
    return false;
  }
};

export const useTour = create<TourStore>()((set, get) => ({
  offered: false,
  step: null,
  greet: () => {
    if (!seen() && get().step === null) set({ offered: true });
  },
  start: () => {
    remember();
    set({ offered: false });
    get().go(0);
  },
  go: (step) => {
    const at = tourSteps()[step];
    if (!at) return get().end();
    set({ step });
    useBrief.getState().hide();
    show[at.id]();
  },
  end: () => {
    remember();
    set({ offered: false, step: null });
  },
}));
