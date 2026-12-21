import { logEvent } from "../../data/events";
import { AppError, agentName, edit, get, logged, me, newId, nowIso, run } from "../../data/common";
import { filesOf, handOff, note, NOBODY, openTicket, postReply, tell, ticketOr, updateTickets, withInbox, type Delivery, type ReplyInput } from "../../data/tickets";
import { put, withSettings } from "../../data/settings";
import { normDomains, normPrefs, normSettings, blockedRecipients, composeSubject, parseAddresses, reminderError, type InboxPrefs, type InboxSettings } from "../../model/inbox/model";
import { listCanned, threads, type TicketPatch } from "../../model/inbox/store";
import type { ReviewVerdict, TicketReview } from "../../model/inbox/reviews-model";
import { validateValues } from "../../model/admin/pure/fields";

export type { Delivery, ReplyInput };

export const updateTicketsAction = (_brand: string, ids: string[], patch: TicketPatch) => run(() => (edit((d) => updateTickets(d, ids, patch)), ids.length));
export const replyAction = (_brand: string, ticketId: string, input: ReplyInput) =>
  run(() => {
    const r = postReply(get(), ticketId, input);
    edit(() => r.d);
    return r.result;
  });

/** Hide, show or remove a comment on the university's own post. */
export const moderateCommentAction = (_brand: string, ticketId: string, messageId: string, action: "hide" | "unhide" | "delete") =>
  run(() => {
    edit((d) => logEvent({ ...d, messages: d.messages.map((m) => (m.id === messageId ? { ...m, moderation: action === "unhide" ? null : action === "hide" ? "hidden" : "deleted" } : m)) }, ticketId, me(d).name, "moderation", `${action === "delete" ? "deleted" : action === "hide" ? "hid" : "unhid"} the comment`));
    return action === "unhide" ? null : `Marked here as ${action === "hide" ? "hidden" : "deleted"}. The real post is not touched.` as string | null;
  });
export const manageReplyAction = (_brand: string, ticketId: string, messageId: string, action: "edit" | "delete", text?: string) =>
  run(() => {
    if (action === "edit" && !text?.trim()) throw new AppError("Write a message first.");
    edit((d) => logEvent({ ...d, messages: d.messages.map((m) => (m.id === messageId ? (action === "edit" ? { ...m, body: text!.trim(), edited_at: nowIso() } : { ...m, moderation: "deleted" }) : m)) }, ticketId, me(d).name, "moderation", `${action === "edit" ? "edited" : "deleted"} a reply`));
    return null as string | null;
  });

