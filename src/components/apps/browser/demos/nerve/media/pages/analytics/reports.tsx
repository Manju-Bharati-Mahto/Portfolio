"use client";

import { addDays, daysBetween } from "@/lib/demos/dates";
import { closeBlockers, dtypeOf, fmt, hoursOf, plural, projectHours, projectOf, projectProgress, shortDate, typeOf, userOf } from "@/lib/demos/nerve-media";
import { dayTypes, deliverableTypes, delivStatus, leaveStatus, projectTypes, projStatus, type DelivStatus, type LeaveStatus } from "@/lib/demos/nerve-media-config";
import type { MediaCore, Project } from "@/lib/demos/nerve-media-types";
import { BarChart, Donut, Legend } from "../../charts";
import { ExportForm } from "../../forms";
import { k, useM } from "../../media-context";
import { B, Card, Chip, Empty, Kpi, Num, opens, Pill, TableWrap, Who } from "../../ui";
import { unitName } from "../projects";

const running = (d: MediaCore, from: string) => d.projects.filter((p) => p.start <= d.today && p.end >= from);
const closed = (p: Project) => ["delivered", "completed", "archived"].includes(p.status);
const middle = (list: number[]) => { const s = [...list].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };
/** In production, with nothing logged and nothing moved for a week */
const idle = (d: MediaCore) => d.projects.filter((p) => p.status === "in_production" && closeBlockers(d, p.id).length && !d.tasks.some((t) => t.project === p.id && (d.reports.find((r) => r.id === t.report)?.date ?? "") >= addDays(d.today, -7)));

export function Projects({ from }: { from: string }) {
  const { d, go } = useM();
  const list = running(d, from), types = projectTypes.map((t) => { const of = list.filter((p) => p.type === t.id); return { t, count: of.length, median: middle(of.filter(closed).map((p) => daysBetween(p.start, p.end)).filter((n) => n > 0)) }; });
  const done = d.deliverables.filter((x) => x.done && x.done >= from), onTime = done.filter((x) => x.done! <= x.due).length, making = d.projects.filter((p) => p.status === "in_production").length, stuck = idle(d).length, medians = types.filter((t) => t.median), any = types.filter((t) => t.count);
  return (
    <>
      <div className={k("grid g4 sec")}>
        <Kpi label="Projects" value={list.length} meta={`${list.filter((p) => ["planning", "in_production", "in_review"].includes(p.status)).length} active · ${d.projects.length} all time`} />
        <Kpi label="On-time delivery" value={done.length ? <Num n={Math.round((onTime / done.length) * 100)} u="%" /> : "—"} meta={done.length ? `${onTime} of ${done.length} delivered by the due date` : "nothing delivered in this period"} />
        <Kpi label="Stall rate" value={<Num n={making ? Math.round((stuck / making) * 100) : 0} u="%" />} meta={`${stuck} of ${making} in production idle today`} />
        <Kpi label="Median cycle time" value={medians.length ? <Num n={Math.round(medians.reduce((n, t) => n + t.median, 0) / medians.length)} u=" days" /> : "—"} meta="start to end date, finished projects" />
      </div>
      <div className={k("grid g2 sec")}>
        <Card title="Projects by type"><div className={k("f gap4 ac wrap")}><Donut data={any.map((t) => ({ label: t.t.name, value: t.count, color: t.t.color }))} center={String(list.length)} centerSub="projects" label="Projects by type" /><div style={{ flex: 1 }}><Legend items={any.map((t) => ({ c: t.t.color, l: `${t.t.name} (${t.count})` }))} /></div></div></Card>
        <Card title="Median cycle time by type">{medians.length ? <BarChart height={190} unit=" days" label="Median cycle time by type" data={medians.map((t) => ({ label: t.t.name, short: t.t.name.split(" ")[0], value: t.median, color: t.t.color }))} /> : <Empty pad={24}>No project in this period has finished yet.</Empty>}</Card>
      </div>
      <Card title="Per-project detail" body="flush"><TableWrap label="Per-project detail" head={<><th>Project</th><th>Type</th><th>Status</th><th className={k("num")}>Progress</th><th className={k("num")}>Deliverables</th><th className={k("num")}>Hours</th><th className={k("num")}>Span</th><th className={k("num")}>Crew</th></>}>
        {list.map((p) => { const ds = d.deliverables.filter((x) => x.project === p.id); return <tr key={p.id} className={k("click")} {...opens(() => go(`/media/projects/${p.id}`))}><td><div className={k("t-main")}>{p.name}</div><div className={k("t-sub code")}>{p.code}</div></td><td className={k("small")}>{typeOf(p.type).name}</td><td><Pill s={projStatus[p.status]} /></td><td className={k("num")}>{projectProgress(d, p.id)}%</td><td className={k("num")}>{ds.filter((x) => x.status === "delivered").length}/{ds.length}</td><td className={k("num")}>{projectHours(d, p.id).toFixed(0)}h</td><td className={k("num")}>{daysBetween(p.start, p.end)}d</td><td className={k("num")}>{p.crew.length}</td></tr>; })}
        {!list.length && <tr><td colSpan={8} className={k("tbl-empty")}>No project ran in this period.</td></tr>}
      </TableWrap></Card>
    </>
  );
}
const statusColor: Record<DelivStatus, string> = { not_started: "var(--cat-8)", in_progress: "var(--info)", in_review: "var(--warn)", changes_requested: "var(--danger)", approved: "var(--brand-400)", delivered: "var(--success)", not_required: "var(--border)", cancelled: "var(--border-strong)" };
export function Deliverables({ from }: { from: string }) {
  const { d } = useM();
  const inside = (day: string) => day >= from && day <= d.today, list = d.deliverables.filter((x) => inside(x.done ?? x.due)), none = <Empty pad={24}>Nothing was due or delivered in this period.</Empty>;
  const types = deliverableTypes.map((t) => ({ label: t.name, short: t.name.split(" ")[0], value: list.filter((x) => x.type === t.id).length })).filter((x) => x.value);
  const states = (Object.keys(delivStatus) as DelivStatus[]).map((s) => ({ label: delivStatus[s].l, value: list.filter((x) => x.status === s).length, color: statusColor[s] })).filter((x) => x.value);
  const byUnit = count(list.map((x) => unitName(projectOf(d, x.project)?.unit ?? 0))).slice(0, 8), weeks = Math.ceil(daysBetween(from, d.today) / 7);
  return (
    <>
      <div className={k("grid g3 sec")}>
        <Card title="By type">{list.length ? <BarChart label="Deliverables by type" data={types} /> : none}</Card>
        <Card title="By status">{list.length ? <div className={k("f gap3 ac wrap")}><Donut size={140} data={states} center={String(list.length)} centerSub="deliverables" label="Deliverables by status" /><div style={{ flex: 1 }}><Legend items={states.map((s) => ({ c: s.color, l: `${s.label} (${s.value})` }))} /></div></div> : none}</Card>
        <Card title="By academic unit">{list.length ? <BarChart label="Deliverables by academic unit" data={byUnit} /> : none}</Card>
      </div>
      <Card title="Throughput" sub="Delivered per week"><BarChart time label="Delivered per week" data={Array.from({ length: weeks }, (_, i) => { const end = addDays(d.today, -(weeks - 1 - i) * 7), start = addDays(end, -6); return { label: `Week of ${fmt(start)}`, short: shortDate(start), value: d.deliverables.filter((x) => x.done && x.done >= start && x.done <= end).length }; })} /></Card>
    </>
  );
}
const count = (names: string[]) => Object.entries(names.reduce<Record<string, number>>((m, n) => ({ ...m, [n]: (m[n] ?? 0) + 1 }), {})).map(([label, value]) => ({ label, short: label.split(" ")[0].slice(0, 9), value })).sort((a, b) => b.value - a.value);

