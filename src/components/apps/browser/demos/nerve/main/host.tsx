"use client";
/**
 * What the pages expect around them: an address with parameters, a signed-in person,
 * dialogs that stay inside the demo's window, and short messages.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ComponentProps, type MouseEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import type { AppUser, CreateTeamInput, CreateUserInput, UpdateUserInput } from "@/lib/demos/nerve-main";
import { uid } from "../../session";
import { activeProfile, edit, main, say, useMain } from "./store";

interface Place {
  pathname: string;
  search: string;
  params: Record<string, string | undefined>;
  go: (path: string, replace?: boolean) => void;
  /** The demo's outermost element, which dialogs cover */
  root: HTMLElement | null;
}
export const PlaceContext = createContext<Place>({ pathname: "/", search: "", params: {}, go: () => {}, root: null });

export const useLocation = () => useContext(PlaceContext);
export function useParams<T extends Record<string, string | undefined> = Record<string, string | undefined>>() {
  return useContext(PlaceContext).params as Partial<T>;
}
export function useNavigate() {
  const { go } = useContext(PlaceContext);
  return useCallback((to: string, how?: { replace?: boolean }) => go(to, how?.replace), [go]);
}
export function useSearchParams(): [URLSearchParams, (next: URLSearchParams | Record<string, string>, how?: { replace?: boolean }) => void] {
  const { search, pathname, go } = useContext(PlaceContext);
  const params = useMemo(() => new URLSearchParams(search), [search]);
  return [params, (next, how) => {
    const s = new URLSearchParams(next).toString();
    go(s ? `${pathname}?${s}` : pathname, how?.replace);
  }];
}

/** Enter works on a link that has no address of its own. */
const onEnter = (run: () => void) => (e: KeyboardEvent) => { if (e.key === "Enter" && e.target === e.currentTarget) run(); };

export type LinkProps = Omit<ComponentProps<"a">, "href"> & { to: string };
export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const go = useNavigate();
  return (
    <a role="link" tabIndex={0} {...rest} onKeyDown={onEnter(() => go(to))}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => { onClick?.(e); if (!e.defaultPrevented) go(to); }}>
      {children}
    </a>
  );
}

/** A link to another site. The demo never leaves its window, so it says where the link goes instead. */
export function Ext({ href, children, ...rest }: ComponentProps<"a">) {
  const tell = () => say(`In Nerve this opens ${(href ?? "another site").replace(/^https?:\/\/(www\.)?/, "").split(/[/?]/)[0]}. The demo stays in this window.`);
  const { target: _target, rel: _rel, onClick, ...keep } = rest;
  void _target; void _rel;
  return <a role="link" tabIndex={0} {...keep} onKeyDown={onEnter(tell)} onClick={(e) => { onClick?.(e); tell(); }}>{children}</a>;
}

/** Covers the demo's window only. Focus moves in, Escape closes, and focus goes back afterwards. */
export function Overlay({ onClose, children, ...rest }: ComponentProps<"div"> & { onClose?: () => void }) {
  const { root } = useContext(PlaceContext);
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const before = document.activeElement as HTMLElement | null;
    el.setAttribute("aria-label", el.querySelector("h1,h2,h3")?.textContent ?? "Dialog");
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>("input:not([type=hidden],[type=file]),textarea,select") ?? el).focus({ preventScroll: true });
    return () => { if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, [root]);
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") { e.stopPropagation(); close.current?.(); }
    if (e.key !== "Tab" || !box.current) return;
    const stops = [...box.current.querySelectorAll<HTMLElement>("a[tabindex],button:not(:disabled),input:not(:disabled),select,textarea")].filter((x) => x.offsetParent);
    const end = e.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus(); }
  }
  if (!root) return null;
  return createPortal(<div ref={box} role="dialog" aria-modal="true" tabIndex={-1} {...rest} onKeyDown={keys}>{children}</div>, root);
}

/** Loads what a page shows, and again whenever the demo's records change. Filters do not count as a change. */
export function useLoad(load: () => unknown) {
  useEffect(() => {
    void load();
    return useMain.subscribe((now, old) => {
      if (Object.entries(now.data).some(([key, value]) => key !== "kept" && value !== old.data[key as keyof typeof old.data])) void load();
    });
  }, [load]);
}

