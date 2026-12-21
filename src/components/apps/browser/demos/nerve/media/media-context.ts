import { createContext, useContext, type ReactNode } from "react";
import type { Log, User } from "@/lib/demos/nerve-media-types";
import type { MediaData } from "./store";
import styles from "./media.module.css";

/** Turns the real app's class names into this module's own: k("card-head tight"). */
export const k = (names: string) => names.split(/\s+/).filter(Boolean).map((n) => styles[n] ?? n).join(" ");

export type MenuRow =
  | { label: string; icon?: string; hint?: string; on?: boolean; danger?: boolean; off?: boolean; run: () => void }
  | { title: string }
  | { line: true };

/** What one log line needs beyond who and when. */
export type LogLine = Pick<Log, "kind" | "what"> & Partial<Pick<Log, "project" | "before" | "after">>;

export interface MediaCtx {
  d: MediaData;
  me: User;
  /** The phone layout is showing */
  phone: boolean;
  /** Current address, e.g. "/media/projects/3?tab=files" */
  path: string;
  go: (path: string, replace?: boolean) => void;
  /** Change the shared data. Return only the parts that changed. A log line also lands in Recent Activity and Audit Logs. */
  change: (edit: (d: MediaData) => Partial<MediaData>, message?: string, log?: LogLine) => void;
  say: (text: string, bad?: boolean) => void;
  /** Opens a dialog. The content draws its own head, body and foot (see Dialog in ui.tsx). */
  modal: (content: ReactNode, size?: "" | "small" | "wide") => void;
  closeModal: () => void;
  /** Opens the side panel with a DrawerFrame inside */
  drawer: (content: ReactNode) => void;
  closeDrawer: () => void;
  /** The full-screen tablet view for checking gear in and out */
  kiosk: () => void;
  /** A menu under the button that was pressed */
  menu: (anchor: HTMLElement, rows: MenuRow[]) => void;
}
export const MediaContext = createContext<MediaCtx | null>(null);
export function useM(): MediaCtx {
  const value = useContext(MediaContext);
  if (!value) throw new Error("useM needs the media app around it");
  return value;
}
/** A page's inner tab, kept in the address so Back works: ["queue", setTab]. Unknown names fall back to the first allowed one. */
export function useTab<T extends string>(allowed: readonly T[], start: T = allowed[0], key = "tab"): [T, (tab: T) => void] {
  const { path, go } = useM();
  const [page, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  const asked = params.get(key) as T | null;
  const set = (tab: T) => { const next = new URLSearchParams(query); next.set(key, tab); go(`${page}?${next}`); };
  return [asked && allowed.includes(asked) ? asked : start, set];
}
