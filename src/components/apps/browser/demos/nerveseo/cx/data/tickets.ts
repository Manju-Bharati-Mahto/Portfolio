import { addReply, isDone, patchTicket, slaDue, type CxMessage, type CxNotice, type CxTask, type CxTicket, type Priority } from "@/lib/demos/nerveseo-cx";
import { crmLabel, findMentions, isCrmStatus, isTicketLocked, type CrmStatus } from "../model/inbox/model";
import type { Attachment, TicketPatch } from "../model/inbox/store";
import type { InboxSlice } from "../slices/inbox";
import type { CxData } from "../store";
import { AppError, agentName, get, logged, me, newId, nowIso } from "./common";
import { logEvent } from "./events";

export const withInbox = (d: CxData, patch: Partial<InboxSlice>): CxData => ({ ...d, inbox: { ...d.inbox, ...patch } });
export const ticketOr = (id: string, d: CxData = get()): CxTicket => {
  const t = d.tickets.find((x) => x.id === id);
  if (!t) throw new AppError("Ticket not found.");
  return t;
};
export const filesOf = (ids: string[] = []): Attachment[] => get().inbox.files.filter((f) => ids.includes(f.id));
export const note = (d: CxData, ticketId: string, body: string, attachments: Attachment[] = []): CxData => {
  const at = nowIso(), message: CxMessage = { id: newId(), ticket_id: ticketId, direction: "note", author_name: me(d).name, author_user_id: d.me, body, attachments, created_at: at };
  return { ...d, messages: [...d.messages, message], tickets: d.tickets.map((t) => (t.id === ticketId ? { ...t, updated_at: at } : t)) };
};
/** Tells a teammate. Only the signed-in person's notices can be seen in the demo, so others' are not kept. */
export const tell = (d: CxData, to: string | null, n: Pick<CxNotice, "title" | "body" | "link" | "kind">): CxData => (to === d.me ? { ...d, notices: [{ ...n, id: newId(), severity: "info", created_at: nowIso(), read: false }, ...d.notices] } : d);
const openChildren = (d: CxData, id: string) => d.tickets.filter((t) => t.parent_id === id && !isDone(t));

export const newTask = (d: CxData, t: Partial<CxTask> & Pick<CxTask, "title">): CxTask => ({
  id: newId(), number: Math.max(0, ...d.tasks.map((k) => k.number)) + 1, description: "", status: "open", priority: "normal", due_at: null, remind_minutes: 60, assignee_id: null, ticket_id: null, classification_path: "",
  created_by: me(d).name, created_at: nowIso(), updated_at: nowIso(), completed_at: null, source: "manual", handoff_note: "", comments: [], ...t,
});
/** A ticket given to a teammate gives them a task too. It settles when they answer or the ticket moves on. */
export function handOff(d: CxData, ids: string[], to: string | null, text = ""): CxData {
  const now = nowIso();
  const settled = { ...d, tasks: d.tasks.map((k) => (k.source === "handoff" && ids.includes(k.ticket_id ?? "") && !k.completed_at && k.assignee_id !== to ? { ...k, status: "done" as const, completed_at: now, updated_at: now } : k)) };
  if (!to || to === d.me) return settled;
  return ids.reduce((x, id) => {
    const t = x.tickets.find((k) => k.id === id);
    if (!t || isDone(t) || x.tasks.some((k) => k.source === "handoff" && k.ticket_id === id && !k.completed_at)) return x;
    return { ...x, tasks: [newTask(x, { title: `Ticket #${t.number}: ${t.subject}`, ticket_id: id, assignee_id: to, priority: t.priority, source: "handoff", handoff_note: text.trim() }), ...x.tasks] };
  }, settled);
}

/** What a change says in the ticket's history. */
const said = (d: CxData, p: TicketPatch) =>
  [
    p.status && `status → ${crmLabel(p.status)}`, p.priority && `priority → ${p.priority}`, "assignee_id" in p && (p.assignee_id ? `assigned to ${agentName(d, p.assignee_id)}` : "unassigned"), p.sentiment && `sentiment → ${p.sentiment}`, "severity" in p && `severity → ${p.severity ?? "none"}`, "team" in p && `team → ${p.team ?? "none"}`,
    p.tags && `tags → ${p.tags.join(", ") || "none"}`, p.addTags?.length && `added ${p.addTags.join(", ")}`, p.removeTags?.length && `removed ${p.removeTags.join(", ")}`, p.subject && `subject → ${p.subject}`, "csat" in p && `rating → ${p.csat ?? "none"}`,
  ].filter(Boolean).join(", ");

