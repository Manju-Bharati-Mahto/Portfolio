"use client";

import { useState } from "react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { activeStatuses, can, consistency, delivTeam, DAYS, dtypeOf, fmt, heldBy, hm, holderOf, hoursOf, latest, leaveQueue, minutesOf, onDeliv, overdueGear, performance, plural, presence, presenceLook, projectOf, rel, reportFor, reviewQueue, shortName, stillOpen, tasksOf, teamIds, typeOf, userOf, visibleProjects, waitingReviews, weekday } from "@/lib/demos/nerve-media";
import { projStatus } from "@/lib/demos/nerve-media-config";
import { dayOf } from "@/lib/demos/nerve-media-actions";
import type { Deliverable, Log } from "@/lib/demos/nerve-media-types";
import { LineChart } from "../../charts";
import { DeliverableDrawer, ReportDrawer, ShootDrawer } from "../../drawers";
import { Ic } from "../../icons";
import { k, useM, type MediaCtx } from "../../media-context";
import { Age, Av, AvStack, B, Bar, Card, Chip, Empty, Group, MenuB, opens, TableWrap, Tag } from "../../ui";

type D = MediaCtx["d"];
const More = ({ to, children }: { to: string; children: React.ReactNode }) => { const { go } = useM(); return <button type="button" className={k("card-link")} onClick={() => go(to)}>{children} <Ic n="right" /></button>; };
/** Figures here are about everyone for a lead or Admin, and about you otherwise. */
const scope = (d: D, me: MediaCtx["me"]) => teamIds(d, me);

type Measure = "deliverables" | "hours" | "reports";
export function Velocity() {
  const { d, me } = useM();
  const [which, setWhich] = useState<Measure>("deliverables");
  const [weeks, setWeeks] = useState(12);
  const ids = scope(d, me);
  const data = Array.from({ length: weeks }, (_, i) => {
    const end = addDays(d.today, -(weeks - 1 - i) * 7), start = addDays(end, -6);
    const reports = d.reports.filter((r) => r.date >= start && r.date <= end && ids.includes(r.user) && r.status !== "draft");
    const value = which === "deliverables" ? d.deliverables.filter((x) => x.done && x.done >= start && x.done <= end && (me.role !== "employee" || onDeliv(x, me.id))).length : which === "hours" ? Math.round(reports.reduce((n, r) => n + minutesOf(tasksOf(d, r.id)), 0) / 60) : reports.length;
    return { label: fmt(start), short: fmt(start).slice(0, -3), value };
  });
  const total = data.reduce((n, x) => n + x.value, 0), half = Math.floor(weeks / 2), mean = (l: typeof data) => l.reduce((n, x) => n + x.value, 0) / l.length;
  const a = mean(data.slice(0, half)), growth = a ? Math.round(((mean(data.slice(half)) - a) / a) * 100) : 0;
  const words = { deliverables: ["Deliverables completed per week", "No deliverables completed yet", "delivered"], hours: ["Hours logged per week", "No hours logged yet", "logged"], reports: ["Reports submitted per week", "No reports submitted yet", "logged"] }[which];
  const name = weeks === 5 ? "month" : weeks === 12 ? "3 months" : "6 months";
  return (
    <Card title="Production Velocity" sub={words[0]} body="pad" bodyStyle={{ paddingTop: 4 }} actions={<><Group label="Measure" on={which} set={setWhich} options={[{ key: "deliverables", label: "Output" }, { key: "hours", label: "Hours" }, { key: "reports", label: "Reports" }]} /><MenuB cls="btn sm" rows={() => [["Last month", 5], ["Last 3 months", 12], ["Last 6 months", 26]].map(([label, n]) => ({ label: String(label), on: weeks === n, run: () => setWeeks(Number(n)) }))}>Last {name} <Ic n="down" /></MenuB></>}>
      {total ? <LineChart area height={250} label={words[0]} series={[{ name: words[0], color: "var(--brand-500)", data }]} /> : <Empty pad={56} title={words[1]}>This chart fills in as work is {words[2]}.</Empty>}
      <div className={k("f gap4 wrap mt3")} style={{ paddingTop: 14, borderTop: "1px solid var(--border)" }}><span className={k("small mut")}>Total <b style={{ color: "var(--tx)" }}>{total}</b></span><span className={k("small mut")}>Weekly average <b style={{ color: "var(--tx)" }}>{(total / weeks).toFixed(1)}</b></span><span className={k("small mut")}>Peak <b style={{ color: "var(--tx)" }}>{Math.max(...data.map((x) => x.value))}</b></span><span className={k("small mut ml-auto")}>Trend <span className={k(`delta ${growth >= 0 ? "up" : "dn"}`)}>{growth >= 0 ? "▲" : "▼"} {Math.abs(growth)}%</span> vs first half</span></div>
    </Card>
  );
}

