"use client";

import { Loader2, Send, Sparkles, UserPlus } from "lucide-react";
import { ticketHref } from "../insights/common";
import { respondToAssignerAction } from "../../pages/tasks/actions";
import { CommentFrom } from "./comment-from";
import { TemplatePicker } from "./template-picker";
import { cn } from "@/lib/cn";
import { ACCENT_TEXT, useStream } from "./stream-ui";
import { dateTimeLabel } from "../../base/format";
import { Dialog, Menu } from "../../ui/dialog";
import { TaskDialog } from "../ops/task-dialog";
import { toast } from "../../ui/toast";
import { bookmarkNoteAction } from "../../pages/bookmarks/actions";
import { useEffect, useState } from "react";
import { groundedReplyAction } from "../../pages/ask/actions";
import { Textarea } from "../../ui/input";
import { Button } from "../../ui/button";
import { fillTemplate, statusActions, type CrmStatus, withTemplate } from "../../model/inbox/model";
import { assignAction, replyAction } from "../../pages/inbox/actions";
import { ticketThreadAction, type ThreadMessage } from "../../pages/ticket/actions";
import { AskAi } from "./composer";
import Link from "../../shim/link";
import type { CardItem } from "../../model/inbox/stream";
import { useRouter } from "../../shim/nav";

export function Thread({ ticketId }: { ticketId: string }) {
  const { brand } = useStream();
  const [state, setState] = useState<{ loading: boolean; error?: string; messages?: ThreadMessage[] }>({ loading: true });
  useEffect(() => {
    let live = true;
    void ticketThreadAction(brand, ticketId).then((r) => { if (live) setState(r.ok ? { loading: false, messages: r.data.messages } : { loading: false, error: r.error }); });
    return () => { live = false; };
  }, [brand, ticketId]);
  return (
    <div className="space-y-2 border-t border-border bg-surface-2 px-3 py-3 csm:px-5">
      {state.loading && <p className="flex items-center gap-1.5 text-[13.5px] text-text-3"><Loader2 className="h-3.5 w-3.5 animate-spin" />Loading thread…</p>}
      {state.error && <p className="text-[13.5px] text-critical-ink">{state.error}</p>}
      {state.messages?.map((m) => (
        <div key={m.id} className={cn("flex", m.direction === "in" ? "justify-start" : "justify-end")}>
          <div className={cn("max-w-[85%] rounded-md border px-2.5 py-1.5", m.direction === "note" ? "border-warning/40 bg-warning-soft" : m.direction === "out" ? "border-border bg-brand-soft" : "border-border bg-surface")}>
            <div className="mb-0.5 flex gap-2 text-[12px] text-text-3"><span className="font-medium text-text-2">{m.author_name || (m.direction === "in" ? "Customer" : "Agent")}</span>{m.direction === "note" && <span>Private note</span>}<time suppressHydrationWarning>{dateTimeLabel(m.created_at)}</time></div>
            <p className="line-clamp-6 text-[14px] break-words whitespace-pre-line text-text">{m.body || <span className="text-text-3 italic">(attachment)</span>}</p>
          </div>
        </div>
      ))}
      {state.messages && state.messages.length === 0 && <p className="text-[13.5px] text-text-3">No messages.</p>}
      {state.messages && <Link href={ticketHref(brand, ticketId)} className={cn("inline-block text-[13px] font-semibold hover:underline", ACCENT_TEXT)}>Open full ticket →</Link>}
    </div>
  );
}

