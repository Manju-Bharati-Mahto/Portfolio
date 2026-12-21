"use client";

import { clock } from "../../data/common";
import { AttachButton, PendingFiles, fmtSize, useUploads } from "./uploads";
import { toast } from "../../ui/toast";
import { Paperclip, Trash } from "lucide-react";
import { useRouter } from "../../shim/nav";
import { useMemo, useState } from "react";
import { assignAction, coachingNoteAction, createChildAction, deleteReminderAction, linkParentAction, saveReminderAction, sendEmailAction } from "../../pages/inbox/actions";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { Callout } from "../../ui/feedback";
import { Checkbox, Field, Input, Select, Textarea } from "../../ui/input";
import { blockedRecipients, composeSubject, parseAddresses, REMINDER_MIN_MINUTES, type InboxSettings } from "../../model/inbox/model";
import type { Agent, TicketDetail } from "../../model/inbox/store";
import { cn } from "@/lib/cn";

export function Footer({ onClose, busy, label, onSubmit, disabled }: { onClose: () => void; busy: boolean; label: string; onSubmit?: () => void; disabled?: boolean }) {
  return (
    <>
      <Button variant="ghost" onClick={onClose}>Cancel</Button>
      {onSubmit ? (
        <Button variant="primary" loading={busy} disabled={busy || disabled} onClick={onSubmit}>{label}</Button>
      ) : (
        <Button type="submit" variant="primary" loading={busy} disabled={busy || disabled}>{label}</Button>
      )}
    </>
  );
}
export function useSubmit(onDone: () => void) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (p: Promise<{ ok: true } | { ok: false; error: string }>, done?: string) => {
    setBusy(true); setError(null);
    const r = await p;
    setBusy(false);
    if (!r.ok) { setError(r.error); return false; }
    if (done) toast(done);
    router.refresh();
    onDone();
    return true;
  };
  return { busy, error, setError, submit };
}

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export function ReminderDialog({ brand, ticketId, agents, me, existing, onClose }: { brand: string; ticketId: string; agents: Agent[]; me: { id: string }; existing?: TicketDetail["reminders"][number] | null; onClose: () => void }) {
  const [at, setAt] = useState(localInput(existing ? new Date(existing.remind_at) : new Date(clock() + 60 * 60_000)));
  const [note, setNote] = useState(existing?.note ?? "");
  const [users, setUsers] = useState<Set<string>>(new Set(existing?.user_ids ?? [me.id]));
  const s = useSubmit(onClose);
  const presets = [["In 30 min", 30], ["In 1 hour", 60], ["In 4 hours", 240], ["Tomorrow 9:00", -1]] as const;
  return (
    <Dialog open onClose={onClose} title={existing ? "Edit reminder" : "Set reminder"} description={`A pop-up and a notification reach everyone selected at that time (at least ${REMINDER_MIN_MINUTES} minutes from now).`}
      error={s.error}
      footerStart={existing && <Button variant="ghost" className="text-critical-ink" disabled={s.busy} onClick={() => s.submit(deleteReminderAction(brand, existing.id), "Reminder deleted")}><Trash className="h-3.5 w-3.5" />Delete</Button>}
      footer={<Footer onClose={onClose} busy={s.busy} label={existing ? "Save reminder" : "Set reminder"} disabled={!users.size} onSubmit={() => s.submit(saveReminderAction(brand, { id: existing?.id, ticketId, remindAt: new Date(at).toISOString(), note, userIds: [...users] }), existing ? "Reminder saved" : "Reminder set")} />}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {presets.map(([l, m]) => (
            <button key={l} type="button" className="rounded-full border border-border px-2.5 py-1 text-[13px] text-text-2 hover:bg-surface-3" onClick={() => {
              const d = m > 0 ? new Date(clock() + m * 60_000) : (() => { const x = new Date(); x.setDate(x.getDate() + 1); x.setHours(9, 0, 0, 0); return x; })();
              setAt(localInput(d));
            }}>{l}</button>
          ))}
        </div>
        <Field label="Remind at" htmlFor="rm-at" hint="Reminders are logged in the ticket activity."><Input id="rm-at" type="datetime-local" value={at} min={localInput(new Date(clock() + REMINDER_MIN_MINUTES * 60_000))} onChange={(e) => setAt(e.target.value)} /></Field>
        <Field label="Note" htmlFor="rm-note"><Textarea id="rm-note" rows={2} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Call back about the refund" /></Field>
        <div>
          <div className="mb-1 text-[14px] font-medium text-text">Remind</div>
          <div className="grid gap-1 csm:grid-cols-2">
            {agents.map((a) => (
              <label key={a.id} className="flex items-center gap-2 text-[14px]">
                <Checkbox checked={users.has(a.id)} onChange={(e) => setUsers((u) => { const n = new Set(u); if (e.target.checked) n.add(a.id); else n.delete(a.id); return n; })} />
                {a.name}{a.id === me.id && <span className="text-text-3">(me)</span>}
              </label>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

export function CoachDialog({ brand, detail, onClose }: { brand: string; detail: TicketDetail; onClose: () => void }) {
  const t = detail.ticket;
  const [note, setNote] = useState("");
  const [alsoTask, setAlsoTask] = useState(false);
  const s = useSubmit(onClose);
  return (
    <Dialog open onClose={onClose} title={`Leave a note for the agent · #${t.number}`}
      description="Sent privately to the agent who handled this ticket (last responder, else the assignee) and added to their alerts. Does not change the ticket status and is never shown to the customer."
      error={s.error}
      footer={<Footer onClose={onClose} busy={s.busy} label="Send note" disabled={!note.trim()} onSubmit={() => s.submit(coachingNoteAction(brand, t.id, { note: note.trim(), alsoTask }), "Note sent to the agent")} />}>
      <div className="space-y-3">
        <Field label="Note" htmlFor="coach-note" hint="Only the agent sees this — use it to coach or follow up.">
          <Textarea id="coach-note" rows={4} value={note} maxLength={5000} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Good resolution — next time confirm the order number before closing." autoFocus />
        </Field>
        <label className="flex items-center gap-2 text-[14px] text-text-2">
          <Checkbox checked={alsoTask} onChange={(e) => setAlsoTask(e.target.checked)} />
          Also add it as a task for them
        </label>
      </div>
    </Dialog>
  );
}

export type EmailKind = "escalate" | "forward" | "compose";
const KIND_TEXT: Record<EmailKind, { title: string; desc: string; send: string }> = {
  escalate: { title: "Escalate via email", desc: "Send this ticket to an internal team or manager. The ticket is marked escalated and the email is kept in its private messages.", send: "Escalate" },
  forward: { title: "Forward", desc: "Forward the conversation by email. Untick original attachments you don't want to include.", send: "Forward" },
  compose: { title: "Compose mail", desc: "Write a new email from this ticket. The ticket ID goes into the subject so replies come back to this ticket.", send: "Send email" },
};
export function EmailDialog({ brand, kind, detail, suggestions, settings, hasEmail, hasSignature, onClose }: { brand: string; kind: EmailKind; detail: TicketDetail; suggestions: string[]; settings: InboxSettings; hasEmail: boolean; hasSignature: boolean; onClose: () => void }) {
  const t = detail.ticket;
  const [f, setF] = useState({ to: kind === "compose" ? t.contact_email ?? "" : "", cc: "", bcc: "", subject: t.subject, body: "" });
  const [showCc, setShowCc] = useState(false);
  const [history, setHistory] = useState(true);
  const [sig, setSig] = useState(hasSignature);
  const originals = useMemo(() => detail.messages.flatMap((m) => (m.attachments ?? []).filter((a) => a.id)), [detail.messages]);
  const [keep, setKeep] = useState<Set<string>>(new Set(kind === "forward" ? originals.map((a) => a.id!) : []));
  const uploads = useUploads(brand);
  const s = useSubmit(onClose);
  const all = [f.to, f.cc, f.bcc].map((x) => parseAddresses(x));
  const invalid = all.flatMap((x) => x.invalid);
  const blocked = blockedRecipients(all.flatMap((x) => x.valid), settings.allowedEmailDomains);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const k = KIND_TEXT[kind];
  return (
    <Dialog open onClose={onClose} size="lg" title={k.title} description={k.desc} error={s.error}
      footer={<Footer onClose={onClose} busy={s.busy} label={k.send} disabled={!hasEmail || !all[0].valid.length || invalid.length > 0 || blocked.length > 0 || uploads.busy}
        onSubmit={() => s.submit(sendEmailAction(brand, t.id, { kind, ...f, attachmentIds: uploads.ids, originalAttachmentIds: [...keep], includeHistory: kind === "forward" && history, includeSignature: sig }).then((r) => (r.ok && r.data.status === "failed" ? { ok: false as const, error: `Not sent: ${r.data.error}` } : r)), kind === "escalate" ? "Escalated by email" : kind === "forward" ? "Email forwarded" : "Email sent")} />}>
      <div className="space-y-3">
        {!hasEmail && <Callout tone="warning">Connect an email channel (Settings → Channels) to send email from tickets.</Callout>}
        <datalist id="cx-mail-suggest">{suggestions.map((e) => <option key={e} value={e} />)}</datalist>
        <Field label="To" htmlFor="em-to" hint="Separate addresses with commas."><Input id="em-to" list="cx-mail-suggest" value={f.to} onChange={(e) => set("to", e.target.value)} placeholder="team@yourcompany.com" autoComplete="off" /></Field>
        {showCc ? (
          <div className="grid gap-3 csm:grid-cols-2">
            <Field label="CC" htmlFor="em-cc"><Input id="em-cc" list="cx-mail-suggest" value={f.cc} onChange={(e) => set("cc", e.target.value)} autoComplete="off" /></Field>
            <Field label="BCC" htmlFor="em-bcc"><Input id="em-bcc" list="cx-mail-suggest" value={f.bcc} onChange={(e) => set("bcc", e.target.value)} autoComplete="off" /></Field>
          </div>
        ) : <button type="button" className="text-[13.5px] text-link hover:underline" onClick={() => setShowCc(true)}>Add CC / BCC</button>}
        {invalid.length > 0 && <p className="text-[13.5px] text-critical-ink">Not an email address: {invalid.join(", ")}</p>}
        {blocked.length > 0 && <p className="text-[13.5px] text-critical-ink">Not allowed by your domain restriction ({settings.allowedEmailDomains.join(", ")}): {blocked.join(", ")}</p>}
        <Field label="Subject" htmlFor="em-s" hint={`Sent as “${composeSubject(f.subject || t.subject, t.number, kind)}”`}><Input id="em-s" value={f.subject} onChange={(e) => set("subject", e.target.value)} /></Field>
        <Field label="Message" htmlFor="em-b"><Textarea id="em-b" rows={6} value={f.body} onChange={(e) => set("body", e.target.value)} placeholder={kind === "escalate" ? "What do you need from the team?" : "Write your message. Links: [text](https://…)"} /></Field>
        {kind === "forward" && (
          <label className="flex items-center gap-2 text-[14px]"><Checkbox checked={history} onChange={(e) => setHistory(e.target.checked)} />Include the conversation ({detail.messages.filter((m) => m.direction !== "note").length} messages)</label>
        )}
        {originals.length > 0 && (
          <div>
            <div className="mb-1 text-[14px] font-medium text-text">Original attachments</div>
            {originals.map((a) => (
              <label key={a.id} className="flex items-center gap-2 py-0.5 text-[13.5px]">
                <Checkbox checked={keep.has(a.id!)} onChange={(e) => setKeep((x) => { const n = new Set(x); if (e.target.checked) n.add(a.id!); else n.delete(a.id!); return n; })} />
                <Paperclip className="h-3 w-3 text-text-3" />{a.name}{a.size ? <span className="text-text-3">{fmtSize(a.size)}</span> : null}
              </label>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <AttachButton uploads={uploads} label="Attach files" className="border border-border" />
          <label className={cn("flex items-center gap-2 text-[14px]", !hasSignature && "text-text-3")} title={hasSignature ? "" : "Add a signature in Inbox settings → Signature"}>
            <Checkbox checked={sig} disabled={!hasSignature} onChange={(e) => setSig(e.target.checked)} />Add my signature
          </label>
        </div>
        <PendingFiles uploads={uploads} />
      </div>
    </Dialog>
  );
}

export function AssignDialog({ brand, detail, agents, me, onClose }: { brand: string; detail: TicketDetail; agents: Agent[]; me: { id: string }; onClose: () => void }) {
  const [assignee, setAssignee] = useState(detail.ticket.assignee_id ?? me.id);
  const [note, setNote] = useState("");
  const uploads = useUploads(brand);
  const s = useSubmit(onClose);
  return (
    <Dialog open onClose={onClose} title={`Assign #${detail.ticket.number}`} description="Hand the ticket to a colleague, an Admin or the Super Admin with context. The note and files are added to the private messages and the assignee is notified."
      error={s.error}
      footer={<Footer onClose={onClose} busy={s.busy} label="Assign" disabled={uploads.busy} onSubmit={() => s.submit(assignAction(brand, detail.ticket.id, { assigneeId: assignee || null, note, attachmentIds: uploads.ids }), assignee ? `Ticket assigned to ${agents.find((a) => a.id === assignee)?.name ?? "a teammate"}` : "Ticket unassigned")} />}>
      <div className="space-y-3">
        <Field label="Assign to" htmlFor="as-a">
          <Select id="as-a" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="">Unassigned</option>
            {agents.map((a) => <option key={a.id} value={a.id}>{a.id === me.id ? `${a.name} (me)` : a.name}{a.role ? ` · ${a.role}` : ""}</option>)}
          </Select>
        </Field>
        <Field label="Note (optional)" htmlFor="as-n"><Textarea id="as-n" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should they know?" /></Field>
        <div className="flex items-center gap-2"><AttachButton uploads={uploads} label="Attach media" className="border border-border" /></div>
        <PendingFiles uploads={uploads} />
      </div>
    </Dialog>
  );
}

export function ChildDialog({ brand, detail, agents, onClose, onCreated }: { brand: string; detail: TicketDetail; agents: Agent[]; onClose: () => void; onCreated: (id: string) => void }) {
  const [f, setF] = useState({ subject: `${detail.ticket.subject}`, body: "", assigneeId: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open onClose={onClose} title={`New child ticket of #${detail.ticket.number}`} description="Same customer and channel as the parent." error={error}
      onSubmit={async () => {
        if (busy || !f.subject.trim()) return;
        setBusy(true); setError(null);
        const r = await createChildAction(brand, detail.ticket.id, { ...f, assigneeId: f.assigneeId || null });
        setBusy(false);
        if (r.ok) { toast("Child ticket created"); onCreated(r.data.id); } else setError(r.error);
      }}
      footer={<Footer onClose={onClose} busy={busy} label="Create child ticket" disabled={!f.subject.trim()} />}>
      <div className="space-y-3">
        <p className="text-[13.5px] text-text-2">The parent stays open until every child is closed; notes of the family show together.</p>
        <Field label="Subject" htmlFor="ch-s"><Input id="ch-s" autoFocus value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
        <Field label="Internal note" htmlFor="ch-b"><Textarea id="ch-b" rows={3} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="What needs to happen in this child ticket?" /></Field>
        <Field label="Assignee" htmlFor="ch-a">
          <Select id="ch-a" value={f.assigneeId} onChange={(e) => setF({ ...f, assigneeId: e.target.value })}>
            <option value="">Unassigned</option>
            {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
      </div>
    </Dialog>
  );
}
export function ParentDialog({ brand, detail, onClose }: { brand: string; detail: TicketDetail; onClose: () => void }) {
  const [n, setN] = useState("");
  const s = useSubmit(onClose);
  const num = Number(n.replace(/^#/, ""));
  const valid = Number.isInteger(num) && num > 0;
  return (
    <Dialog open onClose={onClose} size="sm" title="Link to a parent ticket" description="This ticket becomes a child; the parent can't be resolved until its children are closed."
      error={s.error}
      onSubmit={() => valid && !s.busy && s.submit(linkParentAction(brand, detail.ticket.id, num), `Linked to parent ticket #${num}`)}
      footer={<Footer onClose={onClose} busy={s.busy} label="Link" disabled={!valid} />}>
      <Field label="Parent ticket number" htmlFor="pa-n"><Input id="pa-n" autoFocus value={n} onChange={(e) => setN(e.target.value)} placeholder="#123" inputMode="numeric" /></Field>
    </Dialog>
  );
}
