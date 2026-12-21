"use client";

import { useSynced } from "../../shim/synced";
import { copyLink, copyText } from "../../base/copy";
import { getTicket } from "../../model/inbox/store";
import { get } from "../../data/common";
import { saveTranscript } from "../../model/inbox/export";
import { ArrowLeft, Ban, BookOpen, ChevronDown, CircleCheck, Copy, Download, ExternalLink, ClipboardPlus, FileText, Inbox, Languages, LayoutGrid, Link2, Loader2, Mail, MessageCircle, MessagesSquare, MoreHorizontal, Pencil, Send, Smile, SquarePlus, ThumbsUp, Trash2, UserPlus, Zap } from "lucide-react";
import Link from "../../shim/link";
import { useRouter } from "../../shim/nav";
import { useState, type ReactNode } from "react";
import { deleteBookmarkAction, toggleBookmarkAction } from "../../pages/bookmarks/actions";
import { translateTextAction, updateTicketsAction } from "../../pages/inbox/actions";
import { removeFromQueueAction } from "../../pages/inbox/queued/actions";
import { likeAction } from "../../pages/listening/actions";
import { createTicketFromMentionAction, mentionSentimentAction, mentionStatusAction } from "../../pages/ticket/actions";
import { EmotionChips } from "../emotion-chips";
import { NetworkIcon } from "../network-icon";
import { Menu } from "../../ui/dialog";
import { crmLabel, describeChange, statusActions } from "../../model/inbox/model";
import { toast } from "../../ui/toast";
import type { TicketPatch } from "../../model/inbox/store";
import { ticketHref, type CardItem } from "../../model/inbox/stream";
import { profileBadge } from "../../model/ops/model";
import { cn } from "@/lib/cn";
import { ACCENT_BG, ACCENT_TEXT, useStream, useStreamHref } from "./stream-ui";
import { Ago } from "./time";
import { Avatar, SentimentBadge, StatusBadge } from "./ui";
import { LinkedInNameFix } from "./linkedin-name";
import { AssignNoteDialog, NoteDialog, QuickReply, RespondDialog, TaskFor, Thread } from "./card-dialogs";
import { CardBody } from "./card-body";
import { ClassifyMenu } from "./classify-menu";

export type CardVariant = "ticket" | "queued" | "message" | "bookmark";
const DONE = new Set(["solved", "closed", "ignored"]);

