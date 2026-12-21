/** Nerve Signal CX demo: the shared records (tickets, people, mentions, tasks) and the rules that change them. */

/* ── Records ───────────────────────────────────────────────────────────── */

export type Mood = "positive" | "neutral" | "negative";
export interface Vote {
  model: string;
  mood: Mood;
}
export type BaseStatus = "new" | "open" | "pending" | "on_hold" | "solved" | "closed";
export type Overlay = "wip" | "follow_up" | "ignored" | "reopened";
export type CrmStatus = BaseStatus | Overlay | "assigned" | "responded";
export type Priority = "low" | "normal" | "high" | "urgent";
export interface CxFile {
  id?: string;
  name?: string;
  type?: string;
  size?: number;
  url?: string;
}

export interface CxAgent {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "supervisor" | "agent" | "viewer";
  teams: string[];
  status: "available" | "break" | "offline";
  statusName: string;
  /** Only people in the queue receive new tickets from it */
  inQueue: boolean;
  paused: boolean;
  created_at: string;
}
export interface CxChannel {
  id: string;
  kind: string;
  name: string;
  handle: string;
  status: "active" | "paused" | "error";
  color: string;
  created_by: string;
  created_at: string;
}
export interface CxTopic {
  id: string;
  name: string;
  kind: "brand" | "competitor" | "campaign" | "industry";
  contains: string[];
  andContains: string[];
  notContains: string[];
  sources: string[];
  active: boolean;
  created_by: string;
  created_at: string;
}
export interface CxCluster {
  id: string;
  name: string;
  channelIds: string[];
  topicIds: string[];
  sources: string[];
  isDefault: boolean;
  color: string;
  created_by: string;
  created_at: string;
}
export interface CxContact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  handles: Record<string, string>;
  tags: string[];
  attributes: Record<string, string>;
  notes: { id: string; author: string; body: string; created_at: string }[];
  first_seen: string;
  last_seen: string;
}
export interface CxMessage {
  id: string;
  ticket_id: string;
  direction: "in" | "out" | "note";
  author_name: string;
  author_user_id: string | null;
  body: string;
  attachments: CxFile[];
  created_at: string;
  reply_to?: string | null;
  mentions?: string[];
  edited_at?: string | null;
  moderation?: string | null;
}
export interface CxTicket {
  id: string;
  number: number;
  subject: string;
  status: BaseStatus;
  overlay: Overlay | null;
  priority: Priority;
  severity: string | null;
  channel_kind: string;
  channel_id: string;
  /** Tells comments, mentions and private messages of one network apart, such as "igc:" for Instagram comments */
  external_thread_id: string | null;
  contact_id: string;
  assignee_id: string | null;
  team: string | null;
  tags: string[];
  sentiment: Mood;
  votes: Vote[];
  emotion: string | null;
  sarcasm: boolean;
  humor: boolean;
  intent: string;
  language: string;
  classification: string | null;
  topic_id: string | null;
  mention_url: string | null;
  suggestion: string;
  created_at: string;
  updated_at: string;
  first_response_due: string;
  resolution_due: string;
  first_response_at: string | null;
  resolved_at: string | null;
  queued_at: string | null;
  csat: number | null;
  parent_id: string | null;
  escalated_at: string | null;
  /** How many times the customer wrote again after it was resolved */
  reopens: number;
  review: { score: number; note: string; by: string; at: string } | null;
  values: Record<string, unknown>;
}
export interface CxEvent {
  id: string;
  ticket_id: string;
  actor: string;
  kind: string;
  detail: string;
  created_at: string;
}
export interface CxMention {
  id: string;
  topic_id: string;
  source: string;
  media_type: string;
  url: string;
  author: string;
  author_handle: string;
  author_followers: number;
  title: string;
  body: string;
  language: string;
  published_at: string;
  sentiment: Mood;
  emotion: string | null;
  sarcasm: boolean;
  humor: boolean;
  intent: string;
  engagement: { likes: number; comments: number; shares: number };
  reach: number;
  status: "new" | "read" | "actioned" | "ignored";
  tags: string[];
  ticket_id: string | null;
  location: string;
}
export interface CxTask {
  id: string;
  number: number;
  title: string;
  description: string;
  status: "open" | "in_progress" | "waiting" | "done" | "cancelled";
  priority: Priority;
  due_at: string | null;
  remind_minutes: number;
  assignee_id: string | null;
  ticket_id: string | null;
  classification_path: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  source: string;
  handoff_note: string;
  comments: { id: string; author: string; body: string; created_at: string }[];
}
export interface CxBookmark {
  id: string;
  ticket_id: string;
  message_id: string | null;
  note: string;
  created_at: string;
}
export interface CxNotice {
  id: string;
  title: string;
  body: string;
  link: string | null;
  kind: string;
  severity: "info" | "warning" | "critical";
  created_at: string;
  read: boolean;
}
/** One line of the "Tool activity" page */
export interface CxActivity {
  id: string;
  user_id: string;
  area: string;
  action: string;
  detail: string;
  link: string | null;
  created_at: string;
}

export interface CxCore {
  brand: { id: string; name: string; domain: string; timezone: string };
  /** The signed-in person */
  me: string;
  agents: CxAgent[];
  teams: string[];
  channels: CxChannel[];
  topics: CxTopic[];
  clusters: CxCluster[];
  contacts: CxContact[];
  tickets: CxTicket[];
  messages: CxMessage[];
  events: CxEvent[];
  mentions: CxMention[];
  tasks: CxTask[];
  bookmarks: CxBookmark[];
  notices: CxNotice[];
  activity: CxActivity[];
}

