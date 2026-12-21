"use client";

import { addDays, daysBetween } from "@/lib/demos/dates";
import { reviewReport } from "@/lib/demos/nerve-media-actions";
import { reportStatus } from "@/lib/demos/nerve-media-config";
import { consistency, DAYS, expectsReport, flagReason, fmt, fmtLong, hm, hoursOf, minutesOf, pendingToday, plural, projectOf, reportFor, reviewQueue, sentIn, snapshots, tasksOf, teamIds, userOf, visibleReports, weekday } from "@/lib/demos/nerve-media";
import type { Report } from "@/lib/demos/nerve-media-types";
import { BarChart, Legend, Spark } from "../charts";
import { ReportDrawer } from "../drawers";
import { ReturnReport, SubmitReport, TaskForm } from "../forms";
import { k, useM, useTab } from "../media-context";
import { ReportCard, ReportPill } from "../parts";
import { Age, B, Card, Chip, Empty, Kpi, Live, Num, opens, PageHero, Ring, TableWrap, Tabs, Who } from "../ui";

type Tab = "mine" | "queue" | "team" | "compliance";
export default function ReportsPage() {
  const { d, me, modal } = useM();
  const crew = me.role === "employee" || me.role === "coordinator";
  const [tab, setTab] = useTab<Tab>(crew ? ["mine"] : ["mine", "queue", "team", "compliance"], crew ? "mine" : "queue");
  const today = reportFor(d, me.id, d.today), tasks = today ? tasksOf(d, today.id) : [], mins = minutesOf(tasks), sent = sentIn(today);
  const queue = reviewQueue(d, me).length, yet = crew ? 0 : pendingToday(d, me).length, cons = consistency(d, me.id), state = today ? reportStatus[today.status].l : "Not started";
  const own = d.reports.filter((r) => r.user === me.id);
  return (
    <>
      <PageHero icon="clipboard" group="Production" title="Daily Reports" tag="What the day really held"
        live={!crew && queue ? <Live tone="warn">{queue} waiting for review</Live> : !crew && yet ? <Live tone="info">{yet} yet to report today</Live> : sent ? <Live still>Your report is in</Live> : <Live tone="info">{plural(tasks.length, "task")} logged today</Live>}
        sub={<>Your day’s task log becomes your report. Submit once a day; unflagged reports approve automatically after 48 hours. Today you have <b>{plural(tasks.length, "task")}</b> and <b>{hm(mins)}</b> logged, report <b>{state.toLowerCase()}</b>.</>}
        actions={<><B icon="plus" onClick={() => modal(<TaskForm />, "wide")}>Log task <span className={k("kbd")}>L</span></B><B cls="primary" icon="send" onClick={() => modal(<SubmitReport />, "wide")}>Submit today’s report</B></>}
        kpis={crew
          ? [<Kpi key="a" label="Tasks today" value={tasks.length} meta={`${hm(mins)} logged`} />, <Kpi key="b" label="Today’s report" txt value={state} tone={today?.status === "returned" ? "alert" : ""} onClick={() => setTab("mine")} />, <Kpi key="c" label="Returned to you" value={own.filter((r) => r.status === "returned").length} tone={own.some((r) => r.status === "returned") ? "alert" : ""} meta="needs a fix" onClick={() => setTab("mine")} />, <Kpi key="d" label="Consistency (30d)" value={<Num n={cons} u="%" />} meta="holidays and leave excluded" />]
          : [<Kpi key="a" label="Review queue" value={queue} tone={queue ? "alert" : ""} meta="flagged, returned or edited" onClick={() => setTab("queue")} />, <Kpi key="b" label="Yet to report" value={yet} meta="expected today" onClick={() => setTab("team")} />, <Kpi key="c" label="My tasks today" value={tasks.length} meta={`${hm(mins)} logged`} onClick={() => setTab("mine")} />, <Kpi key="d" label="My consistency (30d)" value={<Num n={cons} u="%" />} meta="holidays and leave excluded" />]} />
      <Tabs on={tab} set={setTab} tabs={[{ key: "mine", label: "My reports", count: own.length }, ...(crew ? [] : [{ key: "queue" as const, label: "Review queue", count: queue }, { key: "team" as const, label: "Team calendar", count: teamIds(d, me).length }, { key: "compliance" as const, label: "Compliance" }])]} />
      {tab === "mine" ? <Mine own={own} /> : tab === "queue" ? <Queue /> : tab === "team" ? <TeamGrid /> : <Compliance />}
    </>
  );
}

