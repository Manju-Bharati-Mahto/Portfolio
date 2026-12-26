/**
 * The shape of everything on the site that can be edited live: what each field holds,
 * how long it may be, and how to clean a value that came from outside. The server
 * cleans every save with this, the browser cleans everything it loads, and the
 * Site Content editor draws its forms from it.
 *
 * Kept free of path aliases so the tests can load it directly.
 */
import type { DemoId } from "../config/demos";

/* ── Types ───────────────────────────────────────────────────────────────── */

export interface Social {
  id: string;
  label: string;
  /** What people see, e.g. "@yourhandle" */
  handle: string;
  url: string;
}

export interface ProjectBrief {
  /** One sentence: what I did on it */
  did: string;
  /** Two to four results or features worth knowing */
  highlights: string[];
  /** The technical vocabulary, shown as tags */
  tech: string[];
}

export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  stack: string[];
  year: string;
  role: string;
  liveUrl: string;
  codeUrl: string;
  links?: { label: string; url: string }[];
  /** A working demo in the desktop's browser. Logins are in demos.ts. */
  demo?: DemoId;
  image?: string;
  brief: ProjectBrief;
}

export interface Credential {
  title: string;
  detail: string;
}

export interface Skill {
  name: string;
  /** Ids of the projects it was used in */
  projects: string[];
}

export interface SkillGroup {
  label: string;
  items: Skill[];
}

export interface Trait {
  name: string;
  detail: string;
  /** 1.0 to 7.9, the classic Windows Experience Index scale */
  score: number;
}

export const milestoneKinds = ["Work", "Education", "Award", "Project", "Life"] as const;
export interface Milestone {
  date: string;
  title: string;
  place: string;
  kind: (typeof milestoneKinds)[number];
  detail: string;
}

export interface Channel {
  id: string;
  platform: string;
  handle: string;
  url: string;
  audience?: string;
}

export interface ContentPiece {
  id: string;
  title: string;
  /** Must match a channel id */
  channel: string;
  format: string;
  date: string;
  url: string;
  youtubeId?: string;
}

export const noteColors = ["yellow", "blue", "green", "pink"] as const;
export interface GoalNote {
  heading: string;
  lines: string[];
  color: (typeof noteColors)[number];
}

/** A photo in a Media folder, with the story shown beside it. */
export interface MediaPhoto {
  id: string;
  /** An uploaded file ("media/…"), a file in /public ("/…"), or empty for a card without a picture */
  src: string;
  title: string;
  /** What happened, what we built, or what I learned */
  story: string;
}

/** A text document in a Media folder. */
export interface MediaNote {
  id: string;
  name: string;
  body: string;
}

export interface MediaFolder {
  id: string;
  name: string;
  /** One line under the folder's name */
  blurb: string;
  /** The photo shown on the folder; the first photo when empty */
  cover?: string;
  folders: MediaFolder[];
  photos: MediaPhoto[];
  notes: MediaNote[];
}

export const shelfIds = ["read", "reading", "queued"] as const;
export type ShelfId = (typeof shelfIds)[number];
export const shelves: { id: ShelfId; label: string }[] = [
  { id: "read", label: "Read" },
  { id: "reading", label: "Currently reading" },
  { id: "queued", label: "Queued" },
];

export interface Book {
  id: string;
  shelf: ShelfId;
  title: string;
  author: string;
  /** An uploaded cover, or empty for a plain one in the book's own colour */
  cover?: string;
  /** What the book is about */
  about: string;
  /** What I thought of it */
  review: string;
  /** 0 for no rating, otherwise 1 to 5 */
  rating: number;
  /** A PDF I'm allowed to share: an upload or an https address */
  file?: string;
  /** Where to find the book */
  link?: string;
}

/** The résumé: work first (with the projects done there), then other projects, then education. */
export interface Resume {
  pdfUrl: string;
  summary: string;
  experience: { role: string; org: string; place: string; date: string; points: string[]; projects: { name: string; tagline: string; points: string[] }[] }[];
  /** Startups, hackathons and personal projects */
  projects: { name: string; context: string; date: string; points: string[] }[];
  education: { degree: string; school: string; date: string; detail: string }[];
}

