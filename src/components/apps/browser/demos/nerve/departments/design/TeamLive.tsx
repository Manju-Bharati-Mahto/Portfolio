"use client";
/** Everyone's report for a day as they work on it, with notes a lead can leave on any row. */
import { useState } from "react";
import { CalendarDays, ChevronDown, ChevronUp, Clock, Send, Trash2 } from "lucide-react";
import { formatElapsed, liveSeconds, reportFor, round1, rowHours, type Person, type ReportRow } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../session";
import { cx } from "../../main/ui";
import { Avatar, C, Pill, StatusBadge, clock, many, shortDay, useData, useMe, useNames, useNow } from "./bits";
import { rowTime } from "./ReportDialog";
import { change } from "./store";

function Notes({ row }: { row: ReportRow }) {
  const me = useMe();
  const { name } = useNames();
  const notes = useData((d) => d.comments).filter((c) => c.row_id === row.id);
  const [text, setText] = useState("");
  function post() {
    if (!text.trim()) return;
    change((d) => ({ ...d, comments: [...d.comments, { id: uid(), row_id: row.id, author_id: me.id, body: text.trim(), created_at: new Date().toISOString() }] }), "Comment posted.");
    setText("");
  }
  return (
    <div className="space-y-2">
      {notes.length ? <ul className="space-y-1.5">{notes.map((c) => <li key={c.id} className="flex items-start gap-1 rounded-lg bg-green-50 px-2.5 py-1.5"><div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-(--bp-700)">{name(c.author_id)} <span className="ml-1 font-normal text-gray-500">{shortDay(c.created_at.slice(0, 10))}, {clock(c.created_at)}</span></p><p className="break-words text-xs text-gray-700">{c.body}</p></div>{c.author_id === me.id && <button type="button" aria-label="Delete comment" onClick={() => change((d) => ({ ...d, comments: d.comments.filter((x) => x.id !== c.id) }), "Comment deleted.")} className={cx(C.icon, "!h-7 !w-7 hover:!text-red-600 @max-3xl:!h-10 @max-3xl:!w-10")}><Trash2 className="h-3 w-3" /></button>}</li>)}</ul> : <p className="text-[11px] italic text-gray-500">No comments yet.</p>}
      <form onSubmit={(e) => { e.preventDefault(); post(); }} className="flex items-center gap-1"><input aria-label={`Comment on ${row.specific_work || "this row"}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Leave feedback…" className={cx(C.input, "!py-1.5")} /><button type="submit" disabled={!text.trim()} aria-label="Post comment" className={cx(C.small, "!px-2.5")}><Send className="h-3.5 w-3.5" /></button></form>
    </div>
  );
}

export default function TeamLive({ members }: { members: Person[] }) {
  const data = useData((d) => d);
  const [day, setDay] = useState(today());
  const [open, setOpen] = useState<string | null>(null);
  const now = useNow(1000);
  const seconds = (r: ReportRow) => (r.stopwatch_status === "running" ? liveSeconds(r, now) : rowHours(r) * 3600);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3"><label className={cx(C.card, "flex items-center gap-2 px-3 py-2")}><CalendarDays className="h-4 w-4 text-(--bp-600)" /><span className="sr-only">Report date</span><input type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value || today())} className="bg-transparent text-sm text-(--bp-700) outline-hidden" /></label>
        <Pill tone="good"><span className="relative flex h-2 w-2"><span className="absolute h-full w-full rounded-full bg-green-500 opacity-60 motion-safe:animate-ping" /><span className="h-2 w-2 rounded-full bg-green-600" /></span> Live, timers count as people work</Pill></div>
      <div className="space-y-3">
        {members.map((m) => {
          const report = reportFor(data, m.id, day);
          const rows = report?.rows ?? [];
          const on = open === m.id, Arrow = on ? ChevronUp : ChevronDown;
          return (
            <article key={m.id} className={cx(C.card, "p-3 @2xl:p-4")}>
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : m.id)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 text-left">
                <Avatar person={m} tone="bg-(--dz-fill) text-(--nerve-on-primary)" /><span className="min-w-0 flex-1 basis-40"><span className="block truncate text-sm font-semibold text-(--bp-700)">{m.full_name}</span><span className="block truncate text-xs text-gray-500">{m.email}</span></span>
                {report?.is_locked ? <Pill tone="good">Submitted</Pill> : rows.length ? <Pill tone="warn">In progress</Pill> : <Pill tone="off">Not started</Pill>}
                <span className="flex items-center gap-1 text-xs font-semibold tabular-nums text-(--bp-700)"><Clock className="h-3.5 w-3.5" />{round1(rows.reduce((s, r) => s + seconds(r), 0) / 3600)} hrs</span><span className="text-xs text-gray-500">{many(rows.length, "row")}</span><Arrow className="h-4 w-4 text-gray-400" />
              </button>
              {on && (
                <div className="mt-4 overflow-x-auto border-t border-gray-100 pt-4">
                  {rows.length ? (
                    <table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-gray-100 text-xs text-(--bp-700)">{["#", "Type", "Specific work", "Status", "Time that day", "Comments"].map((h) => <th key={h} className="pb-2 pr-3 font-bold">{h}</th>)}</tr></thead>
                      <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-gray-100 align-top last:border-0"><td className="py-2.5 pr-3 text-gray-500">{r.sr_no}</td><td className="py-2.5 pr-3 text-gray-700">{r.type_of_work || "Not chosen"}<span className="block text-xs text-gray-500">{r.sub_category}</span></td><td className="py-2.5 pr-3 text-gray-700">{r.specific_work || "Not filled in"}</td><td className="py-2.5 pr-3"><StatusBadge status={r.stopwatch_status} /></td><td className="whitespace-nowrap py-2.5 pr-3 font-medium tabular-nums text-gray-800">{r.stopwatch_status === "running" ? formatElapsed(seconds(r)) : rowTime(r)}</td><td className="w-[280px] min-w-[260px] py-2.5"><Notes row={r} /></td></tr>)}</tbody></table>
                  ) : <p className="py-4 text-center text-xs text-gray-500">No entries for this date.</p>}
                </div>
              )}
            </article>
          );
        })}
        {!members.length && <p className={C.empty}>No members assigned to you yet.</p>}
      </div>
    </div>
  );
}
