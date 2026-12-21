import type { CxMention } from "@/lib/demos/nerveseo-cx";
import { AppError, edit, get, logged, run } from "../../data/common";
import { change, ticketsFrom } from "../../data/listening";
import { getTicket, type MessageRow } from "../../model/inbox/store";

/** Makes a ticket from a listening mention. One that already has a ticket gives that ticket back. */
export const createTicketFromMentionAction = (_brand: string, mentionId: string) =>
  run(() => {
    const { made } = change((d) => { const r = ticketsFrom(d, [mentionId]); return { data: r.data, made: r.made }; });
    if (!made.length) throw new AppError("Mention not found.");
    return { id: made[0].ticketId, number: made[0].number, existing: made[0].existing };
  });
export const mentionStatusAction = (_brand: string, ids: string[], status: CxMention["status"]) =>
  run(() => {
    edit((d) => logged({ ...d, mentions: d.mentions.map((m) => (ids.includes(m.id) ? { ...m, status } : m)) }, "Listening", `Marked mentions as ${status}`, `${ids.length} mention${ids.length === 1 ? "" : "s"}`));
    return ids.length;
  });
export const mentionSentimentAction = (_brand: string, id: string, sentiment: CxMention["sentiment"]) => run(() => (edit((d) => ({ ...d, mentions: d.mentions.map((m) => (m.id === id ? { ...m, sentiment } : m)) })), null));

export type ThreadMessage = Pick<MessageRow, "id" | "direction" | "author_name" | "body" | "attachments" | "created_at" | "delivery">;
export const ticketThreadAction = (_brand: string, ticketId: string) =>
  run((): { messages: ThreadMessage[]; subject: string } => {
    const t = getTicket(get(), ticketId);
    if (!t) throw new AppError("Ticket not found.");
    return { subject: t.ticket.subject, messages: t.messages.slice(-50) };
  });
