"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { daysFrom, halfDay, leaveDays, monthEnd, monthStart, weekday, type DesignLeave } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { cx } from "../../../main/ui";
import { C, PageHead, longDay, many, monthName, useData, useNames } from "../bits";
import { LeavePill } from "../user/Leave";

/** Every leave request on the days it covers. A leave of three days shows on three days but counts once. */
export default function LeaveCalendar() {
  const leaves = useData((d) => d.leaves);
  const { name } = useNames();
  const now = today();
  const [month, setMonth] = useState(monthStart(now));
  const [picked, setPicked] = useState<string | null>(null);
  const byDay = new Map<string, DesignLeave[]>();
  for (const l of leaves) for (const d of leaveDays(l)) byDay.set(d, [...(byDay.get(d) ?? []), l]);
  const days = daysFrom(month, monthEnd(month));
  const here = [...new Set(days.flatMap((d) => byDay.get(d) ?? []))];
  const approved = (list: DesignLeave[]) => list.filter((l) => l.status === "approved").length;
  const go = (to: string) => { setMonth(to); setPicked(null); };
  const chosen = picked ? byDay.get(picked) ?? [] : [];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHead title="Leave Calendar" sub="All leave requests by day, submitted and approved" />
      <section className={cx(C.card, "p-3 @2xl:p-5")}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-(--bp-700)" aria-live="polite">{monthName(month)}</h2>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-(--bp-700)" /> {here.length} submitted</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-(--bp-400)" /> {approved(here)} approved</span>
            <span className="flex items-center"><button type="button" aria-label="Previous month" onClick={() => go(monthStart(month, 1))} className={C.icon}><ChevronLeft className="h-4 w-4" /></button><button type="button" onClick={() => go(monthStart(now))} className="rounded-lg px-2 py-1 text-xs hover:bg-gray-100 @max-3xl:min-h-10">Today</button><button type="button" aria-label="Next month" onClick={() => go(monthStart(month, -1))} className={C.icon}><ChevronRight className="h-4 w-4" /></button></span>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1" aria-hidden="true">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d} className="py-1 text-center text-[10px] font-bold uppercase tracking-widest text-gray-500 @max-2xl:tracking-normal">{d}</span>)}</div>
        <div className="grid auto-rows-[58px] grid-cols-7 gap-1 @2xl:auto-rows-[84px]">
          {days.map((d, i) => {
            const list = byDay.get(d) ?? [];
            return (
              <button key={d} type="button" aria-pressed={picked === d} aria-label={`${longDay(d)}: ${many(list.length, "leave")}, ${approved(list)} approved`} onClick={() => setPicked(picked === d ? null : d)} style={i === 0 ? { gridColumnStart: weekday(d) + 1 } : undefined}
                className={cx("flex min-w-0 flex-col rounded-lg border p-1 text-left @2xl:p-1.5", picked === d ? "border-(--bp-700) bg-(--bp-50)" : d === now ? "border-(--bp-300) bg-(--bp-50)/50" : "border-gray-100 hover:bg-gray-50")}>
                <span className="text-[11px] font-medium text-gray-600">{Number(d.slice(8))}</span>
                {!!list.length && <span className="mt-auto space-y-0.5"><span className="block truncate rounded bg-(--dz-fill) px-1 py-0.5 text-[10px] font-semibold leading-tight text-(--nerve-on-primary)">{list.length}<span className="@max-2xl:hidden"> {list.length === 1 ? "leave" : "leaves"}</span></span>{approved(list) > 0 && <span className="block truncate rounded bg-(--bp-100) px-1 py-0.5 text-[10px] font-semibold leading-tight text-(--bp-700)">{approved(list)}<span className="@max-2xl:hidden"> approved</span></span>}</span>}
              </button>
            );
          })}
        </div>
      </section>
      {picked && (
        <section className={cx(C.card, "p-5")}>
          <h2 className="mb-3 text-sm font-bold text-(--bp-700)">{longDay(picked)}: {chosen.length} submitted, {approved(chosen)} approved</h2>
          {chosen.length ? <div className="space-y-2">{chosen.map((l) => <div key={l.id} className="flex items-center gap-3 rounded-xl border border-gray-100 px-3 py-2"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-gray-800">{name(l.user_id)}</p><p className="text-[11px] text-gray-600">{halfDay(l.start_at, l.end_at) ? "Half day" : "Full day"}: {l.reason}</p></div><LeavePill status={l.status} /></div>)}</div> : <p className="text-sm text-gray-500">No leave requests on this day.</p>}
        </section>
      )}
    </div>
  );
}
