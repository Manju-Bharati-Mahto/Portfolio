"use client";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Filter } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { analyse, buckets, hoursOf, inRange, monthStart, pairs, round1, spanRange, weekday, type Bucket, type Person, type Span } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { cx } from "../../../main/ui";
import { Pond } from "../art";
import { Avatar, C, Choice, FromTo, HATCH, HATCH_LATER, PageHead, SPANS, StatCard, TEAM_COLORS, hrs, longDay, many, monthName, useData, useNames, useTeam } from "../bits";
import { Capsules, Key, Ring } from "../charts";
import AllReports, { PersonCard } from "./AllReports";
import { MissingDialog, ProjectsDialog, SubmittedDialog } from "./OverviewDialogs";

function Submitters({ team }: { team: Person[] }) {
  const reports = useData((d) => d.reports);
  const now = today();
  const [span, setSpan] = useState<Span>("week");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [drill, setDrill] = useState<{ part: "in" | "out"; at: Bucket } | null>(null);
  const range = spanRange(span, now, from, to);
  const ids = new Set(team.map((p) => p.id));
  const months = span === "6months";
  const bars = (range ? buckets(span, range) : []).map((b) => {
    const count = new Set(reports.filter((r) => r.is_locked && ids.has(r.user_id) && r.report_date >= b.from && r.report_date <= b.to).map((r) => r.user_id)).size;
    const holiday = !months && weekday(b.from) === 0 && !count;
    const later = b.from > now;
    const missing = holiday || later ? 0 : team.length - count;
    const label = months ? monthName(b.from) : longDay(b.from);
    return {
      id: b.from, label: b.label, value: count, color: "var(--bp-700)", rest: holiday ? HATCH : later ? HATCH_LATER : "var(--bp-300)",
      text: `${label}: ${holiday ? "holiday" : later ? "not here yet" : `${count} submitted`}`,
      tip: <><span className="block font-bold text-(--bp-700)">{label}</span>{holiday ? "Holiday, no reports expected" : later ? "Hasn't arrived yet" : <><span className="block text-gray-700">{count} submitted</span><span className="block text-gray-500">{missing} didn&apos;t submit</span></>}</>,
      onValue: count ? () => setDrill({ part: "in", at: b }) : undefined, onRest: missing ? () => setDrill({ part: "out", at: b }) : undefined, restText: `${label}: ${missing} didn't submit`,
    };
  });
  return (
    <section className={cx(C.card, "min-w-0 p-4 @2xl:p-5 @5xl:col-span-3")}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div><h2 className={C.h3}>Work Analytics</h2><p className={C.note}>Team members who submitted per {months ? "month" : "day"}</p></div>
        <p className={cx(C.note, "flex flex-wrap items-center gap-x-3 gap-y-1")}><Key color="var(--bp-700)">Submitted</Key><Key color="var(--bp-300)">Didn&apos;t submit</Key><Key>Holiday</Key><Key hatch={HATCH_LATER}>Upcoming</Key></p></div>
      <div className="mb-4 flex flex-wrap items-center gap-2"><Choice label="Period" value={span} onChange={setSpan} options={SPANS} />{span === "custom" && <FromTo from={from} to={to} setFrom={setFrom} setTo={setTo} />}</div>
      {bars.length ? <Capsules label={`Submitted reports, ${SPANS.find(([s]) => s === span)?.[1]}`} bars={bars} max={team.length} /> : <p className={C.empty}>{span === "custom" && from && to ? "Choose a period shorter than a year." : "Choose both dates."}</p>}
      <p className="mt-2 text-center text-[11px] text-(--bp-600)">Choose the dark part of a bar to see who submitted, or the light part to see who didn&apos;t</p>
      {drill?.part === "in" && <SubmittedDialog team={team} at={drill.at} onClose={() => setDrill(null)} />}
      {drill?.part === "out" && <MissingDialog team={team} at={drill.at} onClose={() => setDrill(null)} />}
    </section>
  );
}

function Reminders() {
  const pending = useData((d) => d.leaves).filter((l) => l.status === "pending").length;
  const due = Number(today().slice(8)) >= 20;
  return (
    <section className="relative flex min-h-[220px] min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-100 p-5 @5xl:col-span-2">
      <Pond />
      <h2 className={cx(C.h3, "relative mb-4")}>Reminders</h2>
      <div className="relative space-y-3">
        {pending ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-sm font-semibold text-amber-800">{many(pending, "Leave Request")} Pending</p><p className="mt-0.5 text-xs text-amber-800">Review and approve or reject in Leave Requests</p></div>
          : <div className="rounded-xl border border-green-200 bg-green-50 p-4"><p className="text-sm font-semibold text-green-800">All Leaves Reviewed</p><p className="mt-0.5 text-xs text-green-800">No pending requests</p></div>}
        {due && <div className="rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="text-sm font-semibold text-blue-700">KRA Appraisal Window Open</p><p className="mt-0.5 text-xs text-blue-700">Review and publish {monthName(today())} scores</p></div>}
        {!due && !pending && <p className="py-4 text-center text-xs text-gray-600">Nothing urgent right now.</p>}
      </div>
    </section>
  );
}

function CollaborationMap({ team }: { team: Person[] }) {
  const reports = useData((d) => d.reports);
  const { person, name } = useNames();
  const [open, setOpen] = useState<string | null>(null);
  const items = useMemo(() => pairs(inRange(reports, monthStart(today()), today()), new Set(team.map((p) => p.id))).slice(0, 15), [reports, team]);
  return (
    <section className={cx(C.card, "min-w-0 p-4 @2xl:p-5")}>
      <h2 className={C.h3}>Collaboration Map</h2><p className={cx(C.note, "mb-4")}>Hours each pair of team members worked together this month</p>
      <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
        {items.map((p) => {
          const key = `${p.a} ${p.b}`, on = open === key, Arrow = on ? ChevronUp : ChevronDown;
          return (
            <div key={key} className="rounded-xl border border-gray-100">
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : key)} className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-gray-50">
                <span className="flex shrink-0 -space-x-2"><Avatar person={person(p.a)} size={32} ring /><Avatar person={person(p.b)} size={32} ring tone="bg-emerald-100 text-emerald-800" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-(--bp-700)">{name(p.a)} <span className="font-normal text-gray-500">and</span> {name(p.b)}</span><span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-(--bp-50)"><span className="block h-full rounded-full bg-(--bp-700)" style={{ width: `${Math.max(8, (p.hours / items[0].hours) * 100)}%` }} /></span><span className="mt-1 block text-[11px] text-(--bp-600)">{hrs(p.hours)} together, {many(p.sessions, "session")}, {many(p.projects.length, "project")}</span></span>
                <Arrow className="h-4 w-4 shrink-0 text-gray-400" />
              </button>
              {on && <div className="px-3 pb-3"><p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">Projects together</p><p className="flex flex-wrap gap-1.5">{p.projects.slice(0, 20).map((x) => <span key={x} className="rounded-full bg-green-50 px-2 py-1 text-[11px] font-medium text-green-700">{x}</span>)}</p></div>}
            </div>
          );
        })}
        {!items.length && <p className={C.empty}>No collaborative work yet this month.</p>}
      </div>
    </section>
  );
}

