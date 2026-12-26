import { create, type StoreApi, type UseBoundStore } from "zustand";
import { bundled, portfolio, showContent } from "@/config/portfolio.data";
import { cleanContent, MEDIA_PATH, mediaRefs, type SiteContent } from "@/lib/content";

/**
 * The site's content as this browser sees it: the live copy for visitors, and for
 * the signed-in owner, their unsaved edits on top. Whatever is current is copied
 * into `portfolio`, so every window reads it without knowing any of this.
 */
type Status = "idle" | "saving" | "saved" | "error";

interface ContentState {
  live: SiteContent;
  /** The live copy's version; null until it loads */
  version: string | null;
  /** The owner's edits, or null when there are none */
  draft: SiteContent | null;
  /** Photos and PDFs added since the last save, by the name they will be saved under */
  pending: Record<string, Blob>;
  /** The signed-in owner's GitHub login */
  owner: string | null;
  canSave: boolean;
  status: Status;
  message: string;
  /** Goes up whenever windows should draw again with new content */
  rev: number;

  load: (fresh?: boolean) => Promise<void>;
  checkOwner: () => Promise<void>;
  edit: (change: (draft: SiteContent) => void) => void;
  attach: (path: string, file: Blob) => void;
  save: () => Promise<void>;
  discard: () => void;
  signOut: () => Promise<void>;
}

const same = (a: SiteContent, b: SiteContent) => JSON.stringify(a) === JSON.stringify(b);

let redraw: ReturnType<typeof setTimeout> | undefined;

// One store for the page's whole life. While developing, a save rewrites site.json and
// reloads the modules that import it; a new store would forget who is signed in.
const shared = globalThis as { __contentStore?: UseBoundStore<StoreApi<ContentState>> };

export const useContent = (shared.__contentStore ??= create<ContentState>()((set, get) => {
  /** Shows `content` everywhere. Windows redraw now, or shortly after typing stops. */
  const show = (content: SiteContent, soon = false) => {
    showContent(content);
    clearTimeout(redraw);
    if (soon) redraw = setTimeout(() => set((s) => ({ rev: s.rev + 1 })), 500);
    else set((s) => ({ rev: s.rev + 1 }));
  };

  return {
    live: bundled,
    version: null,
    draft: null,
    pending: {},
    owner: null,
    canSave: false,
    status: "idle",
    message: "",
    rev: 0,

    load: async (fresh = false) => {
      try {
        const response = await fetch(`/api/content${fresh ? "?fresh=1" : ""}`, { cache: fresh ? "no-store" : "default", signal: AbortSignal.timeout(10_000) });
        if (!response.ok) return;
        const body = (await response.json()) as { version: string; content: unknown };
        const live = cleanContent(body.content);
        const changed = !same(live, get().live);
        set({ live, version: body.version });
        if (changed && !get().draft) show(live);
      } catch {
        // Offline or the server is down: the copy built into the site stays up.
      }
    },

    checkOwner: async () => {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        const me = (await response.json()) as { owner: string | null; canSave: boolean };
        set({ owner: me.owner, canSave: me.canSave });
        await get().load(!!me.owner);
      } catch {
        set({ owner: null, canSave: false });
        await get().load();
      }
    },

    edit: (change) => {
      const { owner, draft, live } = get();
      if (!owner) return;
      const next = structuredClone(draft ?? live);
      change(next);
      set({ draft: next, status: "idle", message: "" });
      show(next, true);
    },

    attach: (path, file) => {
      if (!MEDIA_PATH.test(path)) return;
      set((s) => ({ pending: { ...s.pending, [path]: file } }));
    },

    save: async () => {
      const { draft, version, pending, status } = get();
      if (!draft || status === "saving") return;
      if (!version) return set({ status: "error", message: "The live content hasn't loaded yet. Try again in a moment." });
      set({ status: "saving", message: "Saving…" });
      try {
        const used = mediaRefs(draft);
        const uploads: Record<string, string> = {};
        const files = Object.entries(pending).filter(([path]) => used.has(path));
        for (const [i, [path, file]] of files.entries()) {
          set({ message: `Uploading ${i + 1} of ${files.length}…` });
          const response = await fetch(`/api/admin/upload?path=${encodeURIComponent(path)}`, { method: "POST", body: file, headers: { "Content-Type": file.type || "application/octet-stream" } });
          const body = (await response.json()) as { ref?: string; error?: string };
          if (!response.ok || !body.ref) throw new Error(body.error ?? "Couldn't upload a file.");
          uploads[path] = body.ref;
        }
        set({ message: "Saving…" });
        const response = await fetch("/api/admin/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base: version, content: draft, uploads }),
        });
        const body = (await response.json()) as { version?: string; content?: unknown; error?: string };
        if (!response.ok || !body.version) throw new Error(body.error ?? "Couldn't save.");
        const live = cleanContent(body.content);
        set({ live, version: body.version, draft: null, pending: {}, status: "saved", message: "Saved. Everyone sees it within a few seconds." });
        show(live);
      } catch (error) {
        set({ status: "error", message: error instanceof Error ? error.message : "Couldn't save." });
      }
    },

    discard: () => {
      set({ draft: null, pending: {}, status: "idle", message: "" });
      show(get().live);
    },

    signOut: async () => {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      const { live } = get();
      set({ owner: null, canSave: false, draft: null, pending: {}, status: "idle", message: "" });
      show(live);
    },
  };
}));

export const selectDirty = (s: ContentState) => s.draft !== null;

/* ── Where a picture or PDF can be fetched ───────────────────────────────── */

const local = new Map<Blob, string>();

/** The address for a photo or PDF: from this browser if it was just added, else from the site. */
export function mediaUrl(ref: string | undefined): string {
  if (!ref) return "";
  const pendingFile = useContent.getState().pending[ref];
  if (pendingFile) {
    let address = local.get(pendingFile);
    if (!address) local.set(pendingFile, (address = URL.createObjectURL(pendingFile)));
    return address;
  }
  if (MEDIA_PATH.test(ref)) return `/api/media/${ref}`;
  return ref;
}

/** Content as it is now, for code that runs outside React. */
export const current = () => portfolio;
