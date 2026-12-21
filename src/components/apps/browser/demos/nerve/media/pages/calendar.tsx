"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { dayOf } from "@/lib/demos/nerve-media-actions";
import { addMonths, fmt, fmtLong, leaveOn, plural, projectOf, rel, stillOpen, typeOf, userOf, visibleProjects } from "@/lib/demos/nerve-media";
import { DeliverableDrawer, ShootDrawer } from "../drawers";
import { k, useM, useTab } from "../media-context";
import { MonthGrid, type DayEvent } from "../MonthGrid";
import { andList, B, Card, Dialog, Empty, Field, Group, Kpi, Live, PageHero } from "../ui";
import { MonthButtons } from "./leave";

const layers = [["shoots", "Shoots", "var(--info)"], ["tours", "Tours", "var(--cat-2)"], ["deadlines", "Deliverable deadlines", "var(--warn)"], ["projects", "Project spans", "var(--brand-500)"], ["leave", "Leave", "var(--cat-6)"], ["bookings", "Equipment bookings", "var(--cat-4)"], ["holidays", "Holidays", "var(--cat-3)"]] as const;
type Layer = (typeof layers)[number][0];

export default function CalendarPage() {
  const { d, me, go, drawer, modal } = useM();
  const [view, setView] = useTab(["month", "agenda"] as const, "month", "view");
  const [month, setMonth] = useState(addMonths(d.today, 0));
  const [on, setOn] = useState<Layer[]>(["shoots", "tours", "deadlines", "leave", "holidays"]);
  const crew = me.role === "employee", mine = (id: number) => !crew || id === me.id, has = (x: Layer) => on.includes(x);
  const shoots = d.shoots.filter((s) => s.status !== "cancelled" && (!crew || s.crew.includes(me.id))), due = d.deliverables.filter((x) => stillOpen(x) && mine(x.owner)), projects = visibleProjects(d, me).filter((p) => !["cancelled", "archived"].includes(p.status));
  const events = (day: string): DayEvent[] => [
    ...shoots.filter((s) => s.date === day).flatMap((s) => { const tour = projectOf(d, s.project)?.type === 2; return has(tour ? "tours" : "shoots") ? [{ c: tour ? "var(--cat-2)" : "var(--info)", t: `${s.call} ${s.title}`, open: () => drawer(<ShootDrawer id={s.id} />) }] : []; }),
    ...(has("deadlines") ? due.filter((x) => x.due === day).map((x) => ({ c: "var(--warn)", t: `◆ ${projectOf(d, x.project)?.name}: ${x.title}`, open: () => drawer(<DeliverableDrawer id={x.id} />) })) : []),
    ...(has("projects") ? projects.flatMap((p) => { const at = dayOf(p, day); return at ? [{ c: typeOf(p.type).color, t: p.name + (at.total > 1 ? ` — Day ${at.n} of ${at.total}` : ""), cls: at.total < 2 ? "" : at.n === 1 ? "span-first" : at.n === at.total ? "span-last" : "span-mid", open: () => go(`/media/projects/${p.id}`) }] : []; }) : []),
    ...(has("leave") ? d.leaves.filter((l) => l.status === "approved" && day >= l.from && day <= l.to && mine(l.user)).map((l) => ({ c: "var(--cat-6)", t: `◐ ${userOf(d, l.user).name.split(" ")[0]} leave` })) : []),
    ...(has("bookings") ? d.bookings.filter((b) => (b.status === "reserved" || b.status === "active") && day >= b.from && day <= b.to && mine(b.user)).map((b) => { const tag = d.gear.find((g) => g.id === b.item)?.tag ?? ""; return { c: "var(--cat-4)", t: `▣ ${tag}`, open: () => go(`/media/equipment/${tag}`) }; }) : []),
    ...(has("holidays") ? d.holidays.filter((h) => h.date === day).map((h) => ({ c: "var(--cat-3)", t: `★ ${h.name}` })) : []),
  ];
  const in14 = (day: string) => day >= d.today && day <= addDays(d.today, 13), nShoots = shoots.filter((s) => in14(s.date)).length, nDue = due.filter((x) => in14(x.due)).length;
  const away = d.users.filter((u) => u.active && mine(u.id) && leaveOn(d, u.id, d.today)).length, hols = d.holidays.filter((h) => h.date >= d.today && h.date <= addDays(d.today, 30)), now = events(d.today).length;
  const agenda = Array.from({ length: 21 }, (_, i) => addDays(d.today, i)).map((day) => ({ day, list: events(day) })).filter((x) => x.list.length);
  return (
    <>
      <PageHero icon="calendar" group="Planning" title="Calendar" tag="Every shoot, every deadline"
        live={now ? <Live tone="info">{plural(now, "event")} today</Live> : <Live still>A clear day</Live>}
        sub={<>{crew ? "Your work plus department events" : "Shoots, deadlines, leave and bookings for your team and department"} — {andList([<b key="s">{plural(nShoots, "shoot")}</b>, <><b>{plural(nDue, "deadline")}</b> in the next two weeks</>, hols.length ? <><b>{hols[0].name}</b> on {fmt(hols[0].date)}</> : "no holiday this month"])}.</>}
        actions={<><MonthButtons month={month} set={setMonth} /><Group label="View" on={view} set={setView} options={[{ key: "month", label: "Month" }, { key: "agenda", label: "Agenda" }]} /><B icon="download" onClick={() => modal(<Feed />)}>ICS feed</B></>}
        kpis={[<Kpi key="a" label="On today" value={now} meta="on the layers you have on" />, <Kpi key="b" label="Shoots (14d)" value={nShoots} meta={crew ? "you are crewed on" : "scheduled"} />, <Kpi key="c" label="Deadlines (14d)" value={nDue} meta="deliverables due" />, <Kpi key="d" label="Away today" value={away} meta="approved leave" />, <Kpi key="e" label="Holidays (30d)" value={hols.length} meta={hols[0]?.name ?? "none coming up"} />]} />
      <Card body="tight" cls="mb4"><div className={k("f wrap gap2 ac")}><span className={k("small b")}>Layers</span>{layers.map(([key, label, c]) => <button key={key} type="button" aria-pressed={has(key)} className={k(`chip ${has(key) ? "sel" : ""}`)} onClick={() => setOn(has(key) ? on.filter((x) => x !== key) : [...on, key])}><span className={k("dot")} style={{ background: c, opacity: has(key) ? 1 : 0.3 }} />{label}</button>)}</div></Card>
      {view === "month" ? <MonthGrid month={month} events={events} /> : (
        <Card body="flush">{agenda.map(({ day, list }) => <div key={day} style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)" }}><div className={k("between mb2")}><b className={k("small")}>{fmtLong(day)}</b><span className={k("xsmall mut3")}>{rel(day, d.today)}</span></div>{list.map((e, i) => <button key={i} type="button" disabled={!e.open} className={k("f ac gap2 mb2")} style={{ width: "100%", textAlign: "left" }} onClick={e.open}><span style={{ width: 4, height: 18, borderRadius: 2, background: e.c, flex: "0 0 4px" }} /><span className={k("small")}>{e.t}</span></button>)}</div>)}{!agenda.length && <Empty pad={40}>Nothing in the next three weeks.</Empty>}</Card>
      )}
      <div className={k("note mt4")}>Your shoots can appear in Google Calendar through your personal read-only calendar link.</div>
    </>
  );
}
function Feed() {
  const { say } = useM();
  return <Dialog plain title="ICS calendar feed" sub="Read-only and personal, so your shoots appear in Google Calendar."><Field label="Your feed URL"><input className={k("inp mono")} readOnly value="https://nerve.demo/media/calendar/feed.ics" onFocus={(e) => e.target.select()} /></Field><div className={k("note")}>Meets people where they already look. In this demo the address is only an example. <button type="button" style={{ font: "inherit", color: "var(--link, var(--brand))" }} onClick={() => say("A new link would replace this one. The demo has no real feed.")}>Reissue the link</button></div></Dialog>;
}
