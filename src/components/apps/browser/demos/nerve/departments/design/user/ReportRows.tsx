"use client";
/** The rows of today's report: what was done, the stopwatch, and who helped. */
import { useState } from "react";
import { Check, MessageCircle, Pause, Play, Plus, Repeat, Square, Trash2, Users } from "lucide-react";
import { blankRow, formatElapsed, liveSeconds, tap, type ReportRow } from "@/lib/demos/nerve-dept-design";
import { uid } from "../../../../session";
import { ask } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { C, Dialog, Tick, clock, shortDay, useData, useMe, useNames, useNow, useTeam } from "../bits";

type Put = (edit: (rows: ReportRow[]) => ReportRow[]) => void;
const COLUMNS = "@4xl:grid @4xl:grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(190px,1.2fr)_minmax(0,.9fr)_32px] @4xl:items-center @4xl:gap-3";
const label = "mb-1 block text-[11px] font-bold text-(--bp-700) @4xl:sr-only";

function Stopwatch({ row, rows, put }: { row: ReportRow; rows: ReportRow[]; put: Put }) {
  const now = useNow(1000);
  const ready = !!(row.type_of_work && row.sub_category && row.specific_work.trim());
  const act = (action: "start" | "pause" | "finish") => {
    const { rows: next, paused } = tap(rows, row.id, action, Date.now());
    put(() => next);
    if (paused) say(`Paused "${paused.specific_work}". Only one timer can run at a time.`);
  };
  const pill = "inline-flex min-h-7 items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white @max-4xl:min-h-10 @max-4xl:px-3.5";
  const look = { running: "border-amber-200 bg-amber-50 text-amber-800", paused: "border-orange-200 bg-orange-50 text-orange-700", finished: "border-green-200 bg-green-50 text-green-700", idle: "border-gray-200 bg-gray-50 text-gray-600" }[row.stopwatch_status];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={cx("rounded-md border px-2 py-1 font-mono text-xs tabular-nums", look)}>{row.elapsed_seconds === 0 && row.time_taken && row.stopwatch_status === "finished" ? row.time_taken : formatElapsed(liveSeconds(row, now))}{row.carried_over_from_row_id && <><Repeat className="ml-1 inline-block h-3 w-3" aria-hidden="true" /><span className="sr-only">, carried over from a previous day</span></>}</span>
      {row.stopwatch_status === "idle" && <button type="button" disabled={!ready} title={ready ? "Start tracking" : "Fill in type, sub-category and work first"} onClick={() => act("start")} className={cx(pill, "bg-[#15803d] hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-45")}><Play className="h-3 w-3" /> Start</button>}
      {row.stopwatch_status === "running" && <button type="button" onClick={() => act("pause")} className={cx(pill, "bg-[#b45309] hover:bg-[#92400e]")}><Pause className="h-3 w-3" /> Pause</button>}
      {row.stopwatch_status === "paused" && <><button type="button" disabled={!ready} onClick={() => act("start")} className={cx(pill, "bg-[#15803d] hover:bg-[#166534] disabled:opacity-45")}><Play className="h-3 w-3" /> Continue</button><button type="button" onClick={() => act("finish")} className={cx(pill, "bg-[#dc2626] hover:bg-[#b91c1c]")}><Square className="h-3 w-3" /> Finish</button></>}
      {row.stopwatch_status === "finished" && <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700"><Check className="h-3 w-3" /> Done</span>}
    </div>
  );
}