export default function Overview() {
  const team = useTeam();
  const reports = useData((d) => d.reports);
  const projects = useData((d) => d.projects);
  const now = today();
  const [open, setOpen] = useState<"reports" | "projects" | null>(null);
  const month = useMemo(() => inRange(reports, monthStart(now), now), [reports, now]);
  const day = reports.filter((r) => r.report_date === now);
  const submitted = day.filter((r) => r.is_locked).length;
  const running = projects.filter((p) => p.status === "active").length;
  const totals = (list: typeof reports) => team.map((person) => { const mine = list.filter((r) => r.user_id === person.id); return { person, hours: mine.reduce((s, r) => s + hoursOf(r.rows), 0), reports: mine.length }; }).sort((a, b) => b.hours - a.hours || a.person.full_name.localeCompare(b.person.full_name));
  const top = totals(day).filter((t) => t.hours > 0).slice(0, 4);
  const summary = totals(month).filter((t) => t.hours > 0).slice(0, 10);
  const work = Object.entries(analyse(month).typeHours).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const first = (p: Person) => p.full_name.split(" ")[0];
  return (
    <div className="space-y-5 animate-fade-in">
      <PageHead title="Daily Reports" sub="Team activity, hours and collaboration" />
      <div className="grid grid-cols-2 gap-3 @2xl:gap-4 @4xl:grid-cols-4">
        <StatCard dark title="Total Projects" value={projects.length} sub={`${running} active`} onClick={() => setOpen("projects")} />
        <StatCard title="Submitted Today" value={submitted} badge={submitted} sub={`of ${team.length} team`} />
        <StatCard title="Running Projects" value={running} badge={running} sub="active campaigns" />
        <StatCard title="Total Hours" value={round1(month.reduce((s, r) => s + hoursOf(r.rows), 0))} sub="this month" />
      </div>
      <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-5"><Submitters team={team} /><Reminders /></div>
      <section className={cx(C.card, "p-4 @2xl:p-5")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className={C.h3}>Today&apos;s Top Contributors</h2><p className={C.note}>Leaderboard for {longDay(now)}, refreshes every day.</p></div><button type="button" onClick={() => setOpen("reports")} className={C.small}><Filter className="h-3 w-3" /> Open detailed view</button></div>
        <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @5xl:grid-cols-4">{top.map((t) => <PersonCard key={t.person.id} {...t} />)}</div>
        {!top.length && <p className={C.empty}>No one has logged hours today yet.</p>}
        <button type="button" onClick={() => setOpen("reports")} className="mt-3 w-full rounded-lg py-2 text-xs font-semibold text-(--bp-700) hover:bg-(--bp-50) @max-3xl:min-h-10">See all {many(team.length, "team member")}</button>
      </section>
      <section className={cx(C.card, "p-4 @2xl:p-5")}>
        <h2 className={C.h3}>Team Summary</h2><p className={cx(C.note, "mb-4")}>Hours logged per member this month (top 10)</p>
        {summary.length ? <Capsules pill label="Hours per member this month" unit="h" height={230} max={Math.ceil(summary[0].hours)} bars={summary.map((t, i) => ({ id: t.person.id, label: first(t.person), value: t.hours, color: TEAM_COLORS[i % 8], rest: HATCH, text: `${t.person.full_name}: ${round1(t.hours)} hours`, tip: <><span className="block font-bold text-(--bp-700)">{t.person.full_name}</span><span className="font-semibold text-gray-600">{round1(t.hours)} hrs</span></> }))} /> : <p className={C.empty}>No hours logged yet this month.</p>}
      </section>
      <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-2">
        <section className={cx(C.card, "min-w-0 p-4 @2xl:p-5")}><h2 className={C.h3}>Hours by Work Category</h2><p className={cx(C.note, "mb-4")}>This month, all team members</p>{work.length ? <Ring data={work} colors={TEAM_COLORS} /> : <p className={C.empty}>No data.</p>}</section>
        <CollaborationMap team={team} />
      </div>
      {open === "reports" && <AllReports from={addDays(now, -7)} onClose={() => setOpen(null)} />}
      {open === "projects" && <ProjectsDialog month={month} onClose={() => setOpen(null)} />}
    </div>
  );
}
