"use client";
import { type FormEvent, useState } from "react";
import { MessageCircle, Send, Trash2 } from "lucide-react";
import { addComment, removeComment } from "@/lib/demos/nerve-dept-branding";
import { type ReportRowComment } from "@/lib/demos/nerve-dept-branding-types";
import { dayClock, useData, useMe } from "../host";
import { cx, L } from "../parts/member";
import { act } from "../store";

export function CommentList({ comments, onRemove, mine }: { comments: ReportRowComment[]; onRemove?: (id: string) => void; mine?: string }) {
  return (
    <ul className="space-y-2">
      {comments.map((c) => (
        <li key={c.id} className="flex items-start gap-2">
          <MessageCircle className="w-3.5 h-3.5 mt-[3px] shrink-0 text-(--nv-faint)" strokeWidth={1.75} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] leading-tight"><span className="font-semibold text-(--nv-ink)">{c.author_name}</span><span className="text-(--nv-sub) ml-1.5">{dayClock(c.created_at)}</span></p>
            <p className="text-[12px] text-(--nv-body) whitespace-pre-wrap break-words mt-0.5">{c.body}</p>
          </div>
          {onRemove && c.author_id === mine && <button type="button" onClick={() => onRemove(c.id)} aria-label="Delete this comment" className="grid place-items-center w-7 h-7 shrink-0 rounded-[5px] text-(--nv-faint) hover:text-(--nv-dc2626) cursor-pointer"><Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} /></button>}
        </li>
      ))}
    </ul>
  );
}
/** Feedback on one row of a report. The person who filed it sees it in their daily report. */
export function CommentThread({ rowId }: { rowId: string }) {
  const { me } = useMe();
  const all = useData((d) => d.comments);
  const [text, setText] = useState("");
  const mine = all.filter((c) => c.row_id === rowId);
  const send = (e: FormEvent) => { e.preventDefault(); if (act((d, now) => addComment(d, rowId, me, text, now), "Comment sent.")) setText(""); };
  return (
    <div className="space-y-2">
      {mine.length > 0 && <CommentList comments={mine} mine={me.id} onRemove={(id) => act((d) => removeComment(d, id, me.id), "Comment deleted.")} />}
      <form onSubmit={send} className="flex items-center gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write feedback on this row…" aria-label="Write feedback on this row" className={cx(L.input, "!h-8")} />
        <button type="submit" disabled={!text.trim()} className={cx(L.btn, L.btnPrimary, L.btnSm, "shrink-0")}><Send className="w-3.5 h-3.5" strokeWidth={1.75} /> Send</button>
      </form>
    </div>
  );
}
