"use client";

import { useState } from "react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { castEvent, cleared } from "@/lib/demos/nerve-media-casting";
import { clockNow, moveProject, tell } from "@/lib/demos/nerve-media-actions";
import { delivStatus, priorities, projStatus, type DelivStatus, type Priority } from "@/lib/demos/nerve-media-config";
import { academicYear, dtypeOf, fmt, hm, liveDeliverables, minutesOf, onDeliv, plural, projectHours, projectOf, projectProgress, rel, runsProject, stillOpen, typeOf, userOf, visibleProjects } from "@/lib/demos/nerve-media";
import type { Deliverable, Project } from "@/lib/demos/nerve-media-types";
import { DeliverableDrawer, PersonDrawer, ShootDrawer } from "../../drawers";
import { AddDeliverables, AssignWork } from "../../forms";
import { k, useM, useTab } from "../../media-context";
import { typeLine } from "../../parts";
import { Av, AvStack, B, Card, Chip, Dialog, Empty, Field, IconB, MenuB, opens, Pill, Pri, priorityName, Ring, Row, TableWrap, Tabs, Who } from "../../ui";
import { CastRequestForm } from "../casting/forms";
import { CastDrawer } from "../casting/drawers";
import { unitName, useProjectMoves } from "./index";
import { ActivityTab, CommentsTab, DeliverablesTab, EquipmentTab, FilesTab, LinkForm, ShootsTab } from "./tabs";

const keys = ["overview", "deliverables", "shoots", "equipment", "files", "activity", "comments"] as const;

export default function ProjectDetail({ id, path }: { id: number; path: string }) {
  const { d, me, go, change, modal, say } = useM();
  const { rows, remove } = useProjectMoves();
  // The address may name the tab as its own part, /media/projects/3/files, or as ?tab=files
  const last = path.split("?")[0].split("/")[4] as (typeof keys)[number];
  const [tab, setTab] = useTab(keys, keys.includes(last) ? last : "overview");
  const p = projectOf(d, id);
  if (!p) return <div className={k("empty")} style={{ padding: 64 }}><div className={k("e-ico")}>◌</div><h4>Project not found</h4><p>It may have been deleted.</p><B cls="mt3" onClick={() => go("/media/projects")}>All projects</B></div>;
  if (!visibleProjects(d, me).includes(p)) return <div className={k("empty")} style={{ padding: 64 }}><div className={k("e-ico")}>⚿</div><h4>You are not on this project</h4><p>Ask the project’s Team Lead to add you.</p><B cls="mt3" onClick={() => go("/media/projects")}>My projects</B></div>;
  const run = runsProject(d, p, me), t = typeOf(p.type), count = { deliverables: liveDeliverables(d, id).length, shoots: d.shoots.filter((s) => s.project === id).length, equipment: d.bookings.filter((b) => b.project === id && b.status !== "cancelled").length, files: d.links.filter((l) => l.project === id).length, comments: d.comments.filter((c) => c.on === "project" && c.target === id).length };
  const archive = () => change((now) => moveProject(now, me, id, "archived"), "Project archived", { kind: "status", what: "archived the project", project: id });
  return (
    <>
      <div className={k("page-head")}><div style={{ minWidth: 0 }}>
        <div className={k("crumb")}><button type="button" style={{ font: "inherit", color: "inherit" }} onClick={() => go("/media/projects")}>Projects</button> › <span className={k("code")}>{p.code}</span></div>
        <h1 className={k("page-title")}>{p.name}</h1>
        <div className={k("f wrap gap2 ac mt2")}><Chip><span className={k("dot")} style={{ background: t.color }} />{t.icon} {t.name}</Chip><MenuB cls={`status ${projStatus[p.status].c}`} label={`Status: ${projStatus[p.status].l}. Change it`} rows={() => rows(p)}>{projStatus[p.status].i} {projStatus[p.status].l} ▾</MenuB><Pri p={p.priority} /><Chip>{unitName(p.unit)}</Chip><Chip>{academicYear(p.start)}</Chip><span className={k("small mut3")}>{fmt(p.start)} → {fmt(p.end)}</span></div>
      </div>
        <div className={k("page-actions")}><span className={k("f ac gap2")}><Av id={p.owner} /><span className={k("small")}><b>{userOf(d, p.owner).name}</b></span></span>
          {run && <><B cls="primary" onClick={() => modal(<AddDeliverables project={id} />, "wide")}>＋ Add deliverable</B><B onClick={() => modal(<AssignWork project={id} />, "wide")}>＋ Assign work</B></>}
          <MenuB cls="btn" label="More actions" rows={() => [{ label: "Assign crew", icon: "users", off: !run, run: () => modal(<CrewForm p={p} />) }, { label: "Edit details", icon: "edit", off: !run, run: () => modal(<EditProject p={p} />, "wide") }, { label: "Add Drive link", icon: "link", run: () => modal(<LinkForm project={id} />) }, { label: "Copy link to project", icon: "copy", run: () => say("Link copied. This is a demo, so it points nowhere.") }, ...(me.role === "admin" ? [{ line: true as const }, { label: "Archive project", icon: "archive", off: p.status !== "completed", run: archive }, { label: "Delete project", icon: "trash", danger: true, run: () => { remove(p); } }] : [])]}>⋯</MenuB>
        </div></div>
      <Tabs on={tab} set={setTab} tabs={[{ key: "overview", label: "Overview" }, { key: "deliverables", label: "Deliverables", count: count.deliverables }, { key: "shoots", label: "Shoots", count: count.shoots }, { key: "equipment", label: "Equipment", count: count.equipment }, { key: "files", label: "Files & Links", count: count.files }, { key: "activity", label: "Activity" }, { key: "comments", label: "Comments", count: count.comments }]} />
      {tab === "overview" ? <Overview p={p} run={run} setTab={setTab} /> : tab === "deliverables" ? <DeliverablesTab p={p} run={run} /> : tab === "shoots" ? <ShootsTab p={p} run={run} /> : tab === "equipment" ? <EquipmentTab p={p} /> : tab === "files" ? <FilesTab p={p} run={run} /> : tab === "activity" ? <ActivityTab p={p} /> : <CommentsTab p={p} />}
    </>
  );
}

