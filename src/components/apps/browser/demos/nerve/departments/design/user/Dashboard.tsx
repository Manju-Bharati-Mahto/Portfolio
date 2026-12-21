"use client";
import { useMemo, useState } from "react";
import { Plus, Send, Timer } from "lucide-react";
import { analyse, buckets, hoursOf, inRange, liveSeconds, monthStart, reportFor, rowHours, spanRange, workingDays, type DailyReport, type Span } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { useNavigate } from "../../../main/host";
import { cx } from "../../../main/ui";
import { Dusk, Hills, Pond } from "../art";
import { Avatar, C, Choice, FromTo, HATCH, PIE_COLORS, Pill, SPANS, StatCard, longDay, many, monthName, shortDay, useData, useMe, useNow, useTeam } from "../bits";
import { Capsules, Gauge, Key, Ring } from "../charts";
import ReportDialog from "../ReportDialog";
import CollaborationDialog from "./CollaborationDialog";
import { tabPath } from "./Shell";

/** What each colleague worked on this week: something still open counts first, then their latest finished work today. */
function useColleagueWork() {
  const reports = useData((d) => d.reports);
  return useMemo(() => {
    const now = today();
    const [from, to] = spanRange("week", now)!;
    const map = new Map<string, { work: string; open: boolean }>();
    for (const r of inRange(reports, from, to).sort((a, b) => a.report_date.localeCompare(b.report_date))) for (const row of r.rows) {
      const open = row.stopwatch_status === "running" || (row.stopwatch_status === "paused" && r.report_date === now);
      if (!row.specific_work || (!open && row.stopwatch_status !== "finished")) continue;
      if (open || !map.get(r.user_id)?.open) map.set(r.user_id, { work: `${row.type_of_work}, ${row.specific_work}`, open });
    }
    return map;
  }, [reports]);
}

function TeamCollaboration({ onAdd }: { onAdd: () => void }) {
  const me = useMe();
  const others = useTeam().filter((p) => p.id !== me.id);
  const work = useColleagueWork();
  const [all, setAll] = useState(false);
  return (
    <section className={cx(C.card, "min-w-0 p-5 @5xl:col-span-2")}>
      <div className="mb-4 flex items-center justify-between gap-2"><h2 className={C.h3}>Team Collaboration</h2><button type="button" onClick={onAdd} className={cx(C.small, "!px-2.5")}><Plus className="h-3 w-3" /> Add Member</button></div>
      <div>
        {(all ? others : others.slice(0, 5)).map((p) => {
          const w = work.get(p.id);
          return (
            <div key={p.id} className="flex items-center gap-3 border-b border-gray-100 py-2 last:border-0">
              <Avatar person={p} />
              <div className="min-w-0 flex-1"><p className="text-sm font-bold leading-tight text-(--bp-700)">{p.full_name}</p><p className={cx(C.note, "mt-0.5 truncate")} title={w?.work}>{w ? `${w.open ? "Working on" : "Finished"} ${w.work}` : "Nothing logged this week"}</p></div>
              <Pill tone={!w ? "bad" : w.open ? "warn" : "good"}>{!w ? "Pending" : w.open ? "In Progress" : "Completed"}</Pill>
            </div>
          );
        })}
      </div>
      {others.length > 5 && <button type="button" onClick={() => setAll(!all)} className="mt-2 w-full rounded-lg py-2 text-xs font-semibold text-(--bp-700) hover:bg-(--bp-50) @max-3xl:min-h-10">{all ? "Show less" : `Read more (${others.length - 5} more)`}</button>}
    </section>
  );
}

