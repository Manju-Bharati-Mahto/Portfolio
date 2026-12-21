"use client";

import { AlertTriangle, Check, Lock, Bookmark, BookmarkCheck, ChevronDown, ChevronRight, CornerDownRight, FileText, Languages, Paperclip, Pencil } from "lucide-react";
import { useState } from "react";
import { dateTimeLabel } from "../../base/format";
import { cn } from "@/lib/cn";
import Link from "../../shim/link";
import { Button } from "../../ui/button";
import { Textarea } from "../../ui/input";
import { mentionHref, type LinkedInSpan, hasLittleMarkup, parseLittleText } from "../../model/inbox/linkedin-text";
import { linkSegments } from "../../model/inbox/model";
import type { Attachment, MessageRow } from "../../model/inbox/store";
import { translateMessageAction } from "../../pages/inbox/actions";
import { Ago } from "./time";
import { fmtSize } from "./uploads";

type Item = MessageRow & { from_ticket?: number | null };

function Links({ text }: { text: string }) {
  return <>{linkSegments(text).map((s, i) => (s.href ? <Link key={i} href={s.href} className="text-link underline">{s.text}</Link> : <span key={i}>{s.text}</span>))}</>;
}

function Body({ text: raw, rich: richIn }: { text: string; rich?: LinkedInSpan[] | null }) {
  const parsed = !richIn?.length && hasLittleMarkup(raw) ? parseLittleText(raw) : null;
  const text = parsed?.text ?? raw;
  const rich = parsed?.spans ?? richIn;
  const spans = (rich ?? []).filter((s) => s.start >= 0 && s.start + s.length <= text.length).sort((a, b) => a.start - b.start);
  if (!spans.length) return <Links text={text} />;
  const out: React.ReactNode[] = [];
  let at = 0;
  spans.forEach((s, i) => {
    if (s.start < at) return;
    if (s.start > at) out.push(<Links key={`t${i}`} text={text.slice(at, s.start)} />);
    const label = text.slice(s.start, s.start + s.length);
    const href = s.kind === "hashtag" ? `https://linkedin.example/feed/hashtag/${encodeURIComponent(s.tag.toLowerCase())}/` : mentionHref(s.urn);
    out.push(href
      ? <Link key={`s${i}`} href={href} className="font-semibold text-link hover:underline">{label}</Link>
      : <span key={`s${i}`} className="font-semibold text-link" title={s.kind === "mention" ? s.urn : undefined}>{label}</span>);
    at = s.start + s.length;
  });
  if (at < text.length) out.push(<Links key="end" text={text.slice(at)} />);
  return <>{out}</>;
}

type ManageReply = { edit: boolean; delete: boolean; net: string; run: (action: "edit" | "delete", text?: string) => Promise<boolean> };