/** One change to many tickets, with its line in each history. */
export function updateTickets(d: CxData, ids: string[], patch: TicketPatch): CxData {
  const set = new Set(ids), now = nowIso(), who = me(d).name;
  if (patch.status && (!isCrmStatus(patch.status) || patch.status === "assigned" || patch.status === "responded")) throw new AppError("Invalid status.");
  if (patch.assignee_id && !d.agents.some((a) => a.id === patch.assignee_id)) throw new AppError("That agent is not on this brand.");
  if (patch.status && ["solved", "closed", "ignored"].includes(patch.status))
    for (const t of d.tickets) {
      const kids = set.has(t.id) ? openChildren(d, t.id).filter((k) => !set.has(k.id)).length : 0;
      if (kids) throw new AppError(`#${t.number} stays open until its ${kids} child ticket${kids > 1 ? "s are" : " is"} closed.`);
    }
  const detail = said(d, patch);
  const kind = patch.status ? "status" : "assignee_id" in patch ? "assigned" : patch.tags || patch.addTags || patch.removeTags ? "tags" : "update";
  let next: CxData = { ...d, tickets: d.tickets.map((t) => (set.has(t.id) ? { ...patchTicket(t, patch, now), ...(patch.assignee_id ? { queued_at: t.queued_at } : {}) } : t)) };
  for (const id of set) next = logEvent(next, id, who, kind, detail);
  if ("assignee_id" in patch) next = handOff(next, [...set], patch.assignee_id ?? null);
  if (patch.status && ["solved", "closed", "ignored"].includes(patch.status)) next = { ...next, tasks: next.tasks.map((k) => (k.source === "handoff" && set.has(k.ticket_id ?? "") && !k.completed_at ? { ...k, status: "done", completed_at: now, updated_at: now } : k)) };
  const numbers = d.tickets.filter((t) => set.has(t.id)).map((t) => `#${t.number}`);
  return logged(next, "Tickets", patch.status ? "Changed a ticket's status" : "assignee_id" in patch ? "Assigned a ticket" : "Changed a ticket", `${numbers.slice(0, 5).join(", ")}${numbers.length > 5 ? ` and ${numbers.length - 5} more` : ""}: ${detail}`, set.size === 1 ? `/cx/ticket/${ids[0]}` : "/cx/inbox");
}

export type ReplyInput = { body: string; note?: boolean; status?: string | null; attachmentIds?: string[]; replyToId?: string | null; signature?: boolean; privateReply?: boolean; mentions?: { name: string; urn: string }[]; asChannelId?: string | null; alsoChannelIds?: string[] };
export type Delivery = { delivery: "sent" | "stored" | "failed"; note: string | null; status?: string };
export const NOBODY = "This is a demo, so nobody really receives it.";

