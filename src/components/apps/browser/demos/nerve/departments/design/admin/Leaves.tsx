"use client";
import { useState } from "react";
import { CalendarOff } from "lucide-react";
import { halfDay, type DesignLeave } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { cx } from "../../../main/ui";
import { Avatar, C, Choice, DateInput, PageHead, Pill, useData, useMe, useNames, weekDay } from "../bits";
import { change } from "../store";
import { LeavePill, leaveHours, leaveSpan } from "../user/Leave";

type Filter = DesignLeave["status"] | "all";
const STRIPE = { approved: "bg-(--bp-700)", rejected: "bg-red-600", pending: "bg-amber-500" };

function Card({ leave: l }: { leave: DesignLeave }) {
  const me = useMe();
  const { person, name } = useNames();
  const [day, setDay] = useState<string | null>(null);
  const put = (patch: Partial<DesignLeave>, message: string) => change((d) => ({ ...d, leaves: d.leaves.map((x) => (x.id === l.id ? { ...x, ...patch } : x)) }), message);
  const half = halfDay(l.start_at, l.end_at);
  return (
    <article className={cx(C.card, "relative flex min-w-0 flex-col gap-3 overflow-hidden p-5")}>
      <span className={cx("absolute inset-x-0 top-0 h-1", STRIPE[l.status])} />
      <div className="flex items-start gap-3"><Avatar person={person(l.user_id)} size={40} /><div className="min-w-0 flex-1"><h2 className="truncate text-sm font-bold text-(--bp-700)">{name(l.user_id)}</h2><p className="truncate text-[11px] text-gray-500">{person(l.user_id)?.email}</p></div><LeavePill status={l.status} /></div>
      <p className="flex flex-wrap items-center gap-1.5 text-xs text-gray-600"><span className="font-bold text-(--bp-700)">{leaveSpan(l)}</span>{half && <Pill tone="warn">{half === "first" ? "First half" : "Second half"}</Pill>}<span>{leaveHours(l)}</span></p>
      <div className="rounded-xl bg-gray-50 p-3"><p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-(--bp-600)">Reason</p><p className="text-xs text-gray-700">{l.reason}</p></div>
      <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-bold text-(--bp-600)">Transfer day:</span>
        {day !== null
          ? <><DateInput label="Transfer day" value={day} min={today()} onChange={setDay} className="flex-1" /><button type="button" onClick={() => { put({ transfer_date: day || null }, "Transfer day updated."); setDay(null); }} className="font-bold text-green-700 @max-3xl:min-h-10">Save</button><button type="button" onClick={() => setDay(null)} className="text-gray-500 @max-3xl:min-h-10">Cancel</button></>
          : <><span className={l.transfer_date ? "font-bold text-(--bp-700)" : "text-gray-500"}>{l.transfer_date ? weekDay(l.transfer_date) : "Not set"}</span><button type="button" onClick={() => setDay(l.transfer_date ?? "")} aria-label={`Edit transfer day for ${name(l.user_id)}`} className="px-1 text-gray-500 underline hover:text-gray-700 @max-3xl:min-h-10">edit</button></>}
      </div>
      {l.status === "pending" && (
        <div className="mt-auto flex gap-2 border-t border-gray-100 pt-3"><button type="button" onClick={() => put({ status: "approved", reviewed_by: me.id }, "Leave approved.")} className={cx(C.small, "flex-1 !py-2")}>Approve</button><button type="button" onClick={() => put({ status: "rejected", reviewed_by: me.id }, "Leave rejected.")} className="flex-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 @max-3xl:min-h-10">Reject</button></div>
      )}
    </article>
  );
}

export default function Leaves() {
  const leaves = useData((d) => d.leaves);
  const [filter, setFilter] = useState<Filter>("pending");
  const count = (s: Filter) => leaves.filter((l) => s === "all" || l.status === s).length;
  const shown = leaves.filter((l) => filter === "all" || l.status === filter).sort((a, b) => (filter === "pending" ? a.start_at.localeCompare(b.start_at) : b.start_at.localeCompare(a.start_at)));
  return (
    <div className="space-y-5 animate-fade-in">
      <PageHead title="Leave Requests" sub="Approve, reject and reassign team leaves" />
      <section className={cx(C.card, "flex flex-wrap items-center justify-between gap-3 p-4")}>
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-(--bp-700)"><CalendarOff className="h-4 w-4" /> Leave Requests</h2>
        <Choice label="Status" value={filter} onChange={setFilter} options={(["pending", "approved", "rejected", "all"] as const).map((s) => [s, `${s[0].toUpperCase()}${s.slice(1)} (${count(s)})`])} />
      </section>
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">{shown.map((l) => <Card key={l.id} leave={l} />)}</div>
      {!shown.length && <p className={C.empty}>No {filter === "all" ? "" : filter} leave requests.</p>}
    </div>
  );
}