export interface SiteContent {
  name: string;
  role: string;
  location: string;
  avatar: string;
  email: string;
  siteUrl: string;
  seoDescription: string;
  socials: Social[];
  about: string;
  whyWindows7: string;
  projects: Project[];
  skills: SkillGroup[];
  traits: Trait[];
  journey: Milestone[];
  certifications: Credential[];
  media: MediaFolder;
  books: Book[];
  contentIntro: string;
  channels: Channel[];
  content: ContentPiece[];
  playlistUrl: string;
  desktopNote: { title: string; lines: string[] };
  goals: GoalNote[];
  resume: Resume;
  recycleBin: { id: string; name: string; note: string }[];
}

/* ── The schema ──────────────────────────────────────────────────────────── */

export type Field =
  | { t: "str"; max: number; long?: boolean; opt?: boolean; fixed?: boolean; hint?: string }
  | { t: "id"; opt?: boolean }
  | { t: "url"; opt?: boolean; hint?: string }
  | { t: "media"; opt?: boolean; accept: "image" | "pdf"; hint?: string }
  | { t: "num"; min: number; max: number; step: number }
  | { t: "enum"; of: readonly string[] }
  | { t: "list"; of: Field; max: number; hint?: string; opt?: boolean }
  | { t: "obj"; fields: Record<string, Field>; opt?: boolean }
  | { t: "lazy"; get: () => Field };

const str = (max = 200, more: Partial<Extract<Field, { t: "str" }>> = {}): Field => ({ t: "str", max, ...more });
const text = (max = 6000, more: Partial<Extract<Field, { t: "str" }>> = {}): Field => ({ t: "str", max, long: true, ...more });
const id = (opt = false): Field => ({ t: "id", opt });
const url = (opt = false, hint?: string): Field => ({ t: "url", opt, hint });
const list = (of: Field, max = 100, hint?: string): Field => ({ t: "list", of, max, hint });
const obj = (fields: Record<string, Field>, opt = false): Field => ({ t: "obj", fields, opt });

/** How each résumé bullet is written */
const XYZ = "Write each as: achieved X, by doing Y, in Z time.";

const photo = obj({ id: id(), src: { t: "media", accept: "image" }, title: str(160), story: text(3000) });
const note = obj({ id: id(), name: str(80), body: text(20000) });
const folder: Field = obj({
  id: id(),
  name: str(80),
  blurb: text(600),
  cover: { t: "media", opt: true, accept: "image" },
  folders: list({ t: "lazy", get: () => folder }, 60),
  photos: list(photo, 300),
  notes: list(note, 60),
});