/** A reply or a private note. The first reply stops the ticket's clock; without a chosen status the ticket closes, as the setting says. */
export function postReply(d: CxData, ticketId: string, input: ReplyInput): { d: CxData; result: Delivery } {
  const t = ticketOr(ticketId, d), body = input.body.trim(), attachments = filesOf(input.attachmentIds), s = d.inbox.settings, who = me(d);
  if (!body && !attachments.length) throw new AppError("Write a message first.");
  if (body.length > 20_000) throw new AppError("Message is too long.");
  if (input.note) {
    const named = findMentions(body, d.agents);
    const next = note(d, ticketId, body, attachments);
    return { d: logged(next, "Tickets", "Added a private note", `#${t.number}${named.length ? `, mentioning ${named.length}` : ""}`, `/cx/ticket/${ticketId}`), result: { delivery: "stored", note: null } };
  }
  if (isTicketLocked({ status: t.status, resolved_at: t.resolved_at }, s.lockDays)) throw new AppError(`This ticket is locked (resolved more than ${s.lockDays} days ago). Create a new ticket to reply.`);
  if (s.requireStatusOnReply && !input.status) throw new AppError("Choose the ticket status to send with this reply (required by your ticket settings).");
  const kids = openChildren(d, ticketId).length;
  if (kids && input.status && ["solved", "closed", "ignored"].includes(input.status)) throw new AppError(`#${t.number} stays open until its ${kids} child ticket${kids > 1 ? "s are" : " is"} closed.`);
  const status = (input.status as CrmStatus | null) ?? (s.closeOnReply && t.channel_kind !== "livechat" && !kids ? "closed" : isDone(t) ? "open" : null);
  const message: CxMessage = { id: newId(), ticket_id: ticketId, direction: "out", author_name: who.name, author_user_id: d.me, body: input.signature !== false && t.channel_kind === "email" && d.settings.signature.enabled ? `${body}\n\n${d.settings.signature.body}`.trim() : body, attachments, created_at: nowIso(), reply_to: input.replyToId ?? null };
  let next: CxData = { ...d, ...addReply(d, message, status) };
  next = logEvent(next, ticketId, who.name, "reply", input.privateReply ? "sent a private reply" : "replied");
  if (status && status !== "open") next = logEvent(next, ticketId, who.name, "status", said(d, { status }));
  const also = d.channels.filter((c) => input.alsoChannelIds?.includes(c.id)).map((c) => c.name);
  next = logged(next, "Tickets", "Replied to a ticket", `#${t.number} ${t.subject}`, `/cx/ticket/${ticketId}`);
  return { d: next, result: { delivery: "sent", note: `${also.length ? `Also posted from ${also.join(", ")}. ` : ""}${NOBODY}`, status: status ?? next.tickets.find((x) => x.id === ticketId)!.status } };
}

export interface TicketDraft { subject: string; body: string; channelId: string; name?: string; email?: string; phone?: string; contactId?: string; priority?: Priority; assigneeId?: string | null; team?: string | null; parentId?: string | null; outgoing?: boolean; status?: CxTicket["status"]; tags?: string[] }
/** Opens a ticket and finds or makes the person it is for. */
export function openTicket(d: CxData, x: TicketDraft): { d: CxData; ticket: CxTicket } {
  const now = nowIso(), priority = x.priority ?? "normal", channel = d.channels.find((c) => c.id === x.channelId) ?? d.channels[0];
  const known = d.contacts.find((c) => c.id === x.contactId || (!!x.email && c.email?.toLowerCase() === x.email.toLowerCase()) || (!!x.phone && c.phone === x.phone));
  const contact = known ? { ...known, last_seen: now } : { id: newId(), name: x.name?.trim() || x.email || x.phone || "Unknown", email: x.email || null, phone: x.phone || null, handles: {}, tags: [], attributes: {}, notes: [], first_seen: now, last_seen: now };
  const queued = !x.assigneeId && !x.outgoing && !x.parentId && d.settings.queue.enabled;
  const ticket: CxTicket = {
    id: newId(), number: Math.max(0, ...d.tickets.map((t) => t.number)) + 1, subject: x.subject.trim(), status: x.status ?? "open", overlay: null, priority, severity: null, channel_kind: channel.kind, channel_id: channel.id, external_thread_id: null, contact_id: contact.id, assignee_id: x.assigneeId ?? null, team: x.team ?? null, tags: x.tags ?? [],
    sentiment: "neutral", votes: [], emotion: null, sarcasm: false, humor: false, intent: "query", language: "en", classification: null, topic_id: null, mention_url: null, suggestion: "", created_at: now, updated_at: now, ...slaDue(priority, now), first_response_at: x.outgoing ? now : null, resolved_at: null, queued_at: queued ? now : null, csat: null, parent_id: x.parentId ?? null, escalated_at: null, reopens: 0, review: null, values: {},
  };
  const who = me(d), text = x.body.trim();
  const message: CxMessage[] = text ? [{ id: newId(), ticket_id: ticket.id, direction: x.parentId ? "note" : x.outgoing ? "out" : "in", author_name: x.parentId || x.outgoing ? who.name : contact.name, author_user_id: x.parentId || x.outgoing ? d.me : null, body: text, attachments: [], created_at: now }] : [];
  const next: CxData = { ...d, contacts: known ? d.contacts.map((c) => (c.id === contact.id ? contact : c)) : [...d.contacts, contact], tickets: [ticket, ...d.tickets], messages: [...d.messages, ...message] };
  return { d: logEvent(next, ticket.id, who.name, "created", "opened the ticket"), ticket };
}