export const mergeAction = (_brand: string, targetId: string, sourceIds: string[], numbers: number[] = []) =>
  run(() => {
    const d = get(), target = ticketOr(targetId), missing = numbers.filter((n) => !d.tickets.some((t) => t.number === n));
    if (missing.length) throw new AppError(`Ticket ${missing.map((n) => `#${n}`).join(", ")} not found.`);
    const from = d.tickets.filter((t) => t.id !== targetId && (sourceIds.includes(t.id) || numbers.includes(t.number))), ids = from.map((t) => t.id);
    if (!from.length) throw new AppError("Pick at least one other ticket to merge.");
    const move = <T extends { ticket_id: string | null }>(list: T[]) => list.map((x) => (ids.includes(x.ticket_id ?? "") ? { ...x, ticket_id: targetId } : x));
    edit((x) => {
      let next = { ...x, messages: move(x.messages), mentions: move(x.mentions), tickets: x.tickets.map((t) => (t.parent_id && ids.includes(t.parent_id) && t.id !== targetId ? { ...t, parent_id: targetId } : t)) };
      next = withInbox(next, { reminders: move(x.inbox.reminders), emails: move(x.inbox.emails) });
      next = updateTickets(next, ids, { status: "closed", addTags: ["merged"] });
      for (const s of from) next = logEvent(note(next, s.id, `Merged into ticket #${target.number}.`), targetId, me(x).name, "merge", `Merged #${s.number} into this ticket`);
      return target.status === "solved" || target.status === "closed" ? updateTickets(next, [targetId], { status: "open" }) : next;
    });
    return from.length;
  });
export const cannedUsedAction = (_brand: string, id: string) => run(() => (edit((d) => withSettings(d, { canned: d.settings.canned.map((c) => (c.id === id ? { ...c, uses: c.uses + 1 } : c)) })), null));
export const listTemplatesAction = (_brand: string) => run(() => ({ templates: listCanned(get()), canEdit: true, brandName: get().brand.name }));
export const saveTemplateAction = (_brand: string, t: { title: string; shortcut: string; body: string }) =>
  run(() => {
    if (!t.title.trim() || !t.body.trim()) throw new AppError("A template needs a title and a text.");
    edit((d) => logged(withSettings(d, { canned: [...d.settings.canned, { id: newId(), title: t.title.trim(), shortcut: t.shortcut.trim(), body: t.body.trim(), uses: 0 }] }), "Settings", "Added a response template", t.title.trim(), "/cx/settings/automation"));
    return null;
  });

export const newTicketAction = (_brand: string, input: { name: string; email: string; phone: string; subject: string; body: string; channel: string }) =>
  run(() => {
    if (!input.subject.trim() || !input.body.trim()) throw new AppError("Subject and description are required.");
    if (!input.name.trim() && !input.email.trim() && !input.phone.trim()) throw new AppError("Add the customer's name, email or phone.");
    if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new AppError("Enter a valid email address.");
    const d = get(), channel = d.channels.find((c) => c.kind === input.channel) ?? d.channels.find((c) => c.kind === "email")!;
    const r = openTicket(d, { ...input, email: input.email.trim(), phone: input.phone.trim(), channelId: channel.id });
    edit(() => logged(r.d, "Tickets", "Created a ticket", `#${r.ticket.number} ${r.ticket.subject}`, `/cx/ticket/${r.ticket.id}`));
    return { id: r.ticket.id, number: r.ticket.number };
  });

export const saveReminderAction = (_brand: string, input: { id?: string; ticketId: string; remindAt: string; note: string; userIds: string[] }) =>
  run(() => {
    const problem = reminderError(input.remindAt);
    if (problem) throw new AppError(problem);
    edit((d) => {
      const who = me(d), old = d.inbox.reminders.find((r) => r.id === input.id), people = input.userIds.length ? input.userIds : [d.me], at = new Date(input.remindAt).toISOString();
      const row = { id: old?.id ?? newId(), ticket_id: input.ticketId, remind_at: at, note: input.note.slice(0, 500), user_ids: people, created_by: old?.created_by ?? d.me, created_by_name: old?.created_by_name ?? who.name, fired_at: null };
      return logEvent(withInbox(d, { reminders: put(d.inbox.reminders, row) }), input.ticketId, who.name, "reminder", `${old ? "edited" : "set"} a reminder (${people.map((p) => agentName(d, p)).join(", ")})`);
    });
    return null;
  });
/** Marks a reminder as seen, so it does not come up again. */
export const dismissReminderAction = (_brand: string, id: string) => run(() => (edit((d) => withInbox(d, { reminders: d.inbox.reminders.map((r) => (r.id === id ? { ...r, fired_at: nowIso() } : r)) })), null));
export const deleteReminderAction = (_brand: string, id: string) =>
  run(() => {
    const r = get().inbox.reminders.find((x) => x.id === id);
    if (r) edit((d) => logEvent(withInbox(d, { reminders: d.inbox.reminders.filter((x) => x.id !== id) }), r.ticket_id, me(d).name, "reminder", "deleted a reminder"));
    return null;
  });

export const createChildAction = (_brand: string, parentId: string, input: { subject: string; body: string; assigneeId?: string | null }) =>
  run(() => {
    const d = get(), p = ticketOr(parentId);
    if (p.parent_id) throw new AppError("A child ticket can't have children of its own. Create it under the parent instead.");
    if (!input.subject.trim()) throw new AppError("Give the child ticket a subject.");
    const r = openTicket(d, { subject: input.subject, body: input.body, channelId: p.channel_id, contactId: p.contact_id, priority: p.priority, team: p.team, parentId, assigneeId: input.assigneeId ?? null });
    edit(() => handOff(logEvent(r.d, parentId, me(d).name, "parent", `created child ticket #${r.ticket.number}`), [r.ticket.id], input.assigneeId ?? null));
    return { id: r.ticket.id, number: r.ticket.number };
  });
export const linkParentAction = (_brand: string, childId: string, parentNumber: number) =>
  run(() => {
    const d = get(), child = ticketOr(childId), p = d.tickets.find((t) => t.number === parentNumber);
    if (!p) throw new AppError(`Ticket #${parentNumber} not found.`);
    if (p.id === childId) throw new AppError("A ticket can't be its own parent.");
    if (p.parent_id) throw new AppError(`#${p.number} is itself a child ticket; link to its parent instead.`);
    if (d.tickets.some((t) => t.parent_id === childId)) throw new AppError("This ticket has child tickets, so it can't become a child.");
    edit((x) => logEvent(logEvent({ ...x, tickets: x.tickets.map((t) => (t.id === childId ? { ...t, parent_id: p.id } : t)) }, childId, me(x).name, "parent", `linked as a child of #${p.number}`), p.id, me(x).name, "parent", `linked #${child.number} as a child ticket`));
    return null;
  });
export const unlinkParentAction = (_brand: string, childId: string) =>
  run(() => (edit((d) => logEvent({ ...d, tickets: d.tickets.map((t) => (t.id === childId ? { ...t, parent_id: null } : t)) }, childId, me(d).name, "parent", "unlinked from its parent")), null));

export const assignAction = (_brand: string, ticketId: string, input: { assigneeId: string | null; note: string; attachmentIds: string[] }) =>
  run(() => {
    edit((d) => {
      const files = filesOf(input.attachmentIds), text = input.note.trim();
      let next = updateTickets(d, [ticketId], { assignee_id: input.assigneeId });
      if (text || files.length) next = note(next, ticketId, `Assigned to ${agentName(d, input.assigneeId) ?? "nobody"}${text ? `: ${text}` : ""}`, files);
      next = { ...next, tasks: next.tasks.map((k) => (k.source === "handoff" && k.ticket_id === ticketId && !k.completed_at ? { ...k, handoff_note: text } : k)) };
      return input.assigneeId === d.me ? next : tell(next, input.assigneeId, { title: "Ticket assigned", body: text, link: `/cx/ticket/${ticketId}`, kind: "ticket" });
    });
    return null;
  });
export const coachingNoteAction = (_brand: string, ticketId: string, input: { note: string; alsoTask?: boolean }) =>
  run(() => {
    const d = get(), text = input.note.trim(), t = ticketOr(ticketId);
    if (!text) throw new AppError("Write a note first.");
    const answered = [...(threads(d.messages).get(ticketId) ?? [])].reverse().find((m) => m.direction === "out" && m.author_user_id)?.author_user_id ?? t.assignee_id, who = agentName(d, answered);
    edit((x) => {
      const next = logEvent(note(x, ticketId, `Coaching note${who ? ` for ${who}` : ""}: ${text}`), ticketId, me(x).name, "coaching", `left a coaching note${who ? ` for ${who}` : ""}`);
      return input.alsoTask && answered && answered !== x.me ? { ...next, tasks: [{ id: newId(), number: Math.max(...x.tasks.map((k) => k.number)) + 1, title: `Coaching note on #${t.number}`, description: text, status: "open" as const, priority: "normal" as const, due_at: null, remind_minutes: 60, assignee_id: answered, ticket_id: ticketId, classification_path: "", created_by: me(x).name, created_at: nowIso(), updated_at: nowIso(), completed_at: null, source: "manual", handoff_note: "", comments: [] }, ...next.tasks] } : next;
    });
    return { notified: answered && answered !== d.me ? who : null };
  });

export type EmailInput = { kind: "escalate" | "forward" | "compose"; to: string; cc: string; bcc: string; subject: string; body: string; attachmentIds: string[]; originalAttachmentIds: string[]; includeHistory: boolean; includeSignature: boolean };
export const sendEmailAction = (_brand: string, ticketId: string, input: EmailInput) =>
  run(() => {
    const d = get(), t = ticketOr(ticketId), to = parseAddresses(input.to), cc = parseAddresses(input.cc), bcc = parseAddresses(input.bcc), allowed = d.inbox.settings.allowedEmailDomains;
    const invalid = [...to.invalid, ...cc.invalid, ...bcc.invalid];
    if (invalid.length) throw new AppError(`Not a valid email address: ${invalid.join(", ")}`);
    if (!to.valid.length) throw new AppError("Add at least one recipient.");
    const blocked = blockedRecipients([...to.valid, ...cc.valid, ...bcc.valid], allowed);
    if (blocked.length) throw new AppError(`Email to ${blocked.join(", ")} isn't allowed. Allowed domains: ${allowed.join(", ")}.`);
    if (!input.body.trim() && input.kind !== "forward") throw new AppError("Write a message first.");
    const subject = composeSubject(input.subject.trim() || t.subject, t.number, input.kind), label = { escalate: "Escalated via email", forward: "Forwarded", compose: "Email sent" }[input.kind], files = filesOf([...input.attachmentIds, ...input.originalAttachmentIds]);
    edit((x) => {
      const who = me(x).name, row = { id: newId(), ticket_id: ticketId, kind: input.kind, to_addrs: to.valid, cc_addrs: cc.valid, bcc_addrs: bcc.valid, subject, body: input.body, attachments: files, status: "sent", error: null, sent_by_name: who, created_at: nowIso() };
      let next = note(withInbox(x, { emails: [...x.inbox.emails, row] }), ticketId, `${label} to ${to.valid.join(", ")}${cc.valid.length ? ` · cc ${cc.valid.join(", ")}` : ""}\nSubject: ${subject}\n\n${input.body.trim()}`, files);
      if (input.kind === "escalate") next = { ...next, tickets: next.tickets.map((k) => (k.id === ticketId ? { ...k, escalated_at: nowIso() } : k)) };
      return logged(logEvent(next, ticketId, who, input.kind, `${label.toLowerCase()} to ${to.valid.join(", ")}`), "Tickets", label, `#${t.number}`, `/cx/ticket/${ticketId}`);
    });
    return { status: "sent" as "sent" | "failed", error: null as string | null, subject, note: NOBODY };
  });

export type ClassNode = { id: string; parentId: string | null; label: string; level: number; sentiment: string | null };
export const classificationTreeAction = (_brand: string) => run(() => ({ nodes: get().settings.classes.filter((n) => !n.hidden) as ClassNode[], current: Object.fromEntries(get().tickets.flatMap((t) => (t.classification ? [[t.id, [t.classification]]] : []))) as Record<string, string[]>, canSetUp: true }));
export const classifyAction = (_brand: string, ticketId: string, input: { classificationIds?: string[]; values?: Record<string, unknown> }) =>
  run(() => {
    const d = get(), t = ticketOr(ticketId);
    const values = input.values ? { ...t.values, ...input.values } : t.values;
    const problems = input.values ? validateValues(d.settings.fields.filter((f) => f.scope === "ticket" && f.key in input.values!), input.values) : null;
    const first = problems && (Array.isArray(problems) ? problems[0] : Object.values(problems)[0]);
    if (first) throw new AppError(String(first));
    const id = input.classificationIds ? (input.classificationIds[input.classificationIds.length - 1] ?? null) : t.classification, label = d.settings.classes.find((n) => n.id === id)?.label;
    edit((x) => logEvent({ ...x, tickets: x.tickets.map((k) => (k.id === ticketId ? { ...k, classification: id, values, updated_at: nowIso() } : k)) }, ticketId, me(x).name, "fields", input.classificationIds ? (label ? `classified as ${label}` : "removed the classification") : "updated the ticket details"));
    return null;
  });

export const savePrefsAction = (_brand: string, patch: Partial<InboxPrefs>) => run(() => (edit((d) => withInbox(d, { prefs: normPrefs({ ...d.inbox.prefs, ...patch }) })), get().inbox.prefs));
export const saveSignatureAction = (_brand: string, input: { body: string; imageFileId: string | null; enabled: boolean }) => run(() => (edit((d) => withSettings(d, { signature: { body: input.body.slice(0, 2000), enabled: input.enabled } })), null));
export const saveSettingsAction = (_brand: string, patch: Partial<InboxSettings>) =>
  run(() => {
    edit((d) => logged(withInbox(d, { settings: normSettings({ ...d.inbox.settings, ...patch, ...(patch.allowedEmailDomains ? { allowedEmailDomains: normDomains(patch.allowedEmailDomains) } : {}) }) }), "Settings", "Changed ticket settings", "", "/cx/inbox"));
    return get().inbox.settings;
  });

/* Writing help. These are simple rules on this page; no model is asked. */
const tidy = (text: string) => text.trim().replace(/[ \t]+/g, " ").replace(/\bi\b/g, "I").replace(/\s+([,.!?])/g, "$1").replace(/(^|[.!?]\s+|\n)([a-z])/g, (m) => m.toUpperCase()).replace(/([a-zA-Z0-9])$/, "$1.");
export const NO_TRANSLATE = "Translation needs a model the demo does not call, so the text stays as it is.";
export const aiRewriteAction = (_brand: string, kind: "grammar" | "translate", text: string, _lang?: string) =>
  run(() => {
    if (kind === "translate") throw new AppError(NO_TRANSLATE);
    return tidy(text) as string | null;
  });
export const translateTextAction = (_brand: string, _text: string, _lang = "English") => run((): string | null => { throw new AppError(NO_TRANSLATE); });
export const translateMessageAction = (_brand: string, _messageId: string, _lang: string) => run((): string | null => { throw new AppError(NO_TRANSLATE); });
export const summarizeAction = (_brand: string, ticketId: string) =>
  run(() => {
    const d = get(), t = ticketOr(ticketId), talk = (threads(d.messages).get(ticketId) ?? []).filter((m) => m.direction !== "note"), asked = talk.filter((m) => m.direction === "in"), out = talk.filter((m) => m.direction === "out"), name = d.contacts.find((c) => c.id === t.contact_id)?.name ?? "The customer";
    return `${name} wrote ${asked.length === 1 ? "once" : `${asked.length} times`} about "${t.subject}". The mood is ${t.sentiment}. ${out.length ? `The team answered ${out.length === 1 ? "once" : `${out.length} times`}, last by ${out[out.length - 1].author_name}.` : "Nobody has answered yet."} ${talk[talk.length - 1]?.direction === "in" ? "The customer is waiting for the next reply." : "The next step is with the customer."}` as string | null;
  });

export type TagPerson = { urn: string; name: string; notes: string; tags: string[]; photo_url: string; profile_url: string; department: string; context: string[] };
const people = (q: string) => get().settings.linkedin.filter((p) => !q || `${p.name} ${p.notes} ${p.department} ${p.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
export const searchLinkedInPeopleAction = (_brand: string, q: string) => run(() => people(q.trim()).slice(0, 8).map((p): TagPerson => ({ ...p, context: [] })));
export const suggestLinkedInTagsAction = (_brand: string, ticketId: string, _opts: { allowNoCandidates?: boolean } = {}) =>
  run(() => {
    const t = ticketOr(ticketId), mentions = people("").filter((p) => p.kind === "person").slice(0, 1).map((p): TagPerson => ({ ...p, context: [] }));
    return { comment: `Thank you for sharing this. ${mentions[0] ? `@${mentions[0].name} will be glad to read it.` : "It made our day."}`, mentions, reasons: mentions.map((m) => ({ urn: m.urn, why: m.notes || `Looks after ${t.team ?? "this area"}` })) };
  });
export const saveLinkedInPersonAction = (_brand: string, urn: string, input: { name?: string; notes?: string; tags?: string[] | string; photo_url?: string; profile_url?: string; department?: string }) =>
  run(() => {
    const tags = input.tags == null ? null : Array.isArray(input.tags) ? input.tags : input.tags.split(",").map((x) => x.trim()).filter(Boolean);
    edit((d) => withSettings(d, { linkedin: d.settings.linkedin.map((p) => (p.urn === urn ? { ...p, ...input, tags: tags ?? p.tags } : p)) }));
    return null;
  });
export const nameLinkedInPersonAction = (brand: string, urn: string, name: string, profileUrl = "") => saveLinkedInPersonAction(brand, urn, { name, ...(profileUrl ? { profile_url: profileUrl } : {}) });

export const saveTicketReviewAction = (_brand: string, ticketId: string, input: { rating: number; verdict: string; comment: string }) =>
  run((): TicketReview | null => {
    const d = get(), t = ticketOr(ticketId), old = d.inbox.reviews.find((r) => r.ticket_id === ticketId);
    if (!(input.rating >= 1 && input.rating <= 5)) throw new AppError("Give a rating from 1 to 5.");
    const row: TicketReview = { id: old?.id ?? newId(), ticket_id: ticketId, agent_id: t.assignee_id, agent_name: agentName(d, t.assignee_id), reviewer_name: me(d).name, rating: input.rating, verdict: input.verdict as ReviewVerdict, comment: input.comment.trim(), created_at: old?.created_at ?? nowIso(), updated_at: nowIso() };
    edit((x) => logEvent(withInbox(x, { reviews: put(x.inbox.reviews, row) }), ticketId, me(x).name, "review", `reviewed how the ticket was handled (${input.rating}/5)`));
    return row;
  });
export const deleteTicketReviewAction = (_brand: string, ticketId: string) => run(() => (edit((d) => withInbox(d, { reviews: d.inbox.reviews.filter((r) => r.ticket_id !== ticketId) })), null));
export type ReplyProfile = { id: string; name: string; handle: string; avatar: string | null; urn: string };
export const replyProfilesAction = (_brand: string, kind: string) => run(() => (["facebook", "instagram", "linkedin"].includes(kind) ? get().channels.filter((c) => c.kind === kind && c.status !== "paused") : []).map((c): ReplyProfile => ({ id: c.id, name: c.name, handle: c.handle.replace(/^@/, ""), avatar: null, urn: c.id })));

/** Keeps a picked file in the browser's memory. Nothing is uploaded. */
export const addFilesAction = (_brand: string, picked: File[]) =>
  run(() => {
    const big = picked.find((f) => f.size > 15 * 1024 * 1024);
    if (big) throw new AppError(`${big.name} is larger than 15 MB.`);
    const rows = picked.map((f) => ({ id: newId(), name: f.name, type: f.type || "application/octet-stream", size: f.size, url: "" }));
    edit((d) => withInbox(d, { files: [...d.inbox.files, ...rows] }));
    return rows;
  });
