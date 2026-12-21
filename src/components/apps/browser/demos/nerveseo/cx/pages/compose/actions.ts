import { AppError, edit, get, logged, run } from "../../data/common";
import { logEvent } from "../../data/events";
import { handOff, openTicket } from "../../data/tickets";
import { blockedRecipients, parseAddresses } from "../../model/inbox/model";

export type ComposeInput = { channelId: string | null; to: string; cc: string; bcc: string; name: string; subject: string; body: string; priority: "low" | "normal" | "high" | "urgent"; assigneeId: string | null; includeSignature: boolean; attachmentIds: string[]; tags: string[] };

/** Starts a conversation from the team's side. The ticket is real in the demo, the email is not sent. */
export const composeEmailAction = (_brand: string, input: ComposeInput) =>
  run(() => {
    const d = get(), lists = [input.to, input.cc, input.bcc].map(parseAddresses), invalid = lists.flatMap((l) => l.invalid), to = lists[0].valid, allowed = d.inbox.settings.allowedEmailDomains;
    if (invalid.length) throw new AppError(`Not a valid email address: ${invalid.join(", ")}`);
    if (!to.length) throw new AppError("Add the customer's email address.");
    if (!input.subject.trim()) throw new AppError("Add a subject.");
    if (!input.body.trim()) throw new AppError("Write the message.");
    const blocked = blockedRecipients(lists.flatMap((l) => l.valid), allowed);
    if (blocked.length) throw new AppError(`Email to ${blocked.join(", ")} isn't allowed. Allowed domains (Ticket settings): ${allowed.join(", ")}.`);
    const channel = d.channels.find((c) => c.id === input.channelId) ?? d.channels.find((c) => c.kind === "email" && c.status !== "paused");
    if (!channel) throw new AppError("Connect an active email channel (Settings, Channels) to compose email.");
    const assignee = input.assigneeId ?? d.me, body = input.includeSignature && d.settings.signature.enabled ? `${input.body.trim()}\n\n${d.settings.signature.body}` : input.body;
    const r = openTicket(d, { subject: input.subject, body, channelId: channel.id, name: input.name, email: to[0], priority: input.priority, assigneeId: assignee, outgoing: true, status: "pending", tags: [...new Set(["outbound", ...input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)])].slice(0, 10) });
    edit(() => logged(handOff(logEvent(r.d, r.ticket.id, "Email", "compose", `started an outbound email conversation to ${to.join(", ")}`), [r.ticket.id], assignee), "Tickets", "Composed an email", `#${r.ticket.number} ${r.ticket.subject}`, `/cx/ticket/${r.ticket.id}`));
    return { ticketId: r.ticket.id, number: r.ticket.number, delivery: "sent" as "sent" | "failed", error: null as string | null, subject: `${input.subject.trim()} [#${r.ticket.number}]` };
  });
