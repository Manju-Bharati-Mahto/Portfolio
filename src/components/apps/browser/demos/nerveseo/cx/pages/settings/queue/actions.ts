import { patchTicket } from "@/lib/demos/nerveseo-cx";
import { agentName, AppError, edit, get, me, newId, nowIso, run } from "../../../data/common";
import { logEvent } from "../../../data/events";
import { need, put, settle, withSettings } from "../../../data/settings";
import { handOut, oldTickets, previewOld, resetQueue, type BulkCloseFilter } from "../../../model/admin/queue";
import { isTime, zoneOk } from "../../../model/admin/zone";
import type { AgentQueueInfo, QueueSettings, SettingsSlice, UserStatus } from "../../../slices/settings";
import type { CxData } from "../../../store";

const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(n) || low));

/** Runs the queue on the current data and returns how many tickets it handed out. */
function runNow() {
  const r = handOut(get());
  if (r.assigned) edit(() => r.d);
  return r.assigned;
}
const agentInfo = (d: CxData, id: string, patch: Partial<AgentQueueInfo>): Partial<SettingsSlice> => ({ agentInfo: { ...d.settings.agentInfo, [id]: { ...(d.settings.agentInfo[id] ?? { capacity: null, officeStart: null, officeEnd: null, timezone: null, since: nowIso(), pausedBy: null }), ...patch } } });

export const saveQueueSettingsAction = (_brand: string, s: Omit<QueueSettings, "rrCursor">, timer: { showQueueTimer: boolean; queueTimerMinutes: number }) =>
  run(() => {
    const segments = s.segments.map((x) => ({ ...x, id: x.id || newId(), name: need(x.name, "Name every segment.", 60), match: x.match.filter((m) => m.values.length) }));
    if (segments.some((x) => !x.match.length)) throw new AppError("Every segment needs at least one rule with a value.");
    settle("queue.settings", "Queue & assignment", (d) => withSettings(d, {
      queue: { ...d.settings.queue, enabled: s.enabled, assignmentType: s.assignmentType, maxPerAgent: between(s.maxPerAgent, 1, 200), cleanupMinutes: s.cleanupMinutes ? between(s.cleanupMinutes, 1, 10_080) : null, resetOnStatus: s.resetOnStatus, resetAfterMinutes: between(s.resetAfterMinutes, 0, 10_080), removeOn: s.removeOn, byTimezone: s.byTimezone, segments },
      admin: { ...d.settings.admin, showQueueTimer: timer.showQueueTimer, queueTimerMinutes: between(timer.queueTimerMinutes, 1, 10_080) },
    }), s.enabled ? `on, ${s.assignmentType}` : "off");
  });

/** The status menu in the header reads the same list. */
const withStatuses = (d: CxData, statuses: UserStatus[]) => withSettings(d, { statuses });
export const saveStatusAction = (_brand: string, s: { id?: string; name: string; available: boolean; limit_minutes: number | null }) =>
  run(() => {
    const name = need(s.name, "Name the status.", 40), list = get().settings.statuses, old = list.find((x) => x.id === s.id);
    if (["available", "offline"].includes(name.toLowerCase()) || list.some((x) => x.id !== s.id && x.name.toLowerCase() === name.toLowerCase())) throw new AppError("A status with that name already exists.");
    const row = { id: s.id ?? newId(), name, available: s.available, limit_minutes: s.available || !s.limit_minutes ? null : between(s.limit_minutes, 1, 1440), position: old?.position ?? list.length + 1 };
    settle(s.id ? "queue.status_update" : "queue.status_create", name, (d) => {
      const next = withStatuses(d, put(d.settings.statuses, row));
      return old ? { ...next, agents: next.agents.map((a) => (a.statusName === old.name ? { ...a, statusName: name, status: row.available ? "available" : "break" } : a)) } : next;
    });
  });
export const deleteStatusAction = (_brand: string, id: string) =>
  run(() => {
    const old = get().settings.statuses.find((s) => s.id === id);
    settle("queue.status_delete", old?.name ?? "", (d) => {
      const next = withStatuses(d, d.settings.statuses.filter((s) => s.id !== id));
      return { ...next, agents: next.agents.map((a) => (a.statusName === old?.name ? { ...a, statusName: a.status === "available" ? "Available" : "Away" } : a)) };
    });
  });
export const saveTeamZoneAction = (_brand: string, teamId: string, z: { timezone: string; start: string; end: string }) =>
  run(() => {
    if (!zoneOk(z.timezone)) throw new AppError("Unknown timezone");
    if (!isTime(z.start) || !isTime(z.end)) throw new AppError("Use HH:MM");
    settle("team.hours", teamId, (d) => withSettings(d, { teamInfo: { ...d.settings.teamInfo, [teamId]: { ...d.settings.teamInfo[teamId], ...z } } }), `${z.start} to ${z.end} ${z.timezone}`);
  });