function WorkAnalytics({ onOpen }: { onOpen: (r: DailyReport) => void }) {
  const me = useMe();
  const reports = useData((d) => d.reports);
  const [span, setSpan] = useState<Span>("week");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const range = spanRange(span, today(), from, to);
  const bars = !range ? [] : buckets(span, range).map((b) => {
    const own = inRange(reports, b.from, b.to, me.id);
    return { ...b, own, hours: hoursOf(own.flatMap((r) => r.rows)), sent: own.some((r) => r.is_locked) };
  });
  const day = span !== "6months";
  return (
    <section className={cx(C.card, "min-w-0 p-5 @5xl:col-span-3")}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className={C.h3}>Work Analytics</h2><p className={cx(C.note, "mt-0.5")}>Hours logged per {day ? "day" : "month"} from your reports</p></div>
        <div className={cx(C.note, "flex flex-wrap items-center gap-3")}><Key color="var(--bp-700)">Submitted</Key><Key color="var(--bp-300)">Draft</Key><Key>No data</Key></div>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2"><Choice label="Period" value={span} onChange={setSpan} options={SPANS} />{span === "custom" && <FromTo from={from} to={to} setFrom={setFrom} setTo={setTo} />}</div>
      {!bars.length ? <p className={C.empty}>Pick a start and an end date, up to a year apart.</p> : (
        <Capsules label="Hours from your reports" unit="h" max={Math.ceil(Math.max(8, ...bars.map((b) => b.hours)))} bars={bars.map((b) => {
          const name = day ? longDay(b.from) : monthName(b.from);
          const state = !b.hours ? "No data" : b.sent ? "Submitted" : "Saved draft";
          return { id: b.from, label: b.label, value: b.hours, color: b.sent ? "var(--bp-700)" : "var(--bp-300)", rest: HATCH, text: `${name}: ${b.hours.toFixed(1)} hours, ${state}`, onValue: day && b.sent && b.own[0] ? () => onOpen(b.own[0]) : undefined,
            tip: <><span className="block font-bold text-(--bp-700)">{name}</span>{b.hours > 0 && <span className="block font-semibold text-gray-700">{b.hours.toFixed(1)} hrs logged</span>}<span className="block font-semibold text-gray-500">{state}</span></> };
        })} />
      )}
      {day && bars.some((b) => b.sent) && <p className={cx(C.note, "mt-2 text-center")}>Choose a submitted bar to view the report</p>}
    </section>
  );
}

function ProjectProgress() {
  const me = useMe();
  const projects = useData((d) => d.projects).filter((p) => p.assignments.some((a) => a.user_id === me.id) || p.assigned_lead_id === me.id);
  const [span, setSpan] = useState<"month" | "quarter" | "all">("all");
  const since = span === "month" ? monthStart(today()) : span === "quarter" ? monthStart(today(), 2) : "";
  const list = projects.filter((p) => p.created_on >= since);
  const count = (s: string) => list.filter((p) => p.status === s).length;
  return (
    <section className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-100 p-5 @5xl:col-span-2">
      <Hills />
      <div className="relative mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className={C.h3}>Project Progress</h2><Choice label="Projects from" value={span} onChange={setSpan} options={[["month", "Month"], ["quarter", "Quarter"], ["all", "All"]]} /></div>
      <div className="relative flex flex-1 flex-col items-center justify-center">{list.length ? <Gauge completed={count("completed")} active={count("active")} waiting={count("on_hold")} /> : <p className={C.empty}>No projects started in this period.</p>}</div>
      <div className="relative mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-medium text-gray-700"><Key color="var(--bp-400)">Completed {count("completed")}</Key><Key color="var(--bp-700)">In Progress {count("active")}</Key><Key>On Hold {count("on_hold")}</Key></div>
    </section>
  );
}

function TodaysHours({ report }: { report?: DailyReport }) {
  const go = useNavigate();
  const now = useNow(1000);
  const seconds = (report?.rows ?? []).reduce((s, r) => s + (r.stopwatch_status === "running" ? liveSeconds(r, now) : rowHours(r) * 3600), 0);
  const minutes = Math.round(seconds / 60);
  const sent = !!report?.is_locked;
  return (
    <section className="relative flex min-h-44 min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5 text-white @5xl:col-span-1">
      <Dusk />
      <h2 className="relative flex items-center gap-2 text-sm font-bold text-[#3a2e4f]"><Timer className="h-4 w-4" /> Today&apos;s Hours</h2>
      <div className="relative"><p className="mt-3 text-3xl font-bold tabular-nums tracking-wider drop-shadow-md">{String(Math.floor(minutes / 60)).padStart(2, "0")}:{String(minutes % 60).padStart(2, "0")}</p><p className="mt-1 text-xs text-white/85">{sent ? "Submitted" : report?.rows.some((r) => r.stopwatch_status === "running") ? "Timer running" : "Draft"}</p>
        <button type="button" onClick={() => go(tabPath("daily-reports"))} className="mt-4 min-h-9 w-full rounded-xl bg-black/35 py-2 text-xs font-semibold hover:bg-black/50 @max-3xl:min-h-10">{sent ? "View Report" : "Log Hours"}</button></div>
    </section>
  );
}

