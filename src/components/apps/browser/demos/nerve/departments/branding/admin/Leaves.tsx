"use client";
import { useState } from "react";
import { CalendarOff, Edit3 } from "lucide-react";
import { leaveEnd, leavesFor, reviewLeave, setTransfer } from "@/lib/demos/nerve-dept-branding";
import { type BrandingLeave } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { clock, dayClock, shortDay, useData, useMe } from "../host";
import { Avatar, Badge, CardHead, cx, DS, EmptyState, Segmented, StatusPill, toneForStatus } from "../parts/admin";
import { act } from "../store";

/** Leave requests waiting for a decision, and the ones already decided. */
type LeaveFilter = "all" | BrandingLeave["status"];
const FILTERS: { id: LeaveFilter; label: string }[] = [{ id: "pending", label: "Pending" }, { id: "approved", label: "Approved" }, { id: "rejected", label: "Rejected" }, { id: "all", label: "All" }];

export default function Leaves() {
  const { me } = useMe();
  const data = useData((d) => d);
  const [filter, setFilter] = useState<LeaveFilter>("pending");
  const leaves = leavesFor(data, filter === "all" ? undefined : filter);
  const count = (f: LeaveFilter) => leavesFor(data, f === "all" ? undefined : f).length;
  return (
    <div className="space-y-4">
      <div className={cx(DS.card, DS.cardPad, "flex items-center justify-between gap-3 flex-wrap")}>
        <CardHead icon={CalendarOff} title="Leave Requests" subtitle="Approve, reject and reassign team leaves" />
        <Segmented<LeaveFilter> ariaLabel="Leave status" value={filter} onChange={setFilter} options={FILTERS.map((f) => ({ id: f.id, label: `${f.label} (${count(f.id)})` }))} />
      </div>
      {!leaves.length ? <div className={DS.card}><EmptyState icon={CalendarOff} title={`No ${filter === "all" ? "" : filter} leave requests.`.replace("  ", " ")} /></div> : (
        <div className="grid grid-cols-1 @3xl:grid-cols-2 @5xl:grid-cols-3 gap-4">
          {leaves.map((l) => <LeaveCard key={l.id} leave={l} onReview={(status) => act((d, now) => reviewLeave(d, l.id, status, me.id, now), `${l.user_name}'s leave ${status}.`)} />)}
        </div>
      )}
    </div>
  );
}

function LeaveCard({ leave: l, onReview }: { leave: BrandingLeave; onReview: (status: "approved" | "rejected") => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  const end = leaveEnd(l);
  return (
    <div className={cx(DS.card, DS.cardPad, "flex flex-col gap-3")}>
      <div className="flex items-start gap-3">
        <Avatar name={l.user_name} email={l.user_email} size="md" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-(--nv-ink) truncate">{l.user_name}</p>
          <p className="text-[13px] text-(--nv-sub) truncate">{l.user_email}</p>
        </div>
        <StatusPill tone={toneForStatus(l.status)} className="shrink-0 capitalize">{l.status}</StatusPill>
      </div>
      <div className="text-sm font-semibold text-(--nv-ink) flex items-center gap-1.5 flex-wrap">
        <span>{shortDay(l.leave_date)}{end > l.leave_date && ` to ${shortDay(end)}`}</span>
        {l.half_day_period && <Badge tone="warning">{l.half_day_period === "first" ? "First half" : "Second half"}</Badge>}
        <span className="text-(--nv-faint)">·</span>
        <span className="text-[13px] font-medium text-(--nv-sub)">{clock(l.start_at)} to {clock(l.end_at)}</span>
      </div>
      <div className="rounded-[6px] bg-(--nv-canvas) border border-(--nv-border) p-3">
        <p className={cx(DS.eyebrow, "mb-0.5")}>Reason</p>
        <p className="text-[13px] font-medium text-(--nv-ink) break-words">{l.reason || "None given"}</p>
      </div>
      <div className="flex items-center gap-2 text-[13px] flex-wrap">
        <span className="font-medium text-(--nv-sub) shrink-0">Transfer day:</span>
        {edit !== null ? (
          <form className="flex items-center gap-1.5 flex-1 min-w-52" onSubmit={(e) => { e.preventDefault(); if (act((d) => setTransfer(d, l.id, edit || null), edit ? "Transfer day saved." : "Transfer day cleared.")) setEdit(null); }}>
            <input type="date" value={edit} min={today()} onChange={(e) => setEdit(e.target.value)} aria-label="Transfer day" className={cx(DS.input, "flex-1 !h-8 !px-2")} />
            <button type="submit" className={cx(DS.btn, DS.btnPrimary, DS.btnXs)}>Save</button>
            <button type="button" onClick={() => setEdit(null)} className={cx(DS.btn, DS.btnGhost, DS.btnXs)}>Cancel</button>
          </form>
        ) : (
          <span className="font-semibold flex-1 text-(--nv-ink) flex items-center gap-2">
            {l.transfer_date ? shortDay(l.transfer_date) : <span className="text-(--nv-sub) font-normal">Not set</span>}
            <button type="button" onClick={() => setEdit(l.transfer_date ?? "")} className={cx(DS.link, "h-8")}><Edit3 className="w-3 h-3" /> Edit</button>
          </span>
        )}
      </div>
      {l.status === "pending" ? (
        <div className={cx(DS.divider, "flex gap-2 mt-auto pt-3")}>
          <button type="button" onClick={() => onReview("approved")} className={cx(DS.btn, DS.btnSuccess, DS.btnSm, "flex-1")}>Approve</button>
          <button type="button" onClick={() => onReview("rejected")} className={cx(DS.btn, DS.btnOutlineDanger, DS.btnSm, "flex-1")}>Reject</button>
        </div>
      ) : l.reviewed_at && <p className={cx(DS.divider, "mt-auto pt-3 text-[12px] text-(--nv-sub)")}>Decided {dayClock(l.reviewed_at)}</p>}
    </div>
  );
}