export function LeaveStats({ from }: { from: string }) {
  const { d } = useM();
  const list = d.leaves.filter((l) => l.to >= from), next = d.leaves.filter((l) => l.status === "approved" && l.to >= d.today).sort((a, b) => a.from.localeCompare(b.from)), hit = list.filter((l) => l.project && ["pending", "approved"].includes(l.status));
  const color: Partial<Record<LeaveStatus, string>> = { approved: "var(--success)", pending: "var(--warn)", rejected: "var(--danger)", cancelled: "var(--border-strong)" }, states = (Object.keys(color) as LeaveStatus[]).map((s) => ({ label: leaveStatus[s].l, color: color[s]!, value: list.filter((l) => l.status === s).length })).filter((x) => x.value);
  return (
    <>
      <div className={k("grid g2 sec")}>
        <Card title="Requests by status">{states.length ? <div className={k("f gap4 ac wrap")}><Donut data={states} center={String(list.length)} centerSub="requests" label="Leave requests by status" /><div style={{ flex: 1 }}><Legend items={states.map((s) => ({ c: s.color, l: `${s.label} (${s.value})` }))} /></div></div> : <Empty pad={24}>No leave in this period.</Empty>}</Card>
        <Card title="Upcoming absences" body="flush" actions={<Chip>{next.length}</Chip>}><TableWrap label="Upcoming absences" head={<><th>Person</th><th>Dates</th><th>Duration</th></>}>{next.slice(0, 8).map((l) => <tr key={l.id}><td><Who id={l.user} sub={null} /></td><td className={k("small")}>{fmt(l.from)} → {fmt(l.to)}</td><td className={k("small mut")}>{dayTypes[l.day]}</td></tr>)}{!next.length && <tr><td colSpan={3} className={k("tbl-empty")}>No upcoming approved leave.</td></tr>}</TableWrap></Card>
      </div>
      <Card title="Production impact" cls="sec" body="flush" actions={<Chip>{hit.length} flagged</Chip>} foot="Leave and holiday calendars feed availability and suppress report expectations.">
        <TableWrap label="Production impact" head={<><th>Person</th><th>Dates</th><th>Affected project</th><th>Replacement</th><th>Status</th></>}>{hit.map((l) => <tr key={l.id}><td><Who id={l.user} sub={null} /></td><td className={k("small")}>{fmt(l.from)} → {fmt(l.to)}</td><td className={k("small")}>{projectOf(d, l.project!)?.name}</td><td className={k("small mut")}>{l.cover ? userOf(d, l.cover).name : "None assigned"}</td><td><Pill s={leaveStatus[l.status]} /></td></tr>)}{!hit.length && <tr><td colSpan={5} className={k("tbl-empty")}>No leave in this period is flagged against a project.</td></tr>}</TableWrap>
      </Card>
    </>
  );
}
export function KraTrends() {
  const { d } = useM();
  const left = daysBetween(d.today, d.cycle.to), auto = d.kras.filter((x) => x.auto).length;
  return (
    <>
      <div className={k("grid g4 sec")}>
        <Kpi txt label="Cycle" value={<span style={{ fontSize: 17, lineHeight: 1.35, display: "block", paddingTop: 6 }}>{d.cycle.label}</span>} meta={left >= 0 ? `${plural(left, "day")} left` : `ended ${fmt(d.cycle.to)}`} />
        <Kpi label="People with KRAs" value={new Set(d.kras.map((x) => x.user)).size} meta={`of ${plural(d.users.filter((u) => u.active).length, "active person", "active people")}`} />
        <Kpi label="Measured automatically" value={auto} meta={`of ${plural(d.kras.length, "KRA")} in this cycle`} /><Kpi label="Self reviews done" value={d.kras.filter((x) => x.self !== undefined).length} meta={plural(d.kras.filter((x) => x.lead !== undefined).length, "manager review")} />
      </div>
      <Card title="KRA items" sub={d.cycle.label} body="flush"><TableWrap cls="m-cards" label="KRA items" head={<><th>Person</th><th>KRA</th><th>Source</th><th>Target</th><th className={k("num")}>Weight</th></>}>{d.kras.map((x) => <tr key={x.id}><td data-m="title"><Who id={x.user} sub={null} /></td><td className={k("t-main")}>{x.title}</td><td>{x.auto ? <Chip cls="sel" title="Measured by the app">Auto</Chip> : <Chip>Manual</Chip>}</td><td data-m="meta" className={k("small mut")}>{x.target}</td><td data-m="aside" className={k("num b")}>{x.weight}%</td></tr>)}</TableWrap></Card>
    </>
  );
}
export function Pack({ from }: { from: string }) {
  const { d, modal } = useM();
  const people = d.users.filter((u) => u.active), inside = (day = "") => day >= from && day <= d.today, hours = people.reduce((n, u) => n + hoursOf(d, u.id, from, d.today), 0), sent = d.deliverables.filter((x) => x.status === "delivered" && inside(x.done)), list = running(d, from);
  const live = list.filter((p) => ["in_production", "in_review", "delivered", "completed"].includes(p.status)).length, out = projectTypes.map((t) => ({ label: t.name, short: t.name.split(" ")[0], color: t.color, value: sent.filter((x) => projectOf(d, x.project)?.type === t.id).length })).filter((x) => x.value);
  const open = () => modal(<ExportForm what="the monthly pack" rows={list.length} />);
  return (
    <>
      <div className={k("note mb4")}>Computed from live data for the period shown. Download it as PDF or XLSX for leadership.</div>
      <div className={k("grid g4 sec")}>
        <Kpi label="Total hours logged" value={<Num n={Math.round(hours).toLocaleString("en-IN")} u="h" />} meta={plural(people.length, "person", "people")} /><Kpi label="Deliverables shipped" value={sent.length} meta={`weighted ${sent.reduce((n, x) => n + x.weight, 0)}`} />
        <Kpi label="Shoots completed" value={d.shoots.filter((s) => s.status === "done" && inside(s.date)).length} meta={`${d.shoots.filter((s) => s.date >= d.today && s.status === "planned").length} scheduled ahead`} /><Kpi label="Projects delivered" value={list.filter((p) => ["delivered", "completed"].includes(p.status) && inside(p.end)).length} meta={`${d.projects.filter((p) => p.status === "in_production").length} in production now`} />
      </div>
      <Card cls="mb4" body="pad"><b>Summary</b><p className={k("small mt2")}>In the {daysBetween(from, d.today)} days to {fmt(d.today)}, the department logged <b>{hours.toFixed(0)} hours</b> across {plural(live, "live project")} and shipped <b>{plural(sent.length, "deliverable")}</b>. Most common: {count(sent.map((x) => dtypeOf(x.type).name))[0]?.label ?? "nothing yet"}.</p></Card>
      <div className={k("grid g2 sec")}>
        <Card title="Output by project type">{out.length ? <BarChart height={190} label="Output by project type" data={out} /> : <Empty pad={24}>Nothing was delivered in this period.</Empty>}</Card>
        <Card title="Faculties served">{list.length ? <BarChart height={190} label="Projects by academic unit" data={count(list.map((p) => unitName(p.unit)))} /> : <Empty pad={24}>No project ran in this period.</Empty>}</Card>
      </div>
      <div className={k("f gap2")}><B cls="primary" icon="download" onClick={open}>Download pack (PDF)</B><B icon="download" onClick={open}>XLSX</B></div>
    </>
  );
}
