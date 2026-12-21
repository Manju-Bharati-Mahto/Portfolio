"use client";

import { useSynced } from "../../shim/synced";
import { AlarmClock, ArrowLeft, ArrowUpRight, Bookmark, BookmarkCheck, Check, ClipboardList, Download, ExternalLink, Eye, Forward, GitBranch, GitMerge, Lock, Mail, Maximize2, MessagesSquare, MoreHorizontal, NotebookPen, Paperclip, Pencil, Plus, Unlink, UserPlus, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { dateTimeLabel } from "../../base/format";
import { useData } from "../../data/common";
import { saveTranscript } from "../../model/inbox/export";
import { publicLink } from "../../model/inbox/links";
import { crmLabel, describeChange, sentReplyActions, SETTABLE_STATUSES, type CrmStatus } from "../../model/inbox/model";
import type { MessageRow, TicketDetail } from "../../model/inbox/store";
import { ticketHref } from "../../model/inbox/stream";
import { taskDueState, taskStatusLabel } from "../../model/ops/model";
import type { Task } from "../../model/ops/tasks";
import { toggleBookmarkAction } from "../../pages/bookmarks/actions";
import { manageReplyAction, moderateCommentAction, unlinkParentAction, updateTicketsAction } from "../../pages/inbox/actions";
import { runQuickActionAction } from "../../pages/settings/automation/admin-actions";
import { updateTaskAction } from "../../pages/tasks/actions";
import Link from "../../shim/link";
import { usePathname, useRouter, useSearchParams } from "../../shim/nav";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { useConfirm } from "../../ui/confirm";
import { Menu } from "../../ui/dialog";
import { Callout } from "../../ui/feedback";
import { Select } from "../../ui/input";
import { toast } from "../../ui/toast";
import { TaskDialog } from "../ops/task-dialog";
import { Composer } from "./composer";
import type { InboxProps } from "./inbox-client";
import { FieldsPanel } from "./fields-panel";
import { Message } from "./message";
import { usePrefs } from "./prefs";
import { MergeDialog, Prop, Section, SmallBtn, TagEditor, TeamInput } from "./ticket-bits";
import { AssignDialog, ChildDialog, CoachDialog, EmailDialog, ParentDialog, ReminderDialog, type EmailKind } from "./ticket-dialogs";
import { TicketInfo } from "./ticket-info";
import { ChannelIcon, channelLabel, StatusBadge } from "./ui";

const isDoneStatus = (s: string) => ["solved", "closed", "ignored"].includes(s);
export type ConversationProps = Pick<InboxProps, "brand" | "me" | "agents" | "teams" | "ai" | "settings" | "act" | "canned" | "emailSuggestions" | "fieldDefs" | "hasEmail" | "hasSignature" | "ops" | "quickActions" | "role" | "severities" | "signals" | "tickets" | "tree">;

type Props = ConversationProps & { detail: TicketDetail; backHref: string; fullPage?: boolean; headerTools?: React.ReactNode };
type DialogState = null | { kind: "reminder"; existing?: TicketDetail["reminders"][number] } | { kind: EmailKind } | { kind: "assign" | "child" | "parent" | "merge" | "coach" } | { kind: "task"; existing?: Task };
const initialDialog = (act: string | null, readOnly: boolean): DialogState => (readOnly ? null : act === "compose" ? { kind: "compose" } : act === "child" ? { kind: "child" } : act === "task" ? { kind: "task" } : null);
type Item = MessageRow & { from_ticket?: number | null };

export function Conversation(props: Props) {
  const { brand, me, detail, backHref, agents, teams, ai, settings } = props;
  const router = useRouter(), search = useSearchParams(), pathname = usePathname();
  const { prefs } = usePrefs();
  const t = detail.ticket;
  // The agent who holds a ticket is shown as reading it while they are at work
  const viewer = useData().agents.find((a) => a.id === t.assignee_id && a.id !== me.id && a.status === "available");
  const online = t.channel_kind === "chat" ? !isDoneStatus(t.crm_status) : null;
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | "public" | "private">("all");
  const [replyTo, setReplyTo] = useState<MessageRow | null>(null);
  const readOnlyRole = props.role === "viewer";
  const [dialog, setDialog] = useState<DialogState>(() => initialDialog(props.act, readOnlyRole));
  const [bm, setBm] = useSynced<{ ticket: boolean; messages: string[] }>(props.ops?.bookmarks ?? { ticket: false, messages: [] });
  const toggleBm = async (messageId?: string) => {
    const r = await toggleBookmarkAction(brand.id, { ticketId: t.id, messageId: messageId ?? null });
    if (!r.ok) return setError(r.error);
    toast(r.data.bookmarked ? (messageId ? "Message bookmarked" : "Ticket bookmarked") : "Bookmark removed");
    setBm((x) => messageId ? { ...x, messages: r.data.bookmarked ? [...x.messages, messageId] : x.messages.filter((m) => m !== messageId) } : { ...x, ticket: r.data.bookmarked });
  };
  const tasks = props.ops?.tasks ?? [];

  useEffect(() => {
    if (!props.act) return;
    const next = new URLSearchParams(search.toString());
    next.delete("act");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }, [props.act, router, search, pathname]);
  const listRow = props.tickets.find((x) => x.id === t.id);
  const threadRef = useRef<HTMLDivElement>(null);
  const isEmail = t.channel_kind === "email";

  const threadKey = (t as unknown as { external_thread_id?: string | null }).external_thread_id ?? "";
  const socialThread = /^(fbc|fbp|fbr|igc|igm|lic\||lip\|)/.test(threadKey);
  const moderatable = /^(fbc|igc):/.test(threadKey) && !readOnlyRole;
  const { confirm, confirmDialog } = useConfirm();
  const moderate = async (m: MessageRow, action: "hide" | "unhide" | "delete") => {
    if (action === "delete" && !(await confirm({ title: "Delete this comment on the platform?", description: "It is removed from the network for everyone. This can't be undone." }))) return;
    const r = await moderateCommentAction(brand.id, t.id, m.id, action);
    if (!r.ok) setError(r.error);
    else { toast(action === "delete" ? "Comment deleted" : action === "hide" ? "Comment hidden" : "Comment unhidden"); router.refresh(); }
  };

  const net = t.channel_kind === "instagram" ? "Instagram" : "Facebook";
  const manageReply = async (m: MessageRow, action: "edit" | "delete", text?: string) => {
    if (action === "delete" && !(await confirm({ title: `Delete this reply on ${net}?`, description: `It is removed from ${net} for everyone. It stays in this conversation marked as deleted. This can't be undone.` }))) return false;
    const r = await manageReplyAction(brand.id, t.id, m.id, action, text);
    if (!r.ok) { setError(r.error); return false; }
    toast(action === "delete" ? "Reply deleted" : "Reply edited");
    router.refresh();
    return true;
  };
  const collapsedMode = isEmail && prefs.emailCollapsed;
  const readOnly = props.role === "viewer";

  useEffect(() => {
    if (!collapsedMode) threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [detail.messages?.length, tab, collapsedMode]);

  const patch = async (p: Parameters<typeof updateTicketsAction>[2]) => {
    setError(null);
    const r = await updateTicketsAction(brand.id, [t.id], p);
    if (!r.ok) setError(r.error);
    else toast(describeChange(p, { meId: me.id, nameOf: (id) => agents.find((a) => a.id === id)?.name }));
    router.refresh();
  };
  const done = ["solved", "closed", "ignored"].includes(t.crm_status);

  const isListening = (t.tags ?? []).includes("listening");
  const disabled = readOnly ? "Viewers can't reply." : isListening ? "Listen-only — this is a listening mention. Open the original post to respond on the platform." : detail.locked ? `Locked: resolved more than ${settings.lockDays} days ago, so it can't be edited or reopened.` : null;
  const editDisabled = readOnly || detail.locked;

  const isAdmin = props.role === "owner" || props.role === "admin" || props.role === "supervisor";

  const items: Item[] = useMemo(() => {
    const all: Item[] = [...(detail.messages ?? []), ...(detail.familyNotes ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const filtered = !settings.publicPrivateTabs || tab === "all" ? all : tab === "public" ? all.filter((m) => m.direction !== "note") : all.filter((m) => m.direction === "note");
    return collapsedMode && tab !== "private" ? [...filtered].reverse() : filtered;
  }, [detail.messages, detail.familyNotes, tab, settings.publicPrivateTabs, collapsedMode]);
  const publicN = (detail.messages ?? []).filter((m) => m.direction !== "note").length;
  const privateN = (detail.messages ?? []).filter((m) => m.direction === "note").length + (detail.familyNotes ?? []).length;
  const byId = useMemo(() => new Map((detail.messages ?? []).map((m) => [m.id, m])), [detail.messages]);
  const agentName = (id: string) => agents.find((a) => a.id === id)?.name ?? "";
  const openTicket = (id: string) => (props.fullPage ? ticketHref(brand.id, id) : `/cx/inbox?brand=${brand.id}&view=all&t=${id}`);

  const beside = props.fullPage;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">

      <div className="flex flex-wrap items-start gap-2 border-b border-border px-4 py-3">
        <Link href={backHref} scroll={false} className={cn("-ml-1 rounded p-1 text-text-3 hover:bg-surface-3", !props.fullPage && "clg:hidden")} aria-label="Back to list"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="min-w-[14rem] flex-1">
          <h2 className="text-[16px] font-semibold break-words text-text"><span className="font-normal text-text-3">#{t.number}</span> {t.subject}</h2>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-text-2">
            <span className="inline-flex items-center gap-1"><ChannelIcon kind={t.channel_kind} />{t.channel_name ?? channelLabel(t.channel_kind)}</span>
            <span>·</span>
            {t.contact_id ? <Link href={`/cx/contacts/${t.contact_id}?brand=${brand.id}`} className="text-link hover:underline">{t.contact_name || t.contact_email}</Link> : <span>Unknown contact</span>}
            {t.contact_email && t.contact_name && <span className="hidden text-text-3 csm:inline">{t.contact_email}</span>}
            {detail.parent && <Link href={openTicket(detail.parent.id)} className="inline-flex items-center gap-0.5 text-link hover:underline"><GitBranch className="h-3 w-3" />Child of #{detail.parent.number}</Link>}
            {(detail.mentions ?? []).map((m) => m.url && (
              <Link key={m.id} href={m.url} className="inline-flex items-center gap-0.5 text-link hover:underline">View mention<ExternalLink className="h-3 w-3" /></Link>
            ))}
            {online != null && <Badge tone={online ? "good" : "neutral"}>{online ? "Visitor online" : "Visitor away"}</Badge>}
            {t.escalated_at && <Badge tone="serious" title={`Escalated ${dateTimeLabel(t.escalated_at)}`}>Escalated</Badge>}
            {detail.locked && <Badge tone="neutral"><Lock className="mr-0.5 inline h-3 w-3" />Locked</Badge>}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {!props.fullPage && <Link href={ticketHref(brand.id, t.id)} className="rounded-md border border-border-strong p-1.5 text-text-2 hover:bg-surface-3" aria-label="Open One Ticket View" title="Open One Ticket View (full page)"><Maximize2 className="h-4 w-4" /></Link>}
          {props.headerTools}
          <button type="button" onClick={() => toggleBm()} className="rounded-md border border-border-strong p-1.5 text-text-2 hover:bg-surface-3" aria-label={bm.ticket ? "Remove bookmark" : "Bookmark ticket"} title={bm.ticket ? "Bookmarked (see Bookmarks)" : "Bookmark ticket"}>
            {bm.ticket ? <BookmarkCheck className="h-4 w-4 text-link" /> : <Bookmark className="h-4 w-4" />}
          </button>
          <StatusBadge status={t.crm_status} />
          {!readOnly && !detail.locked && (!done ? <Button size="sm" disabled={editDisabled} onClick={() => patch({ status: "solved" })}><Check className="h-3.5 w-3.5" />Resolve</Button> : <Button size="sm" disabled={editDisabled} onClick={() => patch({ status: "reopened" })}>Reopen</Button>)}
          <Menu align="right" trigger={() => <span className="inline-flex h-8 items-center gap-1 rounded-md border border-border-strong px-2 text-[13.5px] text-text-2 hover:bg-surface-3" aria-label="More actions"><MoreHorizontal className="h-4 w-4" /></span>}>
            {(close) => {
              const go = (d: DialogState) => () => { close(); setDialog(d); };
              const MI = ({ icon, label, onClick, href, off }: { icon: React.ReactNode; label: string; onClick?: () => void; href?: string; off?: boolean }) =>
                href ? <Link href={href} onClick={close} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[14px] text-text hover:bg-surface-3">{icon}{label}</Link>
                  : <button type="button" disabled={off} onClick={onClick} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[14px] text-text hover:bg-surface-3 disabled:opacity-40">{icon}{label}</button>;
              return (
                <div className="w-60 p-1">
                  {props.quickActions.length > 0 && <>
                    <div className="px-2 pt-1 pb-0.5 text-[12px] font-medium text-text-3 uppercase">Quick actions</div>
                    {props.quickActions.map((q) => <MI key={q.id} icon={<Zap className="h-3.5 w-3.5" />} label={q.name} off={editDisabled} onClick={async () => { close(); setError(null); const r = await runQuickActionAction(brand.id, q.id, [t.id]); if (!r.ok) setError(r.error); else if (r.data.failed) setError("The quick action could not be applied to this ticket."); else toast(`Quick action applied: ${q.name}`); router.refresh(); }} />)}
                    <div className="my-1 border-t border-border" />
                  </>}
                  <MI icon={<AlarmClock className="h-3.5 w-3.5" />} label="Set reminder" off={readOnly} onClick={go({ kind: "reminder" })} />
                  <MI icon={<ClipboardList className="h-3.5 w-3.5" />} label="Create task" off={readOnly} onClick={go({ kind: "task" })} />
                  {listRow?.post_key && <MI icon={<MessagesSquare className="h-3.5 w-3.5" />} label={`View all comments on this post${listRow.post_tickets > 1 ? ` (${listRow.post_tickets})` : ""}`} href={`/cx/inbox?brand=${brand.id}&view=all&post=${encodeURIComponent(listRow.post_key)}`} />}
                  <MI icon={<UserPlus className="h-3.5 w-3.5" />} label="Assign with note / media" off={editDisabled} onClick={go({ kind: "assign" })} />
                  {isAdmin && <MI icon={<NotebookPen className="h-3.5 w-3.5" />} label="Leave a note for the agent" onClick={go({ kind: "coach" })} />}
                  <div className="my-1 border-t border-border" />
                  <MI icon={<ArrowUpRight className="h-3.5 w-3.5" />} label="Escalate via email" off={readOnly} onClick={go({ kind: "escalate" })} />
                  <MI icon={<Forward className="h-3.5 w-3.5" />} label="Forward" off={readOnly} onClick={go({ kind: "forward" })} />
                  <MI icon={<Mail className="h-3.5 w-3.5" />} label="Compose mail" off={readOnly} onClick={go({ kind: "compose" })} />
                  <div className="my-1 border-t border-border" />
                  <MI icon={<Plus className="h-3.5 w-3.5" />} label="New child ticket" off={readOnly || !!detail.parent} onClick={go({ kind: "child" })} />
                  {detail.parent
                    ? <MI icon={<Unlink className="h-3.5 w-3.5" />} label={`Unlink from #${detail.parent.number}`} off={readOnly} onClick={async () => { close(); const r = await unlinkParentAction(brand.id, t.id); if (!r.ok) setError(r.error); else toast("Unlinked from the parent ticket"); router.refresh(); }} />
                    : <MI icon={<GitBranch className="h-3.5 w-3.5" />} label="Link to parent ticket" off={readOnly || detail.children.length > 0} onClick={go({ kind: "parent" })} />}
                  <MI icon={<GitMerge className="h-3.5 w-3.5" />} label="Merge tickets" off={editDisabled} onClick={go({ kind: "merge" })} />
                  <div className="my-1 border-t border-border" />
                  <MI icon={<Download className="h-3.5 w-3.5" />} label="Download history (.txt)" onClick={() => { close(); saveTranscript(detail, "txt"); }} />
                  <MI icon={<Download className="h-3.5 w-3.5" />} label="Download history (Excel)" onClick={() => { close(); saveTranscript(detail, "xlsx"); }} />
                </div>
              );
            }}
          </Menu>
        </div>
        {viewer && !done && (
          <div className="flex w-full items-center gap-1.5 rounded-md bg-surface-2 px-2.5 py-1.5 text-[13.5px] text-text-2">
            <Eye className="h-3.5 w-3.5" />{viewer.name} is viewing
          </div>
        )}
        {detail.locked && <div className="flex w-full items-center gap-1.5 rounded-md bg-surface-2 px-2.5 py-1.5 text-[13.5px] text-text-2"><Lock className="h-3.5 w-3.5" />Locked: resolved more than {settings.lockDays} days ago. It can&apos;t be edited or reopened; a new customer message starts a new ticket.</div>}
        {error && <Callout tone="critical" className="w-full">{error}</Callout>}
      </div>

      {/* Beside each other when there is room; otherwise messages, reply box and properties scroll as one */}
      <div className={cn("flex min-h-0 flex-1 flex-col", beside ? "clg:flex-row mxlg:overflow-y-auto" : "cxl:flex-row mxxl:overflow-y-auto")}>

        <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", beside ? "mxlg:flex-none" : "mxxl:flex-none")}>
          {settings.publicPrivateTabs && (
            <div className="scroll-thin flex items-center gap-1 overflow-x-auto border-b border-border bg-surface px-3 py-1.5" role="tablist" aria-label="Messages">
              {([["all", "All", publicN + privateN], ["public", "Public messages", publicN], ["private", "Private messages", privateN]] as const).map(([id, label, n]) => (
                <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("shrink-0 rounded-md px-2.5 py-1 text-[13.5px] whitespace-nowrap", tab === id ? "bg-brand-soft font-medium text-link" : "text-text-2 hover:bg-surface-3")}>{label} <span className="text-text-3 tabular-nums">{n}</span></button>
              ))}
              {collapsedMode && tab !== "private" && <span className="ml-auto hidden text-[12.5px] text-text-3 csm:inline">Newest first</span>}
            </div>
          )}
          <div ref={threadRef} className={cn("scroll-thin min-h-[120px] flex-1 space-y-3 overflow-y-auto bg-bg px-4 py-4", beside ? "mxlg:max-h-96 mxlg:flex-none" : "mxxl:max-h-96 mxxl:flex-none")}>
            {items.length === 0 && <p className="py-8 text-center text-[14px] text-text-3">{tab === "private" ? "No private messages yet. Internal notes, escalations and child-ticket notes appear here." : "No messages."}</p>}
            {items.map((m, i) => (
              <Message
                key={`${m.id}-${m.from_ticket ?? ""}`} m={m}
                sourceUrl={m.direction === "note" || m.from_ticket || (m.direction === "out" && m.delivery !== "sent") ? null : publicLink({ threadKey, mentionUrl: detail.mentions?.find((mention) => mention.url)?.url, postUrl: t.post_url, firstBody: detail.messages.find((message) => message.direction === "in")?.body })}
                align={prefs.align} brand={brand.id} ai={ai} lang={prefs.translateTo}
                collapsible={collapsedMode && m.direction !== "note"} defaultOpen={!collapsedMode || i === 0 || m.direction === "note"}
                replyTo={m.reply_to ? byId.get(m.reply_to) ?? null : null}
                mentionNames={(m.mentions ?? []).map(agentName).filter(Boolean)}
                onReply={m.direction === "in" && !disabled && (isEmail || (socialThread)) ? () => setReplyTo(m) : undefined}
                onModerate={moderatable && m.direction === "in" && !m.from_ticket && m.moderation !== "deleted" ? (a) => moderate(m, a) : undefined}
                manage={!readOnlyRole && !m.from_ticket ? { ...sentReplyActions(m, t.channel_kind, threadKey), net, run: (a, text) => manageReply(m, a, text) } : undefined}
                bookmarked={bm.messages.includes(m.id)} onBookmark={m.from_ticket ? undefined : () => toggleBm(m.id)}
              />
            ))}
          </div>
          <Composer
            brand={brand} me={me} detail={detail} agents={agents} canned={props.canned} ai={ai} settings={settings} hasSignature={props.hasSignature} fieldDefs={props.fieldDefs}
            disabled={disabled} replyTo={replyTo} onClearReplyTo={() => setReplyTo(null)}
          />
        </div>

        <aside className={cn("scroll-thin border-t border-border bg-surface px-4 py-3", beside ? "clg:w-[280px] clg:shrink-0 clg:overflow-y-auto clg:border-t-0 clg:border-l cxl:w-[300px]" : "cxl:w-[300px] cxl:shrink-0 cxl:overflow-y-auto cxl:border-t-0 cxl:border-l")} aria-label="Ticket properties">
          <div className={cn("grid grid-cols-2 gap-2", beside ? "clg:grid-cols-1" : "cxl:grid-cols-1")}>
            <Prop label="Status">
              <Select value={t.crm_status} disabled={editDisabled} onChange={(e) => patch({ status: e.target.value as CrmStatus })} className="h-8 text-[13.5px]" aria-label="Status">
                {["assigned", "responded"].includes(t.crm_status) && <option value={t.crm_status} disabled>{crmLabel(t.crm_status)}</option>}
                {SETTABLE_STATUSES.map((s) => <option key={s.id} value={s.id} title={s.hint}>{s.label}</option>)}
              </Select>
            </Prop>
            <Prop label="Priority">
              <Select value={t.priority} disabled={editDisabled} onChange={(e) => patch({ priority: e.target.value as typeof t.priority })} className="h-8 text-[13.5px]" aria-label="Priority">
                {["urgent", "high", "normal", "low"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
              </Select>
            </Prop>
            <Prop label="Severity">
              <Select value={t.severity ?? ""} disabled={editDisabled} onChange={(e) => patch({ severity: e.target.value || null })} className="h-8 text-[13.5px]" aria-label="Severity">
                <option value="">Not set</option>
                {[...new Set([...props.severities, ...(t.severity ? [t.severity] : [])])].map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </Prop>
            <Prop label={`Sentiment${(t as unknown as { sentiment_manual?: boolean }).sentiment_manual ? " (manual)" : ""}`}>
              <Select value={t.sentiment ?? ""} disabled={editDisabled} onChange={(e) => e.target.value && patch({ sentiment: e.target.value as "positive" })} className="h-8 text-[13.5px]" aria-label="Sentiment">
                {!t.sentiment && <option value="">n/a</option>}
                {["positive", "neutral", "negative", "mixed"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
              </Select>
            </Prop>
            <Prop label="Assignee">
              <div className="flex gap-1">
                <Select value={t.assignee_id ?? ""} disabled={editDisabled} onChange={(e) => patch({ assignee_id: e.target.value || null })} className="h-8 min-w-0 flex-1 text-[13.5px]" aria-label="Assignee">
                  <option value="">Unassigned</option>
                  {agents.map((a) => <option key={a.id} value={a.id}>{a.id === me.id ? `${a.name} (me)` : a.name}{a.role ? ` · ${a.role}` : ""}</option>)}
                </Select>
                <button type="button" disabled={editDisabled} title="Assign with a note and media" onClick={() => setDialog({ kind: "assign" })} className="rounded-md border border-border-strong px-1.5 text-text-2 hover:bg-surface-3 disabled:opacity-40"><Paperclip className="h-3.5 w-3.5" /></button>
              </div>
            </Prop>
            <Prop label="Team">
              <TeamInput value={t.team} teams={teams} disabled={editDisabled} onSave={(v) => patch({ team: v })} />
            </Prop>
          </div>
          <Prop label="Tags" className="mt-2">
            <TagEditor tags={t.tags ?? []} disabled={editDisabled} onAdd={(v) => patch({ addTags: [v] })} onRemove={(v) => patch({ removeTags: [v] })} />
          </Prop>

          <Section title={`Tasks${tasks.length ? ` (${tasks.filter((k) => !["done", "cancelled"].includes(k.status)).length} open)` : ""}`} action={!readOnly && <SmallBtn onClick={() => setDialog({ kind: "task" })}><Plus className="h-3 w-3" />Task</SmallBtn>}>
            {tasks.length === 0 ? <p className="text-[13px] text-text-3">No tasks. Create one to follow up on this ticket.</p> : (
              <ul className="space-y-1">
                {tasks.map((k) => {
                  const ds = taskDueState(k);
                  const done = ["done", "cancelled"].includes(k.status);
                  return (
                    <li key={k.id} className="flex items-start gap-1.5 text-[13px]">
                      <input type="checkbox" checked={done} disabled={readOnly} onChange={async (e) => { const r = await updateTaskAction(brand.id, k.id, { status: e.target.checked ? "done" : "open" }); if (!r.ok) setError(r.error); router.refresh(); }} className="mt-0.5 h-3.5 w-3.5 accent-[var(--brand)]" aria-label={`Mark T-${k.number} done`} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/cx/tasks?brand=${brand.id}&view=all&task=${k.id}`} className={cn("block truncate font-medium hover:underline", done ? "text-text-3 line-through" : "text-text")}>T-{k.number} {k.title}</Link>
                        <span className={cn("block", ds === "overdue" ? "text-critical-ink" : ds === "today" ? "text-warning-ink" : "text-text-3")} suppressHydrationWarning>
                          {taskStatusLabel(k.status)}{k.due_at ? ` · due ${dateTimeLabel(k.due_at)}` : ""}{k.assignee_name ? ` · ${k.assignee_name}` : ""}
                        </span>
                      </div>
                      {!readOnly && <button className="rounded p-0.5 text-text-3 hover:bg-surface-3 hover:text-text" aria-label="Edit task" onClick={() => setDialog({ kind: "task", existing: k })}><Pencil className="h-3 w-3" /></button>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title="Reminders" action={!readOnly && <SmallBtn onClick={() => setDialog({ kind: "reminder" })}><Plus className="h-3 w-3" />Add</SmallBtn>}>
            {detail.reminders.length === 0 ? <p className="text-[13px] text-text-3">No reminders.</p> : (
              <ul className="space-y-1">
                {detail.reminders.map((r) => (
                  <li key={r.id} className="flex items-start gap-1.5 text-[13px]">
                    <AlarmClock className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", r.fired_at ? "text-text-3" : "text-warning-ink")} />
                    <div className="min-w-0 flex-1">
                      <span className={cn("font-medium", r.fired_at ? "text-text-3 line-through" : "text-text")} suppressHydrationWarning>{dateTimeLabel(r.remind_at)}</span>
                      {r.note && <span className="block truncate text-text-2">{r.note}</span>}
                      <span className="block text-text-3">{r.user_ids.map(agentName).filter(Boolean).join(", ")}</span>
                    </div>
                    {!readOnly && <button className="rounded p-0.5 text-text-3 hover:bg-surface-3 hover:text-text" aria-label="Edit reminder" onClick={() => setDialog({ kind: "reminder", existing: r })}><Pencil className="h-3 w-3" /></button>}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {(detail.parent || detail.children.length > 0) && (
            <Section title={detail.parent ? "Parent ticket" : `Child tickets (${detail.children.filter((c) => !["solved", "closed", "ignored"].includes(c.crm_status)).length} open)`} action={!detail.parent && !readOnly && <SmallBtn onClick={() => setDialog({ kind: "child" })}><Plus className="h-3 w-3" />Child</SmallBtn>}>
              <ul className="space-y-1">
                {(detail.parent ? [detail.parent] : detail.children).map((c) => (
                  <li key={c.id} className="flex items-center gap-1.5 text-[13px]">
                    <GitBranch className="h-3 w-3 shrink-0 text-text-3" />
                    <Link href={openTicket(c.id)} className="min-w-0 flex-1 truncate text-link hover:underline">#{c.number} {c.subject}</Link>
                    <StatusBadge status={c.crm_status} />
                  </li>
                ))}
              </ul>
              {!detail.parent && detail.children.some((c) => !["solved", "closed", "ignored"].includes(c.crm_status)) && <p className="mt-1 text-[12.5px] text-text-3">This ticket stays open until all child tickets are closed.</p>}
            </Section>
          )}

          <Section title="Classification & fields">
            {props.fieldDefs.length || props.tree.length ? (
              <FieldsPanel brand={brand.id} ticketId={t.id} defs={props.fieldDefs} tree={props.tree} values={detail.fields.values} classificationIds={detail.fields.classificationIds} disabled={editDisabled} />
            ) : (
              <p className="text-[13px] text-text-3">No classification or custom fields defined yet. <Link href={`/cx/settings/fields?brand=${brand.id}`} className="text-link hover:underline">Set them up →</Link></p>
            )}
          </Section>

          <TicketInfo {...props} openTicket={openTicket} onError={setError} />
        </aside>
      </div>

      {dialog?.kind === "reminder" && <ReminderDialog brand={brand.id} ticketId={t.id} agents={agents} me={me} existing={dialog.existing} onClose={() => setDialog(null)} />}
      {dialog && (dialog.kind === "escalate" || dialog.kind === "forward" || dialog.kind === "compose") && <EmailDialog brand={brand.id} kind={dialog.kind} detail={detail} suggestions={props.emailSuggestions} settings={settings} hasEmail={props.hasEmail} hasSignature={props.hasSignature} onClose={() => setDialog(null)} />}
      {dialog?.kind === "assign" && <AssignDialog brand={brand.id} detail={detail} agents={agents} me={me} onClose={() => setDialog(null)} />}
      {dialog?.kind === "coach" && <CoachDialog brand={brand.id} detail={detail} onClose={() => setDialog(null)} />}
      {dialog?.kind === "child" && <ChildDialog brand={brand.id} detail={detail} agents={agents} onClose={() => setDialog(null)} onCreated={(id) => { setDialog(null); router.push(openTicket(id)); }} />}
      {dialog?.kind === "parent" && <ParentDialog brand={brand.id} detail={detail} onClose={() => setDialog(null)} />}
      {dialog?.kind === "task" && <TaskDialog brand={brand.id} agents={agents} tree={props.tree} me={me} ticket={dialog.existing ? null : { id: t.id, number: t.number, subject: t.subject }} existing={dialog.existing ?? null} onClose={() => setDialog(null)} />}
      {dialog?.kind === "merge" && <MergeDialog brand={brand.id} detail={detail} onClose={() => setDialog(null)} onDone={() => { setDialog(null); router.refresh(); }} />}
      {confirmDialog}
    </div>
  );
}
