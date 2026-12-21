import { create } from "zustand";
import { iso } from "@/lib/demos/dates";

export interface Toast {
  id: number;
  text: string;
  bad?: boolean;
}
export interface DemoState<T> {
  data: T;
  /** The signed-in person's name */
  user: string | null;
  toasts: Toast[];
  change: (edit: (data: T) => T, message?: string) => void;
  say: (text: string, bad?: boolean) => void;
  signIn: (name: string) => void;
  signOut: () => void;
  /** Back to the starting data. Stays signed in. */
  reset: () => void;
}

let next = 1;
/** A fresh id for anything created in a demo. */
export const uid = () => `n${next++}`;
export const today = () => iso(new Date());

/**
 * One demo's memory. It lives in this page only: closing the window keeps it,
 * refreshing the page clears it, and nothing is ever sent or stored.
 * Both logins of a demo share it, so one person's request reaches the other.
 */
export function createDemo<T>(seed: () => T) {
  return create<DemoState<T>>()((set, get) => ({
    data: seed(),
    user: null,
    toasts: [],
    change: (edit, message) => {
      set({ data: edit(get().data) });
      if (message) get().say(message);
    },
    say: (text, bad) => {
      const id = next++;
      // One at a time: a stack would cover the buttons under it
      set({ toasts: [{ id, text, bad }] });
      setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), bad ? 6000 : 3500);
    },
    signIn: (user) => set({ user, toasts: [] }),
    signOut: () => set({ user: null, toasts: [] }),
    reset: () => {
      set({ data: seed(), toasts: [] });
      get().say("Demo data is back to the start.");
    },
  }));
}