export default function Dashboard() {
  const me = useMe();
  const go = useNavigate();
  const data = useData((d) => d);
  const [adding, setAdding] = useState(false);
  const [popup, setPopup] = useState<DailyReport | null>(null);
  const now = today();
  const first = monthStart(now);
  const month = inRange(data.reports, first, now, me.id);
  const numbers = analyse(month);
  const report = reportFor(data, me.id, now);
  const projects = data.projects.filter((p) => p.assignments.some((a) => a.user_id === me.id) || p.assigned_lead_id === me.id);
  const fresh = projects.filter((p) => p.created_on >= first);
  const hours = Object.entries(numbers.typeHours).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const days = workingDays(me.joined > first ? me.joined : first, now).length;
  const leave = data.leaves.find((l) => l.user_id === me.id && l.status === "pending");
  const appraised = data.selfs.some((s) => s.user_id === me.id && s.month === Number(now.slice(5, 7)) && s.year === Number(now.slice(0, 4)));
  const tone = "rounded-xl border p-4";
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className={C.h1}>Dashboard</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)">Plan, prioritize and accomplish your tasks with ease.</p></div>
        <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => go(tabPath("daily-reports"))} className={C.main}><Plus className="h-4 w-4" /> Submit Report</button><button type="button" onClick={() => go(tabPath("self-appraisal"))} className={C.plain}>Self Appraisal</button></div>
      </div>
      <div className="grid grid-cols-2 gap-3 @2xl:gap-4 @4xl:grid-cols-4">
        <StatCard title="Total Projects" value={projects.length} badge={fresh.length} sub="new this month" dark onClick={() => go(tabPath("daily-reports"))} />
        <StatCard title="Submitted Reports" value={numbers.submitted} sub={`of ${many(days, "working day")} this month`} />
        <StatCard title="Running Projects" value={projects.filter((p) => p.status === "active").length} badge={fresh.filter((p) => p.status === "active").length} sub="started this month" onClick={() => go(tabPath("daily-reports"))} />
        <StatCard title="Total Hours" value={Math.round(hours.reduce((s, h) => s + h.value, 0) * 10) / 10} sub="This month" onClick={() => go(tabPath("analytics"))} />
      </div>
      <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-5">
        <WorkAnalytics onOpen={setPopup} />
        <section className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-100 p-5 @5xl:col-span-2">
          <Pond />
          <h2 className={cx(C.h3, "relative mb-4")}>Reminders</h2>
          <div className="relative flex-1 space-y-3">
            {report?.is_locked
              ? <div className={cx(tone, "border-green-100 bg-green-50")}><p className="text-sm font-semibold text-green-800">Today&apos;s Report Submitted</p><p className="mt-0.5 text-xs text-green-700">{hoursOf(report.rows).toFixed(1)} hrs logged today</p></div>
              : <div className={cx(tone, "border-amber-100 bg-amber-50")}><p className="text-sm font-semibold text-amber-800">Today&apos;s Report Pending</p><p className="mt-0.5 text-xs text-amber-700">{longDay(now)}</p></div>}
            {Number(now.slice(8)) >= 20 && !appraised && <div className={cx(tone, "border-blue-100 bg-blue-50")}><p className="text-sm font-semibold text-blue-800 in-data-[mode=dark]:text-blue-700">Self Appraisal Window</p><p className="mt-0.5 text-xs text-blue-700">Submit for {monthName(now)}</p></div>}
            {leave && <div className={cx(tone, "border-gray-200 bg-(--nv-surface)")}><p className="text-sm font-semibold text-gray-800">Leave waiting for approval</p><p className="mt-0.5 text-xs text-gray-600">{shortDay(leave.start_at.slice(0, 10))}: {leave.reason}</p></div>}
          </div>
          <button type="button" onClick={() => go(tabPath("daily-reports"))} className={cx(C.main, "relative mt-4 w-full !py-2.5")}><Send className="h-4 w-4" /> {report?.is_locked ? "View Today's Report" : "Submit Today's Report"}</button>
        </section>
      </div>
      <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-5"><TeamCollaboration onAdd={() => setAdding(true)} /><ProjectProgress /><TodaysHours report={report} /></div>
      {hours.length > 0 && <section className={cx(C.card, "p-5")}><h2 className="mb-4 text-sm font-extrabold text-(--bp-700)">Work Type Distribution, {monthName(now)}</h2><Ring data={hours} colors={PIE_COLORS} /></section>}
      {adding && <CollaborationDialog onClose={() => setAdding(false)} />}
      {popup && <ReportDialog report={popup} onClose={() => setPopup(null)} />}
    </div>
  );
}
