import { effectiveStatus, isDone, type CxMessage, type CxTicket } from "@/lib/demos/nerveseo-cx";
import { agentName } from "../../data/common";
import { resolveScope, ticketInScope } from "../../data/scope";
import type { CxData } from "../../store";
import { queueAgents } from "../admin/queue";
import { mediaTypeOf, parseMediaParam } from "../ops/model";
import { decodeScope, isEmptyScope } from "../ops/scope-model";
import { isTicketLocked, parseSearch, type CrmStatus, type SearchTerm } from "./model";
import type { Reminder, SentEmail } from "../../slices/inbox";

export type Status = "new" | "open" | "pending" | "on_hold" | "solved" | "closed";
export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];
export type Attachment = { id?: string; name?: string; type?: string; size?: number; url?: string };
export type TicketListRow = {
  id: string; number: number; subject: string; status: Status; priority: Priority; channel_kind: string; channel_id: string | null; channel_name: string | null;
  contact_id: string | null; contact_name: string | null; contact_email: string | null; assignee_id: string | null; assignee_name: string | null;
  team: string | null; tags: string[]; sentiment: string | null; intent: string | null; language: string | null;
  first_response_due: string | null; resolution_due: string | null; first_response_at: string | null; resolved_at: string | null;
  csat: number | null; created_at: string; updated_at: string; last_body: string | null; last_direction: string | null; last_at: string | null; messages: number;
  crm_status: CrmStatus; overlay: string | null; severity: string | null; parent_id: string | null; children: number; escalated_at: string | null;
  has_attachment: boolean; next_reminder: string | null; emails_sent: number;
  media_type: string; first_body: string | null; first_at: string | null; first_author: string | null; contact_handle: string | null;
  classification: string | null; emotion: string | null; sarcasm: boolean; humor: boolean;
  post_key: string | null; post_url: string | null; post_tickets: number; bookmarked: boolean; tasks_open: number;
  last_attachments: Attachment[]; first_attachments: Attachment[]; mention_url: string | null; external_thread_id: string | null;
};
export type MessageRow = { id: string; direction: "in" | "out" | "note"; author_name: string; author_user_id: string | null; body: string; attachments: Attachment[]; delivery: string; delivery_error: string | null; created_at: string; reply_to?: string | null; mentions?: string[]; from_ticket?: number | null; moderation?: string | null; edited_at?: string | null };

export type View = "mine" | "unassigned" | "all" | "open" | "pending" | "solved" | "breached" | "queued";
export const VIEWS: { id: View; label: string }[] = [
  { id: "mine", label: "My tickets" },
  { id: "unassigned", label: "Unassigned" },
  { id: "open", label: "All open" },
  { id: "pending", label: "Pending" },
  { id: "breached", label: "SLA breached" },
  { id: "solved", label: "Solved" },
  { id: "all", label: "All tickets" },
  { id: "queued", label: "Queued" },
];
export type TicketFilters = {
  view?: View; q?: string; channel?: string; priority?: string; status?: string; tag?: string; team?: string; assignee?: string; sentiment?: string; queueFor?: string;
  from?: string; to?: string; fromTime?: string; toTime?: string; profile?: string; topic?: string; escalated?: string; email?: string; severity?: string; sort?: string;
  group?: string; media?: string; post?: string; lang?: string; attach?: string; cls?: string; reviewed?: string; actionable?: "actionable" | "nonactionable"; scope?: string;
};
export type Canned = { id: string; title: string; shortcut: string; body: string; uses: number };
export type Agent = { id: string; name: string; email: string; role?: string };
export type TicketPatch = {
  status?: Status | CrmStatus; priority?: Priority; assignee_id?: string | null; team?: string | null; tags?: string[]; addTags?: string[]; removeTags?: string[];
  subject?: string; csat?: number | null; severity?: string | null; sentiment?: "positive" | "neutral" | "negative" | "mixed";
};