const useQuestion = create<{ text: string; answer: ((yes: boolean) => void) | null }>()(() => ({ text: "", answer: null }));
/** Asks inside the demo, where the real app uses the browser's own box. */
export const ask = (text: string) => new Promise<boolean>((answer) => useQuestion.setState({ text, answer }));
export function Question() {
  const { text, answer } = useQuestion();
  if (!answer) return null;
  const reply = (yes: boolean) => { useQuestion.setState({ answer: null }); answer(yes); };
  return (
    <Overlay onClose={() => reply(false)} className="absolute inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-[6px] border border-(--c-border) bg-(--c-card) p-5 shadow-lg">
        <h2 className="mb-2 text-base font-semibold text-(--c-foreground)">Please confirm</h2>
        <p className="text-sm text-(--c-muted-foreground)">{text}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => reply(false)} className="rounded-[12px] border border-(--c-border) px-4 py-2 text-sm text-(--c-muted-foreground) hover:bg-(--c-accent)">Cancel</button>
          <button type="button" autoFocus onClick={() => reply(true)} className="rounded-[12px] bg-(--c-primary) px-4 py-2 text-sm font-medium text-(--c-primary-foreground) hover:bg-(--c-brand-dark)">Yes, continue</button>
        </div>
      </div>
    </Overlay>
  );
}

export const notify = (text: string) => say(text, true);
export const toast = { success: (text: string) => say(text), error: (text: string) => say(text, true) };
export const getErrorMessage = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/** Hands the visitor a file made in this browser. */
export function saveFile(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
/** Some browsers refuse the clipboard. Say so instead of claiming it was copied. */
export const copyText = (text: string) => navigator.clipboard.writeText(text).catch(() => say("This browser did not allow copying.", true));

export function useAuth() {
  const profile = useMain(activeProfile)!;
  return { user: { id: profile.id, email: profile.email }, profile, role: profile.role, team: profile.team, loading: false };
}

const now = () => new Date().toISOString();
const free = (email: string, except = "") => {
  if (main().users.some((u) => u.id !== except && u.email.toLowerCase() === email.trim().toLowerCase())) throw new Error("Someone already uses that email address.");
};
const people = {
  refreshAll: async () => {},
  addUser: async ({ password, ...input }: CreateUserInput): Promise<AppUser> => {
    if (!/^\S+@\S+\.\S+$/.test(input.email.trim())) throw new Error("Enter a full email address.");
    if (password.length < 6) throw new Error("The password needs at least 6 characters.");
    free(input.email);
    const user: AppUser = { ...input, email: input.email.trim(), id: uid(), created_at: now(), updated_at: now() };
    edit((d) => ({ ...d, users: [...d.users, user] }));
    return user;
  },
  updateUser: async (id: string, { password: _password, ...patch }: UpdateUserInput) => {
    void _password;
    if (patch.email) free(patch.email, id);
    edit((d) => ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch, updated_at: now() } : u)) }));
  },
  deleteUser: async (id: string) => edit((d) => ({ ...d, users: d.users.filter((u) => u.id !== id) })),
  addTeam: async ({ name, color }: CreateTeamInput) => {
    if (main().teams.some((t) => t.name.toLowerCase() === name.toLowerCase())) throw new Error("A team with that name already exists.");
    edit((d) => ({ ...d, teams: [...d.teams, { id: uid(), name, color, isBuiltIn: false }] }));
  },
  deleteTeam: async (id: string) => edit((d) => ({ ...d, teams: d.teams.filter((t) => t.id !== id), users: d.users.map((u) => (u.team === id ? { ...u, team: null } : u)) })),
  deleteEntry: async (id: string) => edit((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) })),
};
export function useAppData() {
  const users = useMain((s) => s.data.users);
  const teams = useMain((s) => s.data.teams);
  const entries = useMain((s) => s.data.entries);
  return { users, teams, entries, loading: false, ...people };
}