export function Message({ m, sourceUrl, align, brand, ai, lang, collapsible, defaultOpen, replyTo, mentionNames, onReply, bookmarked, onBookmark, onModerate, manage }: { m: Item; sourceUrl: string | null; align: "split" | "left"; brand: string; ai: boolean; lang: string; collapsible: boolean; defaultOpen: boolean; replyTo: MessageRow | null; mentionNames: string[]; onReply?: () => void; bookmarked?: boolean; onBookmark?: () => void; onModerate?: (action: "hide" | "unhide" | "delete") => void; manage?: ManageReply }) {
  const [open, setOpen] = useState(defaultOpen);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const saveEdit = async () => {
    if (!manage || editing === null || saving) return;
    setSaving(true);
    const ok = await manage.run("edit", editing);
    setSaving(false);
    if (ok) setEditing(null);
  };
  const [tr, setTr] = useState<string | null>(null);
  const [trBusy, setTrBusy] = useState(false);
  const out = m.direction === "out", note = m.direction === "note";
  const right = align === "split" && (out || note);
  if (collapsible && !open)
    return (
      <div className="flex w-full items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 hover:bg-surface-2">
        <button type="button" onClick={() => setOpen(true)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-3" />
          <span className="shrink-0 text-[13.5px] font-medium text-text">{m.author_name || (out ? "Agent" : "Customer")}</span>
          <span className="min-w-0 flex-1 truncate text-[13.5px] text-text-3">{m.body.replace(/\s+/g, " ").slice(0, 160)}</span>
          {(m.attachments ?? []).length > 0 && <Paperclip className="h-3 w-3 shrink-0 text-text-3" />}
        </button>
        <Ago iso={m.created_at} absolute href={sourceUrl} className="shrink-0 text-[12.5px] text-text-3" />
      </div>
    );
  return (
    <div className={cn("flex gap-2", right ? "justify-end" : "justify-start")}>
      <div className={cn("min-w-0 rounded-lg border px-3 py-2", collapsible ? "w-full" : "max-w-[85%]", note ? "border-warning/40 bg-warning-soft" : out ? "border-link/20 bg-brand-soft" : "border-border bg-surface")}>
        <div className="mb-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-text-3">
          {collapsible && <button type="button" onClick={() => setOpen(false)} className="-ml-1 rounded p-0.5 hover:bg-surface-3" aria-label="Collapse"><ChevronDown className="h-3.5 w-3.5" /></button>}
          <span className="font-medium text-text-2">{m.author_name || (out ? "Agent" : "Customer")}</span>
          {note && <span className="inline-flex items-center gap-0.5 text-warning-ink"><Lock className="h-3 w-3" />{m.from_ticket ? `Note from #${m.from_ticket}` : "Private"}</span>}
          <Ago iso={m.created_at} absolute href={sourceUrl} />
          {onBookmark && <button type="button" onClick={onBookmark} className={cn("inline-flex items-center gap-0.5 hover:underline", bookmarked ? "text-link" : "text-text-3")} aria-label={bookmarked ? "Remove message bookmark" : "Bookmark message"} title={bookmarked ? "Bookmarked" : "Bookmark this message"}>{bookmarked ? <BookmarkCheck className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}{bookmarked ? "Saved" : ""}</button>}
          {onReply && <button type="button" onClick={onReply} className="inline-flex items-center gap-0.5 text-link hover:underline"><CornerDownRight className="h-3 w-3" />Reply to this</button>}
          {m.moderation === "hidden" && <span className="rounded bg-warning-soft px-1 text-warning-ink">Hidden on the platform</span>}
          {m.moderation === "deleted" && <span className="rounded bg-critical-soft px-1 text-critical-ink">Deleted on the platform</span>}
          {onModerate && <button type="button" onClick={() => onModerate(m.moderation === "hidden" ? "unhide" : "hide")} className="text-link hover:underline" title="Hide or show this comment for everyone except its author and their friends">{m.moderation === "hidden" ? "Unhide" : "Hide"}</button>}
          {onModerate && <button type="button" onClick={() => onModerate("delete")} className="text-critical-ink hover:underline">Delete</button>}
          {m.edited_at && m.moderation !== "deleted" && <span title={`Edited ${dateTimeLabel(m.edited_at)}`}>Edited</span>}
          {manage?.edit && editing === null && <button type="button" onClick={() => setEditing(m.body)} className="inline-flex items-center gap-0.5 text-link hover:underline" title={`Change this reply on ${manage.net}`}><Pencil className="h-3 w-3" />Edit</button>}
          {manage?.delete && editing === null && <button type="button" onClick={() => manage.run("delete")} className="text-critical-ink hover:underline" title={`Remove this reply from ${manage.net}`}>Delete</button>}
          {ai && m.direction === "in" && (
            <button type="button" disabled={trBusy} onClick={async () => { if (tr) return setTr(null); setTrBusy(true); const r = await translateMessageAction(brand, m.id, lang); setTrBusy(false); setTr(r.ok ? r.data ?? "No translation returned." : r.error); }} className="inline-flex items-center gap-0.5 text-link hover:underline">
              <Languages className="h-3 w-3" />{trBusy ? "Translating…" : tr ? "Hide translation" : `Translate`}
            </button>
          )}
        </div>
        {replyTo && <div className="mb-1 border-l-2 border-border-strong pl-2 text-[13px] text-text-3">↪ {replyTo.author_name}: {replyTo.body.slice(0, 100)}</div>}
        {editing !== null ? (
          <div className="mt-1 space-y-1.5">
            <Textarea value={editing} onChange={(e) => setEditing(e.target.value)} rows={3} autoFocus aria-label="Edit reply" className="min-w-[260px] text-[14.5px]"
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void saveEdit(); } if (e.key === "Escape") setEditing(null); }} />
            <div className="flex items-center justify-end gap-2">
              <span className="mr-auto text-[12.5px] text-text-3">Updates the reply on {manage?.net} too.</span>
              <Button size="sm" variant="ghost" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
              <Button size="sm" variant="primary" onClick={saveEdit} loading={saving} disabled={!editing.trim() || editing.trim() === m.body.trim()}>Save</Button>
            </div>
          </div>
        ) : (
          <div className={cn("text-[14.5px] break-words whitespace-pre-wrap text-text [overflow-wrap:anywhere]", m.moderation === "deleted" && m.direction === "out" && "text-text-3 line-through")}>{m.body ? <Body text={m.body} /> : <span className="text-text-3 italic">(no text)</span>}</div>
        )}
        {tr && <div className="mt-1.5 border-t border-border pt-1.5 text-[14px] whitespace-pre-wrap text-text-2"><span className="text-[12px] text-text-3 uppercase">{lang}</span><br />{tr}</div>}
        {mentionNames.length > 0 && <div className="mt-1 text-[12.5px] text-text-3">Notified: {mentionNames.join(", ")}</div>}
        {(m.attachments ?? []).length > 0 && <Attachments list={m.attachments} />}
        {out && (
          <div className={cn("mt-1 flex items-center gap-1 text-[12px]", m.delivery === "failed" ? "text-critical-ink" : m.delivery === "sent" ? "text-good-ink" : "text-text-3")}>
            {m.delivery === "failed" ? <AlertTriangle className="h-3 w-3" /> : m.delivery === "sent" ? <Check className="h-3 w-3" /> : null}
            {m.delivery === "sent" ? `Sent${m.delivery_error ? ` — ${m.delivery_error}` : ""}` : m.delivery === "failed" ? `Failed: ${m.delivery_error ?? ""}` : `Stored only${m.delivery_error ? ` — ${m.delivery_error}` : ""}`}
          </div>
        )}
      </div>
    </div>
  );
}

function Attachments({ list }: { list: Attachment[] }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {list.map((a, i) =>
        a.url && a.type?.startsWith("image/") ? (
          <Link key={i} href={a.url} className="block overflow-hidden rounded border border-border bg-surface" title={a.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.url} alt={a.name ?? "image"} className="h-20 max-w-[160px] object-cover" loading="lazy" />
          </Link>
        ) : (
          <span key={i} className="inline-flex items-center gap-1 rounded border border-border bg-surface px-1.5 py-0.5 text-[12.5px] text-text-2">
            {a.url ? <FileText className="h-3 w-3" /> : <Paperclip className="h-3 w-3" />}
            {a.url ? <Link href={a.url} className="text-link">{a.name ?? a.type}</Link> : a.name ?? a.type}
            {a.size ? ` · ${fmtSize(a.size)}` : ""}
          </span>
        ),
      )}
    </div>
  );
}
