"use client";

import { usePathname, useRouter, useSearchParams } from "../../shim/nav";
import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, useTransition, type ReactNode } from "react";
import type { Agent } from "../../model/inbox/store";
import { patchQuery } from "../../model/inbox/stream";
import type { TreeNode } from "../ops/task-dialog";

export const ACCENT_BG = "bg-brand text-white";
export const ACCENT_TEXT = "text-link";
export const ACTIVE_ROW = "bg-[var(--cx-active-bg,var(--brand-soft))] text-[var(--cx-active-ink,var(--link))]";

export type AgentState = { id: string; name: string; status: string; statusName: string; paused: boolean };
export type StreamCtx = {
  brand: string;
  me: { id: string; name: string };
  agents: Agent[];
  agentStates: AgentState[];
  tree: TreeNode[];
  readOnly: boolean;

  closeOnReply?: boolean;
};
const Ctx = createContext<StreamCtx | null>(null);
export function StreamProvider({ value, children }: { value: StreamCtx; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useStream(): StreamCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStream outside StreamProvider");
  return v;
}

let navPending = 0;
const navListeners = new Set<() => void>();
const emitNav = () => navListeners.forEach((l) => l());
const subscribeNav = (l: () => void) => { navListeners.add(l); return () => { navListeners.delete(l); }; };

export function useNavPending() {
  return useSyncExternalStore(subscribeNav, () => navPending > 0, () => false);
}

export function useStreamHref() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    if (!pending) return;
    navPending++; emitNav();
    return () => { navPending--; emitNav(); };
  }, [pending]);
  const href = useCallback((patch: Record<string, string | null | undefined>) => {
    const qs = patchQuery(search.toString(), { act: null, ...patch });
    return `${pathname}${qs === "?" ? "" : qs}`;
  }, [pathname, search]);
  const nav = useCallback((url: string) => startTransition(() => router.push(url, { scroll: false })), [router]);
  const go = useCallback((patch: Record<string, string | null | undefined>) => nav(href(patch)), [nav, href]);
  return { href, go, nav, search, pending };
}