/** Messages of each ticket, oldest first. Worked out once for each version of the messages. */
const cache = new WeakMap<CxMessage[], Map<string, CxMessage[]>>();
export function threads(messages: CxMessage[]) {
  let by = cache.get(messages);
  if (!by) {
    by = new Map();
    for (const m of messages) (by.get(m.ticket_id) ?? by.set(m.ticket_id, []).get(m.ticket_id)!).push(m);
    for (const list of by.values()) list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    cache.set(messages, by);
  }
  return by;
}
const rowCache = new WeakMap<CxData, TicketListRow[]>();
const classPath = (d: CxData, id: string | null) => {
  const out: string[] = [];
  for (let n = d.settings.classes.find((x) => x.id === id); n; n = d.settings.classes.find((x) => x.id === n!.parentId)) out.unshift(n.label);
  return out.length ? out.join(" › ") : null;
};
/** The post a comment or mention is about. Private messages have none. */
const postKey = (t: CxTicket) => (t.external_thread_id && t.mention_url ? t.external_thread_id : null);

/** Every ticket as the list shows it. */
export function allRows(d: CxData): TicketListRow[] {
  const done = rowCache.get(d);
  if (done) return done;
  const by = threads(d.messages);
  const contacts = new Map(d.contacts.map((c) => [c.id, c])), channels = new Map(d.channels.map((c) => [c.id, c])), names = new Map(d.agents.map((a) => [a.id, a.name]));
  const count = <T,>(list: T[], key: (x: T) => string | null) => list.reduce((m, x) => { const k = key(x); return k ? m.set(k, (m.get(k) ?? 0) + 1) : m; }, new Map<string, number>());
  const posts = count(d.tickets, postKey), kids = count(d.tickets, (t) => t.parent_id), tasks = count(d.tasks.filter((k) => !["done", "cancelled"].includes(k.status)), (k) => k.ticket_id), mails = count(d.inbox.emails.filter((e) => e.status === "sent"), (e) => e.ticket_id);
  const marked = new Set(d.bookmarks.filter((b) => !b.message_id).map((b) => b.ticket_id));
  const rows = d.tickets.map((t): TicketListRow => {
    const all = by.get(t.id) ?? [], talk = all.filter((m) => m.direction !== "note"), first = talk[0], last = talk[talk.length - 1], c = contacts.get(t.contact_id), key = postKey(t);
    return {
      ...t, channel_name: channels.get(t.channel_id)?.name ?? null, contact_name: c?.name ?? null, contact_email: c?.email ?? null, contact_handle: c?.handles[t.channel_kind] ?? null, assignee_name: names.get(t.assignee_id ?? "") ?? null,
      last_body: last?.body ?? null, last_direction: last?.direction ?? null, last_at: last?.created_at ?? null, last_attachments: last?.attachments ?? [], first_body: first?.body ?? null, first_at: first?.created_at ?? null, first_author: first?.author_name ?? null, first_attachments: first?.attachments ?? [],
      messages: talk.length, crm_status: effectiveStatus({ ...t, last_direction: last?.direction }), children: kids.get(t.id) ?? 0, has_attachment: all.some((m) => m.attachments.length > 0),
      next_reminder: d.inbox.reminders.filter((r) => r.ticket_id === t.id && !r.fired_at).map((r) => r.remind_at).sort()[0] ?? null, emails_sent: mails.get(t.id) ?? 0, media_type: mediaTypeOf({ ...t, from_listening: false }),
      classification: classPath(d, t.classification), post_key: key, post_url: key ? t.mention_url : null, post_tickets: key ? (posts.get(key) ?? 0) : 0, bookmarked: marked.has(t.id), tasks_open: tasks.get(t.id) ?? 0,
    };
  });
  rowCache.set(d, rows);
  return rows;
}

export const late = (t: Pick<TicketListRow, "status" | "first_response_at" | "first_response_due" | "resolution_due">, now = Date.now()) =>
  !isDone(t) && ((!t.first_response_at && !!t.first_response_due && Date.parse(t.first_response_due) < now) || (!!t.resolution_due && Date.parse(t.resolution_due) < now));

