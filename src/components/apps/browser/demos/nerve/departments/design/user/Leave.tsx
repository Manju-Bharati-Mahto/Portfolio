"use client";
import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { halfDay, leaveDate, leaveDays, leaveProblem, type DesignLeave } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../../session";
import { ask } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { C, Dialog, Field, Pill, clock, shortDay, useData, useMe, weekDay } from "../bits";
import { change } from "../store";

export const leaveSpan = (l: DesignLeave) => { const days = leaveDays(l); return days.length > 1 ? `${shortDay(days[0])} to ${weekDay(days[days.length - 1])}` : weekDay(days[0]); };
export const leaveHours = (l: DesignLeave) => `${clock(l.start_at)} to ${clock(l.end_at)}`;
export const LeavePill = ({ status }: { status: DesignLeave["status"] }) => <Pill tone={status === "approved" ? "info" : status === "rejected" ? "bad" : "warn"}>{status[0].toUpperCase() + status.slice(1)}</Pill>;
export const leaveButton = "flex items-center gap-1.5 rounded-full border-[1.5px] border-red-600 px-3.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 @max-3xl:min-h-10";

export async function cancelLeave(id: string) {
  if (await ask("Cancel this leave request?")) change((d) => ({ ...d, leaves: d.leaves.filter((l) => l.id !== id) }), "Leave cancelled.");
}

export function LeaveDialog({ onClose }: { onClose: () => void }) {
  const me = useMe();
  const leaves = useData((d) => d.leaves);
  const [start, setStart] = useState(`${today()}T09:00`);
  const [end, setEnd] = useState(`${today()}T17:00`);
  const [reason, setReason] = useState("");
  const [moved, setMoved] = useState("");
  const half = halfDay(start, end);
  function save() {
    const problem = leaveProblem(leaves, me.id, start, end, reason, today());
    if (problem) return say(problem, true);
    change((d) => ({ ...d, leaves: [{ id: uid(), user_id: me.id, start_at: start, end_at: end, reason: reason.trim(), status: "pending", transfer_date: moved || null, reviewed_by: null }, ...d.leaves] }), "Leave request sent to the admin.");
    onClose();
  }
  return (
    <Dialog title="Apply for Leave" width="max-w-md" onClose={onClose} footer={<><button type="button" onClick={onClose} className={C.plain}>Cancel</button><button type="button" onClick={save} className={C.main}>Submit Leave Request</button></>}>
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2">
          <Field label="From *"><input type="datetime-local" value={start} min={`${today()}T00:00`} onChange={(e) => { const v = e.target.value; setStart(v); if (v && end.slice(0, 10) < v.slice(0, 10)) setEnd(`${v.slice(0, 10)}T17:00`); }} className={C.input} /></Field>
          <Field label="To *"><input type="datetime-local" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className={C.input} /></Field>
        </div>
        {start && end && <p className={cx("text-xs font-semibold", half ? "text-amber-700" : "text-gray-600")}>{half === "first" ? "First half (9:00 am to 1:00 pm)" : half ? "Second half (2:00 pm to 5:00 pm)" : start.slice(0, 10) !== end.slice(0, 10) ? "Multi-day leave" : "Full-day leave"}</p>}
        <p className="text-[11px] text-gray-500">Half days: first half is 9:00 am to 1:00 pm, second half is 2:00 pm to 5:00 pm.</p>
        <Field label="Reason *"><textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Brief reason for leave" className={C.input} /></Field>
        <Field label="Transfer leave to (optional)"><input type="date" min={today()} value={moved} onChange={(e) => setMoved(e.target.value)} className={C.input} /></Field>
        <p className="text-[11px] text-gray-500">If you will work on another day to make up for it, pick that day here.</p>
      </div>
    </Dialog>
  );
}

export function MyLeaves({ onApply }: { onApply: () => void }) {
  const me = useMe();
  const mine = useData((d) => d.leaves).filter((l) => l.user_id === me.id).sort((a, b) => b.start_at.localeCompare(a.start_at));
  return (
    <section className={cx(C.card, "p-4 @2xl:p-5")}>
      <div className="mb-4 flex items-center justify-between gap-2"><h2 className="text-base font-extrabold text-(--bp-700)">My Leave Requests</h2><button type="button" onClick={onApply} className={leaveButton}><AlertCircle className="h-3 w-3" /> Apply Leave</button></div>
      <div className="space-y-3">
        {mine.map((l) => (
          <div key={l.id} className="flex items-start gap-4 rounded-xl border border-gray-100 p-3 hover:bg-gray-50">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-gray-800">{leaveSpan(l)}</span>{halfDay(l.start_at, l.end_at) && <Pill tone="warn">{halfDay(l.start_at, l.end_at) === "first" ? "First half" : "Second half"}</Pill>}<LeavePill status={l.status} /></div>
              <p className="mt-0.5 text-[11px] text-gray-500">{leaveHours(l)}</p><p className="mt-0.5 text-xs text-gray-600">{l.reason}</p>
              {l.transfer_date && <p className="mt-0.5 text-xs text-(--bp-700)">Transfer day: <span className="font-semibold">{weekDay(l.transfer_date)}</span></p>}
            </div>
            {l.status === "pending" && leaveDate(l) >= today() && <button type="button" onClick={() => void cancelLeave(l.id)} className="shrink-0 px-1 text-xs text-red-600 underline hover:text-red-700 @max-3xl:min-h-10">Cancel</button>}
          </div>
        ))}
        {!mine.length && <p className={C.empty}>No leave requests yet.</p>}
      </div>
    </section>
  );
}
