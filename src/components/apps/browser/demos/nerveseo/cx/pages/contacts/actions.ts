import type { CxContact } from "@/lib/demos/nerveseo-cx";
import { AppError, edit, get, logged, me, newId, nowIso, run } from "../../data/common";
import { found, isEmail } from "../../data/settings";

const change = (id: string, patch: (c: CxContact) => CxContact) => edit((d) => ({ ...d, contacts: d.contacts.map((c) => (c.id === id ? patch(c) : c)) }));
type Patch = { name?: string; email?: string | null; phone?: string | null; tags?: string[]; attributes?: Record<string, string> };
export const updateContactAction = (_brand: string, id: string, p: Patch) =>
  run(() => {
    const email = p.email?.trim().toLowerCase() || null;
    if (email && !isEmail(email)) throw new AppError("Enter a valid email address.");
    if (email && get().contacts.some((c) => c.id !== id && c.email === email)) throw new AppError("Another contact has this email. Merge them instead.");
    change(id, (c) => ({ ...c, ...p, ...("email" in p ? { email } : {}), ...(p.name != null ? { name: p.name.trim().slice(0, 160) } : {}) }));
    return null;
  });
export const addNoteAction = (_brand: string, id: string, body: string) =>
  run(() => {
    if (!body.trim()) throw new AppError("Write the note first.");
    change(id, (c) => ({ ...c, notes: [{ id: newId(), author: me().name, body: body.trim().slice(0, 4000), created_at: nowIso() }, ...c.notes] }));
    return null;
  });
export const deleteNoteAction = (_brand: string, noteId: string) => run(() => (edit((d) => ({ ...d, contacts: d.contacts.map((c) => ({ ...c, notes: c.notes.filter((n) => n.id !== noteId) })) })), null));

/** Moves the tickets, notes, handles and labels of the others to one contact, and removes the others. */
export const mergeContactsAction = (_brand: string, targetId: string, sourceIds: string[]) =>
  run(() => {
    const target = found(get().contacts.find((c) => c.id === targetId), "Contact not found."), from = get().contacts.filter((c) => sourceIds.includes(c.id) && c.id !== targetId), ids = from.map((c) => c.id), all = [target, ...from];
    if (!from.length) throw new AppError("Choose a contact to merge.");
    const merged: CxContact = {
      ...target, email: all.find((c) => c.email)?.email ?? null, phone: all.find((c) => c.phone)?.phone ?? null, tags: [...new Set(all.flatMap((c) => c.tags))], notes: all.flatMap((c) => c.notes),
      handles: Object.assign({}, ...[...all].reverse().map((c) => c.handles)), attributes: Object.assign({}, ...[...all].reverse().map((c) => c.attributes)),
      first_seen: all.map((c) => c.first_seen).sort()[0], last_seen: all.map((c) => c.last_seen).sort().at(-1) ?? target.last_seen,
    };
    edit((d) => logged({ ...d, contacts: d.contacts.filter((c) => !ids.includes(c.id)).map((c) => (c.id === targetId ? merged : c)), tickets: d.tickets.map((t) => (ids.includes(t.contact_id) ? { ...t, contact_id: targetId } : t)) }, "Contacts", "Merged contacts", `${from.length} into ${target.name}`, `/cx/contacts/${targetId}`));
    return null;
  });
/** Removes the contact with the tickets and messages that belong to it. */
export const deleteContactAction = (_brand: string, id: string) =>
  run(() => {
    const c = found(get().contacts.find((x) => x.id === id), "Contact not found."), gone = new Set(get().tickets.filter((t) => t.contact_id === id).map((t) => t.id));
    edit((d) => logged({ ...d, contacts: d.contacts.filter((x) => x.id !== id), tickets: d.tickets.filter((t) => !gone.has(t.id)), messages: d.messages.filter((m) => !gone.has(m.ticket_id)), bookmarks: d.bookmarks.filter((b) => !gone.has(b.ticket_id)), mentions: d.mentions.map((m) => (m.ticket_id && gone.has(m.ticket_id) ? { ...m, ticket_id: null } : m)) }, "Contacts", "Deleted a contact", c.name));
    return null;
  });