const look: Record<Log["kind"], [string, string]> = { approve: ["g", "check"], upload: ["b", "upload"], checkout: ["v", "box"], report: ["a", "file"], complete: ["g", "check"], create: ["b", "plus"], status: ["v", "flow"], damage: ["r", "alert"], other: ["b", "edit"] };
const since = (d: D, l: Log) => { if (l.date !== d.today) return rel(l.date, d.today); const t = new Date(), m = t.getHours() * 60 + t.getMinutes() - Number(l.time.slice(0, 2)) * 60 - Number(l.time.slice(3)); return m < 1 ? "just now" : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`; };
export function Activity() {
  const { d, me } = useM();
  const own = new Set(visibleProjects(d, me).map((p) => p.id));
  const list = d.log.filter((l) => me.role !== "employee" || l.user === me.id || (l.project && own.has(l.project))).slice(0, 7);
  return (
    <Card title="Recent Activity" sub="Your projects and your own actions, newest first" body="flush" foot={undefined}>
      {list.map((l) => <div key={l.id} className={k("ra")} style={{ cursor: "default" }}><Av id={l.user} cls="sm sq" /><span className={k("ra-main")}><span className={k("ra-top")}><b>{userOf(d, l.user).name}</b><span className={k("ra-time")} title={`${fmt(l.date)} ${l.time}`}>{since(d, l)}</span></span><span className={k("ra-txt")}><span className={k(`ra-ico ${look[l.kind][0]}`)}><Ic n={look[l.kind][1]} /></span><span className={k("ra-t")}>{l.what}{l.project ? ` on ${projectOf(d, l.project)?.name}` : ""}</span></span></span></div>)}
      {!list.length && <Empty pad={24}>No activity on your projects yet.</Empty>}
      {can(me, "admin.audit") && <More to="/media/admin/audit">View full audit log</More>}
    </Card>
  );
}

export function UpcomingShoots() {
  const { d, me, drawer } = useM();
  const list = d.shoots.filter((s) => s.date >= d.today && s.status !== "cancelled" && (me.role !== "employee" || s.crew.includes(me.id))).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  return (
    <Card title="Upcoming Shoots" body="flush">
      <TableWrap label="Upcoming shoots" head={<><th>Date</th><th>Project</th><th className={k("hide-sm")}>Location</th><th>Crew</th><th aria-label="Open" /></>}>
        {list.map((s) => { const p = projectOf(d, s.project)!; return <tr key={s.id} className={k("click")} {...opens(() => drawer(<ShootDrawer id={s.id} />))}><td><div className={k("f ac gap2")}><span className={k("cellico g")} style={{ width: 30, height: 30, flex: "0 0 30px" }}><Ic n="calendar" /></span><div><div className={k("t-main")} style={{ fontSize: 12.5, whiteSpace: "nowrap" }}>{fmt(s.date)}</div><div className={k("t-sub")}>{DAYS[weekday(s.date)]}</div></div></div></td><td><div className={k("f ac gap2")}><span className={k("thumb")} style={{ background: typeOf(p.type).color }}><Ic n="film" /></span><span className={k("t-main")} style={{ fontSize: 13 }}>{p.name}</span></div></td><td className={k("hide-sm")}><span className={k("f ac gap1 small mut")}><Ic n="pin" /> {s.place.split(",")[0]}</span></td><td><AvStack ids={s.crew} max={3} /></td><td className={k("num")} style={{ color: "var(--text-3)" }}><Ic n="right" /></td></tr>; })}
        {!list.length && <tr><td colSpan={5} className={k("tbl-empty")}>No shoots scheduled.</td></tr>}
      </TableWrap>
      <More to="/media/calendar">View all shoots</More>
    </Card>
  );
}

const video = [4, 5, 6, 7], still = [1, 2, 11];
export function Approvals() {
  const { d, me, drawer } = useM();
  const list = waitingReviews(d, me);
  return (
    <Card title="Pending Approvals" actions={<Chip>{list.length}</Chip>} body="flush">
      <TableWrap cls="m-cards pa-cards" label="Pending approvals" head={<><th>Project</th><th className={k("hide-sm")}>Code</th><th>Requested</th><th>Due Date</th><th>Action</th></>}>
        {list.map((x) => {
          const v = latest(x)!, p = projectOf(d, x.project)!, late = x.due < d.today, soon = daysBetween(d.today, x.due) <= 3, open = () => drawer(<DeliverableDrawer id={x.id} />), color = late ? "var(--danger)" : soon ? "var(--warn)" : undefined;
          return <tr key={x.id} className={k("click")} {...opens(open)}><td data-m="title"><div className={k("f ac gap2")}><span className={k(`cellico ${video.includes(x.type) ? "v" : still.includes(x.type) ? "t" : "b"}`)}><Ic n={video.includes(x.type) ? "video" : still.includes(x.type) ? "image" : "file"} /></span><div style={{ minWidth: 0 }}><div className={k("t-main")} style={{ fontSize: 13 }}>{p.name}</div><div className={k("t-sub")}>{x.title} · v{v.no}</div></div></div></td><td className={k("hide-sm small mut")} data-m="meta"><span className={k("code")}>{p.code}</span></td><td data-m="meta"><div className={k("f ac gap2")}><Av id={v.by} /><div><div className={k("small")}>{shortName(userOf(d, v.by).name)}</div><div className={k("t-sub")}>{fmt(v.on)}</div></div></div></td><td data-m="aside"><div style={{ fontSize: 12.5, fontWeight: 600, color }}>{fmt(x.due)}</div><div className={k("t-sub")} style={{ color }}>{late ? "Overdue" : rel(x.due, d.today)}</div></td><td data-m="actions"><B cls="xs" onClick={open}>Review</B></td></tr>;
        })}
        {!list.length && <tr><td colSpan={5} className={k("tbl-empty")}>Nothing waiting on a reviewer.</td></tr>}
      </TableWrap>
      <More to="/media/pipeline?tab=review">View all approvals</More>
    </Card>
  );
}

export function Attention({ late }: { late: Deliverable[] }) {
  const { d, me, go, drawer } = useM();
  const ids = scope(d, me), name = (x: Deliverable) => projectOf(d, x.project)?.name ?? "", since3 = addDays(d.today, -3);
  const work = (id: number) => () => drawer(<DeliverableDrawer id={id} />), report = (id: number) => () => drawer(<ReportDrawer id={id} />);
  const idle = me.role === "employee" ? [] : d.projects.filter((p) => p.status === "in_production" && p.start < addDays(d.today, -7) && !d.tasks.some((t) => t.project === p.id && d.reports.some((r) => r.id === t.report && r.date >= addDays(d.today, -7)))).slice(0, 2);
  const items = [
    ...late.slice(0, 5).map((x) => ({ icon: "alert", tint: "r", title: name(x), who: x.owner, sub: `Overdue deliverable · ${x.title}`, age: daysBetween(x.due, d.today), run: work(x.id) })),
    ...(me.role === "employee" ? [] : reviewQueue(d, me)).filter((r) => r.status === "flagged").slice(0, 4).map((r) => ({ icon: "flag", tint: "a", title: `Daily report: ${fmt(r.date)}`, who: r.user, sub: `Flagged report · ${r.flag ?? "Flagged for review"}`, age: daysBetween(r.date, d.today), run: report(r.id) })),
    ...waitingReviews(d, me).slice(0, 3).map((x) => ({ icon: "clock", tint: "b", title: name(x), who: latest(x)!.by, sub: `Version awaiting review · ${x.title} — v${latest(x)!.no}`, age: daysBetween(latest(x)!.on, d.today), run: work(x.id) })),
    ...d.tasks.flatMap((t) => { const r = t.status === "blocked" ? d.reports.find((y) => y.id === t.report) : undefined; return r && r.date >= since3 && ids.includes(r.user) ? [{ icon: "x", tint: "r", title: t.text, who: r.user, sub: `Blocked task · ${t.blocker ?? "blocked"}`, age: daysBetween(r.date, d.today), run: report(r.id) }] : []; }).slice(0, 3),
    ...idle.map((p) => ({ icon: "clock", tint: "a", title: p.name, who: p.owner, sub: "Idle project · No task logs or deliverable movement", age: 7, run: () => go(`/media/projects/${p.id}`) })),
  ].sort((a, b) => b.age - a.age);
  return (
    <Card title="Needs Attention" sub="Only exceptions show here. An empty list is normal." actions={<Chip>{items.length}</Chip>} body="flush">
      {items.slice(0, 8).map((i, n) => <button key={n} type="button" className={k("list-row")} onClick={i.run}><span className={k(`cellico ${i.tint}`)}><Ic n={i.icon} /></span><span className={k("lr-main")}><b>{i.title}</b><span>{i.sub}</span></span><Av id={i.who} /><Age days={i.age} /><span style={{ color: "var(--text-3)" }}><Ic n="right" /></span></button>)}
      {!items.length && <Empty icon="check" title="Nothing needs you right now">Automations chase the routine cases; you only see anomalies.</Empty>}
      {items.length > 8 && <More to="/media/pipeline">+{items.length - 8} more on the production board</More>}
    </Card>
  );
}

export function Availability() {
  const { d, me, go } = useM();
  const ids = scope(d, me), by = (s: string) => ids.filter((id) => presence(d, id) === s), field = by("shoot").length + by("tour").length;
  const soon = d.leaves.filter((l) => l.status === "approved" && l.from > d.today && l.from <= addDays(d.today, 7) && ids.includes(l.user)).length;
  return (
    <Card title="Today’s Availability" sub="Derived from leave + shoots, never maintained by hand" body="pad" bodyStyle={{ paddingTop: 6 }} foot={`${ids.length} people · ${by("present").length} on campus · ${field} in the field · ${by("leave").length} on leave · ${by("half_day").length} half day`}>
      {(Object.keys(presenceLook) as (keyof typeof presenceLook)[]).map((s) => by(s).length > 0 && <div key={s} className={k("between mb3")}><span className={k("f ac gap2 small")}><i style={{ width: 8, height: 8, borderRadius: "50%", background: presenceLook[s].color, display: "inline-block" }} />{presenceLook[s].l} <span className={k("mut3")}>{by(s).length}</span></span><span className={k("f gap2 wrap")} style={{ justifyContent: "flex-end" }}>{by(s).slice(0, 7).map((id) => <Av key={id} id={id} live />)}{by(s).length > 7 && <span className={k("av sm av-more")}>+{by(s).length - 7}</span>}</span></div>)}
      <div className={k("f gap3 wrap mt3")} style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }}><button type="button" className={k("chip")} onClick={() => go("/media/leave")}>Pending requests <b>{leaveQueue(d, me).length}</b></button><button type="button" className={k("chip")} onClick={() => go("/media/leave")}>Upcoming (7d) <b>{soon}</b></button><Chip>Team coverage <b>{ids.length ? Math.round(((by("present").length + field) / ids.length) * 100) : 0}%</b></Chip></div>
    </Card>
  );
}

export function PendingReports({ ids }: { ids: number[] }) {
  const { d, go } = useM();
  return (
    <Card title="Pending Daily Reports" actions={<Chip>{ids.length}</Chip>} body="flush" foot="Reminders go out automatically at 17:30 and 20:00. People on leave are not expected to report.">
      {ids.slice(0, 8).map((id) => { const r = reportFor(d, id, d.today), t = r ? tasksOf(d, r.id) : []; return <button key={id} type="button" className={k("list-row")} onClick={() => go(`/media/team/${id}`)}><Av id={id} live /><span className={k("lr-main")}><b>{userOf(d, id).name}</b><span>{r ? `Draft · ${plural(t.length, "task")} · ${hm(minutesOf(t))}` : "No tasks logged yet"}</span></span></button>; })}
      {!ids.length && <Empty pad={26} title="All in">Everyone expected to report today has logged.</Empty>}
      {ids.length > 8 && <More to="/media/reports">See {plural(ids.length - 8, "more person", "more people")} in Daily Reports</More>}
    </Card>
  );
}

export function GearDue() {
  const { d, me, go } = useM();
  const crew = me.role === "employee", late = overdueGear(d).filter((x) => !crew || x.move.user === me.id);
  const today = (crew ? heldBy(d, me.id) : d.gear.flatMap((gear) => { const move = holderOf(d, gear.id); return move ? [{ gear, move }] : []; })).filter((x) => x.move.due === d.today).map((x) => ({ ...x, days: 0 }));
  const list = [...late, ...today];
  if (!list.length && crew) return null;
  return (
    <Card title="Equipment Due" body="flush" foot={late.length ? "When gear is late, the holder and custodian are told on day 1, team leads and admins on day 3. From day 7, the holder can’t check out more gear." : undefined}>
      {list.map((x) => <button key={x.gear.id} type="button" className={k("list-row")} onClick={() => go(`/media/equipment/${x.gear.tag}`)}><span className={k(`cellico ${x.days ? "r" : "a"}`)}><Ic n="camera" /></span><span className={k("lr-main")}><b>{x.gear.make} {x.gear.model}</b><span className={k("code")}>{x.gear.tag}</span></span><Av id={x.move.user} />{x.days ? <Tag tone="danger" mark="alert">{x.days}d late</Tag> : <Tag tone="warn" mark="clock">Today</Tag>}</button>)}
      {!list.length && <Empty pad={24}>Nothing due back today.</Empty>}
    </Card>
  );
}

export function Contributors() {
  const { d, me, go } = useM();
  const rows = scope(d, me).map((id) => ({ id, ...performance(d, id, addDays(d.today, -30)) })).sort((a, b) => b.score - a.score).slice(0, 5), max = rows[0]?.score || 1;
  return (
    <Card title="Top Contributors" sub="Weighted verified output, not hours alone" body="flush">
      {rows.map((r, i) => <button key={r.id} type="button" className={k("list-row")} onClick={() => go(me.role === "employee" ? "/media/performance" : `/media/team/${r.id}`)}><span className={k("b mut3")} style={{ width: 16, fontSize: 13 }}>{i + 1}</span><Av id={r.id} /><span className={k("lr-main")}><b>{userOf(d, r.id).name}</b><span>{r.done} delivered · weighted {r.weighted} · {r.hours.toFixed(0)}h</span><span style={{ display: "block", marginTop: 5, maxWidth: 180 }}><Bar pct={(r.score / max) * 100} /></span></span><Chip cls="sel">{r.score}</Chip></button>)}
    </Card>
  );
}

export function Summary() {
  const { d, me } = useM();
  const ids = scope(d, me);
  const span = (from: string, to: string) => { const r = d.reports.filter((x) => x.date >= from && x.date <= to && ids.includes(x.user) && x.status !== "draft"); return [r.length, Math.round(r.reduce((n, x) => n + minutesOf(tasksOf(d, x.id)), 0) / 60), d.deliverables.filter((x) => x.done && x.done >= from && x.done <= to && ids.includes(x.owner)).length, d.shoots.filter((s) => s.date >= from && s.date <= to && s.status === "done").length]; };
  const now = span(addDays(d.today, -6), d.today), was = span(addDays(d.today, -13), addDays(d.today, -7));
  return (
    <div className={k("sec")}><div className={k("sec-head")}><h2 className={k("sec-title")}>This week vs last</h2></div>
      <div className={k("grid g4")}>{[["Reports submitted", "file"], ["Hours logged", "clock"], ["Deliverables shipped", "check"], ["Shoots completed", "video"]].map(([label, icon], i) => { const pct = was[i] ? Math.round(((now[i] - was[i]) / was[i]) * 100) : 0; return <div key={label} className={k("stat")}><span className={k(`stat-ico ${pct >= 0 ? "" : "red"}`)}><Ic n={icon} /></span><span className={k("stat-main")}><span className={k("stat-label")}>{label}</span><span className={k("stat-val")}>{now[i]}{i === 1 && <small>h</small>}</span><span className={k("stat-meta")}><span className={k(`delta-pill ${pct > 0 ? "" : pct < 0 ? "dn" : "flat"}`)}><Ic n="trend" /> {pct > 0 ? "+" : ""}{pct}%</span> vs last week ({was[i]})</span></span></div>; })}</div></div>
  );
}

export function Heat() {
  const { d, me } = useM();
  const cells = Array.from({ length: 182 }, (_, i) => { const day = addDays(d.today, i - 181), r = reportFor(d, me.id, day), m = r ? minutesOf(tasksOf(d, r.id)) : 0; return { day, level: !m ? 0 : m < 180 ? 1 : m < 360 ? 2 : m < 540 ? 3 : 4 }; });
  const fact = (label: string, value: string | number) => <div><div className={k("xsmall mut3")}>{label}</div><div className={k("b")} style={{ fontSize: 22 }}>{value}</div></div>;
  return (
    <Card title="My Logging Activity" sub="182 days" body="pad" bodyStyle={{ paddingTop: 6 }}>
      <div className={k("heat")} role="img" aria-label={`Days with something logged: ${cells.filter((c) => c.level).length} of 182`}>{cells.map((c) => <i key={c.day} data-l={c.level} title={`${fmt(c.day)} — ${c.level ? "logged" : "no log"}`} />)}</div>
      <div className={k("between mt3 small mut3")}><span>less</span><span className={k("f ac gap2")}><span className={k("heat")} style={{ display: "inline-grid", gridAutoFlow: "column" }} aria-hidden>{[0, 1, 2, 3, 4].map((l) => <i key={l} data-l={l} />)}</span> more</span></div>
      <div className={k("divider")} />
      <div className={k("grid g3")}>{fact("Consistency (30d)", `${consistency(d, me.id)}%`)}{fact("Hours (30d)", `${hoursOf(d, me.id, addDays(d.today, -30), d.today).toFixed(0)}h`)}{fact("Open deliverables", d.deliverables.filter((x) => onDeliv(x, me.id) && stillOpen(x)).length)}</div>
    </Card>
  );
}

export function NextDays() {
  const { d, me, go, drawer } = useM();
  const to = addDays(d.today, 14), crew = me.role === "employee";
  interface Row { day: string; icon: string; tint: string; color?: string; title: string; sub: string; run?: () => void; who?: number }
  const rows: Row[] = [
    ...d.shoots.filter((s) => s.date >= d.today && s.date <= to && s.status !== "cancelled" && (!crew || s.crew.includes(me.id))).map((s) => ({ day: s.date, icon: "video", tint: "b", title: s.title, sub: `${s.call} · ${s.place}`, run: () => drawer(<ShootDrawer id={s.id} />) })),
    ...d.deliverables.filter((x) => stillOpen(x) && x.due >= d.today && x.due <= to && (!crew || onDeliv(x, me.id))).map((x) => ({ day: x.due, icon: "file", tint: "a", title: projectOf(d, x.project)?.name ?? "", sub: `${x.title} · Due`, run: () => drawer(<DeliverableDrawer id={x.id} />), who: delivTeam(x)[0] })),
    ...visibleProjects(d, me).filter((p) => activeStatuses.includes(p.status) && p.start <= to && p.end >= d.today).flatMap((p) => { const base = { icon: "folder", tint: "g", color: typeOf(p.type).color, title: p.name, run: () => go(`/media/projects/${p.id}`) }; const total = daysBetween(p.start, p.end) + 1; return total > 31 ? (p.end <= to ? [{ ...base, day: p.end, sub: `Last day · ${projStatus[p.status].l}` }] : []) : Array.from({ length: 15 }, (_, i) => addDays(d.today, i)).flatMap((day) => { const x = dayOf(p, day); return x ? [{ ...base, day, sub: x.total > 1 ? `Day ${x.n} of ${x.total}` : projStatus[p.status].l }] : []; }); }),
    ...d.holidays.filter((h) => h.date >= d.today && h.date <= to).map((h) => ({ day: h.date, icon: "star", tint: "v", title: h.name, sub: "Holiday" })),
  ];
  const days = [...new Set(rows.map((r) => r.day))].sort().slice(0, 8);
  return (
    <Card title="Next 14 Days" body="pad" bodyStyle={{ maxHeight: 360, overflowY: "auto", paddingTop: 4 }}>
      {days.map((day) => <div key={day} className={k("mb4")}><div className={k("between mb2")}><b className={k("small")}>{fmt(day)}</b><span className={k("xsmall mut3")}>{rel(day, d.today)}</span></div>
        {rows.filter((r) => r.day === day).map((r, i) => <button key={i} type="button" className={k("f ac gap2 mb2")} style={{ width: "100%", textAlign: "left" }} disabled={!r.run} onClick={r.run}><span className={k(`cellico ${r.tint}`)} style={{ width: 28, height: 28, flex: "0 0 28px", ...(r.color ? { color: r.color, background: `color-mix(in srgb,${r.color} 14%,transparent)` } : {}) }}><Ic n={r.icon} /></span><span style={{ flex: 1, minWidth: 0 }}><span className={k("small b trunc")} style={{ display: "block" }}>{r.title}</span><span className={k("xsmall mut3 trunc")} style={{ display: "block" }}>{r.sub}</span></span>{r.who && <Av id={r.who} cls="xs" />}</button>)}</div>)}
      {!days.length && <Empty pad={24}>Clear for two weeks.</Empty>}
    </Card>
  );
}
export const typeIcon = (type: number) => dtypeOf(type).icon;