function inView(d: CxData, t: TicketListRow, view: View, rotation: Set<string>) {
  switch (view) {
    case "mine": return t.assignee_id === d.me && !isDone(t);
    case "unassigned": return !t.assignee_id && !isDone(t);
    case "open": return !isDone(t);
    case "pending": return t.status === "pending" || t.status === "on_hold";
    case "solved": return isDone(t);
    case "breached": return late(t);
    case "queued": return !isDone(t) && (t.assignee_id ? rotation.has(t.assignee_id) : !!d.tickets.find((x) => x.id === t.id)?.queued_at);
    default: return true;
  }
}
const csv = (v: string | undefined) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
const normStatus = (s: string) => (s === "hold" ? "on_hold" : s === "spam" ? "ignored" : s.replace(/-/g, "_"));
const minute = (iso: string) => new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 16);

function fits(d: CxData, t: TicketListRow, term: SearchTerm): boolean {
  const v = term.value.trim().toLowerCase(), has = (s: string | null | undefined) => (s ?? "").toLowerCase().includes(v), c = d.contacts.find((x) => x.id === t.contact_id);
  switch (term.field) {
    case "status": return t.crm_status === normStatus(v);
    case "priority": return t.priority === v;
    case "severity": return (t.severity ?? "").toLowerCase() === v;
    case "channel": return has(t.channel_kind);
    case "profile": return has(t.channel_name);
    case "assignee": return v === "me" ? t.assignee_id === d.me : v === "none" ? !t.assignee_id : has(t.assignee_name);
    case "team": return has(t.team);
    case "tag": return t.tags.includes(v);
    case "sentiment": return t.sentiment === v;
    case "intent": return t.intent === v;
    case "lang": return t.language === v;
    case "email": return has(c?.email);
    case "phone": return !!v.replace(/\D/g, "") && (c?.phone ?? "").replace(/\D/g, "").includes(v.replace(/\D/g, ""));
    case "name": return has(t.contact_name);
    case "subject": return has(t.subject);
    case "ticket": return String(t.number) === v.replace(/^#/, "");
    case "post": return has(t.mention_url) || has(t.external_thread_id);
    case "topic": return d.topics.some((x) => x.id === d.tickets.find((k) => k.id === t.id)?.topic_id && x.name.toLowerCase().includes(v));
    case "is": return v === "escalated" ? !!t.escalated_at : v === "unassigned" ? !t.assignee_id : v === "mine" ? t.assignee_id === d.me : v === "parent" ? t.children > 0 : v === "child" ? !!t.parent_id : v === "locked" && isTicketLocked(t, d.inbox.settings.lockDays);
    case "has": return v.startsWith("attachment") ? t.has_attachment : v.startsWith("reminder") ? !!t.next_reminder : v === "children" ? t.children > 0 : v === "csat" && t.csat != null;
    case "after": return t.created_at.slice(0, 10) >= v;
    case "before": return t.created_at.slice(0, 10) < v;
    default: return has(String(d.tickets.find((x) => x.id === t.id)?.values[Object.keys(d.tickets.find((x) => x.id === t.id)?.values ?? {}).find((k) => k.toLowerCase() === term.field) ?? ""] ?? ""));
  }
}

type Omit = "view" | "status" | "assignee" | "media" | "profile";
/** The tickets a set of filters lets through, leaving out the parts a counter must ignore. */
export function matching(d: CxData, f: TicketFilters, omit: Omit[] = []): TicketListRow[] {
  const skip = new Set(omit), rotation = new Set(queueAgents(d).map((a) => a.id)), scope = f.scope ? decodeScope(f.scope) : null, resolved = scope && !isEmptyScope(scope) ? resolveScope(d, scope) : null;
  const cluster = f.group && f.group !== "all" ? d.clusters.find((c) => c.id === f.group) : null;
  const one = (param: string | undefined) => { const list = csv(param); return (v: string | null) => !list.length || list.includes(v ?? ""); };
  const channel = one(f.channel), priority = one(f.priority), sentiment = one(f.sentiment), lang = one(f.lang), media = parseMediaParam(f.media), statuses = csv(f.status).map(normStatus), people = csv(f.assignee), tags = csv(f.tag), classes = csv(f.cls);
  const from = f.from ? `${f.from}T${f.fromTime ?? "00:00"}` : "", to = f.to ? `${f.to}T${f.toTime ?? "23:59"}` : "~";
  const parsed = parseSearch(f.q ?? "", d.settings.fields.map((x) => x.key)), text = parsed.text.replace(/^#/, "").toLowerCase(), by = threads(d.messages), raw = new Map(d.tickets.map((t) => [t.id, t]));
  const reviewed = new Set(d.inbox.reviews.map((r) => r.ticket_id));
  return allRows(d).filter((t) => {
    const x = raw.get(t.id)!, when = minute(t.created_at), contact = text ? d.contacts.find((c) => c.id === t.contact_id) : null;
    if (!skip.has("view") && !inView(d, t, f.view ?? "open", rotation)) return false;
    if (!channel(t.channel_kind) || !priority(t.priority) || !sentiment(t.sentiment) || !lang(t.language) || when < from || when > to) return false;
    if (statuses.length && !skip.has("status") && !statuses.includes(t.crm_status)) return false;
    if (people.length && !skip.has("assignee") && !people.includes(t.assignee_id ?? "none")) return false;
    if (f.queueFor && t.assignee_id && t.assignee_id !== f.queueFor) return false;
    if (f.team && t.team !== f.team) return false;
    if (tags.length && !tags.some((g) => t.tags.includes(g))) return false;
    if (f.severity && (t.severity ?? "").toLowerCase() !== f.severity.toLowerCase()) return false;
    if (!skip.has("profile") && ((f.profile && t.channel_id !== f.profile) || (f.topic && x.topic_id !== f.topic))) return false;
    if (f.escalated && (f.escalated === "1") !== !!t.escalated_at) return false;
    if (cluster && !cluster.channelIds.includes(t.channel_id ?? "") && !cluster.topicIds.includes(x.topic_id ?? "")) return false;
    if (resolved && !ticketInScope(resolved, x)) return false;
    if (media.length && !skip.has("media") && !media.includes(t.media_type)) return false;
    if ((f.post && t.post_key !== f.post) || (f.reviewed === "1" && !reviewed.has(t.id)) || (f.attach === "1" && !t.has_attachment)) return false;
    if (f.actionable && (f.actionable === "nonactionable") !== (t.crm_status === "ignored")) return false;
    if (classes.length && !classes.some((id) => id === x.classification || d.settings.classes.find((n) => n.id === x.classification)?.parentId === id)) return false;
    if (f.email && (f.email === "not_sent" ? t.emails_sent > 0 : !t.emails_sent)) return false;
    if (!parsed.terms.every((term) => fits(d, t, term) !== term.neg)) return false;
    return !text || String(t.number) === text || [t.subject, t.contact_name, contact?.email, contact?.phone].some((s) => s?.toLowerCase().includes(text)) || (by.get(t.id) ?? []).some((m) => m.body.toLowerCase().includes(text));
  });
}

const RANK: Record<string, number> = { urgent: 0, high: 1 };
export function listTickets(d: CxData, f: TicketFilters, limit = 300): TicketListRow[] {
  const due = (t: TicketListRow) => (isDone(t) ? "~" : [t.first_response_at ? null : t.first_response_due, t.resolution_due].filter(Boolean).sort()[0] ?? "~");
  const latest = (t: TicketListRow) => t.last_at ?? t.updated_at;
  return matching(d, f).sort((a, b) => {
    switch (f.sort) {
      case "sla": return due(a).localeCompare(due(b));
      case "oldest": return a.created_at.localeCompare(b.created_at);
      case "updated": return b.updated_at.localeCompare(a.updated_at);
      case "priority": return (RANK[a.priority] ?? 2) - (RANK[b.priority] ?? 2) || latest(b).localeCompare(latest(a));
      default: return latest(b).localeCompare(latest(a));
    }
  }).slice(0, limit);
}

export type PanelCounts = {
  total: number; responded: number; reviewed: number; status: { open: number; assigned: number; wip: number; pending: number; closed: number; resolved: number; new: number };
  unassigned: number; agents: { id: string; name: string; n: number }[]; media: { id: string; n: number }[]; profiles: { key: string; name: string; network: string; n: number }[]; crm: Record<string, number>;
};
const tally = (list: string[]) => [...list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
/** Counters of the filter panel. They ignore the panel's own choices, so every one stays clickable. */
export function panelCounts(d: CxData, f: TicketFilters): PanelCounts {
  const rows = matching(d, f, ["view", "status", "assignee", "media", "profile"]), crm = Object.fromEntries(tally(rows.map((t) => t.crm_status))), reviewed = new Set(d.inbox.reviews.map((r) => r.ticket_id));
  const n = (test: (t: TicketListRow) => boolean) => rows.filter(test).length;
  return {
    total: rows.length, crm, responded: crm.responded ?? 0, reviewed: n((t) => reviewed.has(t.id)), unassigned: n((t) => !t.assignee_id && !isDone(t)),
    status: { open: n((t) => t.status === "new" || t.status === "open"), assigned: crm.assigned ?? 0, wip: crm.wip ?? 0, pending: n((t) => t.status === "pending" || t.status === "on_hold"), closed: n((t) => t.status === "closed"), resolved: n((t) => t.status === "solved"), new: n((t) => t.status === "new") },
    agents: tally(rows.filter((t) => t.assignee_id && !isDone(t)).map((t) => t.assignee_id!)).map(([id, c]) => ({ id, name: agentName(d, id) ?? id, n: c })),
    media: tally(rows.map((t) => t.media_type)).map(([id, c]) => ({ id, n: c })),
    profiles: tally(rows.map((t) => t.channel_id ?? "")).flatMap(([id, c]) => { const ch = d.channels.find((x) => x.id === id); return ch ? [{ key: `ch:${id}`, name: ch.name, network: ch.kind, n: c }] : []; }),
  };
}
export function viewCounts(d: CxData, f: TicketFilters) {
  const rows = matching(d, f, ["view"]), rotation = new Set(queueAgents(d).map((a) => a.id));
  return Object.fromEntries(VIEWS.map((v) => [v.id, rows.filter((t) => inView(d, t, v.id, rotation)).length])) as Record<View, number>;
}

export type InboxStats = { open: number; breached: number; solved_7d: number; frt_min: number | null; csat: number | null; csat_n: number; unassigned: number; in_7d: number; cleaned_7d: number };
const WEEK = 7 * 86_400_000;
/** The strip above the list: for everyone, or only for some people's tickets. */
export function inboxStats(d: CxData, people?: string[], now = Date.now()): InboxStats {
  const rows = allRows(d).filter((t) => !people || people.includes(t.assignee_id ?? "")), recent = (iso: string | null, span = WEEK) => !!iso && now - Date.parse(iso) < span;
  const replies = rows.filter((t) => recent(t.first_response_at, WEEK * 4)).map((t) => (Date.parse(t.first_response_at!) - Date.parse(t.created_at)) / 60_000).sort((a, b) => a - b), rated = rows.filter((t) => t.csat != null);
  const cleaned = new Set(d.events.filter((e) => e.detail.startsWith("Closed: clean-up of tickets")).map((e) => e.ticket_id)), solved = rows.filter((t) => isDone(t) && recent(t.resolved_at));
  return {
    open: rows.filter((t) => !isDone(t)).length, breached: rows.filter((t) => late(t, now)).length, solved_7d: solved.filter((t) => !cleaned.has(t.id)).length, cleaned_7d: solved.filter((t) => cleaned.has(t.id)).length,
    unassigned: people ? d.tickets.filter((t) => t.queued_at && !t.assignee_id && !isDone(t)).length : rows.filter((t) => !isDone(t) && !t.assignee_id).length,
    in_7d: people ? new Set(d.messages.filter((m) => m.direction === "out" && people.includes(m.author_user_id ?? "") && recent(m.created_at)).map((m) => m.ticket_id)).size : rows.filter((t) => recent(t.created_at)).length,
    frt_min: replies.length ? replies[Math.floor(replies.length / 2)] : null, csat: rated.length ? rated.reduce((s, t) => s + t.csat!, 0) / rated.length : null, csat_n: rated.length,
  };
}
export const listAgents = (d: CxData): Agent[] => d.agents.map((a) => ({ id: a.id, name: a.name, email: a.email, role: a.role }));
export const listTags = (d: CxData) => [...new Set(d.tickets.flatMap((t) => t.tags))].sort();
export const listCanned = (d: CxData): Canned[] => [...d.settings.canned].sort((a, b) => b.uses - a.uses || a.title.localeCompare(b.title));
export const listSeverities = (d: CxData) => [...new Set([...(d.settings.fields.find((f) => f.key === "severity" && f.options.length)?.options ?? ["Low", "Medium", "High", "Critical"]), ...d.tickets.flatMap((t) => (t.severity ? [t.severity] : []))])];

type Family = { id: string; number: number; subject: string; status: string; crm_status: CrmStatus; assignee_name: string | null };
const toMessage = (m: CxMessage): MessageRow => ({ ...m, delivery: m.direction === "in" ? "received" : "stored", delivery_error: null });
/** Everything the ticket page shows about one ticket. */
export function getTicket(d: CxData, id: string) {
  const rows = allRows(d), row = rows.find((t) => t.id === id), x = d.tickets.find((t) => t.id === id);
  if (!row || !x) return null;
  const c = d.contacts.find((k) => k.id === x.contact_id), by = threads(d.messages), family = (t: TicketListRow): Family => ({ id: t.id, number: t.number, subject: t.subject, status: t.status, crm_status: t.crm_status, assignee_name: t.assignee_name });
  const parent = rows.find((t) => t.id === x.parent_id), children = rows.filter((t) => t.parent_id === id).sort((a, b) => a.number - b.number);
  return {
    review: d.inbox.reviews.find((r) => r.ticket_id === id) ?? null,
    ticket: { ...row, topic_id: x.topic_id, queued_at: x.queued_at, suggestion: x.suggestion, votes: x.votes, contact_phone: c?.phone ?? null, contact_handles: c?.handles ?? {}, contact_tags: c?.tags ?? [], contact_attributes: c?.attributes ?? {}, escalated_to: null as string | null, sentiment_manual: false, reopen_count: x.reopens },
    locked: isTicketLocked({ status: x.status, resolved_at: x.resolved_at }, d.inbox.settings.lockDays),
    messages: (by.get(id) ?? []).map(toMessage),
    events: d.events.filter((e) => e.ticket_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    related: d.tickets.filter((t) => t.contact_id === x.contact_id && t.id !== id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8).map((t) => ({ id: t.id, number: t.number, subject: t.subject, status: t.status as string, channel_kind: t.channel_kind, created_at: t.created_at })),
    mentions: d.mentions.filter((m) => m.ticket_id === id).slice(0, 10).map((m) => ({ id: m.id, source: m.source, url: m.url as string | null, title: m.title, author: m.author, published_at: m.published_at as string | null })),
    chat: null as { seenAt: string; typingAt: string | null; pageUrl: string | null } | null,
    parent: parent ? family(parent) : null, children: children.map(family),
    familyNotes: [...(parent ? [parent] : []), ...children].flatMap((t) => (by.get(t.id) ?? []).filter((m) => m.direction === "note").map((m) => ({ ...toMessage(m), from_ticket: t.number }))),
    reminders: d.inbox.reminders.filter((r): r is Reminder => r.ticket_id === id).sort((a, b) => a.remind_at.localeCompare(b.remind_at)),
    emails: d.inbox.emails.filter((e): e is SentEmail => e.ticket_id === id),
    fields: { classificationIds: x.classification ? [x.classification] : [], values: x.values },
  };
}
export type TicketDetail = NonNullable<ReturnType<typeof getTicket>>;
