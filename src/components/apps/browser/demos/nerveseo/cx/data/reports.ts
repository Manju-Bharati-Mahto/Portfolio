import { useMemo } from "react";
import { patchTicket, slaDue, type CxEvent, type CxMessage, type CxTicket } from "@/lib/demos/nerveseo-cx";
import { useQuery } from "../shim/nav";
import { useCx, type CxData } from "../store";
import { reportContext, type ReportCtx, type SP } from "../model/reports/data";
import { AppError, edit, get, me, newId, nowIso } from "./common";

/** What every report page starts from: the filters in the address, and the records they point at. */
export function useReportPage(opts: { defDays?: number } = {}) {
  const d = useCx((s) => s.data);
  const sp: SP = useQuery();
  const { defDays } = opts;
  const ctx: ReportCtx = useMemo(() => reportContext(d, sp, { defDays }), [d, sp, defDays]);
  const user = me(d);
  return { d, sp, ctx, brand: d.brand, user };
}

/** Change the reports part of the demo's memory. */
export const editReports = (change: (r: CxData["reports"], d: CxData) => Partial<CxData["reports"]>) => edit((d) => ({ ...d, reports: { ...d.reports, ...change(d.reports, d) } }));

const NETWORK_CHANNEL: Record<string, string> = { "google-reviews": "google-reviews", twitter: "x" };

/** Opens a ticket for a mention, the way the drill-down's "Create ticket" does. */
export function ticketFromMention(mentionId: string) {
  const d = get();
  const m = d.mentions.find((x) => x.id === mentionId);
  if (!m) throw new AppError("Mention not found.");
  if (m.ticket_id) return m.ticket_id;
  const now = nowIso();
  const kind = NETWORK_CHANNEL[m.source] ?? m.source;
  const channel = d.channels.find((c) => c.kind === kind) ?? d.channels[0];
  const number = Math.max(...d.tickets.map((t) => t.number)) + 1;
  const id = `t-${number}`;
  const known = d.contacts.find((c) => c.name === m.author);
  const contactId = known?.id ?? newId();
  const priority = m.sentiment === "negative" ? "high" : "normal";
  const ticket: CxTicket = {
    id, number, subject: m.title || m.body.slice(0, 80), status: "new", overlay: null, priority, severity: null, channel_kind: kind, channel_id: channel.id, external_thread_id: null, contact_id: contactId, assignee_id: null, team: null,
    tags: m.tags, sentiment: m.sentiment, votes: [], emotion: m.emotion, sarcasm: m.sarcasm, humor: m.humor, intent: m.intent, language: m.language, classification: null, topic_id: m.topic_id, mention_url: m.url, suggestion: "",
    created_at: now, updated_at: now, ...slaDue(priority, now), first_response_at: null, resolved_at: null, queued_at: null, csat: null, parent_id: null, escalated_at: null, reopens: 0, review: null, values: {},
  };
  const message: CxMessage = { id: newId(), ticket_id: id, direction: "in", author_name: m.author, author_user_id: null, body: m.body, attachments: [], created_at: now };
  const event: CxEvent = { id: newId(), ticket_id: id, actor: me(d).name, kind: "created", detail: "opened the ticket from a mention", created_at: now };
  edit((x) => ({
    ...x,
    tickets: [ticket, ...x.tickets],
    messages: [...x.messages, message],
    events: [...x.events, event],
    contacts: known ? x.contacts : [...x.contacts, { id: contactId, name: m.author, email: null, phone: null, handles: m.author_handle ? { [kind]: m.author_handle } : {}, tags: [], attributes: {}, notes: [], first_seen: now, last_seen: now }],
    mentions: x.mentions.map((y) => (y.id === m.id ? { ...y, ticket_id: id, status: "actioned" as const } : y)),
  }));
  return id;
}

/** Takes the customer's comment off the network. The ticket stays in the inbox, with the message marked deleted. */
export function deleteComment(ticketId: string) {
  const d = get();
  const t = d.tickets.find((x) => x.id === ticketId);
  if (!t) throw new AppError("Ticket not found.");
  const first = d.messages.find((m) => m.ticket_id === ticketId && m.direction === "in");
  if (!first || first.moderation === "deleted") throw new AppError("This comment is already deleted.");
  const now = nowIso();
  edit((x) => ({
    ...x,
    tickets: x.tickets.map((y) => (y.id === ticketId ? patchTicket(y, {}, now) : y)),
    messages: x.messages.map((m) => (m.id === first.id ? { ...m, moderation: "deleted" } : m)),
    events: [...x.events, { id: newId(), ticket_id: ticketId, actor: me(d).name, kind: "moderation", detail: "deleted the comment on the network", created_at: now }],
  }));
}