export const pauseQueueAllAction = (_brand: string, paused: boolean) =>
  run(() => {
    settle(paused ? "queue.pause_all" : "queue.resume_all", "Queue", (d) => withSettings(d, { queue: { ...d.settings.queue, paused, pausedBy: paused ? d.me : null, pausedAt: paused ? nowIso() : null } }));
    return { paused, assigned: paused ? 0 : runNow() };
  });
export const pauseAgentAction = (_brand: string, userId: string, paused: boolean) =>
  run(() => {
    settle(paused ? "queue.pause" : "queue.resume", agentName(get(), userId) ?? "", (d) => withSettings({ ...d, agents: d.agents.map((a) => (a.id === userId ? { ...a, paused } : a)) }, agentInfo(d, userId, { pausedBy: paused ? me(d).name : null })));
    if (!paused) runNow();
  });
export const resetAgentQueueAction = (_brand: string, userId: string) =>
  run(() => {
    const r = resetQueue(get(), userId, me().name);
    settle("queue.reset", agentName(get(), userId) ?? "", () => r.d, `${r.moved} tickets`);
    return r.moved;
  });
export const setAgentStatusAction = (_brand: string, userId: string, status: string) =>
  run(() => {
    const d = get(), custom = d.settings.statuses.find((s) => s.id === status);
    const kind = status === "available" || custom?.available ? "available" : status === "offline" ? "offline" : custom ? "break" : null;
    if (!kind) throw new AppError("Unknown status.");
    const name = custom?.name ?? (kind === "available" ? "Available" : "Offline"), now = nowIso();
    settle("agent.status", agentName(d, userId) ?? "", (x) => {
      const next = withSettings({ ...x, agents: x.agents.map((a) => (a.id === userId ? { ...a, status: kind, statusName: name } : a)) }, {
        ...agentInfo(x, userId, { since: now }),
        statusLog: [{ id: newId(), user: userId, status: name, started_at: now, ended_at: null, over_limit: false }, ...x.settings.statusLog.map((l) => (l.user === userId && !l.ended_at ? { ...l, ended_at: now } : l))],
      });
      // Leaving "available" gives unanswered tickets back at once only when the delay is set to zero
      return kind !== "available" && x.settings.queue.resetOnStatus && x.settings.queue.resetAfterMinutes === 0 ? resetQueue(next, userId, me(x).name).d : next;
    }, name);
    if (kind === "available") runNow();
  });
export const setAgentSettingsAction = (_brand: string, userId: string, p: { capacity?: number | null; officeStart?: string | null; officeEnd?: string | null; timezone?: string | null }) =>
  run(() => {
    if (p.timezone && !zoneOk(p.timezone)) throw new AppError("Unknown timezone");
    settle("queue.agent", agentName(get(), userId) ?? "", (d) => withSettings(d, agentInfo(d, userId, { capacity: p.capacity ? between(p.capacity, 1, 200) : null, officeStart: p.officeStart || null, officeEnd: p.officeEnd || null, timezone: p.timezone || null })), `limit ${p.capacity ?? "default"}`);
  });
export const runQueueNowAction = (_brand: string) => run(() => ({ assigned: runNow(), paused: get().settings.queue.paused }));

/** A date and time in Indian time, as the moment it means. */
function istMoment(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isTime(time)) throw new AppError("Pick a date and time.");
  return new Date(`${date}T${time}:00+05:30`);
}
export const previewBulkCloseAction = (_brand: string, date: string, time: string, filter: BulkCloseFilter = {}) => run(() => previewOld(get(), oldTickets(get(), istMoment(date, time).toISOString(), filter)));
export const bulkCloseAction = (_brand: string, date: string, time: string, label: string, filter: BulkCloseFilter = {}) =>
  run(() => {
    const before = istMoment(date, time);
    if (before.getTime() > Date.now() + 60_000) throw new AppError("Pick a moment in the past.");
    const d = get(), ids = new Set(oldTickets(d, before.toISOString(), filter).map((t) => t.id)), now = nowIso();
    settle("ticket.bulk_close", `${ids.size} tickets`, (x) => {
      const next: CxData = {
        ...x,
        tickets: x.tickets.map((t) => (ids.has(t.id) ? patchTicket(t, { status: "closed" }, now) : t)),
        tasks: x.tasks.map((k) => (k.ticket_id && ids.has(k.ticket_id) && k.source === "handoff" && !k.completed_at ? { ...k, status: "done", completed_at: now, updated_at: now } : k)),
      };
      return [...ids].reduce((y, id) => logEvent(y, id, me(x).name, "status", "closed the ticket (clean-up)"), next);
    }, `Closed every open ticket from before ${label}`);
    return ids.size;
  });
