import { AppError, edit, get, logged, newId, run } from "../../../data/common";
import { found, need, nextPosition, put, settle, shift, tweak } from "../../../data/settings";
import { postReply, updateTickets } from "../../../data/tickets";
import { AUTO_FIELDS, renderTemplate, type Automation } from "../../../model/admin/pure/automation";
import type { QuickActionDef } from "../../../slices/settings";
import type { TicketPatch } from "../../../model/inbox/store";

export type AutomationInput = Omit<Automation, "id" | "position"> & { id?: string };
const empty = (v: unknown) => !v || (Array.isArray(v) ? !v.length : typeof v === "object" && !Object.keys(v).length);
const tags = (v?: string[]) => (v ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean);

export const saveAutomationAction = (_brand: string, a: AutomationInput) =>
  run(() => {
    const name = need(a.name, "Name the automation.", 120);
    for (const c of a.conditions) {
      if (!AUTO_FIELDS.find((f) => f.value === c.field)?.ops.includes(c.op)) throw new AppError(`Invalid condition on ${c.field}.`);
      if (c.field === "field" && !c.key) throw new AppError("Choose which field the condition checks.");
      if (c.field === "length" && Number.isNaN(Number(c.value))) throw new AppError("Message length needs a number.");
    }
    if (!a.conditions.length) throw new AppError("Add at least one condition.");
    if (Object.values(a.actions).every(empty)) throw new AppError("Choose at least one action.");
    const old = get().settings.automations.find((x) => x.id === a.id), id = old?.id ?? newId();
    settle(old ? "automation.update" : "automation.create", name, (d) => ({ ...d, settings: { ...d.settings, automations: put(d.settings.automations, { hits: 0, last_hit_at: null, ...old, ...a, id, name, position: old?.position ?? nextPosition(d.settings.automations) }) } }));
    return id;
  });
export const deleteAutomationAction = (_brand: string, id: string) =>
  run(() => {
    const row = found(get().settings.automations.find((a) => a.id === id), "Automation not found.");
    settle("automation.delete", row.name, (d) => ({ ...d, settings: { ...d.settings, automations: d.settings.automations.filter((a) => a.id !== id) } }));
    return null;
  });
export const toggleAutomationAction = (_brand: string, id: string, active: boolean) => run(() => (tweak((s) => ({ automations: s.automations.map((a) => (a.id === id ? { ...a, active } : a)) })), null));
export const moveAutomationAction = (_brand: string, id: string, dir: -1 | 1) => run(() => (tweak((s) => ({ automations: shift(s.automations, id, dir) })), null));
/** Copies an automation for another channel. The demo has one brand, so it always lands in this one. */
export const cloneAutomationAction = (_brand: string, id: string, target: { channel?: string | null; brandId?: string | null }) =>
  run(() => {
    const a = found(get().settings.automations.find((x) => x.id === id), "Automation not found."), copy = newId();
    const conditions = target.channel ? [...a.conditions.filter((c) => c.field !== "channel"), { field: "channel" as const, op: "is" as const, value: target.channel }] : a.conditions;
    const name = `${a.name} (${target.channel ?? "copy"})`.slice(0, 120);
    settle("automation.clone", name, (d) => ({ ...d, settings: { ...d.settings, automations: [...d.settings.automations, { ...a, id: copy, name, conditions, active: false, hits: 0, last_hit_at: null, position: nextPosition(d.settings.automations) }] } }));
    return copy;
  });

export const saveQuickActionAction = (_brand: string, q: { id?: string; name: string; description: string; actions: QuickActionDef }) =>
  run(() => {
    const name = need(q.name, "Name the quick action.", 80), a = q.actions;
    const actions: QuickActionDef = { ...a, reply: a.reply?.trim() || null, note: a.note?.trim() || null, team: a.team?.trim() || null, addTags: tags(a.addTags), removeTags: tags(a.removeTags) };
    if (Object.values(actions).every(empty)) throw new AppError("Choose at least one action.");
    const old = get().settings.quickActions.find((x) => x.id === q.id), id = old?.id ?? newId();
    settle(old ? "quick_action.update" : "quick_action.create", name, (d) => ({ ...d, settings: { ...d.settings, quickActions: put(d.settings.quickActions, { uses: 0, ...old, id, name, description: q.description.slice(0, 200), actions, position: old?.position ?? nextPosition(d.settings.quickActions) }) } }));
    return id;
  });
export const deleteQuickActionAction = (_brand: string, id: string) =>
  run(() => {
    const row = found(get().settings.quickActions.find((a) => a.id === id), "Quick action not found.");
    settle("quick_action.delete", row.name, (d) => ({ ...d, settings: { ...d.settings, quickActions: d.settings.quickActions.filter((a) => a.id !== id) } }));
    return null;
  });
/** Runs one quick action on the chosen tickets: labels first, then the note, then the reply. */
export const runQuickActionAction = (_brand: string, id: string, ticketIds: string[]) =>
  run(() => {
    const qa = found(get().settings.quickActions.find((x) => x.id === id), "Quick action not found."), a = qa.actions, ids = [...new Set(ticketIds)].slice(0, 200);
    const patch: TicketPatch = {
      ...(a.priority ? { priority: a.priority as TicketPatch["priority"] } : {}), ...(a.assignee ? { assignee_id: a.assignee } : {}), ...(a.team ? { team: a.team } : {}), ...(a.addTags?.length ? { addTags: a.addTags } : {}), ...(a.removeTags?.length ? { removeTags: a.removeTags } : {}),
      ...(a.severity ? { severity: a.severity } : {}), ...(a.status && !a.reply ? { status: a.status as TicketPatch["status"] } : {}),
    };
    edit((d0) => {
      let d = Object.keys(patch).length ? updateTickets(d0, ids, patch) : d0;
      if (a.classificationId) d = { ...d, tickets: d.tickets.map((t) => (ids.includes(t.id) ? { ...t, classification: a.classificationId! } : t)) };
      for (const tid of ids) {
        const t = d.tickets.find((x) => x.id === tid);
        if (a.note) d = postReply(d, tid, { body: a.note, note: true }).d;
        if (a.reply) d = postReply(d, tid, { body: renderTemplate(a.reply, { name: d.contacts.find((c) => c.id === t?.contact_id)?.name, ticket: t?.number, brand: d.brand.name }), status: a.status ?? null }).d;
      }
      return logged({ ...d, settings: { ...d.settings, quickActions: d.settings.quickActions.map((x) => (x.id === id ? { ...x, uses: x.uses + ids.length } : x)) } }, "Tickets", "Ran a quick action", `${qa.name}: ${ids.length} tickets`);
    });
    return { tickets: ids.length, failed: 0 };
  });
