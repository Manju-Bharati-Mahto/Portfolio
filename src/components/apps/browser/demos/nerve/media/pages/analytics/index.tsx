"use client";

import { addDays, daysBetween } from "@/lib/demos/dates";
import { can, capacityOf, consistency, fmt, hoursOf, isHoliday, plural, presence, teamIds, userOf, weekday, workload } from "@/lib/demos/nerve-media";
import { taskCategories } from "@/lib/demos/nerve-media-config";
import { BarChart, Donut, Legend } from "../../charts";
import { ExportForm } from "../../forms";
import { k, useM, useTab } from "../../media-context";
import { andList, B, Bar, Card, Chip, Denied, Dialog, Group, Kpi, Live, Num, opens, PageHero, TableWrap, Tabs, Who } from "../../ui";
import { GearAnalytics } from "../equipment/analytics";
import { Deliverables, KraTrends, LeaveStats, Pack, Projects } from "./reports";

const reports = [["productivity", "Employee productivity"], ["projects", "Project completion"], ["utilization", "Team utilisation"], ["deliverables", "Deliverable throughput"], ["equipment", "Equipment usage"], ["leave", "Leave statistics"], ["kra", "KRA trends"], ["pack", "Department monthly pack"]] as const;
type Report = (typeof reports)[number][0];
const spans = { "1M": [30, "month"], "3M": [90, "3 months"], "6M": [180, "6 months"], "1Y": [365, "year"] } as const;
const definitions = [
  ["Logged hours", "Σ report_tasks.minutes for approved / auto-approved reports."], ["Utilization", "Logged hours ÷ (working days × 8h), per person / team / month."], ["Reporting consistency", "Days submitted on time ÷ working days expected (leave and holidays excluded)."],
  ["Weighted output", "Σ deliverable.weight for deliverables Delivered in the period, per owner."], ["On-time delivery", "Delivered ≤ due_date ÷ all Delivered that had a due date."], ["Project cycle time", "Approved → Completed, median by project type."],
  ["Equipment utilization", "Checked-out days ÷ available days, per item / category."], ["Stall rate", "Projects hitting AUTO-7 ÷ active projects."],
];
/** Each report is its own address, so Back steps through them. */
export default function AnalyticsPage({ path }: { path: string }) {
  const { d, me, go, modal } = useM();
  const [range, setRange] = useTab(Object.keys(spans) as (keyof typeof spans)[], "3M", "range");
  if (!can(me, "analytics.department")) return <Denied>Department analytics are for Team Leads and Admins.</Denied>;
  const asked = path.split("?")[0].split("/")[3], on: Report = reports.find(([key]) => key === asked)?.[0] ?? "productivity";
  const [days, name] = spans[range], from = addDays(d.today, -days), ids = teamIds(d, me).filter((id) => userOf(d, id).active), scope = me.role === "admin" ? d.users.filter((u) => u.active).map((u) => u.id) : ids;
  const hours = Math.round(scope.reduce((n, id) => n + hoursOf(d, id, from, d.today), 0)), sent = d.deliverables.filter((x) => scope.includes(x.owner) && x.status === "delivered" && x.done && x.done >= from);
  const filed = d.reports.filter((r) => scope.includes(r.user) && r.date >= from && r.status !== "draft").length, steady = Math.round(scope.reduce((n, id) => n + consistency(d, id, Math.min(days, 90)), 0) / Math.max(1, scope.length));
  const note = { projects: "Projects are the ones running in that time; the stall rate is as of today.", deliverables: "Deliverables are the ones due or delivered in that time.", equipment: "Checkouts, bookings and repairs are counted over the same time.", leave: "Leave is counted from the start of that time onward; upcoming absences look ahead from today.", kra: `KRAs follow the review cycle, so this report shows ${d.cycle.label} whatever the range.` }[on as string] ?? "The report below covers the same time.";
  return (
    <>
      <PageHero icon="chart" group="Insight" title="Analytics" tag="The numbers behind the work" live={<Live tone="info" still>Last {name} · {plural(scope.length, "person", "people")}</Live>}
        sub={<>Department reporting for the last {name}: {andList([<span key="a"><b>{hours.toLocaleString("en-IN")}h</b> logged</span>, <span key="b"><b>{plural(sent.length, "deliverable")}</b> delivered</span>, <span key="c"><b>{plural(filed, "report")}</b> submitted</span>])}. {note}</>}
        actions={<><Group label="Time range" on={range} set={setRange} options={(Object.keys(spans) as (keyof typeof spans)[]).map((key) => ({ key, label: key }))} />
          <B icon="info" onClick={() => modal(<Dialog plain title="Metric definitions" sub="How each number on the analytics pages is calculated."><div className={k("tbl-wrap")}><table className={k("matrix")}><thead><tr><th style={{ width: 180 }}>Metric</th><th>Definition</th></tr></thead><tbody>{definitions.map(([a, b]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td></tr>)}</tbody></table></div></Dialog>, "wide")}>Metric definitions</B>
          <B cls="primary" icon="download" onClick={() => modal(<ExportForm what="analytics" rows={scope.length} />)}>Export</B></>}
        kpis={[<Kpi key="a" label="Hours logged" value={<Num n={hours.toLocaleString("en-IN")} u="h" />} meta={`last ${name}`} />, <Kpi key="b" label="Delivered" value={sent.length} meta={`weighted ${sent.reduce((n, x) => n + x.weight, 0)}`} />, <Kpi key="c" label="Reports submitted" value={filed} meta="drafts excluded" />, <Kpi key="d" label="Avg consistency" value={<Num n={steady} u="%" />} meta={`per person, last ${Math.min(days, 90)} days`} />, <Kpi key="e" label="Shoots completed" value={d.shoots.filter((s) => s.status === "done" && s.date >= from && s.date <= d.today).length} meta={`last ${name}`} />]} />
      <Tabs on={on} set={(key) => go(`/media/analytics/${key}${range === "3M" ? "" : `?range=${range}`}`)} tabs={reports.map(([key, label]) => ({ key, label }))} />
      {{ productivity: <Productivity from={from} scope={scope} />, projects: <Projects from={from} />, utilization: <Utilisation from={from} scope={scope} />, deliverables: <Deliverables from={from} />, equipment: <GearAnalytics from={from} />, leave: <LeaveStats from={from} />, kra: <KraTrends />, pack: <Pack from={from} /> }[on]}
    </>
  );
}
function Productivity({ from, scope }: { from: string; scope: number[] }) {
  const { d, go } = useM();
  const rows = scope.map((id) => {
    const mine = d.deliverables.filter((x) => x.owner === id && x.done && x.done >= from), ids = new Set(d.reports.filter((r) => r.user === id && r.date >= from).map((r) => r.id));
    return { id, hours: hoursOf(d, id, from, d.today), done: mine.length, weight: mine.reduce((n, x) => n + x.weight, 0), tasks: d.tasks.filter((t) => ids.has(t.report)).length, steady: consistency(d, id, Math.min(daysBetween(from, d.today), 90)) };
  }).sort((a, b) => b.weight - a.weight);
  const ids = new Set(d.reports.filter((r) => scope.includes(r.user) && r.date >= from).map((r) => r.id));
  const cats = taskCategories.map((c) => ({ label: c.name, color: `var(--cat-${(c.id % 8) + 1})`, value: Math.round(d.tasks.filter((t) => t.category === c.id && ids.has(t.report)).reduce((n, t) => n + t.minutes, 0) / 60) })).filter((c) => c.value);
  const first = (id: number) => userOf(d, id).name.split(" ")[0].slice(0, 6);
  return (
    <>
      <div className={k("grid g2 sec")}>
        <Card title="Weighted output by person"><BarChart height={200} label="Weighted output by person" data={rows.map((r) => ({ label: userOf(d, r.id).name, short: first(r.id), value: r.weight }))} /></Card>
        <Card title="Hours by task category"><div className={k("f gap4 ac wrap")}><Donut data={cats} center={`${cats.reduce((n, c) => n + c.value, 0)}h`} centerSub="logged" label="Hours by task category" /><div style={{ flex: 1 }}><Legend items={cats.map((c) => ({ c: c.color, l: c.label }))} /></div></div></Card>
      </div>
      <Card title="Detail" body="flush" actions={<Chip>{fmt(from)} → {fmt(d.today)}</Chip>}>
        <TableWrap label="Productivity detail" head={<><th>Person</th><th>Capacity</th><th className={k("num")}>Hours</th><th className={k("num")}>Tasks</th><th className={k("num")}>Deliverables</th><th className={k("num")}>Weighted output</th><th className={k("num")}>Consistency</th></>}>
          {rows.map((r) => <tr key={r.id} className={k("click")} {...opens(() => go(`/media/team/${r.id}`))}><td><Who id={r.id} sub={null} /></td><td className={k("small")}>{capacityOf(d, r.id)}</td><td className={k("num")}>{r.hours.toFixed(0)}h</td><td className={k("num")}>{r.tasks}</td><td className={k("num")}>{r.done}</td><td className={k("num b")}>{r.weight}</td><td className={k("num")}>{r.steady}%</td></tr>)}
        </TableWrap>
      </Card>
    </>
  );
}
function Utilisation({ from, scope }: { from: string; scope: number[] }) {
  const { d, go } = useM();
  // Only the days the demo holds reports for can be compared with what was logged
  const start = d.reports.reduce((m, r) => (r.date < m ? r.date : m), d.today), since = start > from ? start : from;
  const working = Array.from({ length: daysBetween(since, d.today) }, (_, i) => addDays(since, i)).filter((x) => weekday(x) !== 0 && !isHoliday(d, x)).length;
  const rows = scope.map((id) => { const h = hoursOf(d, id, since, d.today); return { id, h, pct: Math.round((h / Math.max(1, working * 8)) * 100) }; }).sort((a, b) => b.pct - a.pct);
  const tone = (n: number) => (n > 105 ? "var(--danger)" : n < 50 ? "var(--warn)" : "var(--brand-500)");
  return (
    <>
      <div className={k("note mb4")}><b>Utilisation = logged hours ÷ (working days × 8h).</b> {working} working days in the window (Sundays and holidays excluded). Above 100% means more logged hours than working hours. Worth checking.</div>
      <Card title="Utilisation by person" cls="mb4"><BarChart height={200} unit="%" label="Utilisation by person" data={rows.map((r) => ({ label: userOf(d, r.id).name, short: userOf(d, r.id).name.split(" ")[0].slice(0, 6), value: r.pct, color: tone(r.pct) }))} /><Legend items={[{ c: "var(--brand-500)", l: "50–105% healthy" }, { c: "var(--danger)", l: ">105% overloaded" }, { c: "var(--warn)", l: "<50% check in privately" }]} /></Card>
      <Card body="flush"><TableWrap label="Utilisation" head={<><th>Person</th><th className={k("num")}>Logged</th><th className={k("num")}>Capacity</th><th style={{ width: 200 }}>Utilisation</th><th className={k("num")}>Load index</th></>}>
        {rows.map((r) => { const w = workload(d, r.id); return <tr key={r.id} className={k("click")} {...opens(() => go(`/media/team/${r.id}`))}><td><Who id={r.id} sub={presence(d, r.id) === "leave" ? "On leave today" : null} /></td><td className={k("num")}>{r.h.toFixed(0)}h</td><td className={k("num")}>{working * 8}h</td><td><div className={k("f ac gap2")}><Bar pct={r.pct} cls={r.pct > 105 ? "danger" : r.pct < 50 ? "warn" : ""} /><span className={k("xsmall b")}>{r.pct}%</span></div></td><td className={k("num")} style={w.over ? { color: "var(--danger)", fontWeight: 700 } : undefined}>{w.load}%</td></tr>; })}
      </TableWrap></Card>
    </>
  );
}
