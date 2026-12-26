import { create } from "zustand";

/** Which project's brief the notification above the tray shows, if any. */
interface BriefStore {
  project: string | null;
  show: (project: string) => void;
  hide: () => void;
}

export const useBrief = create<BriefStore>()((set) => ({
  project: null,
  show: (project) => set({ project }),
  hide: () => set({ project: null }),
}));