function Mine({ own }: { own: Report[] }) {
  const { d, me, modal, drawer } = useM();
  const today = own.find((r) => r.date === d.today), month = addDays(d.today, -30);
  const line = (label: string, value: string | number) => <div className={k("between")}><span className={k("small mut")}>{label}</span><b>{value}</b></div>;
  return (
    <div className={k("grid g21")}>
      <div style={{ minWidth: 0 }}>
        {today ? <ReportCard r={today} editable /> : <Card cls="mb4"><div className={k("empty")}><div className={k("e-ico")}>✎</div><h4>No tasks logged today</h4><p>Log the task while you are doing it. The report assembles itself.</p><B cls="primary" onClick={() => modal(<TaskForm />, "wide")}>＋ Log your first task</B></div></Card>}
        <Card title="Report history" body="flush">
          <TableWrap label="Report history" cls="m-cards" head={<><th>Date</th><th>Tasks</th><th>Hours</th><th className={k("hide-sm")}>Projects</th><th>Status</th><th className={k("num")}>Editing</th></>}>
            {[...own].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map((r) => {
              const tasks = tasksOf(d, r.id), ids = [...new Set(tasks.map((t) => t.project))];
              return <tr key={r.id} className={k("click")} {...opens(() => drawer(<ReportDrawer id={r.id} />))}>
                <td data-m="title"><div className={k("t-main")}>{fmt(r.date)}</div><div className={k("t-sub")}>{DAYS[weekday(r.date)]}{r.late && <> · <span style={{ color: "var(--warn)" }}>late</span></>}</div></td><td data-m="hide">{tasks.length}</td><td data-m="hide">{hm(minutesOf(tasks))}</td>
                <td className={k("hide-sm")}>{ids.slice(0, 2).map((id) => <span key={id} className={k("tag")} style={{ marginRight: 4 }}>{projectOf(d, id)?.name.slice(0, 22)}</span>)}{ids.length > 2 && `+${ids.length - 2}`}</td><td data-m="aside"><ReportPill r={r} /></td>
                <td className={k("num")} data-m="meta"><span className={k("m-only")}>{plural(tasks.length, "task")} · {hm(minutesOf(tasks))} · </span>{daysBetween(r.date, d.today) <= 1 ? <Chip title="Editing a submitted report sends it back for re-review">editable</Chip> : <Chip title="Backfill window closed. Ask a Team Lead to unlock">🔒 locked</Chip>}</td></tr>;
            })}
            {!own.length && <tr><td colSpan={6} className={k("tbl-empty")}>No reports yet.</td></tr>}
          </TableWrap>
        </Card>
      </div>
      <div className={k("fc gap4")}><Card title="My compliance"><div className={k("f ac gap4 mb4")}><Ring pct={consistency(d, me.id)} label="30-day" title={`30-day reporting consistency: ${consistency(d, me.id)}%`} /><div className={k("fc gap2")} style={{ flex: 1 }}>{line("Hours (30d)", `${hoursOf(d, me.id, month, d.today).toFixed(0)}h`)}{line("Reports (30d)", own.filter((r) => r.date >= month).length)}{line("Late submissions", own.filter((r) => r.late).length)}{line("Flagged (all time)", own.filter((r) => r.flag).length)}</div></div><div className={k("note")}>Holidays and approved leave don’t count against you.</div></Card></div>
    </div>
  );
}

