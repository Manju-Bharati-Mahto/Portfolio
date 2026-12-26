/**
 * The Books folder reads public/books/books.json. The live copy is fetched from GitHub,
 * so editing that one file updates every visitor's folder within about five minutes,
 * without rebuilding the site. Everything in it is checked before use.
 */

export const shelves = [
  { id: "read", label: "Read" },
  { id: "reading", label: "Currently reading" },
  { id: "queued", label: "Queued" },
] as const;
export type ShelfId = (typeof shelves)[number]["id"];

export interface Book {
  /** Stable within its shelf: shelf and position */
  id: string;
  shelf: ShelfId;
  title: string;
  author: string;
  /** A line or two in my own words */
  note: string;
  /** Cover image: a path in public/books/ or an https address */
  cover: string;
  /** A PDF to read in the folder: a path in public/books/ or an https address */
  file: string;
  /** Where to find the book, e.g. its page on Open Library */
  link: string;
}

const MAX_BOOKS = 200;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Only addresses that can't run script: https, or a file inside this site's books folder. */
export function safeAddress(v: unknown): string {
  const s = text(v, 500);
  if (!s) return "";
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s;
  const path = s.replace(/^\/?books\//, "");
  return /^[\w\-. ()]+(\/[\w\-. ()]+)*$/.test(path) && !path.split("/").includes("..") ? `books/${path}` : "";
}

/** Turns whatever books.json holds into clean shelves. Anything malformed is skipped, never thrown. */
export function readShelves(raw: unknown): Book[] {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const books: Book[] = [];
  for (const { id: shelf } of shelves) {
    const list = Array.isArray(data[shelf]) ? (data[shelf] as unknown[]) : [];
    list.forEach((entry, i) => {
      if (books.length >= MAX_BOOKS || !entry || typeof entry !== "object") return;
      const b = entry as Record<string, unknown>;
      const title = text(b.title, 160);
      if (!title) return;
      books.push({ id: `${shelf}-${i}`, shelf, title, author: text(b.author, 120), note: text(b.note, 600), cover: safeAddress(b.cover), file: safeAddress(b.file), link: safeAddress(b.link) });
    });
  }
  return books;
}

/** A books/ path is read from wherever books.json came from; an https address is used as it is. */
export function resolve(address: string, base: string): string {
  if (!address || address.startsWith("https://")) return address;
  return new URL(address, base.endsWith("/") ? base : `${base}/`).toString();
}
