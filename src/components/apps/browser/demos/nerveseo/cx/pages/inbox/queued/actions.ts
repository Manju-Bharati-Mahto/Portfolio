import { AppError, edit, get, logged, me, nowIso, run } from "../../../data/common";
import { logEvent } from "../../../data/events";
import { updateTickets } from "../../../data/tickets";
import { withSettings } from "../../../data/settings";
import { handOut, queueAgents } from "../../../model/admin/queue";
import { unqueued } from "../../../model/ops/queued";

const mustBeAgent = () => {
  if (!queueAgents(get()).some((a) => a.id === get().me)) throw new AppError("Only agents take tickets from the queue.");
};
export const pickQueuedAction = (_brand: string, ids: string[]) => run(() => (mustBeAgent(), edit((d) => updateTickets(d, ids, { assignee_id: d.me })), ids.length));
export const runQueueAction = (_brand: string) =>
  run(() => {
    if (!get().settings.queue.enabled) throw new AppError("The queue is off. Turn it on in Settings, Queue & assignment.");
    if (get().settings.queue.paused) throw new AppError("The queue is paused. Resume it first.");
    const r = handOut(get());
    edit(() => logged(r.d, "Status", "Ran the queue", `${r.assigned} assigned`, "/cx/inbox/queued"));
    return { assigned: r.assigned, cleaned: 0, removed: 0 };
  });
export const pauseQueueAction = (_brand: string, paused: boolean) =>
  run(() => {
    edit((d) => logged(withSettings(d, { queue: { ...d.settings.queue, paused, pausedBy: paused ? me(d).name : null, pausedAt: paused ? nowIso() : null } }), "Status", paused ? "Paused the queue" : "Resumed the queue"));
    if (paused) return { paused, assigned: 0 };
    const r = handOut(get());
    edit(() => r.d);
    return { paused, assigned: r.assigned };
  });
export const pauseMyQueueAction = (_brand: string, paused: boolean) => run(() => (mustBeAgent(), edit((d) => ({ ...d, agents: d.agents.map((a) => (a.id === d.me ? { ...a, paused } : a)) })), paused));
export const queueUnassignedAction = (_brand: string) =>
  run(() => {
    const ids = unqueued(get()).map((t) => t.id);
    edit((d) => logged({ ...d, tickets: d.tickets.map((t) => (ids.includes(t.id) ? { ...t, queued_at: nowIso() } : t)) }, "Status", "Queued unassigned tickets", `${ids.length} tickets`));
    return ids.length;
  });
/** The signed-in person's own status, by the id of a custom status or "available" / "offline". */
export const setMyStatusAction = (_brand: string, status: string) =>
  run(() => {
    if (!status) throw new AppError("Pick a status.");
    const custom = get().settings.statuses.find((s) => s.id === status), name = custom?.name ?? (status === "offline" ? "Offline" : status === "break" ? "On break" : "Available");
    edit((d) => ({ ...d, inbox: { ...d.inbox, autoPresence: false }, agents: d.agents.map((a) => (a.id === d.me ? { ...a, status: custom ? (custom.available ? "available" : "break") : status === "offline" ? "offline" : status === "break" ? "break" : "available", statusName: name } : a)) }));
    return null;
  });
export const removeFromQueueAction = (_brand: string, ids: string[]) =>
  run(() => (edit((d) => ids.reduce((x, id) => logEvent(x, id, me(d).name, "queue", "removed from the queue"), { ...d, tickets: d.tickets.map((t) => (ids.includes(t.id) ? { ...t, queued_at: null } : t)) })), ids.length));
