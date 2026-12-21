import type { CxData } from "../../store";

/** What the visitor bookmarked on one ticket: the ticket itself, single messages, or both. */
export function ticketBookmarks(d: CxData, ticketId: string) {
  const rows = d.bookmarks.filter((b) => b.ticket_id === ticketId);
  return { ticket: rows.some((b) => !b.message_id), messages: rows.flatMap((b) => (b.message_id ? [b.message_id] : [])) };
}