function Queue() {
  const { d, me, change, drawer, modal, say } = useM();
  const list = visibleReports(d, me).filter((r) => ["flagged", "submitted", "returned"].includes(r.status)).map((r) => ({ r, age: daysBetween(r.date, d.today) })).sort((a, b) => b.age - a.age);
  const of = (test: (r: Report) => boolean) => list.filter((x) => test(x.r));
  const flagged = of((r) => r.status === "flagged"), edited = of((r) => r.status === "submitted" && !!r.edited), back = of((r) => r.status === "returned");
  const approve = (r: Report) => change((now) => reviewReport(now, me, r.id, "approved"), "Report approved.", { kind: "approve", what: `approved ${userOf(d, r.user).name}’s report for ${fmt(r.date)}` });
  const all = () => flagged.length ? change((now) => flagged.reduce((x, f) => ({ ...x, ...reviewReport(x, me, f.r.id, "approved") }), now), `${plural(flagged.length, "flagged report")} approved.`, { kind: "approve", what: `approved ${plural(flagged.length, "flagged report")}` }) : say("No flagged reports.");
  const stat = (label: string, value: number, meta: string) => <div className={k("stat")}><span className={k("stat-main")}><span className={k("stat-label")}>{label}</span><span className={k("stat-val")}>{value}</span><span className={k("stat-meta")}>{meta}</span></span></div>;
  return (
    <>
      <div className={k("note mb4")}><b>You review the exceptions.</b> Reports approve automatically after 48 hours unless a rule flags them, a lead flags them, or they fall in the 10% random sample.</div>
      <div className={k("grid g4 sec")}>{stat("Flagged, need you", flagged.length, `oldest ${flagged[0]?.age ?? 0}d`)}{stat("Edited, need re-review", edited.length, edited.length ? "approval invalidated" : "none")}{stat("Submitted, auto-approving", of((r) => r.status === "submitted" && !r.edited).length, "no action required")}{stat("Returned, awaiting resubmit", back.length, "with the author")}</div>
      <Card title="Queue" body="flush" actions={<B cls="xs" onClick={all}>Approve all flagged</B>}>
        <TableWrap label="Review queue" cls="m-cards" head={<><th>Person</th><th>Date</th><th>Hours</th><th>Flag reason</th><th>Status</th><th className={k("num")}>Actions</th></>}>
          {list.map(({ r, age }) => { const mins = hm(minutesOf(tasksOf(d, r.id))), why = r.flag ?? (r.status === "flagged" ? flagReason(tasksOf(d, r.id)) : null); return <tr key={r.id}>
            <td data-m="title"><Who id={r.user} /></td><td className={k("nowrap")} data-m="meta"><span className={k("m-only")}>{DAYS[weekday(r.date)]} </span>{fmt(r.date)} <Age days={age} /><span className={k("m-only")}> · {mins}</span></td><td data-m="hide">{mins}</td>
            <td className={k("small")} data-m={why ? undefined : "hide"}>{why ?? <span className={k("mut3")}>—</span>}</td><td data-m="aside"><ReportPill r={r} /></td>
            <td className={k("num nowrap")} data-m="actions"><B cls="xs" onClick={() => drawer(<ReportDrawer id={r.id} />)}>Open</B>{r.status === "flagged" && <> <B cls="xs primary" onClick={() => approve(r)}>Approve</B> <B cls="xs" onClick={() => modal(<ReturnReport id={r.id} />)}>Return</B></>}</td></tr>; })}
          {!list.length && <tr><td colSpan={6} className={k("tbl-empty")}>No reports need review.</td></tr>}
        </TableWrap>
      </Card>
    </>
  );
}

