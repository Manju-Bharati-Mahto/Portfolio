"use client";
/** Outreach has two portals, Outreach and Meme Pages, that share every screen but never share data. */
import { createContext, useCallback, useContext, useEffect, type Dispatch, type SetStateAction } from "react";
import { ArrowLeft } from "lucide-react";
import type { AppRole } from "@/lib/demos/nerve-main";
import { OUTREACH_PORTALS, type OutreachPortal } from "@/lib/demos/nerve-main-outreach";
import { OUTREACH_TABS, defaultTabLevels, type OutreachTabLevel } from "@/lib/demos/nerve-main-tabs";
import { Link as PlainLink, useNavigate as usePlainNavigate, type LinkProps } from "./host";
import { edit, main, useMain } from "./store";

export { OUTREACH_PORTALS, type OutreachPortal };
export const PORTAL_LABEL: Record<OutreachPortal, string> = { outreach: "Outreach", meme: "Meme Pages" };
export const otherPortal = (p: OutreachPortal): OutreachPortal => (p === "meme" ? "outreach" : "meme");
export const PortalContext = createContext<OutreachPortal>("outreach");
export const useOutreachPortal = () => useContext(PortalContext);

const SCREEN = /^\/outreach\/(?=(?:dashboard|campaigns|calendar|analytics|alerts|states|pages|creators|ai)(?:[/?#]|$))/;
/** An address written for Outreach, in the portal the person is already in. */
export const portalPath = (portal: OutreachPortal, path: string) => (portal === "meme" ? path.replace(SCREEN, "/outreach/meme/") : path);

export function Link({ to, ...rest }: LinkProps) {
  return <PlainLink to={portalPath(useOutreachPortal(), to)} {...rest} />;
}
export function useNavigate() {
  const portal = useOutreachPortal();
  const go = usePlainNavigate();
  return useCallback((to: string) => go(portalPath(portal, to)), [go, portal]);
}
export function BackLink({ fallback, label = "Back", className = "inline-flex items-center gap-1 text-sm text-(--c-muted-foreground) hover:text-(--c-foreground)" }: { fallback: string; label?: string; className?: string }) {
  const go = useNavigate();
  return <button type="button" onClick={() => go(fallback)} className={className}><ArrowLeft className="w-4 h-4" /> {label}</button>;
}

/** Filters that stay as you left them while the demo is open. */
export function usePersistedState<T>(key: string, initial: T, how?: { override?: NoInfer<T> | null }): [T, Dispatch<SetStateAction<T>>] {
  const value = useMain((s) => (key in s.data.kept ? (s.data.kept[key] as T) : initial));
  const set = useCallback((next: SetStateAction<T>) => edit((d) => {
    const old = key in d.kept ? (d.kept[key] as T) : initial;
    return { ...d, kept: { ...d.kept, [key]: typeof next === "function" ? (next as (v: T) => T)(old) : next } };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- every initial value here is a constant
  }), [key]);
  // A link can arrive with a filter already chosen
  const override = how?.override;
  useEffect(() => {
    if (override != null) set(() => override);
  }, [override, set]);
  return [value, set];
}
export const usePortalState: typeof usePersistedState = (key, initial, how) => usePersistedState(useOutreachPortal() === "meme" ? `${key}@meme` : key, initial, how);

export interface OutreachAccess {
  admin: boolean;
  configured: boolean;
  tabs: Record<string, OutreachTabLevel>;
  scope: { kind: "all" } | { kind: "states"; states: string[] };
}
/** Both Super Admin and Outreach Manager have full outreach access. */
const ACCESS: OutreachAccess = { admin: true, configured: false, tabs: Object.fromEntries(OUTREACH_TABS.map((t) => [t.id, "edit" as const])), scope: { kind: "all" } };
export const useOutreachAccess = () => ({ access: ACCESS as OutreachAccess | null, loading: false });
export const canUseTab = (access: OutreachAccess | null | undefined, tab: string, level: OutreachTabLevel = "view") => !!access && (access.admin || access.tabs[tab] === "edit" || access.tabs[tab] === level);
export const readablePortals = (access: OutreachAccess | null | undefined): OutreachPortal[] => (access ? [...OUTREACH_PORTALS] : []);
export const portalHome = (access: OutreachAccess | null | undefined, portal: OutreachPortal) => (access ? portalPath(portal, "/outreach/dashboard") : null);
export const useCanEditTab = (tab: string) => canUseTab(ACCESS, tab, "edit");
export const useCanEditPosts = () => true;
export const useAllStatesLabel = () => "All states";
export const useIsOutreachAdmin = () => true;

export interface OutreachAccessUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  createdAt?: string;
  admin: boolean;
  configured: boolean;
  tabs: Record<string, OutreachTabLevel> | null;
  allStates: boolean;
  states: string[];
}
export async function listOutreachAccessUsers(): Promise<OutreachAccessUser[]> {
  const { users, access, disabled } = main();
  return users.filter((u) => u.team === "outreach" || u.role === "super_admin").map((u) => {
    const admin = u.role === "super_admin" || u.role === "outreach_manager";
    const own = access[u.id];
    return {
      id: u.id, name: u.full_name, email: u.email, role: u.role, active: !disabled.includes(u.id), createdAt: u.created_at, admin, configured: !!own,
      tabs: admin ? null : own?.tabs ?? defaultTabLevels(u.role), allStates: own?.allStates ?? admin, states: own?.states ?? [],
    };
  });
}
export const saveOutreachUserAccess = async (id: string, next: { tabs: Record<string, OutreachTabLevel>; allStates: boolean; states: string[] }) =>
  edit((d) => ({ ...d, access: { ...d.access, [id]: next } }));
export const saveOutreachUserStates = async (id: string, next: { allStates: boolean; states: string[] }) =>
  edit((d) => ({ ...d, access: { ...d.access, [id]: { tabs: d.access[id]?.tabs ?? defaultTabLevels(d.users.find((u) => u.id === id)?.role ?? ""), ...next } } }));
export const updateOutreachUser = async (id: string, change: { role?: string; active?: boolean }) =>
  edit((d) => ({
    ...d,
    users: change.role ? d.users.map((u) => (u.id === id ? { ...u, role: change.role as AppRole, updated_at: new Date().toISOString() } : u)) : d.users,
    disabled: change.active === undefined ? d.disabled : change.active ? d.disabled.filter((x) => x !== id) : [...d.disabled, id],
  }));
export const removeOutreachUser = async (id: string) => edit((d) => ({ ...d, users: d.users.filter((u) => u.id !== id) }));
