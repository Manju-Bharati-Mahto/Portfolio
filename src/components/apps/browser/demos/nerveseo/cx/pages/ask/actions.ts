import { AppError, edit, get, logged, newId, nowIso, run } from "../../data/common";
import { slice, writer } from "../../data/listening";
import { found, isEmail, need } from "../../data/settings";
import { answer, brief } from "../../model/insights/assistant";
import { searchKb } from "../../model/insights/kb";
import { ticketSignals } from "../../model/insights/signals";
import { chunkText, VAULT_LIMITS } from "../../model/insights/vault";

export const briefSettingsAction = (_brand: string, cadence: "off" | "weekly" | "monthly", recipients: string[]) =>
  run(() => {
    const bad = recipients.filter((r) => !isEmail(r));
    if (bad.length) throw new AppError(`Not an email address: ${bad.join(", ")}`);
    edit((d) => logged(slice(d, { briefSettings: { cadence, recipients } }), "Settings", "Changed the brief schedule", cadence, "/cx/ask?tab=briefs"));
    return null;
  });
export const briefNowAction = (_brand: string, period: "weekly" | "monthly") =>
  run(() => (edit((d) => slice(d, { briefs: [{ id: newId(), period, body: brief(d, period), created_at: nowIso() }, ...d.listening.briefs] })), null));
export const connectorTokenAction = (_brand: string, label: string) =>
  run(() => {
    const token = `cxm_demo_${newId().replace(/[^a-z0-9]/gi, "").slice(0, 18)}`;
    edit((d) => logged(slice(d, { tokens: [{ token, label: label.trim() || "Connector", created_at: nowIso(), last_used_at: null }, ...d.listening.tokens] }), "Settings", "Created a connector token", label));
    return { token };
  });
export const revokeConnectorAction = (_brand: string, token: string) => run(() => (edit((d) => slice(d, { tokens: d.listening.tokens.filter((t) => t.token !== token) })), null));
export const aiSignalAction = (_brand: string, ticketId: string) =>
  run(() => {
    const s = found(ticketSignals(get(), ticketId), "Ticket not found.");
    return { csat: s.csat.value, churn: s.churn.score, escalation: s.escalation.score, reason: [...s.churn.reasons, ...s.escalation.reasons][0] ?? "No risk factors" };
  });

/** Drafts a reply from the ticket and the articles that match it. Nothing leaves the page. */
export const groundedReplyAction = (_brand: string, ticketId: string, opts: { instruction?: string; draft?: string } = {}) =>
  run(() => {
    const d = get(), t = found(d.tickets.find((x) => x.id === ticketId), "Ticket not found."), last = d.messages.filter((m) => m.ticket_id === ticketId && m.direction === "in").at(-1);
    const sources = searchKb(d, `${t.subject} ${last?.body ?? ""}`, 4), name = d.contacts.find((c) => c.id === t.contact_id)?.name.split(" ")[0];
    const ask = (opts.instruction ?? "").toLowerCase(), base = opts.draft?.trim() || t.suggestion || `Hi ${name ?? "there"}, thank you for writing to us. We are looking into this and will come back to you today.`;
    let text = base;
    if (/short|brief/.test(ask)) text = base.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
    else if (/apolog|sorry/.test(ask) && !/sorry/i.test(base)) text = `We are sorry for the trouble this has caused. ${base}`;
    else if (/friend|warm|thank/.test(ask) && !/thank/i.test(base)) text = `${base} Thank you for your patience.`;
    else if (ask && !opts.draft && sources[0]) text = `${base}\n\nYou can read more in "${sources[0].title}".`;
    return { text, sources, ai: true };
  });

export const assistantSendAction = (_brand: string, sessionId: string | null, message: string) =>
  run(() => {
    const text = need(message, "Type a question.", 2000), at = nowIso(), id = sessionId && get().listening.chats.some((c) => c.id === sessionId) ? sessionId : newId();
    edit((d) => {
      const a = answer(d, text), old = d.listening.chats.find((c) => c.id === id);
      const chat = { id, title: old?.title ?? text.slice(0, 60), updated_at: at, messages: [...(old?.messages ?? []), { id: newId(), role: "user" as const, content: text, sources: [], created_at: at }, { id: newId(), role: "assistant" as const, content: a.text, sources: a.sources, created_at: at }] };
      return slice(d, { chats: [chat, ...d.listening.chats.filter((c) => c.id !== id)] });
    });
    return { sessionId: id };
  });
export const assistantRenameAction = (_brand: string, id: string, title: string) =>
  run(() => {
    const name = need(title, "Name the chat.", 120);
    edit((d) => slice(d, { chats: d.listening.chats.map((c) => (c.id === id ? { ...c, title: name } : c)) }));
    return null;
  });
export const assistantDeleteAction = (_brand: string, id: string) => run(() => (edit((d) => slice(d, { chats: d.listening.chats.filter((c) => c.id !== id) })), null));

export const vaultPasteAction = (_brand: string, title: string, text: string, filename: string | null = null) =>
  run(() => {
    const name = need(title, "Give the document a title.", 160), body = need(text, "Paste some text.", VAULT_LIMITS.docChars);
    edit((d) => logged(slice(d, { vault: [{ id: newId(), title: name, filename, text: body, author: writer(), created_at: nowIso() }, ...d.listening.vault] }), "Listening", "Added a vault document", name, "/cx/ask?tab=vault"));
    return { chunks: chunkText(body).length };
  });
export const vaultDeleteAction = (_brand: string, id: string) => run(() => (edit((d) => slice(d, { vault: d.listening.vault.filter((v) => v.id !== id) })), null));