export function QuickReply({ c, onDone }: { c: CardItem; onDone: () => void }) {
  const { brand, me, closeOnReply } = useStream();
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const closes = closeOnReply !== false && c.network !== "livechat";

  const channelId = c.profileKey.startsWith("ch:") ? c.profileKey.slice(3) : null;
  const canPickFrom = c.isPublic && !!channelId && ["facebook", "instagram", "linkedin"].includes(c.network);
  const [fromIds, setFromIds] = useState<string[]>(channelId ? [channelId] : []);
  const [busy, setBusy] = useState<"reply" | "note" | "ai" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const draft = async (instruction?: string) => {
    setBusy("ai"); setError(null);
    const r = await groundedReplyAction(brand, c.ticketId!, { instruction, draft: instruction ? text : "" });
    setBusy(null);
    if (!r.ok) return setError(r.error);
    if (!r.data.text) return setError(r.data.ai ? "The AI provider returned nothing. Try again." : "Connect an AI key (Gemini or Sarvam) to draft replies.");
    setText(r.data.text);
  };

  const send = async (note: boolean) => {
    if (!text.trim()) return setError("Write a message first.");
    setBusy(note ? "note" : "reply"); setError(null);
    const from = canPickFrom && !note ? { asChannelId: fromIds[0] && fromIds[0] !== channelId ? fromIds[0] : null, alsoChannelIds: fromIds.slice(1) } : {};
    const r = await replyAction(brand, c.ticketId!, { body: text.trim(), note, status: note ? null : ((status || null) as CrmStatus | null), ...from });
    setBusy(null);
    if (!r.ok) return setError(r.error);
    setText("");
    toast(note ? "Note added" : `${c.isPublic ? "Comment posted" : "Reply sent"}${r.data.delivery === "failed" ? " (not delivered)" : r.data.status === "closed" ? " · ticket closed" : ""}`, r.data.delivery === "failed" ? "critical" : undefined);
    onDone();
  };
  return (
    <div className="mb-3 rounded-md border border-border bg-surface-2 p-2">
      <div className="mb-1.5 flex items-center gap-0.5">
        <Menu floating trigger={() => <span className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13.5px] text-text-2 hover:bg-surface-3"><Sparkles className="h-3.5 w-3.5" />{busy === "ai" ? "Working…" : "AI"}</span>}>
          {(close) => (
            <div className="scroll-thin max-h-[60cqh] w-72 overflow-y-auto p-1 text-[13.5px]">
              <AskAi hasDraft={!!text.trim()} onAsk={(i) => { close(); void draft(i); }} />
              <div className="my-1 border-t border-border" />
              <button type="button" onClick={() => { close(); void draft(); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-text hover:bg-surface-3"><Sparkles className="h-3.5 w-3.5" />Suggest a reply</button>
            </div>
          )}
        </Menu>
      </div>
      {canPickFrom && <CommentFrom brand={brand} kind={c.network} defaultId={channelId!} value={fromIds} onChange={setFromIds} preferUrns={(c.tagged ?? []).map((x) => x.urn)} />}
      <Textarea rows={3} autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void send(false); }}
        placeholder={c.isPublic ? `Public comment to ${c.author} (⌘/Ctrl + Enter to send)` : `Reply to ${c.author} (⌘/Ctrl + Enter to send)`} className="text-[14.5px]" aria-label={c.isPublic ? "Comment" : "Reply"} />
      {error && <p className="mt-1 text-[13px] text-critical-ink" role="alert">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <TemplatePicker brand={brand} draft={text} className="h-8 border border-border-strong" onPick={({ template, brandName }) => setText((x) => withTemplate(x, fillTemplate(template.body, { name: c.author, ticket: c.number ?? undefined, brand: brandName, agent: me.name })))} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-8 rounded-md border border-border-strong bg-surface px-2 text-[13.5px] text-text" aria-label="Status after sending">
          <option value="">{closes ? "Then: Close" : "Keep status"}</option>
          {statusActions(c.status).filter((s) => !(closes && s.id === "closed")).map((s) => <option key={s.id} value={s.id}>Then: {s.label}</option>)}
        </select>
        <Link href={ticketHref(brand, c.ticketId!)} className={cn("text-[13px] hover:underline", ACCENT_TEXT)}>Full composer (attachments, canned, private reply) →</Link>
        <span className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" disabled={!!busy} loading={busy === "note"} onClick={() => send(true)}>Add note</Button>
          <Button size="sm" variant="primary" disabled={!!busy} loading={busy === "reply"} onClick={() => send(false)}>{busy !== "reply" && <Send className="h-3.5 w-3.5" />}{c.isPublic ? "Comment" : "Reply"}</Button>
        </span>
      </div>
    </div>
  );
}

export function TaskFor({ c, onClose }: { c: CardItem; onClose: () => void }) {
  const { brand, agents, tree, me } = useStream();
  return <TaskDialog brand={brand} agents={agents} tree={tree} me={me} ticket={{ id: c.ticketId!, number: c.number ?? 0, subject: c.body.slice(0, 80) }} onClose={onClose} />;
}

export function NoteDialog({ c, onClose }: { c: CardItem; onClose: () => void }) {
  const { brand } = useStream();
  const router = useRouter();
  const [note, setNote] = useState(c.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    const r = await bookmarkNoteAction(brand, c.bookmarkId!, note);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    toast("Bookmark note saved");
    onClose();
    router.refresh();
  };
  return (
    <Dialog open onClose={onClose} title="Bookmark note" size="sm" error={error} onSubmit={save} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" loading={saving}>Save</Button></>}>
      <Textarea rows={3} value={note} maxLength={500} autoFocus onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void save(); } }} aria-label="Note" placeholder="Why you saved this (only you see it)" />
    </Dialog>
  );
}

