"use client";
import { useMemo, useState } from "react";
import { Activity, Briefcase, CheckCircle, Clock, Inbox, Users } from "lucide-react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { reportHours, reportsFor, rowHours, submitters } from "@/lib/demos/nerve-dept-branding";
import { type BrandingData, MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { isSundayOn, monthEnd, monthStart, tenth, weekStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { useNavigate, useSearchParams } from "../../../main/host";
import { say } from "../../../main/store";
import { dayMonth, fmtHours, longDay, useData } from "../host";
import { type BarItem, Bars } from "../shared/Bars";
import { Donut } from "../shared/Donut";
import { ReportDialog } from "../shared/ReportDialog";
import { BlockHeader, Card, CardHead, cx, DarkStatCard, DS, EmptyState, HeroBanner, NumberedItem, Segmented, StatCard } from "../parts/admin";
import { AllReports } from "./AllReports";
import { ProjectsOverview } from "./ProjectsOverview";
import { CollaborationMap, DayDrill, pairsOf, PersonCard, tallies } from "./Drills";

/** The head's view of the team: who filed, the hours, the projects and who worked with whom. */
type Range = "week" | "month" | "6months" | "custom";
const RANGES: { id: Range; label: string }[] = [{ id: "week", label: "Week" }, { id: "month", label: "Month" }, { id: "6months", label: "6 Months" }, { id: "custom", label: "Custom" }];
/** How many of these people submitted a report for the day */
const filedOn = (d: BrandingData, ids: Set<string>, day: string) => new Set(d.reports.filter((r) => r.report_date === day && r.is_locked && ids.has(r.user_id)).map((r) => r.user_id)).size;
const MONTH_SHORT = MONTHS.map((m) => m.slice(0, 3));

export default function Overview() {
  const data = useData((d) => d);
  const go = useNavigate();
  const [params, setParams] = useSearchParams();
  const day = today(), from = monthStart(day);
  const [range, setRange] = useState<Range>("week");
  const [custom, setCustom] = useState({ from: addDays(day, -13), to: day });
  const [drill, setDrill] = useState<{ day: string; missing?: boolean } | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const person = params.get("person");
  const people = useMemo(() => submitters(data), [data]);
  const ids = useMemo(() => new Set(people.map((u) => u.id)), [people]);
  const month = useMemo(() => reportsFor(data, { dateFrom: from, dateTo: day }).filter((r) => ids.has(r.user_id)), [data, from, day, ids]);
  const filedToday = filedOn(data, ids, day), total = people.length;
  const chart = useMemo((): BarItem[] => {
    if (range === "6months") return Array.from({ length: 6 }, (_, i) => {
      const at = new Date(+day.slice(0, 4), +day.slice(5, 7) - 6 + i, 1);
      const first = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-01`, last = monthEnd(first);
      const n = new Set(data.reports.filter((r) => r.is_locked && ids.has(r.user_id) && r.report_date >= first && r.report_date <= last).map((r) => r.user_id)).size;
      return { key: first, label: MONTH_SHORT[+first.slice(5, 7) - 1], value: n, tip: `${MONTHS[+first.slice(5, 7) - 1]}: ${n} of ${total} filed at least once` };
    });
    const [a, b] = range === "week" ? [weekStart(day), addDays(weekStart(day), 6)] : range === "month" ? [from, day] : [custom.from, custom.to];
    const out: BarItem[] = [];
    for (let d = a; a && b && d <= b && out.length < 92; d = addDays(d, 1)) {
      const n = filedOn(data, ids, d), label = range === "week" ? new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short" }) : String(+d.slice(8));
      out.push({ key: d, label, value: d > day ? 0 : n, off: isSundayOn(d) && !n, tip: d > day ? `${dayMonth(d)}: upcoming` : isSundayOn(d) && !n ? `${dayMonth(d)}: holiday` : `${dayMonth(d)}: ${n} of ${total} filed` });
    }
    return out;
  }, [range, custom, data, ids, day, from, total]);
  const chartHours = useMemo(() => {
    if (range === "6months" || !chart.length) return null;
    const reps = reportsFor(data, { dateFrom: chart[0].key, dateTo: chart[chart.length - 1].key, lockedOnly: true }).filter((r) => ids.has(r.user_id));
    const days = new Set(reps.map((r) => r.report_date)).size, sum = reps.reduce((n, r) => n + reportHours(r), 0);
    return { sum, avg: days ? sum / days : 0 };
  }, [range, chart, data, ids]);
  const tally = tallies(people, month), todayTop = tallies(people, month.filter((r) => r.report_date === day)).filter((t) => t.hours > 0);
  const hoursMtd = tally.reduce((n, t) => n + t.hours, 0);
  const byType = new Map<string, number>();
  for (const r of month) for (const row of r.rows) byType.set(row.type_of_work || "Uncategorised", (byType.get(row.type_of_work || "Uncategorised") ?? 0) + rowHours(row));
  const categories = [...byType].map(([name, value]) => ({ name, value })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const running = data.projects.filter((p) => p.status === "active").length;
  const pending = data.leaves.filter((l) => l.status === "pending").length, missing = isSundayOn(day) ? 0 : Math.max(0, total - filedToday);
  const attention = [
    pending > 0 && { title: `${pending} leave request${pending === 1 ? "" : "s"} pending`, body: "Approve or reject in Leave Requests", run: () => go("/branding/leaves") },
    +day.slice(8) >= 20 && { title: "KRA appraisal window open", body: `Review and publish ${MONTHS[+day.slice(5, 7) - 1]} ${day.slice(0, 4)} scores`, run: () => go("/branding/kra") },
    missing > 0 && { title: `${missing} team member${missing === 1 ? "" : "s"} yet to file today`, body: "See who has not submitted a report", run: () => setDrill({ day, missing: true }) },
  ].filter((x) => !!x);
  const pick = (key: string) => {
    if (key > day) return say("That day has not come yet.");
    setDrill({ day: key, missing: !filedOn(data, ids, key) });
  };
  const closePerson = () => { setParams({}, { replace: true }); setAllOpen(false); };
  return (
    <div className="space-y-4 w-full">
      <HeroBanner eyebrow={<>Team workspace &middot; {longDay(day)}</>} title="Your team&rsquo;s day, in one view." body="See who has filed, what hours are in, and where the work is."
        primary={{ label: "Open all reports", onClick: () => setAllOpen(true) }} secondary={{ label: "Team members", onClick: () => go("/branding/members") }} />
      <div>
        <BlockHeader title="At a glance" subtitle={<>{MONTHS[+day.slice(5, 7) - 1]} {day.slice(0, 4)} &middot; branding team</>} />
        <div className="grid grid-cols-2 @5xl:grid-cols-4 gap-3 @2xl:gap-4">
          <DarkStatCard title="Total hours" value={fmtHours(hoursMtd)} sub={`${month.length} report${month.length === 1 ? "" : "s"} this month`} icon={Clock} onClick={() => setAllOpen(true)} />
          <StatCard title="Total Projects" value={data.projects.length} icon={Briefcase} sub={`${running} active`} onClick={() => setProjectsOpen(true)} />
          <StatCard title="Submitted Today" value={filedToday} icon={CheckCircle} meter={{ done: filedToday, total, label: `of ${total} team` }} onClick={() => setDrill({ day })} />
          <StatCard title="Running Projects" value={running} icon={Activity} sub="active campaigns" onClick={() => go("/branding/team")} />
        </div>
      </div>

      <div className="grid grid-cols-1 @5xl:grid-cols-5 gap-4">
        <Card title="Work Analytics" subtitle="Team submissions · pick a bar for names" className="@5xl:col-span-3" bodyClassName="flex flex-col flex-1"
          action={<Segmented<Range> ariaLabel="Chart period" value={range} onChange={setRange} options={RANGES} />}>
          <div className="flex items-end justify-between gap-3 flex-wrap">
            {chartHours ? <span className="text-[28px] font-semibold text-(--nv-ink) tracking-[-0.02em] tabular-nums">{fmtHours(chartHours.sum)}<span className="text-[13px] text-(--nv-sub) font-medium ml-2 tracking-normal">filed · avg {fmtHours(chartHours.avg)} a working day</span></span>
              : <span className="text-[13px] text-(--nv-sub)">People who filed at least once each month</span>}
            <div className="flex items-center gap-4 text-[12px] text-(--nv-sub)">
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[var(--nerve-primary)]" /> Submitted</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-(--nv-raised) border border-(--nv-border)" /> Holiday</span>
            </div>
          </div>
          {range === "custom" && (
            <div className="flex items-center gap-2 mt-3 bg-(--nv-canvas) p-2.5 rounded-[6px] border border-(--nv-border) flex-wrap">
              <label className="flex items-center gap-2 text-[12px] text-(--nv-sub)">From <input type="date" value={custom.from} max={custom.to} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} className={cx(DS.input, "!w-auto !h-8")} /></label>
              <label className="flex items-center gap-2 text-[12px] text-(--nv-sub)">To <input type="date" value={custom.to} min={custom.from} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} className={cx(DS.input, "!w-auto !h-8")} /></label>
              {daysBetween(custom.from, custom.to) > 91 && <span className="text-[12px] text-(--nv-b45309)">Showing the first 92 days.</span>}
            </div>
          )}
          <div className="mt-4">{chart.length ? <Bars items={chart} focus={chart.find((c) => c.key === day)?.key} onPick={range === "6months" ? undefined : pick} /> : <EmptyState compact title="Pick a start and an end date." />}</div>
        </Card>
        <Card title="Needs your attention" subtitle="Next steps, most urgent first" className="@5xl:col-span-2">
          {!attention.length ? <EmptyState compact icon={CheckCircle} title="Nothing needs your attention right now." /> : <ul className="divide-y divide-(--nv-border)">{attention.map((a, i) => <NumberedItem key={a.title} n={i + 1} title={a.title} body={a.body} action="Review" onAction={a.run} />)}</ul>}
        </Card>
      </div>

      <div className={cx(DS.card, "p-4")}>
        <CardHead title="Today&rsquo;s Top Contributors" subtitle={`Most hours on ${longDay(day)}`} link="See all" onLink={() => setAllOpen(true)} />
        <div className="mt-4 grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-4 gap-3">
          {todayTop.slice(0, 4).map((t) => <PersonCard key={t.id} t={t} onClick={() => setParams({ person: t.id })} />)}
          {!todayTop.length && <div className="col-span-full"><EmptyState compact icon={Users} title="No one has logged hours today yet." /></div>}
        </div>
        <p className="mt-3 pt-2 border-t border-(--nv-border) text-[12px] text-(--nv-sub) text-center">{todayTop.length} of {total} members have logged time today</p>
      </div>

      <Card title="Team Summary" subtitle="Hours logged per member this month (top 10)">
        {!tally.some((t) => t.hours > 0) ? <EmptyState compact icon={Activity} title="No hours logged yet this month." />
          : <Bars top dashed={false} height={220} format={(n) => `${n}`} items={tally.filter((t) => t.hours > 0).slice(0, 10).map((t) => ({ key: t.id, label: t.name.split(" ")[0], value: tenth(t.hours), tip: `${t.name}: ${fmtHours(t.hours)}` }))} onPick={(id) => setParams({ person: id })} />}
      </Card>

      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4">
        <div className={cx(DS.card, "p-4")}>
          <CardHead title="Hours by Work Category" subtitle="This month, all team members" className="mb-4" />
          {categories.length ? <Donut data={categories} /> : <EmptyState compact icon={Inbox} title="No hours logged yet this month." />}
        </div>
        <CollaborationMap pairs={pairsOf(month, ids)} />
      </div>

      {drill && <DayDrill day={drill.day} missing={drill.missing} onOpen={setReading} onClose={() => setDrill(null)} />}
      {reading && <ReportDialog reportId={reading} onClose={() => setReading(null)} />}
      {(allOpen || person) && <AllReports key={person ?? "all"} person={person ?? undefined} onClose={closePerson} />}
      {projectsOpen && <ProjectsOverview onClose={() => setProjectsOpen(false)} />}
    </div>
  );
}
