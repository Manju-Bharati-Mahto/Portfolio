import { effectiveStatus, isDone, patchTicket, type CxTicket } from "@/lib/demos/nerveseo-cx";
import { logEvent } from "../../data/events";
import type { CxData } from "../../store";
import { breakOverrun, distributeRouted, orderQueue, segmentFor } from "./pure/queue";
import { agentName } from "../../data/common";

export type { QueueSettings, UserStatus } from "../../slices/settings";
export type QueueAgentRow = {
  id: string; name: string; email: string; role: string; team: string | null; status: "available" | "break" | "offline"; statusName: string; statusId: string | null; since: string; paused: boolean; pausedBy: string | null;
  capacity: number; officeStart: string | null; officeEnd: string | null; timezone: string | null; load: number; limit: number | null; overrun: boolean; lastAssignedAt: string | null;
};
const loadOf = (d: CxData, id: string) => d.tickets.filter((t) => t.assignee_id === id && !isDone(t)).length;

/** Only agents take queued tickets. The owner, admins and supervisors are never in the rotation. */
export const queueAgents = (d: CxData): QueueAgentRow[] =>
  d.agents.filter((a) => a.role === "agent" && a.id !== d.me).map((a) => {
    const s = d.settings, info = s.agentInfo[a.id], zone = s.teamInfo[a.teams[0] ?? ""], custom = s.statuses.find((x) => x.name === a.statusName), since = info?.since ?? a.created_at;
    return {
      id: a.id, name: a.name, email: a.email, role: a.role, team: a.teams[0] ?? null, status: a.status, statusName: a.statusName, statusId: custom?.id ?? null, since, paused: a.paused, pausedBy: a.paused ? (info?.pausedBy ?? null) : null,
      capacity: info?.capacity ?? s.queue.maxPerAgent, officeStart: info?.officeStart ?? zone?.start ?? null, officeEnd: info?.officeEnd ?? zone?.end ?? null, timezone: info?.timezone ?? zone?.timezone ?? null,
      load: loadOf(d, a.id), limit: custom?.limit_minutes ?? null, overrun: a.status === "break" && breakOverrun(since, custom?.limit_minutes), lastAssignedAt: null,
    };
  });

const segmentOf = (d: CxData, t: CxTicket) => {
  const c = d.contacts.find((x) => x.id === t.contact_id);
  return segmentFor(d.settings.queue.segments, { contactTags: c?.tags ?? [], email: c?.email ?? null, channel: t.channel_kind, priority: t.priority });
};
const dueOf = (t: CxTicket) => (t.first_response_at || t.resolution_due < t.first_response_due ? t.resolution_due : t.first_response_due);

/** Tickets waiting in line, then the open ones agents hold. */
export function waitingTickets(d: CxData) {
  const rotation = new Set(queueAgents(d).map((a) => a.id));
  const given = new Map(d.events.filter((e) => e.kind === "assigned").map((e) => [e.ticket_id, e.created_at]));
  return d.tickets
    .filter((t) => !isDone(t) && ((t.queued_at && !t.assignee_id) || (t.assignee_id && rotation.has(t.assignee_id))))
    .map((t) => ({ id: t.id, number: t.number, subject: t.subject, priority: t.priority, channel_kind: t.channel_kind, queued_at: t.queued_at ?? t.created_at, assigned_at: t.assignee_id ? (given.get(t.id) ?? t.updated_at) : null, queue_agent: t.assignee_id, segment: segmentOf(d, t)?.name ?? null, status: t.status as string, due: dueOf(t) }))
    .sort((a, b) => Number(!!a.queue_agent) - Number(!!b.queue_agent) || a.queued_at.localeCompare(b.queued_at));
}

/** Hands waiting tickets to agents by the chosen assignment type, limits, office hours and segments. */
export function handOut(d: CxData, now = new Date()): { d: CxData; assigned: number } {
  const q = d.settings.queue;
  if (!q.enabled || q.paused) return { d, assigned: 0 };
  const waiting = d.tickets.filter((t) => t.queued_at && !t.assignee_id && !isDone(t)).map((t) => ({ id: t.id, seg: segmentOf(d, t), priority: t.priority, due: dueOf(t), created_at: t.created_at }));
  const line = orderQueue(waiting.map((w) => ({ ...w, segmentWeight: w.seg?.weight ?? 0 })));
  const members = (id: string | null | undefined) => d.settings.userGroups.find((g) => g.id === id)?.memberIds ?? null;
  const { assignments, cursor } = distributeRouted(q.assignmentType, queueAgents(d), line.map((w) => ({ id: w.id, allowed: members(w.seg?.userGroupId) })), q.rrCursor, now, q.byTimezone);
  const to = new Map(assignments.map((a) => [a.ticketId, a.agentId]));
  const next = { ...d, tickets: d.tickets.map((t) => (to.has(t.id) ? { ...patchTicket(t, { assignee_id: to.get(t.id) }, now.toISOString()), queued_at: null } : t)), settings: { ...d.settings, queue: { ...q, rrCursor: cursor } } };
  return { d: assignments.reduce((x, a) => logEvent(x, a.ticketId, "Queue", "assigned", `assigned to ${agentName(d, a.agentId)}`), next), assigned: assignments.length };
}

