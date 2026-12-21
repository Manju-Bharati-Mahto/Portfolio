"use client";
import { useRef } from "react";
import { Lock, Plus, Send, TreePalm } from "lucide-react";
import { addRow, onLeave, rowHours, rowSeconds, submitReport, syncCards } from "@/lib/demos/nerve-dept-branding";
import { type DailyReportRow } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { ask } from "../../../main/host";
import { clock, dayMonthYear, fmtHours, useData, useMe, useNow, useTodaysReport } from "../host";
import { ReportHistory } from "./ReportHistory";
import { ProjectCards } from "./ProjectCards";
import { LeaveCard } from "./LeaveCard";
import { cx, L } from "../parts/member";
import { act } from "../store";
import { RowTable } from "./RowTable";

/** Today's report with its timers, the person's projects and leave, and older reports. */
export default function DailyReports() {
  const { me } = useMe();
  const top = useRef<HTMLDivElement>(null);
  const report = useTodaysReport();
  const day = today();
  const leave = useData((d) => onLeave(d, me.id, day));
  const locked = !!report?.is_locked, rows = report?.rows ?? [];
  const now = useNow(rows.some((r) => r.stopwatch_status === "running") ? 15_000 : 0);
  const open = rows.filter((r) => r.stopwatch_status !== "finished"), done = rows.filter((r) => r.stopwatch_status === "finished");
  const hours = (list: DailyReportRow[]) => list.reduce((n, r) => n + (r.stopwatch_status === "running" ? rowSeconds(r, now) / 3600 : rowHours(r)), 0);
  const submit = async () => {
    if (!report) return;
    const left = open.length;
    if (!(await ask(`Submit today's report? It cannot be edited afterwards.${left ? ` ${left} unfinished ${left === 1 ? "row" : "rows"} will reopen in the next report.` : ""}`))) return;
    act((d, at) => submitReport(d, report.id, at), left ? `Report submitted. ${left} unfinished ${left === 1 ? "row carries" : "rows carry"} over to the next day.` : "Report submitted and locked.");
  };
  return (
    <div className="space-y-4">
      {leave && (
        <div className="bg-(--nv-ecfdf5) border border-(--nv-d1fae5) rounded-[6px] p-4 text-center space-y-1.5">
          <TreePalm className="w-6 h-6 mx-auto text-(--nv-047857)" strokeWidth={1.75} />
          <p className="text-[14px] font-semibold text-(--nv-065f46)">You are on approved {leave.is_half_day ? `${leave.half_day_period === "first" ? "first-half" : "second-half"} ` : ""}leave today</p>
          <p className="text-[13px] text-(--nv-047857)">{leave.is_half_day ? `Submit a report for the working half. Your leave is ${clock(leave.start_at)} to ${clock(leave.end_at)}.` : "No report is needed today."}</p>
          {leave.transfer_date && <p className="text-[12px] text-(--nv-sub)">Transfer day: <b className="font-semibold text-(--nv-065f46)">{dayMonthYear(leave.transfer_date)}</b></p>}
          <p className="text-[12px] text-(--nv-sub) italic">Reason: {leave.reason}</p>
        </div>
      )}
      {report && (!leave || leave.is_half_day) && (
        <div ref={top} className="space-y-4 scroll-mt-4">
          {(!locked || open.length > 0) && (
            <div className={cx(L.card, "overflow-hidden")}>
              <div className="px-4 py-3 flex items-baseline justify-between gap-x-3 flex-wrap bg-[var(--nerve-primary)]">
                <h3 className={cx(L.cardTitle, "!text-[var(--nerve-on-primary)]")}>In Progress</h3>
                <p className={cx(L.meta, "!text-[var(--nerve-on-primary-muted)]")}>{locked ? "Saved as paused. These reopen in the next day's draft." : "Choose Finish on a row to move it down to Completed."}</p>
              </div>
              <RowTable report={report} rows={open} empty="Nothing in progress. Add a row to start tracking work." />
              <div className="px-4 py-2.5 bg-(--nv-canvas) border-t border-(--nv-border) flex items-center justify-between flex-wrap gap-2">
                {!locked ? <button type="button" onClick={() => act((d, at) => addRow(d, report.id, at))} className={cx(L.btn, L.btnPrimary, L.btnSm)}><Plus className="w-3.5 h-3.5" strokeWidth={1.75} /> Add new report</button> : <span />}
                <span className={L.meta}>{open.length} {open.length === 1 ? "row" : "rows"}{hours(open) > 0 && ` · ${fmtHours(hours(open))} so far`}</span>
              </div>
            </div>
          )}
          <div className={cx(L.card, "overflow-hidden")}>
            <div className="bg-[var(--nerve-primary)] px-4 py-3 flex items-baseline justify-between gap-x-3 flex-wrap">
              <h3 className={cx(L.cardTitle, "!text-[var(--nerve-on-primary)]")}>Completed</h3>
              {done.length > 0 && <p className={cx(L.meta, "!text-[var(--nerve-on-primary-muted)] tabular-nums")}>{fmtHours(hours(done))} logged</p>}
            </div>
            <RowTable report={report} rows={done} empty={locked ? "No work was marked finished on this report." : "Nothing finished yet. Rows land here when you choose Finish."} />
            {locked ? <p className="px-4 py-3 border-t border-(--nv-border) bg-(--nv-canvas) text-[12px] text-(--nv-sub) flex items-center gap-2"><Lock className="w-3.5 h-3.5" strokeWidth={1.75} /> Submitted{report.submitted_at && ` at ${clock(report.submitted_at)}`} and locked.</p> : (
              <div className="px-4 py-4 border-t border-(--nv-border) space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => act((d, at) => syncCards(d, report.id, at), "Draft saved.")} className={cx(L.btn, L.btnSecondary)}>Save draft</button>
                  <button type="button" onClick={() => void submit()} className={cx(L.btn, L.btnPrimary)}><Send className="w-4 h-4" strokeWidth={1.75} /> Submit report</button>
                </div>
                <p className="text-[12px] leading-snug text-(--nv-sub)">
                  <b className="font-semibold text-(--nv-b91c1c)">Once submitted, the report cannot be edited.</b> In the live app running timers pause at 5:00 pm and the day is filed at 9:00 pm by itself. Here you submit it yourself.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      <ProjectCards />
      <LeaveCard />
      <ReportHistory onEdit={() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" })} />
    </div>
  );
}
