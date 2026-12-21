import type { CxData } from "../../store";
import type { ActivityCategory } from "./activity-model";

const DAY = 86_400_000;
/** The page counts whole days in Indian time. */
const istDay = (ms: number) => new Date(ms + 5.5 * 3_600_000).toISOString().slice(0, 10);
const isDay = (v: string | undefined) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function activityRange(sp: Record<string, string | undefined>, now = Date.now()) {
  if (isDay(sp.from) && isDay(sp.to) && sp.from! <= sp.to!) return { from: sp.from!, to: sp.to!, days: 0 };
  const days = [1, 7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 7;
  return { from: istDay(now - (days - 1) * DAY), to: istDay(now), days };
}

export type ActivityRow = { id: string; at: string; who: string; category: ActivityCategory; label: string; target: string; detail: string; ticketId: string | null };
export type ActivityFilter = { from: string; to: string; category?: string | null; userName?: string | null; q?: string | null; limit?: number; offset?: number };

const AREAS: Record<string, ActivityCategory> = { Tickets: "ticket", Publishing: "publishing", Listening: "listening", Users: "team", Profiles: "profile", Status: "status", Account: "access" };
const EVENTS: Record<string, string> = { created: "Opened the ticket", assigned: "Assigned", status: "Status" };

/** Everything people did: the log, ticket events, replies and notes, and status changes, newest first. */
export function listActivity(d: CxData, f: ActivityFilter): { rows: ActivityRow[]; more: boolean } {
  const name = new Map(d.agents.map((a) => [a.id, a.name]));
  const number = new Map(d.tickets.map((t) => [t.id, `#${t.number}`]));
  const from = Date.parse(`${f.from}T00:00:00+05:30`), to = Date.parse(`${f.to}T23:59:59.999+05:30`), limit = f.limit ?? 200, offset = f.offset ?? 0, q = (f.q ?? "").trim().toLowerCase();
  const all: ActivityRow[] = [
    ...d.activity.map((a) => ({ id: `a:${a.id}`, at: a.created_at, who: name.get(a.user_id) ?? "System", category: AREAS[a.area] ?? ("settings" as const), label: a.action, target: a.detail, detail: "", ticketId: d.tickets.find((t) => a.detail === `#${t.number}`)?.id ?? null })),
    ...d.events.map((e) => ({ id: `e:${e.id}`, at: e.created_at, who: e.actor, category: "ticket" as const, label: e.kind === "assigned" || e.kind === "status" ? `Updated: ${e.detail}` : (EVENTS[e.kind] ?? e.detail), target: number.get(e.ticket_id) ?? "", detail: "", ticketId: e.ticket_id })),
    ...d.messages.filter((m) => m.author_user_id && m.direction !== "in").map((m) => ({ id: `m:${m.id}`, at: m.created_at, who: m.author_name, category: "ticket" as const, label: m.direction === "note" ? "Added an internal note" : "Replied", target: number.get(m.ticket_id) ?? "", detail: m.body.replace(/\s+/g, " ").slice(0, 240), ticketId: m.ticket_id })),
    ...d.settings.statusLog.map((s) => ({ id: `s:${s.id}`, at: s.started_at, who: name.get(s.user) ?? "", category: "status" as const, label: "Changed status", target: s.status, detail: "", ticketId: null })),
  ];
  const rows = all
    .filter((r) => {
      const at = Date.parse(r.at);
      return at >= from && at <= to && (!f.category || r.category === f.category) && (!f.userName || r.who === f.userName) && (!q || `${r.who} ${r.label} ${r.target} ${r.detail}`.toLowerCase().includes(q));
    })
    .sort((a, b) => b.at.localeCompare(a.at));
  return { rows: rows.slice(offset, offset + limit), more: rows.length > offset + limit };
}
