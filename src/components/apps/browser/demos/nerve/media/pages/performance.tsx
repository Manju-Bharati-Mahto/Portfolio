"use client";

import { capacityOf, consistency, monthOf, plural, shortName, snapshots, teamIds, reviews, userOf, type Snapshot } from "@/lib/demos/nerve-media";
import { BarChart, Legend, LineChart, Spark } from "../charts";
import { ExportForm } from "../forms";
import { k, useM, useTab } from "../media-context";
import { andList, B, Card, Chip, Kpi, Live, Num, opens, PageHero, TableWrap, Tabs, Tag, Who } from "../ui";

type Figure = "hours" | "tasks" | "done" | "weighted" | "onTime" | "consistency" | "projects";
const metrics: [string, Figure, string][] = [["Hours logged", "hours", "h"], ["Tasks logged", "tasks", ""], ["Deliverables completed", "done", ""], ["Weighted output", "weighted", ""], ["On-time delivery", "onTime", "%"], ["Reporting consistency", "consistency", "%"], ["Projects touched", "projects", ""]];
const Change = ({ now, was, pct }: { now: number; was: number; pct?: boolean }) => { const v = pct ? (was ? Math.round(((now - was) / was) * 100) : 0) : now - was; return <span className={k(`delta ${v > 0 ? "up" : v < 0 ? "dn" : "flat"}`)}>{v > 0 ? "▲" : v < 0 ? "▼" : "—"} {Math.abs(v)}{pct && "%"}</span>; };
const points = (list: Snapshot[], of: (s: Snapshot) => number) => list.map((s) => ({ label: monthOf(s.month), short: monthOf(s.month).slice(0, 3), value: of(s) }));

export default function PerformancePage() {
  const { d, me, modal } = useM();
  const team = reviews(me), scope = teamIds(d, me);
  const [tab, setTab] = useTab(team ? (["me", "team", "compare"] as const) : (["me"] as const));
  const list = snapshots(d, me.id), last = list[11], was = list[10], all = Math.round(scope.reduce((n, id) => n + consistency(d, id), 0) / Math.max(1, scope.length));
  const meta = (f: Figure) => <><Change now={last[f]} was={was[f]} /> vs last month</>;
  return (
    <>
      <PageHero icon="trend" group="Insight" title="Performance" tag="Growth, made visible" live={<Live tone="info">{monthOf(last.month)} snapshot · open</Live>}
        sub={<>Monthly snapshots, computed from your logged work and frozen when the month closes. Latest: {andList([<><b>{last.onTime}%</b> on time</>, <><b>{last.consistency}%</b> reporting consistency</>, <><b>{plural(last.projects, "project")}</b> touched this month</>])}.</>}
        actions={<B icon="download" onClick={() => modal(<ExportForm what="performance" rows={(team ? scope.length : 1) * 12} />)}>Export</B>}
        kpis={[<Kpi key="a" label="On-time delivery" value={<Num n={last.onTime} u="%" />} meta={meta("onTime")} />, <Kpi key="b" label="Reporting consistency" value={<Num n={last.consistency} u="%" />} meta={meta("consistency")} />, <Kpi key="c" label="Projects touched" value={last.projects} meta={meta("projects")} />, <Kpi key="d" label="Snapshots" value={list.length} meta="months on record" />, ...(team ? [<Kpi key="e" label="Team consistency" value={<Num n={all} u="%" />} meta={`${plural(scope.length, "person", "people")}, last 30 days`} onClick={() => setTab("team")} />] : [])]} />
      <Tabs on={tab} set={setTab} tabs={[{ key: "me", label: "My snapshots" }, ...(team ? [{ key: "team" as const, label: "Team", count: scope.length }, { key: "compare" as const, label: "Comparison" }] : [])]} />
      {tab === "me" ? <Mine user={me.id} /> : tab === "team" ? <Team scope={scope} /> : <Compare scope={scope} />}
    </>
  );
}