function Colleagues({ row, put }: { row: ReportRow; put: (patch: Partial<ReportRow>) => void }) {
  const me = useMe();
  const others = useTeam().filter((p) => p.id !== me.id);
  const { name } = useNames();
  const [open, setOpen] = useState(false);
  const ids = row.collaborative_colleagues;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Who worked on this with you: ${ids.map((i) => name(i)).join(", ") || "no one"}`} className={cx(C.input, "flex items-center justify-between gap-1 !px-2 !py-1.5 text-left")}><span className="truncate text-xs text-gray-600">{ids.map((i) => name(i)).join(", ") || "None"}</span><Users className="h-3.5 w-3.5 shrink-0 text-gray-400" /></button>
      {open && (
        <Dialog title="Collaborative Work" sub={row.specific_work || "Who worked on this with you?"} width="max-w-sm" onClose={() => setOpen(false)} footer={<button type="button" onClick={() => setOpen(false)} className={C.main}>Done</button>}>
          <div className="-mx-3">{others.map((p) => <Tick key={p.id} label={p.full_name} on={ids.includes(p.id)} onChange={() => put({ collaborative_colleagues: ids.includes(p.id) ? ids.filter((i) => i !== p.id) : [...ids, p.id] })} />)}</div>
        </Dialog>
      )}
    </>
  );
}

export function RowNotes({ row }: { row: ReportRow }) {
  const { name } = useNames();
  const notes = useData((d) => d.comments).filter((c) => c.row_id === row.id);
  if (!notes.length) return null;
  return (
    <div className="mt-2 flex items-start gap-2 @4xl:ml-10">
      <MessageCircle className="mt-1 h-3.5 w-3.5 shrink-0 text-(--bp-600)" />
      <ul className="flex-1 space-y-1.5">{notes.map((c) => <li key={c.id} className="rounded-lg bg-green-50 px-3 py-1.5"><p className="text-[11px] font-semibold text-(--bp-700)">{name(c.author_id)}<span className="ml-1.5 font-normal text-gray-500">{shortDay(c.created_at.slice(0, 10))}, {clock(c.created_at)}</span></p><p className="break-words text-xs text-gray-700">{c.body}</p></li>)}</ul>
    </div>
  );
}

export default function ReportRows({ rows, put }: { rows: ReportRow[]; put: Put }) {
  const categories = useData((d) => d.categories);
  const patch = (id: string, change: Partial<ReportRow>) => put((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));
  async function remove(row: ReportRow) {
    if ((row.elapsed_seconds || row.stopwatch_status === "running") && !(await ask(`Delete "${row.specific_work}" and the time tracked on it?`))) return;
    put((list) => list.filter((r) => r.id !== row.id));
  }
  return (
    <>
      <div className={cx("hidden border-b border-gray-100 bg-gray-50 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-(--bp-700)", COLUMNS)}>{["Sr.", "Type of work *", "Sub-category *", "Specific work *", "Time tracker", "Collaborators", ""].map((h) => <span key={h} aria-hidden="true">{h}</span>)}</div>
      {rows.map((row, i) => {
        const subs = categories.find((c) => c.name === row.type_of_work)?.sub_categories ?? [];
        const field = cx(C.input, "!px-2 !py-1.5");
        return (
          <div key={row.id} role="group" aria-label={`Row ${i + 1}`} className="relative border-b border-gray-100 px-4 py-3 last:border-0 hover:bg-(--bp-50)/40">
            <div className={cx("grid grid-cols-1 gap-3 @xl:grid-cols-2", COLUMNS)}>
              <span className="text-xs font-bold text-gray-500 @max-4xl:col-span-full"><span className="@4xl:hidden">Entry </span>{i + 1}</span>
              <label className="min-w-0"><span className={label}>Type of work *</span><select value={row.type_of_work} onChange={(e) => patch(row.id, { type_of_work: e.target.value, sub_category: "" })} className={field}><option value="">Select…</option>{categories.map((c) => <option key={c.id}>{c.name}</option>)}{row.type_of_work && !subs.length && !categories.some((c) => c.name === row.type_of_work) && <option>{row.type_of_work}</option>}</select></label>
              <label className="min-w-0"><span className={label}>Sub-category *</span><select value={row.sub_category} disabled={!row.type_of_work} onChange={(e) => patch(row.id, { sub_category: e.target.value })} className={field}><option value="">Select…</option>{subs.map((s) => <option key={s.id}>{s.name}</option>)}{row.sub_category && !subs.some((s) => s.name === row.sub_category) && <option>{row.sub_category}</option>}</select></label>
              <label className="min-w-0"><span className={label}>Specific work *</span><input value={row.specific_work} title={row.specific_work} onChange={(e) => patch(row.id, { specific_work: e.target.value })} placeholder="Describe the work done" className={field} /></label>
              <div className="min-w-0"><span className={label}>Time tracker</span><Stopwatch row={row} rows={rows} put={put} /></div>
              <div className="min-w-0"><span className={label}>Collaborators</span><Colleagues row={row} put={(p) => patch(row.id, p)} /></div>
              <button type="button" onClick={() => void remove(row)} aria-label={`Delete row ${i + 1}`} className={cx(C.icon, "hover:!text-red-600 @max-4xl:absolute @max-4xl:right-2 @max-4xl:top-1.5")}><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
            <RowNotes row={row} />
          </div>
        );
      })}
      {!rows.length && <p className={C.empty}>No entries. Choose <strong>Add Row</strong> to get started.</p>}
      <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-4 py-2"><button type="button" onClick={() => put((list) => [...list, blankRow(uid(), list.length + 1)])} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50 @max-3xl:min-h-10"><Plus className="h-3.5 w-3.5" /> Add Row</button></div>
    </>
  );
}
