"use client";
import { useMemo, useState } from "react";
import { AlertCircle, Calendar, Check } from "lucide-react";
import { applyLeave, cancelLeave, halfDay, leaveEnd, leavesFor, nameOf } from "@/lib/demos/nerve-dept-branding";
import { type BrandingLeave } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { ask } from "../../../main/host";
import { clock, dayMonthYear, useData, useMe } from "../host";
import { Badge, Card, cx, type Hue, L, Modal } from "../parts/member";
import { act } from "../store";

const STATUS: Record<BrandingLeave["status"], [string, Hue]> = { approved: ["Approved", "green"], rejected: ["Rejected", "red"], pending: ["Pending", "amber"] };
const CANCEL = "shrink-0 min-h-8 text-[12px] font-medium text-(--nv-dc2626) hover:text-(--nv-b91c1c) underline underline-offset-2 cursor-pointer";
/** The person's own requests, newest first, with a form for a new one. */
export function LeaveCard() {
  const { me } = useMe();
  const data = useData((d) => d);
  const [asking, setAsking] = useState(false);
  const leaves = useMemo(() => leavesFor(data).filter((l) => l.user_id === me.id), [data, me.id]);
  const day = today(), current = leaves.find((l) => l.leave_date <= day && leaveEnd(l) >= day);
  const cancel = async (id: string) => { if (await ask("Cancel this leave request?")) act((d) => cancelLeave(d, id, me.id), "Leave request cancelled."); };
  return (
    <Card title={<>Leave {leaves.length > 0 && <span className="text-[12px] font-medium text-(--nv-sub) tabular-nums">{leaves.length} {leaves.length === 1 ? "request" : "requests"}</span>}</>}
      action={<button type="button" onClick={() => setAsking(true)} className={cx(L.btn, L.btnDanger, L.btnSm)}><Calendar className="w-3.5 h-3.5" strokeWidth={1.75} /> Apply leave</button>}>
      {current && (
        <div className={cx("mb-4 flex items-center gap-3 flex-wrap rounded-[6px] border px-4 py-3", current.status === "approved" ? "bg-(--nv-ecfdf5) border-(--nv-d1fae5)" : current.status === "rejected" ? "bg-(--nv-fef2f2) border-(--nv-fecaca)" : "bg-(--nv-fffbeb) border-(--nv-fef3c7)")}>
          {current.status === "approved" ? <Check className="w-4 h-4 text-(--nv-16a34a) shrink-0" strokeWidth={1.75} /> : <AlertCircle className={cx("w-4 h-4 shrink-0", current.status === "rejected" ? "text-(--nv-dc2626)" : "text-(--nv-f59e0b)")} strokeWidth={1.75} />}
          <p className="text-[13px] font-semibold text-(--nv-ink)">{current.status === "approved" ? (current.is_half_day ? `On ${current.half_day_period === "first" ? "first-half" : "second-half"} leave today` : "On leave today") : current.status === "rejected" ? "Today's leave was declined" : "Leave for today is waiting for approval"}</p>
          <p className="text-[12px] text-(--nv-sub) truncate min-w-0">{current.reason}</p>
        </div>
      )}
      {!leaves.length ? <p className="text-[13px] text-center py-8 text-(--nv-sub)">No leave requests yet.</p> : (
        <ul className="divide-y divide-(--nv-border)">
          {leaves.map((l) => {
            const end = leaveEnd(l);
            return (
              <li key={l.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13px] font-semibold text-(--nv-ink) tabular-nums">{dayMonthYear(l.leave_date)}{end > l.leave_date && ` to ${dayMonthYear(end)}`}</span>
                    {l.is_half_day && l.half_day_period && <Badge hue="amber">{l.half_day_period === "first" ? "First half" : "Second half"}</Badge>}
                    <Badge hue={STATUS[l.status][1]}>{STATUS[l.status][0]}</Badge>
                  </div>
                  <p className="mt-1 text-[12px] text-(--nv-sub)">{clock(l.start_at)} to {clock(l.end_at)} <span className="mx-1 text-(--nv-line-strong)">·</span> {l.reason}</p>
                  {l.transfer_date && <p className="mt-0.5 text-[12px] font-medium text-(--nv-ink)">Transfer day: {dayMonthYear(l.transfer_date)}</p>}
                  {l.reviewed_by && <p className="mt-0.5 text-[12px] text-(--nv-sub)">{STATUS[l.status][0]} by {nameOf(data, l.reviewed_by)}</p>}
                </div>
                {l.status === "pending" && <button type="button" onClick={() => void cancel(l.id)} className={CANCEL}>Cancel</button>}
              </li>
            );
          })}
        </ul>
      )}
      {asking && <LeaveDialog onClose={() => setAsking(false)} />}
    </Card>
  );
}
function LeaveDialog({ onClose }: { onClose: () => void }) {
  const { me } = useMe();
  const day = today();
  const [f, setF] = useState({ start_at: `${day}T09:00`, end_at: `${day}T17:00`, reason: "", transfer_date: "" });
  const half = halfDay(f.start_at, f.end_at), same = f.start_at.slice(0, 10) === f.end_at.slice(0, 10);
  const send = () => { if (act((d, now) => applyLeave(d, me.id, f, now), "Leave request sent to the admin.")) onClose(); };
  return (
    <Modal size="sm" title="Apply for leave" onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={cx(L.btn, L.btnSecondary)}>Cancel</button><button type="button" onClick={send} className={cx(L.btn, L.btnPrimary)}>Submit leave request</button></>}>
      <div className="space-y-3">
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <label className="block"><span className={L.label}>From *</span><input type="datetime-local" value={f.start_at} min={`${day}T00:00`} onChange={(e) => setF({ ...f, start_at: e.target.value, end_at: e.target.value.slice(0, 10) > f.end_at.slice(0, 10) ? `${e.target.value.slice(0, 10)}T17:00` : f.end_at })} className={L.input} /></label>
          <label className="block"><span className={L.label}>To *</span><input type="datetime-local" value={f.end_at} min={f.start_at} onChange={(e) => setF({ ...f, end_at: e.target.value })} className={L.input} /></label>
        </div>
        <p className={cx("text-[12px] font-medium", half ? "text-(--nv-b45309)" : "text-(--nv-ink)")}>{!same ? "Leave over more than one day" : half ? `${half === "first" ? "First" : "Second"} half of the day` : "Full day"}</p>
        <p className="text-[12px] text-(--nv-sub)">First half is 9:00 am to 1:00 pm. Second half is 2:00 pm to 5:00 pm.</p>
        <label className="block"><span className={L.label}>Reason *</span><textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Brief reason for leave…" rows={3} className={cx(L.textarea, "resize-none")} /></label>
        <label className="block"><span className={L.label}>Transfer leave to (optional)</span><input type="date" value={f.transfer_date} min={day} onChange={(e) => setF({ ...f, transfer_date: e.target.value })} className={L.input} /><span className={cx(L.hint, "block")}>If you will work on another day to make up for it, pick it here.</span></label>
      </div>
    </Modal>
  );
}
