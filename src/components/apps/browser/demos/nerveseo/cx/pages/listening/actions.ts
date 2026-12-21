import type { Mood } from "@/lib/demos/nerveseo-cx";
import { AppError, edit, get, logged, newId, nowIso, run } from "../../data/common";
import { change, fetchMentions, slice, ticketsFrom, writer } from "../../data/listening";
import { INTENTS } from "../../model/listening/sources";

/** Every action keeps the real app's shape: the organisation first, then what it is about. The demo has one organisation. */

export const fetchNowAction = async (_brand: string) =>
  run(() => {
    if (!get().topics.some((t) => t.active)) throw new AppError("Activate a topic first.");
    const { found, sources } = change((d) => fetchMentions(d));
    return { found, sources };
  });

export const bulkMentionsAction = async (_brand: string, ids: string[], op: "read" | "new" | "ignored" | "actioned" | "tag" | "untag", tag?: string) =>
  run(() => {
    const label = tag?.trim().toLowerCase();
    if ((op === "tag" || op === "untag") && !label) throw new AppError("Write a tag first.");
    const chosen = new Set(ids);
    edit((d) =>
      logged(
        { ...d, mentions: d.mentions.map((m) => (!chosen.has(m.id) ? m : op === "tag" ? { ...m, tags: [...new Set([...m.tags, label!])] } : op === "untag" ? { ...m, tags: m.tags.filter((t) => t !== label) } : { ...m, status: op })) },
        "Listening", op === "tag" ? `Tagged mentions “${label}”` : op === "untag" ? `Removed the tag “${label}”` : `Marked mentions as ${op === "new" ? "unread" : op}`, `${ids.length} ${ids.length === 1 ? "mention" : "mentions"}`, "/cx/listening/platforms",
      ),
    );
    return { count: ids.length };
  });

/** A person's own judgement of a mention. Looking at it also marks it as read. */
export const labelMentionAction = async (_brand: string, id: string, p: { sentiment?: string; intent?: string }) =>
  run(() => {
    if (p.intent && !(p.intent in INTENTS)) throw new AppError("Unknown intent.");
    edit((d) => ({ ...d, mentions: d.mentions.map((m) => (m.id === id ? { ...m, sentiment: (p.sentiment as Mood) ?? m.sentiment, intent: p.intent ?? m.intent, status: m.status === "new" ? "read" : m.status } : m)) }));
    return null;
  });

export const createTicketAction = async (_brand: string, mentionId: string) =>
  run(() => {
    const { made } = change((d) => ticketsFrom(d, [mentionId]));
    if (!made[0]) throw new AppError("Mention not found.");
    return made[0];
  });
export const createTicketsAction = async (_brand: string, ids: string[]) =>
  run(() => {
    const { made } = change((d) => ticketsFrom(d, ids));
    const existing = made.filter((m) => m.existing).length;
    return { created: made.length - existing, existing, failed: ids.length - made.length };
  });

/** Likes are kept in the demo only. */
export const likeAction = async (_brand: string, target: { mentionId?: string; ticketId?: string }) =>
  run(() => {
    const id = target.mentionId ?? target.ticketId ?? "";
    edit((d) => slice(d, { liked: [...new Set([...d.listening.liked, id])] }));
    return { as: get().brand.name };
  });

/** A reply also opens the ticket, so the conversation can go on in the inbox. Nobody outside receives it. */
export const replyMentionAction = async (_brand: string, mentionId: string, text: string) =>
  run(() => {
    const body = text.trim();
    if (!body) throw new AppError("Write a reply first.");
    const { ticketId, number } = change((d) => {
      const { data, made } = ticketsFrom(d, [mentionId]);
      if (!made[0]) throw new AppError("Mention not found.");
      const at = nowIso();
      const id = made[0].ticketId;
      return {
        ...made[0],
        data: {
          ...data,
          messages: [...data.messages, { id: newId(), ticket_id: id, direction: "out" as const, author_name: writer(), author_user_id: d.me, body, attachments: [], created_at: at }],
          tickets: data.tickets.map((t) => (t.id === id ? { ...t, status: t.status === "new" ? "open" : t.status, assignee_id: t.assignee_id ?? d.me, first_response_at: t.first_response_at ?? at, queued_at: null, updated_at: at } : t)),
        },
      };
    });
    return { as: get().brand.name, ticketId, number };
  });

/** The real app asks an AI model to score the mood again. The demo keeps the moods it has. */
export const rescoreNowAction = async (_brand: string) =>
  run(() => {
    const n = get().mentions.filter((m) => m.status === "new").length;
    edit((d) => logged(d, "Listening", "Scored sentiment again", `${n} mentions, no change in the demo`));
    return { jobId: newId(), count: n };
  });
