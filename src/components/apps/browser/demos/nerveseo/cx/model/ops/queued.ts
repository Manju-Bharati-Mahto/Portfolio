import { isDone } from "@/lib/demos/nerveseo-cx";
import type { CxData } from "../../store";
import { queueAgents, waitingTickets } from "../admin/queue";
import { orderQueue } from "../admin/pure/queue";

/** The assignment queue: who is waiting, in the order they will be handed out, and what agents already hold. */
export function queuedTickets(d: CxData) {
  const weight = (name: string | null) => d.settings.queue.segments.find((s) => s.name === name)?.weight ?? 0;
  const rows = waitingTickets(d), line = orderQueue(rows.filter((r) => !r.queue_agent).map((r) => ({ ...r, segmentWeight: weight(r.segment), created_at: r.queued_at })));
  const place = new Map(line.map((r, i) => [r.id, i + 1]));
  return { settings: d.settings.queue, agents: queueAgents(d), rows: rows.map((r) => ({ ...r, assignee_id: r.queue_agent, position: place.get(r.id) ?? null })) };
}
/** Open tickets nobody has that never entered the queue. */
export const unqueued = (d: CxData) => d.tickets.filter((t) => !isDone(t) && !t.assignee_id && !t.queued_at);