export function RespondDialog({ c, onClose }: { c: CardItem; onClose: () => void }) {
  const { brand } = useStream();
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const from = c.assigned!.fromName;
  const send = async () => {
    setBusy(true); setError(null);
    const r = await respondToAssignerAction(brand, c.assigned!.taskId, text);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(`Response sent to ${from}`);
    onClose(); router.refresh();
  };
  return (
    <Dialog open onClose={onClose} title={`Respond to ${from}`} error={error}
      description={`Your answer goes to ${from}, not to the customer. It's kept as an internal note on ticket #${c.number}, and the ticket goes back to ${from} to reply to the customer.`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={busy || !text.trim()} onClick={send}>{!busy && <Send className="h-3.5 w-3.5" />}Send to {from}</Button></>}>
      <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={`What should ${from} tell the customer?`} aria-label={`Response to ${from}`} autoFocus />
    </Dialog>
  );
}

export function AssignNoteDialog({ c, to, onClose }: { c: CardItem; to: { id: string; name: string }; onClose: () => void }) {
  const { brand } = useStream();
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"note" | "plain" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const go = async (withNote: boolean) => {
    setBusy(withNote ? "note" : "plain"); setError(null);
    const r = await assignAction(brand, c.ticketId!, { assigneeId: to.id, note: withNote ? note.trim() : "", attachmentIds: [] });
    setBusy(null);
    if (!r.ok) return setError(r.error);
    toast(`Ticket assigned to ${to.name}`);
    onClose(); router.refresh();
  };
  return (
    <Dialog open onClose={onClose} title={`Assign #${c.number} to ${to.name}`} error={error}
      description={`${to.name} is notified and the ticket moves to their queue and My Tasks. Add a note to tell them what you need.`}
      footer={<>
        <Button variant="ghost" onClick={onClose} disabled={!!busy}>Cancel</Button>
        <Button variant="secondary" onClick={() => go(false)} loading={busy === "plain"} disabled={!!busy}>Assign without note</Button>
        <Button variant="primary" onClick={() => go(true)} loading={busy === "note"} disabled={!!busy || !note.trim()}>{!busy && <UserPlus className="h-3.5 w-3.5" />}Assign with note</Button>
      </>}>
      <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={`What should ${to.name} know? (optional)`} aria-label={`Note for ${to.name}`} autoFocus />
    </Dialog>
  );
}