function DueChip({ x }: { x: Deliverable }) {
  const { d } = useM();
  const late = stillOpen(x) && x.due < d.today;
  return <Chip cls={late ? "warnchip" : ""} title={`Due ${fmt(x.due)}`}>{x.done ? `delivered ${fmt(x.done)}` : late ? `${daysBetween(x.due, d.today)}d late` : rel(x.due, d.today)}</Chip>;
}
function Overview({ p, run, setTab }: { p: Project; run: boolean; setTab: (t: (typeof keys)[number]) => void }) {
  const { d, me, change, go, modal, drawer } = useM();
  const work = liveDeliverables(d, p.id), shoots = d.shoots.filter((s) => s.project === p.id && s.status !== "cancelled"), pct = projectProgress(d, p.id), states = (Object.keys(delivStatus) as DelivStatus[]).map((s) => [s, work.filter((x) => x.status === s).length] as const).filter(([, n]) => n);
  const coming = shoots.filter((s) => s.date >= d.today).sort((a, b) => a.date.localeCompare(b.date)), next = work.filter(stillOpen).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5), team = d.teams.find((x) => x.id === p.team), left = daysBetween(d.today, p.end);
  const cast = d.casting.records.filter((r) => r.projects.includes(p.id)), log = d.log.filter((l) => l.project === p.id).slice(0, 8), open = (x: Deliverable) => drawer(<DeliverableDrawer id={x.id} />);
  const ring: Partial<Record<DelivStatus, string>> = { delivered: "var(--ok)", approved: "var(--brand-500)", in_review: "var(--info)", in_progress: "var(--warn)", changes_requested: "var(--danger)" };
  const people = p.crew.filter((c) => d.users.some((u) => u.id === c.user));
  const drop = (user: number) => change((now) => ({ projects: now.projects.map((x) => (x.id === p.id ? { ...x, crew: x.crew.filter((c) => c.user !== user) } : x)) }), `${userOf(d, user).name} removed from the project`, { kind: "other", what: `removed ${userOf(d, user).name} from the crew`, project: p.id });
  return (
    <div className={k("grid g21")}><div>
      <Card cls="mb4"><div className={k("f gap4 wrap")} style={{ alignItems: "center" }}>
        <Ring pct={pct} size="lg" label="weighted" title="Progress is weighted deliverable completion" />
        <div style={{ flex: "1 1 260px", minWidth: 0 }}>
          <div className={k("bar-seg mb2")} title="Deliverables by status">{states.map(([s, n]) => <i key={s} style={{ width: `${(n / work.length) * 100}%`, background: ring[s] ?? "var(--border-strong)" }} />)}</div>
          <div className={k("f wrap gap2 mb3")}>{states.map(([s, n]) => <Pill key={s} s={delivStatus[s]} extra={` · ${n}`} />)}</div>
          <dl className={k("kv")}>{team && <><dt>Team</dt><dd>{team.name}</dd></>}<dt>Owner / Team Lead</dt><dd>{userOf(d, p.owner).name}{team && team.lead !== p.owner && ` · ${userOf(d, team.lead).name}`}</dd><dt>Assigned</dt><dd><AvStack ids={p.crew.map((c) => c.user)} max={6} /></dd><dt>Logged hours</dt><dd><b>{projectHours(d, p.id).toFixed(1)}h</b></dd><dt>Shoots</dt><dd>{shoots.length}</dd><dt>Crew</dt><dd>{plural(people.length, "person", "people")}</dd><dt>Days left</dt><dd style={left < 0 && !["completed", "archived", "cancelled", "delivered"].includes(p.status) ? { color: "var(--danger)", fontWeight: 700 } : undefined}>{left < 0 ? `ended ${-left}d ago` : left}</dd></dl>
        </div></div>{p.about && <p className={k("small mut mt3")}>{p.about}</p>}</Card>
      <Card cls="mb4" title="Casting" body="flush" actions={<><Chip>{cast.length}</Chip><B cls="xs" onClick={() => modal(<CastRequestForm project={p.id} />, "wide")}>Request casting</B>{run && <MenuB cls="btn xs" rows={() => [{ title: "Link someone cleared for production" }, ...cleared(d.casting).filter((r) => !r.projects.includes(p.id)).map((r) => ({ label: r.name, hint: r.category, run: () => change((now) => ({ casting: { ...now.casting, records: now.casting.records.map((x) => (x.id === r.id ? { ...x, projects: [...x.projects, p.id] } : x)), ...castEvent(now.casting, "linked", r.code, me.id, now.today, clockNow(), r.id) } }), `${r.name} linked to this project`) }))]}>＋ Link</MenuB>}</>}>
        {cast.map((r) => <div key={r.id} className={k("list-row")} {...opens(() => drawer(<CastDrawer id={r.id} />))}><span className={k("lr-main")}><b>{r.name}</b><span><span className={k("code")}>{r.code}</span> · {r.profession}</span></span>{run && <B cls="xs ghost" onClick={() => change((now) => ({ casting: { ...now.casting, records: now.casting.records.map((x) => (x.id === r.id ? { ...x, projects: x.projects.filter((y) => y !== p.id) } : x)), ...castEvent(now.casting, "unlinked", r.code, me.id, now.today, clockNow(), r.id) } }), "Unlinked")}>Unlink</B>}</div>)}
        {!cast.length && <Empty pad={20}>No casting linked yet. Raise a casting request and the Casting Manager will find someone.</Empty>}</Card>
      <Card cls="mb4" title="Deliverable board" body="flush" actions={<B cls="xs" onClick={() => setTab("deliverables")}>All {work.length}</B>}>
        {work.slice(0, 8).map((x) => <div key={x.id} className={k("list-row dl-row")} {...opens(() => open(x))}><span>{dtypeOf(x.type).icon}</span><span className={k("lr-main")}><b>{x.title}</b><span>{typeLine(x.title, x.type) || "Deliverable"} · {x.versions.length ? `v${x.versions.length}` : "no version yet"}</span></span><span className={k("asg-set")}><span className={k("dl-who")}><Av id={x.owner} /><b>{userOf(d, x.owner).name}</b></span></span><DueChip x={x} /><Pill s={delivStatus[x.status]} /></div>)}
        {!work.length && <Empty pad={24} title="No deliverables yet">Add what this project must hand over, and the crew’s day fills itself.</Empty>}</Card>
      <Card title="Team & logged hours" body="flush" actions={run && <B cls="xs" onClick={() => modal(<CrewForm p={p} />)}>＋ Assign crew</B>}>
        <TableWrap label="Team and logged hours" head={<><th>Person</th><th className={k("num")}>Deliverables</th><th className={k("num")}>Hours logged</th><th aria-label="Actions" /></>}>{people.map((c) => { const ids = new Set(d.reports.filter((r) => r.user === c.user).map((r) => r.id)); return <tr key={c.user} className={k("click")} {...opens(() => me.role === "employee" ? drawer(<PersonDrawer id={c.user} />) : go(`/media/team/${c.user}`))}><td><div className={k("f ac gap2")}><Who id={c.user} sub={c.as} />{p.pm === c.user && <Chip>PM</Chip>}</div></td><td className={k("num")}>{work.filter((x) => onDeliv(x, c.user)).length}</td><td className={k("num")}>{hm(minutesOf(d.tasks.filter((t) => t.project === p.id && ids.has(t.report))))}</td><td className={k("num")}>{run && <IconB icon="x" label={`Remove ${userOf(d, c.user).name}`} onClick={() => drop(c.user)} />}</td></tr>; })}</TableWrap></Card>
    </div><div>
      <Card cls="mb4" title="Next deadlines" body="flush">{next.map((x) => <div key={x.id} className={k("list-row")} {...opens(() => open(x))}><span>{dtypeOf(x.type).icon}</span><span className={k("lr-main")}><b>{x.title}</b><span>{userOf(d, x.owner).name}</span></span><DueChip x={x} /></div>)}{!next.length && <Empty pad={20}>Nothing left to deliver.</Empty>}</Card>
      <Card cls="mb4" title="Shoots" body="flush">{(coming.length ? coming : shoots.slice(-3)).slice(0, 4).map((s) => <div key={s.id} className={k("list-row")} {...opens(() => drawer(<ShootDrawer id={s.id} />))}><span style={{ color: "var(--info)" }}>◉</span><span className={k("lr-main")}><b>{s.title}</b><span>{fmt(s.date)} · call {s.call} · {s.place}</span></span><Chip>{rel(s.date, d.today)}</Chip></div>)}{!shoots.length && <Empty pad={20}>No shoots planned.</Empty>}</Card>
      <Card title="Latest activity" actions={<B cls="xs" onClick={() => setTab("activity")}>All</B>}><div className={k("tl")}>{log.map((l) => <div key={l.id} className={k("tl-item")}><span className={k("tl-dot")} /><div className={k("tl-head")}><b>{userOf(d, l.user).name}</b> <span className={k("small")}>{l.what}</span></div><div className={k("tl-time")}>{l.date === d.today ? `today ${l.time}` : fmt(l.date)}</div></div>)}</div>{!log.length && <Empty pad={20}>Nothing has happened yet.</Empty>}</Card>
    </div></div>
  );
}

