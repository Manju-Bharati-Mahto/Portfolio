"use client";

import { useEffect } from "react";
import { selectDirty, useContent } from "@/store/useContent";
import { useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";
import { Panel } from "./TrayFlyouts";

const signedIn = () => document.cookie.split("; ").includes("portfolio_editor=1");

const results: Record<string, { heading: string; message: string; kind: "info" | "error" }> = {
  on: {
    kind: "info",
    heading: "You're signed in, and can edit the site.",
    message:
      "Media and Books now have buttons to add folders, photos, text files and books. Click any photo to write its story, type straight into the text files, and use Site Content (the pencil by the clock) for everything else. Nobody sees a change until you click Save.",
  },
  denied: { kind: "error", heading: "Only the site's owner can sign in here.", message: "That GitHub account isn't the one this site belongs to." },
  failed: { kind: "error", heading: "Signing in didn't work.", message: "Try Switch user again in a moment." },
  unavailable: { kind: "error", heading: "Editing isn't set up on this site yet.", message: "The README explains the settings it needs." },
};

/** What signing in came back with (?editor=…), read once and then taken out of the address. */
let signInResult: string | null | undefined;
function takeSignInResult(): string | null {
  if (signInResult === undefined) {
    const url = new URL(window.location.href);
    signInResult = url.searchParams.get("editor");
    if (signInResult !== null) {
      url.searchParams.delete("editor");
      window.history.replaceState(null, "", url);
    }
  }
  return signInResult;
}

/** Loads the live content, and looks after the owner's session and unsaved edits. */
export function LiveContent() {
  useEffect(() => {
    const { load, checkOwner } = useContent.getState();
    const result = takeSignInResult();
    if (signedIn() || result === "on") void checkOwner();
    else void load();
    const shown = result && results[result];
    if (shown) {
      const timer = setTimeout(() => {
        signInResult = null;
        useWindowStore.getState().openDialog(shown.kind === "info" ? "Signed in" : "Switch user", { ...shown, buttons: [{ label: "OK" }] });
      }, 600);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && useContent.getState().owner) {
        e.preventDefault();
        void useContent.getState().save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (useContent.getState().draft) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, []);

  return null;
}

function Pencil() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M11.3 1.7l3 3-8.6 8.6-3.8.8.8-3.8z" fill="#f3c74f" stroke="currentColor" strokeWidth="1" />
      <path d="M10 3l3 3" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** The pencil by the clock, shown only to the signed-in owner. */
export function OwnerTrayButton() {
  const owner = useContent((s) => s.owner);
  const dirty = useContent(selectDirty);
  const open = useSystemStore((s) => s.flyout === "editor");
  if (!owner) return null;
  const label = dirty ? "Editing: unsaved changes" : "Editing";
  return (
    <button className="tray relative" aria-label={label} title={label} aria-expanded={open} data-flyout onClick={() => useSystemStore.getState().toggleFlyout("editor")}>
      <Pencil />
      {dirty && <span className="absolute right-[3px] top-[5px] size-[7px] rounded-full border border-white/80 bg-[#e8a530]" aria-hidden="true" />}
    </button>
  );
}

/** Save, discard, the Site Content editor and signing out. */
export function EditorPanel() {
  const owner = useContent((s) => s.owner);
  const dirty = useContent(selectDirty);
  const canSave = useContent((s) => s.canSave);
  const status = useContent((s) => s.status);
  const message = useContent((s) => s.message);
  const pending = useContent((s) => Object.keys(s.pending).length);
  const { save, discard, signOut } = useContent.getState();
  const close = () => useSystemStore.getState().setFlyout(null);

  const line = message || (dirty ? `You have unsaved changes${pending ? `, including ${pending} new ${pending === 1 ? "file" : "files"}` : ""}.` : "Everything is saved.");
  return (
    <Panel label="Editing" className="right-24 w-72 max-md:right-2">
      <div className="p-3">
        <p className="text-[13px] text-heading">Editing as {owner}</p>
        <p className={`mt-1 leading-snug ${status === "error" ? "text-[#b3261e]" : "text-[#4c607a]"}`} role="status">{line}</p>
        {!canSave && <p className="mt-1 leading-snug text-[#b3261e]">Saving isn&apos;t set up on this site, so changes stay in this browser. The README lists the settings it needs.</p>}
        <div className="mt-3 flex gap-2">
          <button className="btn btn-default flex-1" disabled={!dirty || !canSave || status === "saving"} onClick={() => void save()}>Save</button>
          <button className="btn flex-1" disabled={!dirty || status === "saving"} onClick={discard}>Discard</button>
        </div>
        <p className="mt-1 text-[#6d7f95]">Ctrl+S saves from anywhere.</p>
      </div>
      <div className="border-t border-[#d9e3ef] p-1">
        <button className="item w-full px-2 py-1.5 text-left" onClick={() => { close(); useWindowStore.getState().open("editor", { max: true }); }}>Edit site content…</button>
        <button className="item w-full px-2 py-1.5 text-left" onClick={() => { close(); useWindowStore.getState().open("hobbies"); }}>Media and photos…</button>
        <button className="item w-full px-2 py-1.5 text-left" onClick={() => { close(); useWindowStore.getState().open("books"); }}>Books…</button>
        <button
          className="item w-full px-2 py-1.5 text-left"
          onClick={() => {
            if (dirty && !window.confirm("Sign out and lose your unsaved changes?")) return;
            close();
            void signOut();
          }}
        >
          Sign out
        </button>
      </div>
    </Panel>
  );
}
