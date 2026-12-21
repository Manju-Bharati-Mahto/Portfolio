"use client";

import { activeStatuses, capacityOf, consistency, equipCategory, fmt, heldBy, hm, hoursOf, minutesOf, monthOf, onProject, plural, presence, presenceLook, projectProgress, snapshots, stillOpen, tasksOf, teamIds, teamOf, typeOf, userOf, workload } from "@/lib/demos/nerve-media";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { duties } from "@/lib/demos/nerve-media-config";
import { mailOf, roleMeta } from "@/lib/demos/nerve-media-admin";
import { Legend, LineChart, Spark } from "../../charts";
import { ReportDrawer } from "../../drawers";
import { AssignToProject, ManageDuties } from "../../forms/people";
import { k, useM } from "../../media-context";
import { ReportPill } from "../../parts";
import { Av, B, Bar, Card, Chip, Empty, Mark, Num, opens, TableWrap } from "../../ui";
import { certUntil, PresencePill, skillLevel } from "./index";

/** One person, as their Team Lead and Admin see them. */
export default function MemberPage({ user }: { user: number }) {
  const { d, me, go, modal, drawer } = useM();
  const u = userOf(d, user), admin = me.role === "admin", hr = admin || user === me.id || teamIds(d, me).includes(user);
  const list = snapshots(d, user), w = workload(d, user), held = heldBy(d, user), t = teamOf(d, user), active = d.projects.filter((p) => activeStatuses.includes(p.status) && onProject(p, user));
  const reports = d.reports.filter((r) => r.user === user).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14), mine = d.deliverables.filter((x) => x.owner === user);
  const stat = (l: string, v: React.ReactNode, meta: React.ReactNode, tone = "") => <div className={k(`stat ${tone}`)}><div className={k("stat-main")}><span className={k("stat-label")}>{l}</span><span className={k("stat-val")}>{v}</span><span className={k("stat-meta")}>{meta}</span></div></div>;
  return (
    <>
      <div className={k("page-head")}>
        <div className={k("f gap4 ac")}><Av id={user} cls="xl" live /><div>
          <div className={k("crumb")}><button type="button" className={k("link")} onClick={() => go("/media/team")}>Team</button> › {u.name}</div><h1 className={k("page-title")}>{u.name}</h1>
          <div className={k("f wrap gap2 ac mt2")}><Chip>{u.job}</Chip><Chip>{roleMeta[u.role].l}</Chip><PresencePill p={presenceLook[presence(d, user)]} /><Chip>joined {fmt(u.joined)}</Chip>{u.duties.map((x) => <Chip key={x} cls="sel">⚑ {duties[x].name}</Chip>)}</div>
        </div></div>
        <div className={k("page-actions")}>{u.active && <B onClick={() => modal(<AssignToProject user={user} />)}>Assign to project</B>}{admin && <B onClick={() => modal(<ManageDuties user={user} />)}>Manage duties</B>}{admin && user !== me.id && <B cls="primary" icon="user" onClick={() => go(`/media/profile?user=${user}`)}>View personal profile</B>}</div>
      </div>
      {!hr && <div className={k("note warn mb4")}><b>Scoped view.</b> Reports, leave requests and performance are visible only to the person, their Team Lead and Admin. Production history below is visible to everyone.</div>}
      <div className={k("grid g4 sec")}>
        {stat("Hours (30 days)", <Num n={hr ? Math.round(hoursOf(d, user, addDays(d.today, -29), d.today)) : "—"} u="h" />, hr ? <Spark values={list.slice(-8).map((s) => s.hours)} /> : "scoped")}
        {stat("Consistency", <Num n={consistency(d, user)} u="%" />, hr ? <Spark values={list.slice(-8).map((s) => s.consistency)} /> : "scoped")}
        {stat("Open deliverables", mine.filter(stillOpen).length, `${mine.filter((x) => x.status === "delivered").length} delivered all-time`)}
        {stat("Load index", <Num n={w.load} u="%" />, `${plural(w.projects, "project")} · ${plural(w.shoots, "shoot")} ahead`, w.over ? "alert" : "")}
      </div>
      <div className={k("grid g21")}>
        <div className={k("fc gap4")}>
          <Card title="Active projects" body="flush">{active.map((p) => { const ty = typeOf(p.type), c = p.crew.find((x) => x.user === user), pct = projectProgress(d, p.id); return <button key={p.id} type="button" className={k("list-row")} onClick={() => go(`/media/projects/${p.id}`)}><span style={{ color: ty.color }}>{ty.icon}</span><span className={k("lr-main")}><b>{p.name}</b><span>{c?.as ?? "Owner"}{p.pm === user ? " · PM" : ""} · {p.code}</span></span><span className={k("f ac gap2")} style={{ width: 120 }}><Bar pct={pct} /><span className={k("xsmall")}>{pct}%</span></span></button>; })}{!active.length && <Empty pad={20}>No active assignments.</Empty>}</Card>
          {hr && <Card title="Reporting history" body="flush"><TableWrap cls="dense" label="Reporting history" head={<><th>Date</th><th>Tasks</th><th>Hours</th><th>Status</th></>}>{reports.map((r) => { const ts = tasksOf(d, r.id); return <tr key={r.id} className={k("click")} {...opens(() => drawer(<ReportDrawer id={r.id} />))}><td className={k("small")}>{fmt(r.date)}{r.late && <> <span className={k("tag")} style={{ color: "var(--warn)" }}>late</span></>}</td><td>{ts.length}</td><td>{hm(minutesOf(ts))}</td><td><ReportPill r={r} /></td></tr>; })}{!reports.length && <tr><td colSpan={4} className={k("tbl-empty")}>No reports yet.</td></tr>}</TableWrap></Card>}
          {hr && <Card title="Monthly snapshots"><LineChart area height={170} unit="h" label="Hours logged per month" series={[{ name: "Hours logged", color: "var(--brand-500)", data: list.map((s) => ({ label: monthOf(s.month), short: monthOf(s.month).slice(0, 3), value: s.hours })) }]} /><Legend items={[{ c: "var(--brand-500)", l: "Hours logged per month" }]} /></Card>}
        </div>
        <div className={k("fc gap4")}>
          <Card title="Profile"><dl className={k("kv")}><dt>Email</dt><dd className={k("small mono")} style={{ overflowWrap: "anywhere" }}>{mailOf(u)}</dd><dt>Phone</dt><dd className={k("small")}>{d.admin.wa.phones[user] || "—"}</dd><dt>Nerve ID</dt><dd className={k("small mono")}>NRV-{String(1000 + user * 7)}</dd><dt>Primary team</dt><dd>{t ? <><span className={k("ic-sm")} style={{ color: t.color }}><Mark of={t.icon} /></span> {t.name}{t.lead === user && <> <Chip>lead</Chip></>}</> : <span className={k("mut3")}>Unassigned</span>}</dd><dt>Campus</dt><dd>Riverside Main Campus</dd><dt>Usual role</dt><dd>{capacityOf(d, user)}</dd></dl></Card>
          <Card title="Skills">{u.skills.map((s, i) => { const n = skillLevel(user, i), day = certUntil(d.today, user, s), soon = day && daysBetween(d.today, day) < 30; return <div key={s} className={k("between mb2")}><span className={k("small")}>{s} {day && <span className={k("tag")} style={soon ? { color: "var(--danger)", borderColor: "var(--danger)" } : undefined}>cert. {fmt(day)}</span>}</span><span className={k("f gap1")} aria-label={`${n} of 5`} role="img">{[1, 2, 3, 4, 5].map((x) => <span key={x} style={{ color: x <= n ? "var(--brand-500)" : "var(--surface-3)" }}>●</span>)}</span></div>; })}{!u.skills.length && <div className={k("small mut3")}>No skills recorded.</div>}</Card>
          <Card title="Equipment held" body="flush" foot={held.length ? "Deactivating a user holding equipment is blocked with an actionable error." : undefined}>{held.map(({ gear }) => <button key={gear.id} type="button" className={k("list-row")} onClick={() => go(`/media/equipment/${gear.tag}`)}><span>{equipCategory(gear.category).icon}</span><span className={k("lr-main")}><b>{gear.make} {gear.model}</b><span className={k("code")}>{gear.tag}</span></span></button>)}{!held.length && <Empty pad={18}>Nothing held.</Empty>}</Card>
        </div>
      </div>
    </>
  );
}
