import { attachPlaybook, patchEvent, tickStep, withNote, type EventPatch, type Playbook } from "@/lib/demos/nerveseo-cx-listening";
import { AppError, edit, get, logged, newId, nowIso, run } from "../../data/common";
import { change, changeEvent, eventOrThrow, runDetection, slice, ticketEvent, writer } from "../../data/listening";
import { draftStatement } from "../../model/listening/crisis";

const within = (v: number, min: number, max: number, what: string) => {
  if (!Number.isFinite(v) || v < min || v > max) throw new AppError(`${what} must be between ${min} and ${max}.`);
  return v;
};

export const runDetectionAction = async (_brand: string) =>
  run(() => {
    const { opened, touched } = change(runDetection);
    return { opened, touched };
  });

export const saveCrisisSettingsAction = async (_brand: string, s: { volumeZ: number; negativeZ: number; minMentions: number; baselineDays: number; windowHours: number; escalationOwner: string; notify: boolean }) =>
  run(() => {
    within(s.volumeZ, 1, 10, "The volume z-score");
    within(s.negativeZ, 1, 10, "The negative z-score");
    within(s.minMentions, 1, 1000, "Minimum mentions");
    within(s.baselineDays, 3, 60, "The baseline");
    edit((d) => logged(slice(d, { settings: { ...d.listening.settings, ...s, escalationOwner: s.escalationOwner.trim() } }), "Crisis", "Changed the detection thresholds", `z ${s.volumeZ} / ${s.negativeZ}, ${s.windowHours}h window`, "/cx/crisis"));
    return null;
  });
export const saveExtraSettingsAction = async (_brand: string, s: { autoTicket: boolean; autoTicketAll: boolean; autoTicketEvery: boolean; ratingDrop: number; trendingAlerts: boolean }) =>
  run(() => {
    within(s.ratingDrop, 0.1, 4, "The rating drop");
    edit((d) => logged(slice(d, { settings: { ...d.listening.settings, ...s } }), "Crisis", "Changed the crisis automation", "", "/cx/crisis"));
    return null;
  });

export const updateEventAction = async (_brand: string, id: string, patch: EventPatch) =>
  run(() => {
    const e = eventOrThrow(get(), id);
    edit((d) => logged(changeEvent(d, id, (x) => patchEvent(x, patch, writer(), nowIso(), newId)), "Crisis", patch.status ? `Set an event to ${patch.status}` : "Changed a crisis event", e.title, `/cx/crisis?event=${id}`));
    return null;
  });
export const addNoteAction = async (_brand: string, id: string, body: string) =>
  run(() => {
    if (!body.trim()) throw new AppError("Write a note first.");
    eventOrThrow(get(), id);
    edit((d) => changeEvent(d, id, (e) => withNote(e, { id: newId(), author_name: writer(), kind: "note", body: body.trim().slice(0, 4000), created_at: nowIso() })));
    return null;
  });

export const ticketEventAction = async (_brand: string, id: string, all: boolean) => run(() => ({ created: change((d) => ticketEvent(d, id, all, writer())).created }));
export const draftStatementAction = async (_brand: string, id: string) => run(() => ({ text: draftStatement(get(), id) }));

export const toggleStepAction = async (_brand: string, eventId: string, playbookId: string, stepId: string, done: boolean) =>
  run(() => {
    eventOrThrow(get(), eventId);
    edit((d) => changeEvent(d, eventId, (e) => tickStep(e, playbookId, stepId, done, writer(), nowIso(), newId())));
    return null;
  });
export const attachPlaybookAction = async (_brand: string, eventId: string, playbookId: string) =>
  run(() => {
    eventOrThrow(get(), eventId);
    const p = get().listening.playbooks.find((x) => x.id === playbookId);
    if (!p) throw new AppError("Playbook not found.");
    edit((d) => changeEvent(d, eventId, (e) => attachPlaybook(e, p, writer(), nowIso(), newId())));
    return null;
  });

export const savePlaybookAction = async (_brand: string, input: { name: string; description: string; autoAttach: Playbook["auto_attach"]; steps: string[] }, id?: string) =>
  run(() => {
    const name = input.name.trim();
    const steps = input.steps.map((s) => s.trim().slice(0, 300)).filter(Boolean).slice(0, 40);
    if (!name) throw new AppError("Name the playbook.");
    if (!steps.length) throw new AppError("Add at least one step.");
    const list = get().listening.playbooks;
    if (!id && list.length >= 30) throw new AppError("A brand can have up to 30 playbooks.");
    const next: Playbook = { id: id ?? newId(), name, description: input.description.trim(), auto_attach: input.autoAttach, steps: steps.map((text, i) => ({ id: `s${i + 1}`, text })), created_at: list.find((p) => p.id === id)?.created_at ?? nowIso() };
    edit((d) => logged(slice(d, { playbooks: id ? list.map((p) => (p.id === id ? next : p)) : [...list, next] }), "Crisis", id ? "Changed a playbook" : "Created a playbook", name, "/cx/crisis/playbooks"));
    return { id: next.id };
  });
/** Its checklists leave the events too. What was ticked stays in their history. */
export const deletePlaybookAction = async (_brand: string, id: string) =>
  run(() => {
    edit((d) => logged(slice(d, { playbooks: d.listening.playbooks.filter((p) => p.id !== id), events: d.listening.events.map((e) => ({ ...e, checklists: e.checklists.filter((c) => c.playbook_id !== id) })) }), "Crisis", "Deleted a playbook", d.listening.playbooks.find((p) => p.id === id)?.name, "/cx/crisis/playbooks"));
    return null;
  });