/** Puts an agent's tickets that they have not answered back in line. */
export function resetQueue(d: CxData, userId: string, actor: string): { d: CxData; moved: number } {
  const answered = new Set(d.messages.filter((m) => m.author_user_id === userId).map((m) => m.ticket_id));
  const back = d.tickets.filter((t) => t.assignee_id === userId && !isDone(t) && !answered.has(t.id)).map((t) => t.id);
  const now = new Date().toISOString();
  const next = { ...d, tickets: d.tickets.map((t) => (back.includes(t.id) ? { ...t, assignee_id: null, queued_at: now, updated_at: now } : t)) };
  return { d: back.reduce((x, id) => logEvent(x, id, actor, "assigned", "returned the ticket to the queue"), next), moved: back.length };
}

/* Close old tickets */
export type BulkCloseFilter = { assignees?: string[]; queue?: "in_agent" | "waiting" | "not_queued" | null; platforms?: string[]; profiles?: string[]; statuses?: string[]; priorities?: string[]; sentiments?: string[] };
export type BulkClosePreview = { total: number; assigned: number; unassigned: number; queued: number; oldest: string | null; byPlatform: { id: string; n: number }[]; byAssignee: { id: string | null; name: string; n: number }[] };
export type BulkCloseOptions = { agents: { id: string; name: string; role?: string }[]; platforms: { id: string; n: number }[]; profiles: { id: string; name: string; kind: string }[] };

const tally = <T extends string | null>(values: T[]) => [...values.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map<T, number>())].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
export const bulkCloseOptions = (d: CxData): BulkCloseOptions => ({
  agents: d.agents.map((a) => ({ id: a.id, name: a.name, role: a.id === d.me ? "owner" : a.role })),
  platforms: tally(d.tickets.filter((t) => !isDone(t)).map((t) => t.channel_kind)),
  profiles: d.channels.map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
});
/** Open tickets from before a moment. A ticket with an open child stays open. */
export function oldTickets(d: CxData, before: string, f: BulkCloseFilter) {
  const rotation = new Set(queueAgents(d).map((a) => a.id));
  const parents = new Set(d.tickets.flatMap((t) => (t.parent_id && !isDone(t) ? [t.parent_id] : [])));
  const any = (list: string[] | undefined, v: string | null) => !list?.length || list.includes(v ?? "none");
  const lastDirection = new Map(d.messages.filter((m) => m.direction !== "note").map((m) => [m.ticket_id, m.direction]));
  return d.tickets.filter((t) => {
    const place = t.assignee_id && rotation.has(t.assignee_id) ? "in_agent" : t.queued_at && !t.assignee_id ? "waiting" : "not_queued";
    return !isDone(t) && t.created_at < before && !parents.has(t.id) && any(f.assignees, t.assignee_id) && (!f.queue || f.queue === place) && any(f.platforms, t.channel_kind) && any(f.profiles, t.channel_id)
      && any(f.statuses, effectiveStatus({ ...t, last_direction: lastDirection.get(t.id) })) && any(f.priorities, t.priority) && any(f.sentiments, t.sentiment);
  });
}
export function previewOld(d: CxData, rows: CxTicket[]): BulkClosePreview {
  const assigned = rows.filter((t) => t.assignee_id).length;
  return {
    total: rows.length, assigned, unassigned: rows.length - assigned, queued: rows.filter((t) => t.queued_at).length, oldest: rows.map((t) => t.created_at).sort()[0] ?? null,
    byPlatform: tally(rows.map((t) => t.channel_kind)), byAssignee: tally(rows.map((t) => t.assignee_id)).map((r) => ({ ...r, name: agentName(d, r.id) ?? "Unassigned" })),
  };
}
