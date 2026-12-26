"use client";

import { useEffect, useState } from "react";
import { portfolio } from "@/config/portfolio.data";
import { visit } from "@/lib/actions";
import { readShelves, resolve, shelves, type Book, type ShelfId } from "@/lib/books";
import { useWindowStore } from "@/store/useWindowStore";
import { ExplorerLayout } from "./shared/ExplorerLayout";

const emptyShelf: Record<ShelfId, string> = {
  read: "No books here yet.",
  reading: "Not reading anything right now.",
  queued: "Nothing queued yet.",
};

/**
 * The live list on GitHub first, so an edit there shows up for everyone, then the
 * site's own copy. While developing, the local file comes first so edits show at once.
 */
async function loadBooks(signal: AbortSignal): Promise<{ books: Book[]; base: string }> {
  const local = `${window.location.origin}/`;
  const live = portfolio.booksSource;
  const sources = !live ? [local] : process.env.NODE_ENV === "development" ? [local, live] : [live, local];
  for (const base of sources) {
    try {
      const response = await fetch(new URL("books/books.json", base), { cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]) });
      if (response.ok) return { books: readShelves(await response.json()), base };
    } catch {
      if (signal.aborted) throw new Error("closed");
    }
  }
  return { books: [], base: local };
}

/** A plain cover in the book's own colour, for books without a cover image. */
function Cover({ book, size, base }: { book: Book; size: number; base: string }) {
  const w = Math.round(size * 0.72);
  if (book.cover)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={resolve(book.cover, base)} alt="" loading="lazy" className="border border-black/25 object-cover shadow-[1px_1px_3px_rgba(0,0,0,0.3)]" style={{ width: w, height: size }} />;
  const hue = [...book.title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      aria-hidden="true"
      className="flex flex-col justify-between rounded-r-[3px] border border-black/30 p-[8%] text-left font-serif leading-tight text-white shadow-[1px_1px_3px_rgba(0,0,0,0.35),inset_3px_0_0_rgba(0,0,0,0.25)]"
      style={{ width: w, height: size, background: `linear-gradient(160deg, hsl(${hue} 42% 46%), hsl(${hue} 48% 26%))`, fontSize: Math.max(7, size / 9) }}
    >
      <span className="line-clamp-4 break-words">{size >= 64 ? book.title : book.title[0]}</span>
      {size >= 64 && <span className="truncate opacity-80" style={{ fontSize: Math.max(6, size / 12) }}>{book.author}</span>}
    </span>
  );
}

export default function BooksFolder() {
  const [shelf, setShelf] = useState<{ books: Book[]; base: string } | null>(null);
  const { open, openDialog } = useWindowStore.getState();

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(controller.signal).then(setShelf, () => {});
    return () => controller.abort();
  }, []);

  const openBook = (book: Book, base: string) => {
    if (book.file) return open("reader", { param: resolve(book.file, base), title: `${book.title} - Reader`, max: true });
    const link = resolve(book.link, base);
    openDialog(book.title, {
      kind: "info",
      heading: book.author ? `${book.title}, by ${book.author}` : book.title,
      message: book.note || "No notes on this one yet.",
      buttons: [...(link ? [{ label: "Find the book", action: () => visit(book.title, link) }] : []), { label: "OK" }],
    });
  };

  return (
    <ExplorerLayout
      app="books"
      crumbs={["Libraries", "Documents", "Books"]}
      openLabel="Open"
      empty={shelf ? "This folder is empty." : "Opening Books…"}
      groups={shelf ? shelves.map((s) => ({ ...s, empty: emptyShelf[s.id] })) : undefined}
      items={(shelf?.books ?? []).map((book) => ({
        id: book.id,
        name: book.title,
        group: book.shelf,
        type: [book.author && `by ${book.author}`, shelves.find((s) => s.id === book.shelf)?.label].filter(Boolean).join(" · "),
        line: [book.author && `by ${book.author}`, book.note].filter(Boolean).join(". "),
        meta: book.file ? "PDF: opens here" : undefined,
        thumb: (size) => <Cover book={book} size={size} base={shelf!.base} />,
        onOpen: () => openBook(book, shelf!.base),
      }))}
    />
  );
}
