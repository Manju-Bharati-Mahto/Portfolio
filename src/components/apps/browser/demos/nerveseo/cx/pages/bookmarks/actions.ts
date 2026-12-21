import { edit, get, newId, nowIso, run } from "../../data/common";

/** Bookmarks belong to the signed-in person. Pressing again takes the bookmark away. */
export const toggleBookmarkAction = (_brand: string, input: { ticketId: string; messageId?: string | null; note?: string }) =>
  run(() => {
    const message = input.messageId ?? null, old = get().bookmarks.find((b) => b.ticket_id === input.ticketId && b.message_id === message);
    edit((d) => ({ ...d, bookmarks: old ? d.bookmarks.filter((b) => b.id !== old.id) : [{ id: newId(), ticket_id: input.ticketId, message_id: message, note: input.note?.trim() ?? "", created_at: nowIso() }, ...d.bookmarks] }));
    return { bookmarked: !old };
  });
export const bookmarkNoteAction = (_brand: string, id: string, note: string) => run(() => (edit((d) => ({ ...d, bookmarks: d.bookmarks.map((b) => (b.id === id ? { ...b, note: note.trim().slice(0, 500) } : b)) })), null));
export const deleteBookmarkAction = (_brand: string, id: string) => run(() => (edit((d) => ({ ...d, bookmarks: d.bookmarks.filter((b) => b.id !== id) })), null));