function CrewForm({ p }: { p: Project }) {
  const { d, me, change, closeModal } = useM();
  const [who, setWho] = useState(p.crew.map((c) => c.user));
  const [pm, setPm] = useState(p.pm ?? 0);
  const save = () => { change((now) => ({ projects: now.projects.map((x) => (x.id === p.id ? { ...x, pm: who.includes(pm) ? pm : null, crew: who.map((user) => x.crew.find((c) => c.user === user) ?? { user, as: userOf(now, user).job }) } : x)), ...tell(now, me.id, who.filter((u) => !p.crew.some((c) => c.user === u)), { title: "You are on a project", body: p.name, icon: "folder", go: `/media/projects/${p.id}` }) }), "Crew saved", { kind: "other", what: "changed the crew", project: p.id }); closeModal(); };
  return (
    <Dialog title="Assign crew" sub={p.name} foot={<B cls="primary" onClick={save}>Save crew</B>}>
      <div className={k("f wrap gap2 mb4")} role="group" aria-label="Crew">{d.users.filter((u) => u.active && u.role !== "admin").map((u) => { const on = who.includes(u.id); return <button key={u.id} type="button" aria-pressed={on} className={k(`chip ${on ? "sel" : ""}`)} onClick={() => setWho(on ? who.filter((x) => x !== u.id) : [...who, u.id])}>{u.name}</button>; })}</div>
      <Field label="Project manager" hint="Runs the project day to day and can change its status."><select className={k("inp")} value={pm} onChange={(e) => setPm(Number(e.target.value))}><option value={0}>Nobody yet</option>{who.map((u) => <option key={u} value={u}>{userOf(d, u).name}</option>)}</select></Field>
    </Dialog>
  );
}
function EditProject({ p }: { p: Project }) {
  const { change, closeModal } = useM();
  const [f, setF] = useState({ name: p.name, priority: p.priority as Priority, start: p.start, end: p.end, about: p.about });
  const error = !f.name.trim() ? "Name is required" : f.end < f.start ? "The end date is before the start date" : null;
  return (
    <Dialog title="Edit details" sub={p.code} foot={<B cls="primary" disabled={!!error} onClick={() => { change((now) => ({ projects: now.projects.map((x) => (x.id === p.id ? { ...x, ...f, name: f.name.trim() } : x)) }), "Project saved", { kind: "other", what: "edited the project details", project: p.id }); closeModal(); }}>Save changes</B>}>
      <Field label="Project name" need error={error}><input className={k("inp")} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Row><Field label="Priority"><select className={k("inp")} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}>{priorities.map((x) => <option key={x} value={x}>{priorityName(x)}</option>)}</select></Field><Field label="Start date"><input type="date" className={k("inp")} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value || addDays(f.end, 0) })} /></Field><Field label="End date"><input type="date" className={k("inp")} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value || f.start })} /></Field></Row>
      <Field label="About"><textarea className={k("inp")} value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
    </Dialog>
  );
}