/** One person's year: also shown on their page in Team. */
export function Mine({ user }: { user: number }) {
  const { d } = useM();
  const list = snapshots(d, user), last = list[11], was = list[10], notes = d.kras.filter((x) => x.user === user && x.leadNote);
  return (
    <>
      <div className={k("grid g4 sec")}>{metrics.slice(0, 4).map(([l, f, u]) => <div key={f} className={k("stat")}><span className={k("stat-main")}><span className={k("stat-label")}>{l}</span><span className={k("stat-val")}><Num n={last[f]} u={u} /></span><span className={k("stat-meta")}><Change pct now={last[f]} was={was[f]} /> <Spark values={list.slice(-8).map((s) => s[f])} /></span></span></div>)}</div>
      <div className={k("grid g2 sec")}>
        <Card title="12-month trends"><LineChart height={200} label="Hours logged and weighted output by month" unit="h" series={[{ name: "Hours logged", color: "var(--brand-500)", data: points(list, (s) => s.hours) }, { name: "Weighted output", color: "var(--cat-1)", data: points(list, (s) => s.weighted * 4) }]} /><Legend items={[{ c: "var(--brand-500)", l: "Hours logged" }, { c: "var(--cat-1)", l: "Weighted output (×4 for scale)" }]} /></Card>
        <Card title="Quality metrics"><LineChart height={200} label="On-time delivery and reporting consistency by month" unit="%" series={[{ name: "On-time delivery", color: "var(--success)", data: points(list, (s) => s.onTime) }, { name: "Reporting consistency", color: "var(--info)", data: points(list, (s) => s.consistency) }]} /><Legend items={[{ c: "var(--success)", l: "On-time delivery %" }, { c: "var(--info)", l: "Reporting consistency %" }]} /></Card>
      </div>
      <Card title="Snapshot ledger" actions={<Chip>immutable after month close</Chip>} body="flush" foot="Snapshots are recalculated on the 1st of each month.">
        <TableWrap label="Monthly snapshots" head={<><th>Month</th>{metrics.map(([l]) => <th key={l} className={k("num")}>{l}</th>)}<th>State</th></>}>{[...list].reverse().map((s) => <tr key={s.month}><td className={k("t-main nowrap")}>{monthOf(s.month)}</td>{metrics.map(([, f, u]) => <td key={f} className={k("num")}>{s[f]}{u}</td>)}<td>{s.open ? <Tag tone="warn" mark="◔">Open</Tag> : <Tag tone="neutral" mark="lock">Closed</Tag>}</td></tr>)}</TableWrap>
      </Card>
      <Card title="Manager notes" cls="mt4">{notes.length ? <>{notes.map((x) => <div key={x.id} className={k("note mb3")}><b>{shortName(userOf(d, 1).name)}</b> <span className={k("mut")}>on {x.title}</span><div className={k("mt1")}>{x.leadNote}</div></div>)}<div className={k("small mut3")}>These are the comments your manager left in your KRA reviews.</div></> : <p className={k("small mut")}>No manager notes yet. When your manager reviews your KRAs, their comments appear here.</p>}</Card>
    </>
  );
}
function Team({ scope }: { scope: number[] }) {
  const { d, go } = useM();
  return (
    <Card title={`Team snapshots: ${monthOf(d.today)}`} body="flush"><TableWrap label="Team snapshots" head={<><th>Person</th><th>Capacity</th><th className={k("num")}>Hours</th><th className={k("num")}>Deliverables</th><th className={k("num")}>Weighted</th><th className={k("num")}>On-time</th><th className={k("num")}>Consistency</th><th>Trend</th></>}>
      {scope.map((id) => { const list = snapshots(d, id), s = list[11]; return <tr key={id} className={k("click")} {...opens(() => go(`/media/team/${id}`))}><td><Who id={id} /></td><td className={k("small")}>{capacityOf(d, id)}</td><td className={k("num")}>{s.hours}h</td><td className={k("num")}>{s.done}</td><td className={k("num b")}>{s.weighted}</td><td className={k("num")}>{s.onTime}%</td><td className={k("num")} style={s.consistency < 85 ? { color: "var(--danger)" } : undefined}>{s.consistency}%</td><td><Spark values={list.slice(-8).map((x) => x.weighted)} /></td></tr>; })}
    </TableWrap></Card>
  );
}
function Compare({ scope }: { scope: number[] }) {
  const { d } = useM();
  const groups = scope.reduce<Record<string, number[]>>((g, id) => { (g[capacityOf(d, id)] ??= []).push(id); return g; }, {});
  const bars = (ids: number[], f: "weighted" | "hours", color?: string) => ids.map((id) => ({ label: userOf(d, id).name, short: userOf(d, id).name.split(" ")[0], value: snapshots(d, id)[11][f], color }));
  return (
    <>
      <div className={k("note mb4")}>People are compared only with others in the same role, using weighted output as well as hours.</div>
      {Object.entries(groups).map(([role, ids]) => <div key={role} className={k("sec")}><div className={k("sec-head")}><span className={k("sec-title")}>{role}</span><Chip>{plural(ids.length, "person", "people")}</Chip></div><div className={k("grid g2")}><Card title="Weighted output"><BarChart height={160} label={`Weighted output, ${role}`} data={bars(ids, "weighted")} /></Card><Card title="Hours logged"><BarChart height={160} unit="h" label={`Hours logged, ${role}`} data={bars(ids, "hours", "var(--cat-8)")} /></Card></div></div>)}
    </>
  );
}