export function StreamCard({ c, variant, align, detailUrl }: { c: CardItem; variant: CardVariant; align?: "split" | "left" | null; detailUrl?: string }) {
  const { brand, readOnly, me } = useStream();
  const router = useRouter();
  const { href } = useStreamHref();
  const [bm, setBm] = useSynced(c.bookmarked);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const [hot, setHot] = useState(false);
  const [replying, setReplying] = useState(false);
  const [dialog, setDialog] = useState<null | "task" | "note" | "respond">(null);

  const [assignTo, setAssignTo] = useState<{ id: string; name: string } | null>(null);

  const [tr, setTr] = useState<{ busy: boolean; text: string | null; error?: string } | null>(null);
  const translate = async () => {
    if (tr && !tr.busy) return setTr(null);
    setTr({ busy: true, text: null });
    const r = await translateTextAction(brand, c.body || c.first?.body || "");
    setTr(r.ok ? { busy: false, text: r.data ?? "" } : { busy: false, text: null, error: r.error });
  };
  const isTicket = !!c.ticketId;
  const mention = c.kind === "mention";
  const showBar = isTicket && (variant === "ticket" || variant === "queued" || (variant === "bookmark" && c.kind === "ticket"));
  const detailHref = detailUrl ?? (c.ticketId ? ticketHref(brand, c.ticketId) : null);

  const { agents: people, me: self } = useStream();

  const act = async (key: string, fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void, done?: string) => {
    setBusy(key); setError(null);
    const r = await fn();
    setBusy(null);
    if (!r.ok) { toast(r.error ?? "Something went wrong.", "critical"); return setError(r.error ?? "Something went wrong."); }
    after?.();
    if (done) toast(done);
    router.refresh();
  };
  const patch = (key: string, p: TicketPatch) => act(key, () => updateTicketsAction(brand, [c.ticketId!], p), undefined,
    describeChange(p, { meId: self.id, nameOf: (id) => people.find((a) => a.id === id)?.name }));
  const toggleBm = () => {
    if (!c.ticketId) return;
    const was = bm;
    setBm(!was);
    act("bm", async () => {
      const r = c.bookmarkId && was ? await deleteBookmarkAction(brand, c.bookmarkId) : await toggleBookmarkAction(brand, { ticketId: c.ticketId!, messageId: c.kind === "message" ? c.messageId : null });
      if (!r.ok) setBm(was);
      return r;
    }, undefined, was ? "Bookmark removed" : "Bookmarked");
  };
  const createTicket = () => act("create", async () => {
    const r = await createTicketFromMentionAction(brand, c.mentionId!);
    if (r.ok) router.push(ticketHref(brand, r.data.id));
    return r;
  }, undefined, "Ticket created");

  const bubbleRight = align === "split" && (c.direction === "out" || c.direction === "note");
  return (
    <li className={cn("group/card min-w-0 list-none", align && "flex", bubbleRight ? "justify-end" : "justify-start")} data-hot={hot || undefined}
      onPointerEnter={() => setHot(true)} onPointerMove={() => { if (!hot) setHot(true); }} onPointerLeave={() => setHot(false)}>
      <article data-ui="conversation-card" className={cn("w-full min-w-0 rounded-md border border-border bg-surface shadow-card", align && "max-w-[88%]", c.direction === "note" && "border-warning/40", bubbleRight && c.direction === "out" && "bg-brand-soft/40")} aria-label={`${mention ? "Mention" : c.kind === "message" ? "Message" : "Ticket"} from ${c.author}`}>
        <div className="flex gap-3 px-3 pt-3 csm:gap-3.5 csm:px-5 csm:pt-4">
          <span className="relative h-fit shrink-0">
            <Avatar name={c.author} src={c.avatar} className="h-10 w-10 bg-surface-3 text-text-2" />
            <span className="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-surface" title={c.profile ?? c.network}>
              <NetworkIcon kind={c.network} className="h-[18px] w-[18px] text-text" />
            </span>
          </span>
          <div className="min-w-0 flex-1">

            <div className="flex flex-wrap items-start gap-x-2 gap-y-0.5">
              <div className="min-w-0 flex-1 basis-24">
                {detailHref ? <Link href={detailHref} className="block truncate text-[15px] font-semibold text-text hover:underline">{c.author}</Link> : <span className="block truncate text-[15px] font-semibold text-text">{c.author}</span>}
                {c.handle && <span className="block truncate text-[13px] text-text-3">{c.handle}</span>}
                {c.personUrn && /^LinkedIn (member|page)$/.test(c.author) && (
                  <button type="button" onClick={() => void copyText(c.personUrn!)} className="block truncate font-mono text-[12.5px] text-text-3 hover:text-text" title="LinkedIn member ID (click to copy). LinkedIn sends the ID but not the name.">ID {c.personUrn.replace(/^urn:li:person:/, "")}</button>
                )}
                {c.personUrn && /^LinkedIn (member|page)$/.test(c.author) && !readOnly && <LinkedInNameFix brand={brand} urn={c.personUrn} postUrl={c.url} />}
              </div>
              <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5 pt-0.5">
                {c.direction === "out" && <span className="rounded bg-surface-3 px-1.5 text-[11.5px] font-semibold tracking-wide text-text-2 uppercase">Reply</span>}
                {c.direction === "note" && <span className="rounded bg-warning-soft px-1.5 text-[11.5px] font-semibold tracking-wide text-warning-ink uppercase">Note</span>}
                {bm && isTicket && <button type="button" onClick={toggleBm} disabled={busy === "bm"} className={cn("rounded p-0.5 hover:bg-surface-3", ACCENT_TEXT)} title="Bookmarked: click to remove" aria-label="Remove bookmark"><BookOpen className="h-[18px] w-[18px]" /></button>}
                {c.realtime && <span className={ACCENT_TEXT} title="Real-time: arrived by webhook / live widget"><Zap className="h-[18px] w-[18px]" aria-label="Real-time" /></span>}
                {c.related > 0 && c.postKey && <Link href={href({ post: c.postKey, view: "all", status: null, t: null })} className="text-good-ink" title={`${c.related} related ticket${c.related === 1 ? "" : "s"} on the same post`}><LayoutGrid className="h-[18px] w-[18px]" aria-label="Related" /></Link>}
                {c.sentiment && c.sentiment !== "neutral" && <span className="hidden uppercase csm:inline"><SentimentBadge sentiment={c.sentiment} /></span>}
                <EmotionChips emotion={c.emotion} sarcasm={c.sarcasm} humor={c.humor} className="hidden csm:inline-flex" />
                <Ago iso={c.at} href={c.direction === "note" ? null : c.url} className="text-[14px] whitespace-nowrap text-text-2" />
              </div>
            </div>

            <CardBody text={c.body} media={c.media} tagged={c.tagged} />
            {tr && !tr.busy && (
              <div className="mt-2 rounded border-l-2 border-link bg-surface-2 px-3 py-2 text-[14.5px] leading-6 text-text">
                <div className="mb-0.5 flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-text-3 uppercase"><Languages className="h-3.5 w-3.5" />Translated to English
                  <button type="button" onClick={() => setTr(null)} className="ml-auto font-normal tracking-normal normal-case text-link hover:underline">Show original only</button></div>
                {tr.error ? <p className="text-critical-ink">{tr.error}</p> : <p className="break-words whitespace-pre-line">{tr.text}</p>}
              </div>
            )}
            {c.note && <p className="mt-1.5 rounded bg-surface-2 px-2 py-1 text-[13px] text-text-2"><span className="font-medium">Bookmark note:</span> {c.note}</p>}
            {c.assigned && (
              <div className="mt-2 rounded border-l-2 border-link bg-brand-soft/50 px-3 py-2 text-[13.5px] text-text">
                <div className="flex flex-wrap items-center gap-x-1.5 text-[12.5px] font-semibold tracking-wide text-link uppercase">
                  <UserPlus className="h-3.5 w-3.5" />
                  {c.assigned.toId === me.id ? `Assigned to you by ${c.assigned.fromName}` : `Assigned to ${c.assigned.toName ?? "someone"} by ${c.assigned.fromName}`}
                </div>
                {c.assigned.note && <p className="mt-1 break-words whitespace-pre-line">{c.assigned.note}</p>}
              </div>
            )}

            {c.first && (c.first.body || c.first.media.length > 0) && (
              <div className="relative mt-4 rounded bg-surface-3 px-3 pt-8 pb-3 csm:px-5">
                <span className={cn("absolute top-2.5 -left-2 rounded-sm px-3 py-1 text-[11.5px] font-semibold tracking-wider uppercase shadow-card", ACCENT_BG)}>First conversation</span>
                <Ago iso={c.first.at} className="absolute top-3 right-3 text-[12.5px] font-semibold tracking-wider text-text-2 uppercase csm:right-4" />
                <CardBody text={c.first.body} media={c.first.media} small tagged={c.tagged} />
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 pb-2">
              {mention ? (
                c.url ? <Link href={c.url} className="inline-flex items-center gap-1.5 text-[15px] text-text-2 hover:text-text" title="This source has no reply API: comment on the original post"><MessageCircle className="h-[18px] w-[18px]" />Comment</Link>
                  : <span className="inline-flex items-center gap-1.5 text-[15px] text-text-3" title="No reply API for this source"><MessageCircle className="h-[18px] w-[18px]" />Comment</span>
              ) : (
                <button type="button" disabled={readOnly || !isTicket} onClick={() => setReplying((x) => !x)} className="inline-flex items-center gap-1.5 text-[15px] text-text-2 hover:text-text disabled:opacity-50" aria-expanded={replying}>
                  {c.isPublic ? <MessageCircle className="h-[18px] w-[18px]" /> : <Send className="h-[18px] w-[18px]" />}{c.isPublic ? "Comment" : "Reply"}
                </button>
              )}
              {c.assigned && c.assigned.toId === me.id && c.assigned.fromId && c.assigned.fromId !== me.id && !readOnly && (
                <button type="button" onClick={() => setDialog("respond")} className="inline-flex items-center gap-1.5 text-[15px] font-medium text-link hover:underline">
                  <ArrowLeft className="h-[18px] w-[18px]" />Respond to {c.assigned.fromName}
                </button>
              )}
              {variant === "queued" && isTicket && !readOnly && (
                <button type="button" disabled={busy === "dequeue"} onClick={() => act("dequeue", () => removeFromQueueAction(brand, [c.ticketId!]), undefined, "Removed from the queue")} className="inline-flex items-center gap-1.5 text-[15px] text-text-2 hover:text-text">
                  <ArrowLeft className="h-[18px] w-[18px]" />Remove From Queue
                </button>
              )}
              <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
                <span className={cn("max-w-full truncate rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap uppercase", ACCENT_BG)} title={c.profile ?? undefined}>{profileBadge(c.mediaType, c.profile)}</span>
                {c.classification && <span className="max-w-full truncate rounded border border-link/40 bg-brand-soft px-1.5 py-0.5 text-[11.5px] font-semibold whitespace-nowrap text-link" title={`Classification: ${c.classification}`}>{c.classification}</span>}
                <Toolbar c={c} variant={variant} busy={busy} bm={bm} onBookmark={toggleBm} onPatch={patch} onAssign={setAssignTo} onCreate={createTicket} onTask={() => setDialog("task")} onNote={() => setDialog("note")}
                  onMention={(k, fn, done) => act(k, fn, undefined, done)} onTranslate={translate} translating={!!tr?.busy} translated={!!tr && !tr.busy} />
              </span>
            </div>
            {error && <p className="pb-2 text-[13px] text-critical-ink" role="alert">{error}</p>}
            {replying && isTicket && <QuickReply c={c} onDone={() => { setReplying(false); router.refresh(); }} />}
          </div>
        </div>

        {showBar && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border px-3 py-2 csm:px-5">
            <Link href={detailHref!} className={cn("text-[13px] font-semibold tracking-wider uppercase hover:underline", ACCENT_TEXT)}>Ticket ID: {c.number}</Link>
            {variant === "queued" && c.queued?.assigned ? <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide", ACCENT_BG)}>ASSIGNED</span> : c.status ? <StatusBadge status={c.status} /> : null}
            {variant === "queued" && c.queued?.position != null && <span className="text-[12.5px] text-text-3">#{c.queued.position} in queue</span>}
            {c.assigneeName && variant !== "queued" && <span className="hidden truncate text-[12.5px] text-text-3 csm:inline">{c.assigneeName}</span>}
            <span className="ml-auto flex items-center gap-2">
              {c.messages > 1 && <span className={cn("text-[13px] font-semibold tabular-nums", ACCENT_TEXT)} title={`${c.messages} messages`}>{c.messages}</span>}
              <button type="button" onClick={() => setExpanded((x) => !x)} className="rounded p-0.5 text-text-2 hover:bg-surface-3" aria-expanded={expanded} aria-label={expanded ? "Collapse thread" : "Expand thread"}>
                <ChevronDown className={cn("h-[18px] w-[18px] transition-transform", expanded && "rotate-180")} />
              </button>
            </span>
          </div>
        )}
        {expanded && c.ticketId && <Thread ticketId={c.ticketId} />}
      </article>
      {dialog === "task" && c.ticketId && <TaskFor c={c} onClose={() => setDialog(null)} />}
      {dialog === "note" && c.bookmarkId && <NoteDialog c={c} onClose={() => setDialog(null)} />}
      {dialog === "respond" && c.assigned && <RespondDialog c={c} onClose={() => setDialog(null)} />}
      {assignTo && c.ticketId && <AssignNoteDialog c={c} to={assignTo} onClose={() => setAssignTo(null)} />}
    </li>
  );
}

function Tool({ icon, label, onClick, href, external, off, active, busy }: { icon: ReactNode; label: string; onClick?: () => void; href?: string | null; external?: boolean; off?: boolean; active?: boolean; busy?: boolean }) {
  const cls = cn("inline-flex h-[36px] w-[36px] items-center justify-center rounded text-text-2 hover:bg-surface-3 hover:text-text", active && ACCENT_TEXT, off && "pointer-events-none opacity-35");
  const inner = busy ? <Loader2 className="h-[20px] w-[20px] animate-spin" /> : icon;
  if (href && !off) return external ? <Link href={href} className={cls} title={label} aria-label={label}>{inner}</Link> : <Link href={href} className={cls} title={label} aria-label={label}>{inner}</Link>;
  return <button type="button" onClick={onClick} disabled={off} className={cls} title={label} aria-label={label}>{inner}</button>;
}

function Toolbar({ c, variant, busy, bm, onBookmark, onPatch, onAssign, onCreate, onTask, onNote, onMention, onTranslate, translating, translated }: {
  c: CardItem; variant: CardVariant; busy: string | null; bm: boolean; onBookmark: () => void; onPatch: (key: string, p: TicketPatch) => void; onAssign: (to: { id: string; name: string }) => void; onCreate: () => void; onTask: () => void; onNote: () => void;
  onMention: (key: string, fn: () => Promise<{ ok: boolean; error?: string }>, done?: string) => void;
  onTranslate: () => void; translating: boolean; translated: boolean;
}) {
  const { brand, readOnly, agents, me } = useStream();
  const { href } = useStreamHref();
  const done = !!c.status && DONE.has(c.status);
  const ignored = c.status === "ignored" || c.mentionStatus === "ignored";

  const wrap = "flex flex-wrap items-center gap-0.5 transition-opacity duration-100 csm:invisible csm:opacity-0 csm:group-data-[hot]/card:visible csm:group-data-[hot]/card:opacity-100 csm:group-hover/card:visible csm:group-hover/card:opacity-100 csm:group-focus-within/card:visible csm:group-focus-within/card:opacity-100 csm:[&:has([data-classify-open])]:visible csm:[&:has([data-classify-open])]:opacity-100 csm:[&:has([aria-expanded=true])]:visible csm:[&:has([aria-expanded=true])]:opacity-100 csm:[&:has(:popover-open)]:visible csm:[&:has(:popover-open)]:opacity-100";

  const [liked, setLiked] = useState(false);
  const likeable = ["facebook", "linkedin", "youtube", "x"].includes(c.network);
  const like = () => onMention("like", async () => {
    const r = await likeAction(brand, c.mentionId ? { mentionId: c.mentionId } : { ticketId: c.ticketId ?? "" });
    if (r.ok) setLiked(true);
    return r;
  }, "Liked as your brand");
  const likeTool = (
    <Tool icon={<ThumbsUp className={cn("h-[20px] w-[20px]", liked && "fill-current")} />} busy={busy === "like"} active={liked}
      label={!likeable ? (c.network === "instagram" ? "Instagram's API does not let apps like posts or comments" : "Liking is not available for this network") : liked ? "Liked" : "Like as your brand profile"}
      off={readOnly || !likeable || liked} onClick={like} />
  );
  const sentimentMenu = (
    <Menu floating align="right" trigger={() => <span className={cn("inline-flex h-[36px] w-[36px] items-center justify-center rounded text-text-2 hover:bg-surface-3 hover:text-text", readOnly && "pointer-events-none opacity-35")} title="Sentiment" aria-label="Sentiment"><Smile className="h-[20px] w-[20px]" /></span>}>
      {(close) => (
        <div className="w-[192px] py-0.5">
          <div className="px-3 pt-1 pb-0.5 text-[12px] font-medium text-text-3 uppercase">Sentiment</div>
          {(["positive", "neutral", "negative"] as const).map((s) => (
            <button key={s} type="button" onClick={() => { close(); if (c.kind === "mention") onMention("sent", () => mentionSentimentAction(brand, c.mentionId!, s), `Sentiment set to ${s.charAt(0).toUpperCase()}${s.slice(1)}`); else onPatch("sent", { sentiment: s }); }} className={cn("flex w-full items-center justify-between px-3 py-1.5 text-left text-[14px] capitalize hover:bg-surface-3", c.sentiment === s ? ACCENT_TEXT : "text-text")}>
              {s}{c.sentiment === s && <span aria-hidden>✓</span>}
            </button>
          ))}
        </div>
      )}
    </Menu>
  );

  if (c.kind === "mention") {
    return (
      <span className={wrap}>
        {likeTool}
        <Tool icon={<SquarePlus className="h-[20px] w-[20px]" />} label={c.ticketId ? "Open ticket" : "Create ticket"} href={c.ticketId ? ticketHref(brand, c.ticketId) : null} onClick={onCreate} off={readOnly && !c.ticketId} busy={busy === "create"} />
        <Tool icon={<Languages className="h-[20px] w-[20px]" />} label={translated ? "Hide translation" : "Translate to English"} active={translated} busy={translating} off={!c.body} onClick={onTranslate} />
        <Tool icon={<Ban className="h-[20px] w-[20px]" />} label={ignored ? "Restore (not spam)" : "Ignore / spam"} active={ignored} off={readOnly} busy={busy === "ignore"} onClick={() => onMention("ignore", () => mentionStatusAction(brand, [c.mentionId!], ignored ? "read" : "ignored"), ignored ? "Mention restored" : "Mention marked as spam")} />
        {sentimentMenu}
        <Menu floating align="right" trigger={() => <span className="inline-flex h-[36px] w-[36px] items-center justify-center rounded border border-border text-text-2 hover:bg-surface-3" title="More" aria-label="More actions"><MoreHorizontal className="h-[20px] w-[20px]" /></span>}>
          {(close) => (
            <div className="w-[224px] py-0.5 text-[14px]">
              {!readOnly && <MI icon={<CircleCheck className="h-[18px] w-[18px] shrink-0" />} label="Mark as actioned" onClick={() => { close(); onMention("st", () => mentionStatusAction(brand, [c.mentionId!], "actioned"), "Mention marked as actioned"); }} />}
              {!readOnly && <MI icon={<Inbox className="h-[18px] w-[18px] shrink-0" />} label="Mark as read" onClick={() => { close(); onMention("st", () => mentionStatusAction(brand, [c.mentionId!], "read"), "Mention marked as read"); }} />}
              {c.url && <MI icon={<ExternalLink className="h-[18px] w-[18px] shrink-0" />} label="View original post" href={c.url} />}
              <MI icon={<ExternalLink className="h-[18px] w-[18px] shrink-0" />} label="Open in Listening" href={`/cx/listening?brand=${brand}&q=${encodeURIComponent(c.author)}`} />
              {c.url && <MI icon={<Copy className="h-[18px] w-[18px] shrink-0" />} label="Copy link" onClick={() => { close(); void copyLink(c.url!); }} />}
            </div>
          )}
        </Menu>
      </span>
    );
  }

  const id = c.ticketId!;
  return (
    <span className={wrap}>
      {likeTool}
      <Tool icon={<FileText className="h-[20px] w-[20px]" />} label="Ticket details" href={ticketHref(brand, id)} />
      <Tool icon={<SquarePlus className="h-[20px] w-[20px]" />} label="Create child ticket" href={ticketHref(brand, id, { act: "child" })} off={readOnly || !!c.parentId} />
      <Tool icon={<Languages className="h-[20px] w-[20px]" />} label={translated ? "Hide translation" : "Translate to English"} active={translated} busy={translating} off={!c.body && !c.first?.body} onClick={onTranslate} />
      <Tool icon={<Mail className="h-[20px] w-[20px]" />} label="Compose mail" href={ticketHref(brand, id, { act: "compose" })} off={readOnly} />
      <Tool icon={<Ban className="h-[20px] w-[20px]" />} label={ignored ? "Reopen (not spam)" : "Ignore / spam"} active={ignored} off={readOnly} busy={busy === "ignore"} onClick={() => onPatch("ignore", { status: ignored ? "reopened" : "ignored" })} />
      {sentimentMenu}
      <ClassifyMenu brand={brand} ticketId={id} current={c.classification ?? null} readOnly={readOnly} />
      <Menu floating align="right" trigger={() => <span className={cn("inline-flex h-[36px] w-[36px] items-center justify-center rounded text-text-2 hover:bg-surface-3 hover:text-text", readOnly && "pointer-events-none opacity-35")} title="Assign" aria-label="Assign"><UserPlus className="h-[20px] w-[20px]" /></span>}>
        {(close) => (
          <div className="max-h-72 w-[224px] overflow-y-auto py-0.5 text-[14px]">
            <div className="px-3 pt-1 pb-0.5 text-[12px] font-medium text-text-3 uppercase">Assign to</div>
            <MI label={`Me (${me.name})`} onClick={() => { close(); onPatch("assign", { assignee_id: me.id }); }} />
            {agents.filter((a) => a.id !== me.id).map((a) => <MI key={a.id} label={a.role ? `${a.name} · ${a.role}` : a.name} active={c.assigneeId === a.id} onClick={() => { close(); onAssign({ id: a.id, name: a.name }); }} />)}
            {c.assigneeId && <MI label="Unassign" onClick={() => { close(); onPatch("assign", { assignee_id: null }); }} />}
          </div>
        )}
      </Menu>
      <Tool icon={<CircleCheck className="h-[20px] w-[20px]" />} label={done ? "Reopen" : "Close"} active={done} off={readOnly} busy={busy === "close"} onClick={() => onPatch("close", { status: done ? "reopened" : "closed" })} />
      <Tool icon={<ClipboardPlus className="h-[20px] w-[20px]" />} label="Create task" off={readOnly} onClick={onTask} />
      <Menu floating align="right" trigger={() => <span className="inline-flex h-[36px] w-[36px] items-center justify-center rounded border border-border text-text-2 hover:bg-surface-3" title="More" aria-label="More actions"><MoreHorizontal className="h-[20px] w-[20px]" /></span>}>
        {(close) => (
          <div className="max-h-80 w-[240px] overflow-y-auto py-0.5 text-[14px]">
            <MI icon={<FileText className="h-[18px] w-[18px] shrink-0" />} label="Open One Ticket View" href={ticketHref(brand, id)} />
            {variant !== "bookmark" && <MI icon={<BookOpen className="h-[18px] w-[18px] shrink-0" />} label={bm ? "Remove bookmark" : "Bookmark"} onClick={() => { close(); onBookmark(); }} />}
            <MI icon={<Inbox className="h-[18px] w-[18px] shrink-0" />} label="Open in inbox" href={`/cx/inbox?brand=${brand}&view=all&t=${id}`} />
            {c.url && <MI icon={<ExternalLink className="h-[18px] w-[18px] shrink-0" />} label="View original post" href={c.url} />}
            {c.postKey && <MI icon={<MessagesSquare className="h-[18px] w-[18px] shrink-0" />} label={`View all comments on this post${c.related ? ` (${c.related + 1})` : ""}`} href={href({ post: c.postKey, view: "all", status: null, t: null })} />}
            {!readOnly && (
              <>
                <div className="my-1 border-t border-border" />
                <div className="px-3 pt-0.5 pb-0.5 text-[12px] font-medium text-text-3 uppercase">Status</div>
                {c.status && <div className="px-3 pb-1 text-[13px] text-text-3">Now: <span className="font-medium text-text-2">{crmLabel(c.status)}</span></div>}
                {statusActions(c.status).map((s) => <MI key={s.id} label={s.label} onClick={() => { close(); onPatch("status", { status: s.id }); }} />)}
                <div className="my-1 border-t border-border" />
                <div className="px-3 pt-0.5 pb-0.5 text-[12px] font-medium text-text-3 uppercase">Priority</div>
                {(["urgent", "high", "normal", "low"] as const).map((p) => <MI key={p} label={p[0].toUpperCase() + p.slice(1)} active={c.priority === p} onClick={() => { close(); onPatch("prio", { priority: p }); }} />)}
              </>
            )}
            <div className="my-1 border-t border-border" />
            {variant === "bookmark" && c.bookmarkId && <MI icon={<Pencil className="h-[18px] w-[18px] shrink-0" />} label={c.note ? "Edit bookmark note" : "Add bookmark note"} onClick={() => { close(); onNote(); }} />}
            {variant === "bookmark" && c.bookmarkId && <MI icon={<Trash2 className="h-[18px] w-[18px] shrink-0" />} label="Remove bookmark" onClick={() => { close(); onBookmark(); }} />}
            <MI icon={<Link2 className="h-[18px] w-[18px] shrink-0" />} label="Copy ticket link" onClick={() => { close(); void copyLink(ticketHref(brand, id)); }} />
            <MI icon={<Download className="h-[18px] w-[18px] shrink-0" />} label="Download transcript (.txt)" onClick={() => { close(); const detail = getTicket(get(), id); if (detail) saveTranscript(detail, "txt"); }} />
          </div>
        )}
      </Menu>
    </span>
  );
}

function MI({ icon, label, onClick, href, active }: { icon?: ReactNode; label: string; onClick?: () => void; href?: string; active?: boolean }) {
  const cls = cn("flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-surface-3", active ? ACCENT_TEXT : "text-text");
  if (href && /^https?:\/\//.test(href)) return <Link href={href} className={cls}>{icon}{label}</Link>;
  if (href) return <Link href={href} className={cls}>{icon}{label}</Link>;
  return <button type="button" onClick={onClick} className={cls}>{icon}<span className="flex-1">{label}</span>{active && <span aria-hidden>✓</span>}</button>;
}