function TeamGrid() {
  const { d, me, drawer } = useM();
  const days = Array.from({ length: 14 }, (_, i) => addDays(d.today, i - 13));
  return (
    <Card title="Team submission grid: last 14 days" body="flush" foot="● on time · ◑ late (accepted, permanently marked) · ◔ draft · ⚑ flagged · ✕ missing · · not expected">
      <TableWrap label="Reports by person and day" cls="dense" head={<><th style={{ minWidth: 170 }}>Person</th>{days.map((x) => <th key={x} className={k("num")} title={fmtLong(x)}>{Number(x.slice(8))}</th>)}<th className={k("num")}>Consistency</th></>}>
        {teamIds(d, me).map((id) => <tr key={id}><td><Who id={id} sub={null} /></td>{days.map((x) => {
          const r = reportFor(d, id, x), say = !expectsReport(d, id, x) ? ["No report expected: leave/holiday/Sunday", "·", "var(--text-3)"] : !r ? (x === d.today ? ["Not in yet", "◔", "var(--text-3)"] : ["Missing", "✕", "var(--danger)"]) : r.status === "draft" ? ["Draft", "◔", "var(--warn)"] : r.status === "flagged" ? ["Flagged", "⚑", "var(--danger)"] : [`${reportStatus[r.status].l}${r.late ? " (late)" : ""}`, r.late ? "◑" : "●", r.late ? "var(--warn)" : "var(--success)"];
          return <td key={x} className={k("num")} title={say[0]}>{r && r.status !== "draft" ? <button type="button" aria-label={`${userOf(d, id).name}, ${fmt(x)}: ${say[0]}`} style={{ color: say[2] }} onClick={() => drawer(<ReportDrawer id={r.id} />)}>{say[1]}</button> : <span style={{ color: say[2], fontWeight: say[1] === "✕" ? 700 : undefined }}>{say[1]}</span>}</td>;
        })}<td className={k("num b")}>{consistency(d, id, 14)}%</td></tr>)}
      </TableWrap>
    </Card>
  );
}

function Compliance() {
  const { d, me, go } = useM();
  const rows = teamIds(d, me).map((id) => { const own = d.reports.filter((r) => r.user === id); return { id, c30: consistency(d, id, 30), c14: consistency(d, id, 14), late: own.filter((r) => r.late).length, flags: own.filter((r) => r.flag).length, hours: hoursOf(d, id, addDays(d.today, -30), d.today) }; }).sort((a, b) => a.c30 - b.c30);
  const median = rows.map((r) => r.hours).sort((a, b) => a - b)[Math.floor(rows.length / 2)] ?? 0, low = rows.filter((r) => r.hours < median * 0.5);
  const tone = (n: number, good: string) => (n < 80 ? "var(--danger)" : n < 92 ? "var(--warn)" : good);
  return (
    <>
      <div className={k("grid g2 sec")}>
        <Card title="Consistency: 30 days"><BarChart label="Reporting consistency by person" unit="%" height={Math.max(200, rows.length * 18 + 30)} data={rows.map((r) => ({ label: userOf(d, r.id).name, short: userOf(d, r.id).name.split(" ")[0].slice(0, 6), value: r.c30, color: tone(r.c30, "var(--brand-500)") }))} /><Legend items={[{ c: "var(--brand-500)", l: "≥ 92%" }, { c: "var(--warn)", l: "80–91%" }, { c: "var(--danger)", l: "< 80%" }]} /></Card>
        <Card title="People to check in with"><div className={k("note warn mb3")}><b>Private to you.</b> These people logged less than half the team’s median hours in the last 30 days. Treat it as a check-in, not a warning. Their teammates never see this list.</div>
          {low.map((r) => <button key={r.id} type="button" className={k("list-row")} onClick={() => go(`/media/team/${r.id}`)}><Who id={r.id} sub={`${r.hours.toFixed(0)}h vs team median ${median.toFixed(0)}h`} /><span className={k("btn xs ml-auto")}>Open profile</span></button>)}{!low.length && <Empty pad={20}>No one is below the threshold.</Empty>}</Card>
      </div>
      <Card title="Per-person detail" body="flush"><TableWrap label="Compliance by person" head={<><th>Person</th><th className={k("num")}>30d consistency</th><th className={k("num")}>14d</th><th className={k("num")}>Late</th><th className={k("num")}>Flagged</th><th className={k("num")}>Hours (30d)</th><th>Trend</th></>}>
        {rows.map((r) => <tr key={r.id} className={k("click")} {...opens(() => go(`/media/team/${r.id}`))}><td><Who id={r.id} /></td><td className={k("num")}><b style={{ color: tone(r.c30, "var(--success)") }}>{r.c30}%</b></td><td className={k("num")}>{r.c14}%</td><td className={k("num")}>{r.late}</td><td className={k("num")}>{r.flags}</td><td className={k("num")}>{r.hours.toFixed(0)}h</td><td><Spark values={snapshots(d, r.id).slice(-8).map((s) => s.consistency)} /></td></tr>)}
      </TableWrap></Card>
    </>
  );
}