export const schema = obj({
  name: str(80),
  role: str(120),
  location: str(120),
  avatar: { t: "media", accept: "image", hint: "Your photo for the Start menu. Empty shows a classic user tile." },
  email: str(120),
  siteUrl: url(false, "Your live address, e.g. https://yourname.com"),
  seoDescription: text(300, { hint: "Used in search results and link previews" }),
  socials: list(obj({ id: id(), label: str(40), handle: str(80), url: url() }), 20),
  about: text(12000, { hint: "About_Me.txt" }),
  whyWindows7: text(12000, { hint: "portfolio.txt" }),
  projects: list(
    obj({
      id: id(),
      demo: { t: "str", max: 40, opt: true, fixed: true },
      name: str(80),
      tagline: str(200),
      description: text(3000),
      stack: list(str(40), 30),
      year: str(40),
      role: str(80),
      brief: obj({ did: text(400), highlights: list(text(300), 6), tech: list(str(40), 24) }),
      liveUrl: url(),
      codeUrl: url(),
      links: { t: "list", of: obj({ label: str(60), url: url() }), max: 8, opt: true },
      image: { t: "media", opt: true, accept: "image" },
    }),
    40,
  ),
  skills: list(
    obj({ label: str(60), items: list(obj({ name: str(80), projects: list(str(48), 20, "The ids of the projects that use it, e.g. nerve, curo") }), 60) }),
    20,
  ),
  traits: list(obj({ name: str(60), detail: text(400), score: { t: "num", min: 1, max: 7.9, step: 0.1 } }), 20),
  journey: list(obj({ date: str(40), title: str(160), place: str(120), kind: { t: "enum", of: milestoneKinds }, detail: text(1500) }), 80),
  certifications: list(obj({ title: str(160), detail: text(400) }), 60),
  media: folder,
  books: list(
    obj({
      id: id(),
      shelf: { t: "enum", of: shelfIds },
      title: str(200),
      author: str(120),
      cover: { t: "media", opt: true, accept: "image" },
      about: text(3000),
      review: text(6000),
      rating: { t: "num", min: 0, max: 5, step: 1 },
      file: { t: "media", opt: true, accept: "pdf" },
      link: url(true),
    }),
    300,
  ),
  contentIntro: text(400),
  channels: list(obj({ id: id(), platform: str(40), handle: str(80), url: url(), audience: str(60, { opt: true }) }), 20),
  content: list(
    obj({ id: id(), title: str(160), channel: str(40), format: str(40), date: str(40), url: url(), youtubeId: str(20, { opt: true }) }),
    200,
  ),
  playlistUrl: url(false, "A YouTube or Spotify playlist for the Music tab"),
  desktopNote: obj({ title: str(80), lines: list(str(200), 12) }),
  goals: list(obj({ heading: str(80), color: { t: "enum", of: noteColors }, lines: list(str(300), 20) }), 12),
  resume: obj({
    pdfUrl: { t: "media", accept: "pdf" },
    summary: text(600),
    experience: list(
      obj({
        role: str(120),
        org: str(120),
        place: str(120),
        date: str(60),
        points: list(text(400), 8, XYZ),
        projects: list(obj({ name: str(80), tagline: str(200), points: list(text(400), 6, XYZ) }), 12),
      }),
      12,
    ),
    projects: list(obj({ name: str(80), context: str(160), date: str(60), points: list(text(400), 6, XYZ) }), 20),
    education: list(obj({ degree: str(160), school: str(160), date: str(60), detail: text(600) }), 6),
  }),
  recycleBin: list(obj({ id: id(), name: str(120), note: str(200) }), 30),
});

/* ── Cleaning ────────────────────────────────────────────────────────────── */

const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
/** An uploaded file: media/<folder>/<name>.<ext>, all lowercase */
export const MEDIA_PATH = /^media\/(?:[a-z0-9][a-z0-9-]{0,47}\/){1,6}[a-z0-9][a-z0-9-]{0,63}\.(?:jpg|png|webp|gif|pdf)$/;
const PUBLIC_PATH = /^\/(?!\/)[\w\-./%]{1,200}$/;

/** Letters, digits and dashes only, e.g. "Google I/O 2025" → "google-i-o-2025". */
export function slug(value: string, fallback = "item"): string {
  const s = value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  return s || fallback;
}

/** Plain text: no control characters other than tabs and line breaks. */
function plain(value: unknown, max: number, long: boolean): string {
  if (typeof value !== "string") return "";
  const s = value.replace(long ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, long ? "" : " ").replace(/\r\n?/g, "\n");
  return (long ? s : s.trim()).slice(0, max);
}

/** An address a link may point at: the web, an email, or a page on this site. */
export function safeUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const s = value.trim();
  if (!s || s.length > 1000) return "";
  if (PUBLIC_PATH.test(s) && !s.includes("..")) return s;
  if (!URL.canParse(s)) return "";
  const u = new URL(s);
  return u.protocol === "https:" || u.protocol === "http:" || u.protocol === "mailto:" ? s : "";
}