/* ── Rules ─────────────────────────────────────────────────────────────── */

const MIN = 60_000;
export const minutesAfter = (at: string, n: number) => new Date(Date.parse(at) + n * MIN).toISOString();

/** The mood most models agree on. When no two agree, a person should look at it. */
export function agreed(votes: Vote[]): { mood: Mood; agree: number; sure: boolean } {
  const tally = (["positive", "neutral", "negative"] as Mood[]).map((mood) => ({ mood, agree: votes.filter((v) => v.mood === mood).length }));
  const best = tally.reduce((a, b) => (b.agree > a.agree ? b : a));
  return best.agree > votes.length / 2 ? { ...best, sure: true } : { mood: "neutral", agree: best.agree, sure: false };
}

/** What a ticket is called on screen. An overlay only counts while the base status still fits it. */
export function effectiveStatus(t: { status: string; overlay?: string | null; assignee_id?: string | null; last_direction?: string | null }): CrmStatus {
  const live = t.status === "new" || t.status === "open";
  if ((t.overlay === "wip" || t.overlay === "reopened") && live) return t.overlay;
  if (t.overlay === "follow_up" && t.status === "pending") return "follow_up";
  if (t.overlay === "ignored" && t.status === "closed") return "ignored";
  if (live && t.last_direction === "out") return "responded";
  if (live && t.assignee_id) return "assigned";
  return t.status as CrmStatus;
}
export const isDone = (t: Pick<CxTicket, "status">) => t.status === "solved" || t.status === "closed";

/** First reply and solution targets by priority, in minutes. */
export const SLA: Record<Priority, { first: number; resolve: number }> = {
  urgent: { first: 30, resolve: 240 },
  high: { first: 60, resolve: 480 },
  normal: { first: 240, resolve: 1440 },
  low: { first: 480, resolve: 2880 },
};
export const slaDue = (priority: Priority, from: string) => ({ first_response_due: minutesAfter(from, SLA[priority].first), resolution_due: minutesAfter(from, SLA[priority].resolve) });

const STORED: Partial<Record<CrmStatus, { status: BaseStatus; overlay: Overlay | null }>> = {
  wip: { status: "open", overlay: "wip" },
  reopened: { status: "open", overlay: "reopened" },
  follow_up: { status: "pending", overlay: "follow_up" },
  ignored: { status: "closed", overlay: "ignored" },
};
export interface TicketPatch {
  status?: CrmStatus;
  priority?: Priority;
  assignee_id?: string | null;
  team?: string | null;
  tags?: string[];
  addTags?: string[];
  removeTags?: string[];
  subject?: string;
  csat?: number | null;
  severity?: string | null;
  sentiment?: Mood | "mixed";
}
/**
 * One change to one ticket.
 * GUARANTEE: a ticket has a finish time exactly when it is solved or closed, and a finished ticket leaves the queue.
 */
export function patchTicket(t: CxTicket, p: TicketPatch, now: string): CxTicket {
  const next = { ...t, updated_at: now };
  if (p.status) {
    const to = STORED[p.status] ?? { status: p.status === "assigned" || p.status === "responded" ? "open" : (p.status as BaseStatus), overlay: null };
    const was = isDone(t);
    Object.assign(next, to);
    if (isDone(next)) next.resolved_at = was ? t.resolved_at : now;
    else {
      next.resolved_at = null;
      if (was) next.reopens = t.reopens + 1;
    }
    if (isDone(next)) next.queued_at = null;
  }
  if (p.priority && p.priority !== t.priority) Object.assign(next, { priority: p.priority }, slaDue(p.priority, t.created_at));
  if ("assignee_id" in p) {
    next.assignee_id = p.assignee_id ?? null;
    if (p.assignee_id && next.status === "new") next.status = "open";
  }
  if ("team" in p) next.team = p.team ?? null;
  if ("severity" in p) next.severity = p.severity ?? null;
  if ("csat" in p) next.csat = p.csat ?? null;
  if (p.subject?.trim()) next.subject = p.subject.trim();
  if (p.sentiment) next.sentiment = p.sentiment === "mixed" ? "neutral" : p.sentiment;
  const drop = new Set(p.removeTags ?? []);
  if (p.tags || p.addTags || p.removeTags) next.tags = [...new Set([...(p.tags ?? t.tags), ...(p.addTags ?? [])])].filter((x) => !drop.has(x));
  return next;
}

/** Adds a reply from the team and moves the ticket on: the first reply stops its clock, and the chosen status applies. */
export function addReply(d: CxCore, message: CxMessage, status: CrmStatus | null): CxCore {
  return {
    ...d,
    messages: [...d.messages, message],
    tickets: d.tickets.map((t) => {
      if (t.id !== message.ticket_id) return t;
      const moved = patchTicket(t.status === "new" ? { ...t, status: "open" } : t, status ? { status } : {}, message.created_at);
      return { ...moved, first_response_at: t.first_response_at ?? message.created_at, queued_at: null };
    }),
    // A handed-over ticket is settled once someone answers it
    tasks: d.tasks.map((k) => (k.ticket_id === message.ticket_id && k.source === "handoff" && !k.completed_at ? { ...k, status: "done", completed_at: message.created_at, updated_at: message.created_at } : k)),
  };
}
