import { create } from "zustand";
import { CAMPUS, searchDay, seedCuro, userOf, type CuroData } from "@/lib/demos/curo";
import type { Point } from "@/lib/demos/curo-map";
import { createDemo } from "../session";

export const useCuro = createDemo<CuroData>(seedCuro);
export const { change, say } = useCuro.getState();

/** What Find is set to. */
export interface Find {
  day: number;
  time: number | null;
  from: string | null;
  to: string | null;
  sameGender: boolean;
}
/** The Offer a ride form, kept while the map picker is open on top of it. */
export interface Draft {
  id?: string;
  day: number;
  time: number;
  from: string | null;
  to: string | null;
  sameGender: boolean;
  paid: boolean;
  price: string;
  notes: string;
}
/** Which field the map picker is choosing a place for. */
export type PickFor = "find-from" | "find-to" | "ride-from" | "ride-to" | "home" | "booking";
interface Ui {
  find: Find | null;
  draft: Draft | null;
  pick: { for: PickFor; at: Point } | null;
  /** The pickup for the seat about to be requested: a listed place, or a pin on the map */
  pickup: { ride: string; zone?: string; pin?: { at: Point; name: string } } | null;
  ridesTab: "driving" | "riding" | null;
  /** The pages behind this one, for the back arrow */
  trail: string[];
  set: (part: Partial<Omit<Ui, "set" | "reset">>) => void;
  reset: () => void;
}
const blank = { find: null, draft: null, pick: null, pickup: null, ridesTab: null, trail: [] as string[] };
/** Half-filled forms and open choices. They belong to whoever is signed in, so signing out clears them. */
export const useUi = create<Ui>()((set) => ({
  ...blank,
  set: (part) => set(part),
  reset: () => {
    scrolls.clear();
    set(blank);
  },
}));
/** Where each tab was scrolled to. */
export const scrolls = new Map<string, number>();

/** Find opens on the morning commute: home to campus. */
export function findOf(d: CuroData, me: string, find: Find | null, now: number): Find {
  const u = userOf(d, me)!;
  return find ?? { day: searchDay(now), time: null, from: u.home, to: CAMPUS, sameGender: u.sameGender };
}