/** An uploaded file, a file in /public, or an https address. */
export function safeMedia(value: unknown, accept: "image" | "pdf"): string {
  if (typeof value !== "string") return "";
  const s = value.trim();
  if (MEDIA_PATH.test(s)) return (s.endsWith(".pdf") ? "pdf" : "image") === accept ? s : "";
  if (PUBLIC_PATH.test(s) && !s.includes("..")) return s;
  return URL.canParse(s) && new URL(s).protocol === "https:" && s.length <= 1000 ? s : "";
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** An empty value of the field's shape, for new list items and missing fields. */
export function blank(field: Field): unknown {
  switch (field.t) {
    case "str":
    case "id":
    case "url":
    case "media":
      return "";
    case "num":
      return field.min;
    case "enum":
      return field.of[0];
    case "list":
      return [];
    case "lazy":
      return blank(field.get());
    case "obj":
      return Object.fromEntries(Object.entries(field.fields).filter(([, f]) => !("opt" in f && f.opt)).map(([k, f]) => [k, blank(f)]));
  }
}

function cleanField(field: Field, value: unknown, depth: number, at: string): unknown {
  switch (field.t) {
    case "str":
      return plain(value, field.max, !!field.long);
    case "id": {
      const s = typeof value === "string" ? value.trim().toLowerCase() : "";
      return ID.test(s) ? s : slug(s, at);
    }
    case "url":
      return safeUrl(value);
    case "media":
      return safeMedia(value, field.accept);
    case "num": {
      const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
      if (!Number.isFinite(n)) return field.min;
      const stepped = Math.round(n / field.step) * field.step;
      return Math.min(field.max, Math.max(field.min, Number(stepped.toFixed(4))));
    }
    case "enum":
      return typeof value === "string" && field.of.includes(value) ? value : field.of[0];
    case "lazy":
      return depth > 6 ? undefined : cleanField(field.get(), value, depth + 1, at);
    case "list": {
      if (!Array.isArray(value)) return [];
      const out = value.slice(0, field.max).map((v, i) => cleanField(field.of, v, depth, `${at}-${i + 1}`)).filter((v) => v !== undefined);
      // Ids must be unique within a list, or links and keys would mix items up.
      const seen = new Set<string>();
      for (const item of out) {
        if (!isRecord(item) || typeof item.id !== "string") continue;
        let unique = item.id;
        for (let n = 2; seen.has(unique); n++) unique = `${item.id.slice(0, 44)}-${n}`;
        seen.add(unique);
        item.id = unique;
      }
      return out;
    }
    case "obj": {
      const source = isRecord(value) ? value : {};
      const out: Record<string, unknown> = {};
      for (const [key, f] of Object.entries(field.fields)) {
        const optional = "opt" in f && f.opt;
        if (optional && (source[key] === undefined || source[key] === null || source[key] === "")) continue;
        const v = cleanField(f, source[key], depth, f.t === "id" ? at : key);
        if (v === undefined || (optional && (v === "" || (Array.isArray(v) && v.length === 0)))) continue;
        out[key] = v;
      }
      return out;
    }
  }
}

/** Returns a copy holding only known fields, each within its limits. Never throws. */
export function cleanContent(value: unknown): SiteContent {
  return cleanField(schema, value, 0, "item") as SiteContent;
}

/** Every uploaded file the content points at. */
export function mediaRefs(content: SiteContent): Set<string> {
  const refs = new Set<string>();
  const walk = (v: unknown) => {
    if (typeof v === "string") {
      if (MEDIA_PATH.test(v)) refs.add(v);
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (isRecord(v)) Object.values(v).forEach(walk);
  };
  walk(content);
  return refs;
}

/** The folder at a path of ids under the Media root, e.g. ["hackathons", "gdg"]. */
export function folderAt(root: MediaFolder, path: string[]): MediaFolder | undefined {
  let at: MediaFolder | undefined = root;
  for (const part of path) at = at?.folders.find((f) => f.id === part);
  return at;
}

/** A short random id for new photos, folders and files. */
export function newId(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return `${slug(prefix, "item").slice(0, 24)}-${[...bytes].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 8)}`;
}

/** Book list order on a shelf: as entered. */
export const shelfOf = (books: Book[], shelf: ShelfId) => books.filter((b) => b.shelf === shelf);
