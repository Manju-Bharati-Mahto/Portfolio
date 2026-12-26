"use client";

import { newId, shelves, type ShelfId } from "@/lib/content";
import { useContent } from "@/store/useContent";
import { useWindowStore } from "@/store/useWindowStore";
import { BookCover } from "./shared/BookCover";
import { ExplorerLayout } from "./shared/ExplorerLayout";

const emptyShelf: Record<ShelfId, string> = {
  read: "No books here yet.",
  reading: "Not reading anything right now.",
  queued: "Nothing queued yet.",
};

/** The Books folder: Read, Currently reading and Queued. Each book opens with my take on it. */
export default function BooksFolder() {
  const books = useContent((s) => (s.draft ?? s.live).books);
  const owner = useContent((s) => !!s.owner);
  const { open } = useWindowStore.getState();
  const view = (id: string, title: string) => open("photos", { param: `book:${id}`, title: `${title} - Windows Photo Viewer` });

  const add = (shelf: ShelfId) => {
    const title = window.prompt("The book's title")?.trim();
    if (!title) return;
    const id = newId(title);
    useContent.getState().edit((c) => void c.books.push({ id, shelf, title: title.slice(0, 200), author: "", about: "", review: "", rating: 0 }));
    view(id, title);
  };

  return (
    <ExplorerLayout
      app="books"
      crumbs={["Libraries", "Documents", "Books"]}
      openLabel="Open"
      empty="This folder is empty."
      groups={shelves.map((s) => ({ ...s, empty: emptyShelf[s.id] }))}
      actions={owner ? shelves.map((s) => ({ label: `Add to ${s.label}`, run: () => add(s.id) })) : []}
      items={books.map((book) => ({
        id: book.id,
        name: book.title,
        group: book.shelf,
        type: [book.author && `by ${book.author}`, shelves.find((s) => s.id === book.shelf)?.label].filter(Boolean).join(" · "),
        line: [book.author && `by ${book.author}`, book.review || book.about].filter(Boolean).join(". "),
        meta: [book.rating ? "★".repeat(book.rating) : "", book.file ? "PDF inside" : ""].filter(Boolean).join(" · ") || undefined,
        thumb: (size) => <BookCover book={book} size={size} />,
        onOpen: () => view(book.id, book.title),
      }))}
    />
  );
}
