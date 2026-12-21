"use client";
import { useState } from "react";
import { AlertCircle, ArrowLeft, Calendar, Lock, Palmtree, Repeat, Send, Users } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { analyse, blankRow, halfDay, inRange, leaveDays, liveSeconds, monthStart, nextWorkday, reportFor, round1, rowHours, rowsReady, saveRows, submitReport, type ReportRow } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../../session";
import { ask, useNavigate, useSearchParams } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { Pond } from "../art";
import { C, Choice, FromTo, PIE_COLORS, longDay, many, useData, useMe, useNames, useNow, weekDay } from "../bits";
import { Capsules } from "../charts";
import { ReportTable } from "../ReportDialog";
import { change } from "../store";
import { LeaveDialog, MyLeaves, cancelLeave, leaveButton, leaveHours } from "./Leave";
import ProjectCards from "./ProjectCards";
import ReportRows, { RowNotes } from "./ReportRows";
import { tabPath } from "./Shell";

function CollaborationGraph() {
  const me = useMe();
  const { name } = useNames();
  const reports = useData((d) => d.reports);
  const [span, setSpan] = useState<"day" | "week" | "month" | "custom">("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const now = today();
  const range = span === "day" ? [now, now] : span === "week" ? [addDays(now, -6), now] : span === "month" ? [monthStart(now), now] : [from, to];
  const mates = range[0] && range[1] ? Object.entries(analyse(inRange(reports, range[0], range[1], me.id)).collaborators).sort((a, b) => b[1].hours - a[1].hours).slice(0, 8) : [];
  return (
    <section className="relative overflow-hidden rounded-2xl border border-gray-100 p-4 @2xl:p-5">
      <Pond /><div aria-hidden="true" className="absolute inset-0 bg-(--nv-surface)/60" />
      <div className="relative">
        <div className="mb-1 flex flex-wrap items-start justify-between gap-3"><h2 className="flex items-center gap-2 text-base font-extrabold text-(--bp-700)"><Users className="h-4 w-4" /> Collaboration Graph</h2><Choice label="Period" value={span} onChange={setSpan} options={[["day", "1 Day"], ["week", "1 Week"], ["month", "1 Month"], ["custom", "Custom"]]} /></div>
        {span === "custom" && <div className="my-2"><FromTo from={from} to={to} setFrom={setFrom} setTo={setTo} /></div>}
        <p className={cx(C.note, "mb-4")}>{{ day: "Today's collaboration hours.", week: "Collaboration hours in the last 7 days.", month: "This month's collaboration hours.", custom: "Collaboration hours between your dates." }[span]}</p>
        {mates.length ? <Capsules pill label="Hours with each colleague" unit="h" height={170} max={Math.ceil(Math.max(1, ...mates.map(([, v]) => v.hours)))} bars={mates.map(([id, v], i) => ({ id, label: name(id).split(" ")[0], value: v.hours, color: PIE_COLORS[i % 8], rest: `${PIE_COLORS[i % 8]}26`, text: `${name(id)}: ${round1(v.hours)} hours`, tip: <><span className="block font-bold text-(--bp-700)">{name(id)}</span><span className="font-semibold text-gray-600">{round1(v.hours)} hrs</span></> }))} /> : <p className={C.empty}>No collaboration data for this period.</p>}
      </div>
    </section>
  );
}

const Badge = ({ look, children }: { look: string; children: React.ReactNode }) => <span className={cx("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold", look)}>{children}</span>;

export default function DailyReports() {
  const me = useMe();
  const go = useNavigate();
  const [params] = useSearchParams();
  const data = useData((d) => d);
  const now = today();
  const asked = params.get("date");
  const old = asked && asked !== now ? reportFor(data, me.id, asked) : undefined;
  const report = reportFor(data, me.id, now);
  const [spare] = useState(() => blankRow(uid(), 1));
  const rows = report?.rows ?? [spare];
  const time = useNow(1000);
  const [leaving, setLeaving] = useState(false);
  const locked = !!report?.is_locked;
  const hours = rows.reduce((s, r) => s + (r.stopwatch_status === "running" ? liveSeconds(r, time) / 3600 : rowHours(r)), 0);
  const leave = data.leaves.find((l) => l.user_id === me.id && l.status !== "rejected" && leaveDays(l).includes(now));
  const half = leave && halfDay(leave.start_at, leave.end_at);
  const away = leave?.status === "approved" && !half;
  const next = nextWorkday(now);
  const carried = locked ? (reportFor(data, me.id, next)?.rows ?? []).filter((r) => rows.some((x) => x.id === r.carried_over_from_row_id)).length : 0;

  const put = (edit: (rows: ReportRow[]) => ReportRow[]) => change((d) => saveRows(d, me.id, now, edit(reportFor(d, me.id, now)?.rows ?? [spare]), uid));
  function saveDraft() {
    const filled = rows.filter((r) => r.type_of_work || r.specific_work.trim());
    if (!filled.length) return say("Add some work to the report first.", true);
    put(() => filled);
    say(`Draft saved with ${many(filled.length, "row")}.`);
  }
  async function submit() {
    if (!rows.length) return say("Add at least one row before submitting.", true);
    if (!rowsReady(rows)) return say("Fill in the type, sub-category and specific work for every row.", true);
    const open = rows.filter((r) => r.stopwatch_status === "running" || r.stopwatch_status === "paused").length;
    if (!(await ask(`Submit today's report? It can't be edited afterwards.${open ? ` ${many(open, "unfinished row")} will carry over to ${weekDay(next)}.` : ""}`))) return;
    change((d) => submitReport(d, me.id, now, rows, Date.now(), uid), open ? `Report submitted. ${many(open, "unfinished row")} carried over to ${weekDay(next)}.` : "Report submitted and locked.");
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div><h1 className={C.h1}>Daily Reports</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)">Log your daily work and track collaboration.</p></div>
      {old ? (
        <section className={cx(C.card, "p-4 @2xl:p-5")}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-extrabold text-(--bp-700)">{longDay(old.report_date)}</h2><p className={C.note}>{old.is_locked ? "Submitted" : old.report_date > now ? "Work waiting for that day" : "Draft"}, {round1(old.rows.reduce((s, r) => s + rowHours(r), 0))} hrs</p></div><button type="button" onClick={() => go(tabPath("daily-reports"))} className={C.plain}><ArrowLeft className="h-4 w-4" /> Back to today</button></div>
          <ReportTable rows={old.rows} />
        </section>
      ) : (
        <>
          <ProjectCards />
          <section className={cx(C.card, "flex flex-wrap items-center gap-3 p-4")}>
            <Calendar className="h-4 w-4 shrink-0 text-(--bp-700)" /><span className="text-sm font-bold text-(--bp-700)">Today</span><span className="text-sm font-semibold text-gray-600">{longDay(now)}</span>
            {leave?.status === "approved" ? <Badge look="bg-blue-50 text-blue-700"><AlertCircle className="h-3 w-3" /> On Leave</Badge> : leave ? <Badge look="bg-amber-50 text-amber-800"><AlertCircle className="h-3 w-3" /> Leave Pending Approval</Badge>
              : locked ? <Badge look="bg-amber-50 text-amber-800"><Lock className="h-3 w-3" /> Submitted, read only</Badge> : <Badge look="bg-(--bp-50) text-(--bp-700)">Draft, not yet submitted</Badge>}
            {hours > 0 && <Badge look="bg-green-50 text-green-800">{round1(hours)} hrs total</Badge>}
            {!leave && !locked && <button type="button" onClick={() => setLeaving(true)} className={cx(leaveButton, "ml-auto")}><AlertCircle className="h-3 w-3" /> Apply Leave</button>}
            {leave?.status === "pending" && <button type="button" onClick={() => void cancelLeave(leave.id)} className="ml-auto text-xs font-semibold text-red-600 underline hover:text-red-700 @max-3xl:min-h-10">Cancel Leave</button>}
          </section>
          {leave?.status === "approved" && (
            <section className="space-y-2 rounded-2xl border border-blue-100 bg-blue-50 p-6 text-center">
              <Palmtree className="mx-auto h-7 w-7 text-blue-600" /><p className="text-base font-extrabold text-(--bp-700)">You are on approved {half ? `${half}-half ` : ""}leave today</p>
              <p className="text-sm font-semibold text-blue-700">{half ? `Submit a report for the half you work. Leave hours: ${leaveHours(leave)}.` : "You don't need to submit a report today."}</p>
              {leave.transfer_date && <p className="text-xs font-semibold text-gray-600">Transfer day: {weekDay(leave.transfer_date)}</p>}<p className="text-xs text-gray-600">Reason: {leave.reason}</p>
            </section>
          )}
          {!away && !locked && <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span><span className="font-semibold">In the live app, running stopwatches pause at 5:00 pm and reports lock at 9:00 pm.</span> The demo leaves both to you, so you can try it at any hour. Unfinished work carries over to the next working day when you submit.</span></p>}
          {!away && (
            <section className={cx(C.card, "overflow-hidden")}>
              {locked ? <div className="p-4"><ReportTable rows={rows} />{rows.map((r) => <RowNotes key={r.id} row={r} />)}</div> : <ReportRows rows={rows} put={put} />}
              <p className={cx(C.note, "border-t border-gray-100 px-4 py-2.5")}>{many(rows.length, "row")}{hours > 0 && `, ${round1(hours)} hrs total`}</p>
            </section>
          )}
          {carried > 0 && <p className="flex items-center gap-2 rounded-xl border border-gray-100 bg-(--nv-surface) px-4 py-3 text-sm text-gray-700"><Repeat className="h-4 w-4 shrink-0 text-(--bp-700)" /><span>{many(carried, "unfinished row")} waiting in your report for <button type="button" onClick={() => go(`/design/user?tab=daily-reports&date=${next}`)} className="font-semibold text-(--bp-700) underline">{weekDay(next)}</button>.</span></p>}
          {!away && !locked && <div className="flex flex-wrap items-center gap-3"><button type="button" onClick={saveDraft} className={C.plain}>Save Draft</button><button type="button" onClick={() => void submit()} className={C.main}><Send className="h-4 w-4" /> Submit Report</button><p className={C.note}>Once submitted, the report cannot be edited.</p></div>}
        </>
      )}
      <MyLeaves onApply={() => setLeaving(true)} />
      <CollaborationGraph />
      {leaving && <LeaveDialog onClose={() => setLeaving(false)} />}
    </div>
  );
}
