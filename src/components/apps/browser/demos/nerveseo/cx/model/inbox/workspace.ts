import { me } from "../../data/common";
import type { CxData } from "../../store";
import { ticketSignals } from "../insights/signals";
import { ticketBookmarks } from "../ops/bookmarks";
import { listTasks } from "../ops/tasks";
import { listAgents, listCanned, listSeverities, type TicketDetail } from "./store";

export const signed = (d: CxData) => d.settings.signature.enabled && !!d.settings.signature.body.trim();
export const emailSuggestions = (d: CxData) => [...new Set([...d.agents.map((a) => a.email), ...d.contacts.flatMap((c) => (c.email ? [c.email] : []))])].slice(0, 60);

/** Everything a conversation needs around it, the same in the inbox and on the full ticket page. */
export function ticketWorkspace(d: CxData, selected: TicketDetail | null) {
  const id = selected?.ticket.id;
  return {
    brand: { id: d.brand.id, name: d.brand.name }, me: { id: d.me, name: me(d).name }, agents: listAgents(d), teams: d.teams, canned: listCanned(d), ai: true, settings: d.inbox.settings, severities: listSeverities(d),
    hasSignature: signed(d), hasEmail: d.channels.some((c) => c.kind === "email" && c.status !== "paused"), emailSuggestions: emailSuggestions(d),
    fieldDefs: d.settings.fields.filter((f) => f.scope === "ticket" && !f.hidden), tree: d.settings.classes, quickActions: d.settings.quickActions.map((q) => ({ id: q.id, name: q.name, description: q.description })),
    signals: id ? ticketSignals(d, id) : null, ops: id ? { tasks: listTasks(d, { ticketId: id }), bookmarks: ticketBookmarks(d, id) } : null,
  };
}
