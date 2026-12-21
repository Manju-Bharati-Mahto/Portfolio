"use client";

import { useState, type CSSProperties } from "react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { moveProject } from "@/lib/demos/nerve-media-actions";
import { priorities, projectTypes, projStatus, units, type Priority, type ProjStatus } from "@/lib/demos/nerve-media-config";
import { academicYear, activeStatuses, addMonths, closeBlockers, fmt, liveDeliverables, monthOf, onProject, plural, projectHours, projectMoves, projectProgress, runsProject, stillOpen, typeOf, userOf, visibleProjects } from "@/lib/demos/nerve-media";
import type { Project } from "@/lib/demos/nerve-media-types";
import { ExportForm, NewProjectForm } from "../../forms";
import { Ic } from "../../icons";
import { Kanban } from "../../kanban";
import { k, useM, useTab, type MenuRow } from "../../media-context";
import { andList, Av, AvStack, B, Bar, Card, Chip, Confirm, Empty, Group, IconB, Kpi, Live, Mark, matches, MenuB, opens, PageHero, PickMenu, Pill, Pri, priorityName, Search } from "../../ui";
import { ProjectCalendar } from "./calendar";
import ProjectDetail from "./detail";

const modes = [{ key: "list", label: "List", icon: "list" }, { key: "table", label: "Table", icon: "table" }, { key: "kanban", label: "Kanban", icon: "board" }, { key: "timeline", label: "Timeline", icon: "timeline" }, { key: "calendar", label: "Calendar", icon: "calendar" }, { key: "gallery", label: "Gallery", icon: "gallery" }] as const;
type Mode = (typeof modes)[number]["key"];
// Where Projects opens, kept for the visit as a person's own choice
let opensIn: Mode = "list";
const order = Object.keys(projStatus) as ProjStatus[];
export const unitName = (id: number) => units.find((u) => u.id === id)?.name ?? "—";

/** Moves a project on, asking first when it would close with work still open. */
export function useProjectMoves() {
  const { d, me, change, modal } = useM();
  const go = (p: Project, to: ProjStatus) => change((now) => moveProject(now, me, p.id, to), `Status → ${projStatus[to].l}`, { kind: "status", what: "changed the status", project: p.id, before: projStatus[p.status].l, after: projStatus[to].l });
  const move = (p: Project, to: ProjStatus) => {
    const open = closeBlockers(d, p.id);
    if (to === "completed" && p.status !== "archived" && open.length) return modal(<Confirm title="Close with open deliverables?" sub={p.name} yes="Close anyway" danger ask="Why it can close now" run={() => go(p, to)}><div className={k("note warn mb3")}><b>{plural(open.length, "deliverable")} not delivered yet:</b>{open.slice(0, 6).map((x) => <div key={x.id}>◆ {x.title}</div>)}</div></Confirm>);
    if (to === "cancelled") return modal(<Confirm title="Cancel project?" sub={p.name} yes="Cancel project" danger run={() => go(p, to)}>Its open work leaves everyone’s day. This cannot be undone.</Confirm>);
    go(p, to);
  };
  const rows = (p: Project): MenuRow[] => { const list = projectMoves(d, p, me); return list.length ? [{ title: `Allowed from ${projStatus[p.status].l}` }, ...list.map((to) => ({ label: projStatus[to].l, icon: projStatus[to].ico, run: () => move(p, to) }))] : [{ title: "Status changes: the project’s Team Lead, owner/PM or an Admin" }]; };
  const remove = (p: Project) => modal(<Confirm title="Delete project?" sub={p.name} yes="Delete project" danger run={() => change((now) => ({ projects: now.projects.filter((x) => x.id !== p.id), deliverables: now.deliverables.filter((x) => x.project !== p.id), shoots: now.shoots.filter((x) => x.project !== p.id), links: now.links.filter((x) => x.project !== p.id), bookings: now.bookings.map((b) => (b.project === p.id && b.status === "reserved" ? { ...b, status: "cancelled" } : b)) }), `${p.name} deleted.`, { kind: "other", what: `deleted the project “${p.name}”` })}>Its deliverables, shoots and links go with it. Hours already logged stay in the daily reports.</Confirm>);
  return { move, rows, remove };
}

interface Filters { type: number[]; status: number[]; unit: number[]; priority: number[]; year: string; mine: boolean; q: string }
const none: Filters = { type: [], status: [], unit: [], priority: [], year: "", mine: false, q: "" };
const views: [string, Partial<Filters>][] = [["Everything urgent", { priority: [1, 2] }], ["Waiting for approval", { status: [1] }], ["In production now", { status: [4, 5] }], ["Events and tours", { type: [1, 2] }]];

export default function ProjectsPage({ path }: { path: string }) {
  const id = Number(path.split("?")[0].split("/")[3]);
  return id ? <ProjectDetail path={path} id={id} /> : <AllProjects />;
}
function AllProjects() {
  const { d, me, modal, say } = useM();
  const [mode, setMode] = useTab(modes.map((m) => m.key), opensIn, "view");
  const [first, setFirst] = useState(opensIn);
  const [f, setF] = useState(none);
  const all = visibleProjects(d, me), on = (list: number[], id: number) => !list.length || list.includes(id);
  const list = all.filter((p) => matches(f.q, p.name, p.code, p.about, unitName(p.unit)) && on(f.type, p.type) && on(f.status, order.indexOf(p.status) + 1) && on(f.unit, p.unit) && on(f.priority, priorities.indexOf(p.priority) + 1) && (!f.year || academicYear(p.start) === f.year) && (!f.mine || onProject(p, me.id)));
  const active = all.filter((p) => activeStatuses.includes(p.status)), ids = new Set(active.map((p) => p.id)), making = active.filter((p) => p.status === "in_production" || p.status === "in_review").length;
  const ending = active.filter((p) => p.end >= d.today && p.end <= addDays(d.today, 7)).length, past = active.filter((p) => p.end < d.today).length, years = [...new Set(all.map((p) => academicYear(p.start)))].sort().reverse();
  const filtered = f.q || f.mine || f.type.length || f.status.length || f.unit.length || f.priority.length;
  const create = () => modal(<NewProjectForm />, "wide");
  return (
    <>
      <PageHero icon="folder" group="Production" title="Projects" tag="Every story we’re telling"
        live={past ? <Live tone="bad">{past} past their end date</Live> : ending ? <Live tone="info">{ending} ending this week</Live> : <Live>{active.length} active</Live>}
        sub={<>Events, tours, deputations and campaigns: {andList([<b key="a">{plural(active.length, "active project")}</b>, <><b>{making}</b> in production</>, <><b>{ending}</b> ending in the next 7 days</>])}.</>}
        actions={<><MenuB rows={() => [{ title: "Saved views: every filter set is kept" }, ...views.map(([label, x]) => ({ label, icon: "clock", run: () => { setF({ ...none, ...x }); say(`Applied “${label}”`); } }))]}><Ic n="history" /> Saved views</MenuB><B icon="download" onClick={() => modal(<ExportForm what="projects" rows={list.length} />)}>Export</B><B cls="primary" icon="plus" onClick={create}>New project <span className={k("kbd")}>P</span></B></>}
        kpis={[<Kpi key="a" label="Active projects" value={active.length} meta={`${all.length} in total`} />, <Kpi key="b" label="In production" value={making} meta="shooting, editing or in review" />, <Kpi key="c" label="Ending this week" value={ending} meta="end date within 7 days" />, <Kpi key="d" label="Past end date" value={past} tone={past ? "alert" : ""} meta={past ? "still open" : "none"} />, <Kpi key="e" label="Open deliverables" value={d.deliverables.filter((x) => ids.has(x.project) && stillOpen(x)).length} meta="across active projects" />]} />
      <Card body="tight" cls="mb4"><div className={k("f wrap gap2 ac")}>
        <Search value={f.q} set={(q) => setF({ ...f, q })} placeholder="Filter projects…" width={280} />
        <PickMenu label="Type" options={projectTypes} picked={f.type} set={(type) => setF({ ...f, type })} />
        <PickMenu label="Status" options={order.map((s, i) => ({ id: i + 1, name: projStatus[s].l, icon: projStatus[s].ico }))} picked={f.status} set={(status) => setF({ ...f, status })} />
        <PickMenu label="Academic unit" options={units} picked={f.unit} set={(unit) => setF({ ...f, unit })} />
        <PickMenu label="Priority" options={priorities.map((p: Priority, i) => ({ id: i + 1, name: priorityName(p) }))} picked={f.priority} set={(priority) => setF({ ...f, priority })} />
        <MenuB cls="btn sm" rows={() => [{ label: "All years", on: !f.year, run: () => setF({ ...f, year: "" }) }, ...years.map((y) => ({ label: y, on: f.year === y, run: () => setF({ ...f, year: y }) }))]}>{f.year || "All years"} ▾</MenuB>
        <B cls={`sm ${f.mine ? "primary" : ""}`} aria-pressed={f.mine} onClick={() => setF({ ...f, mine: !f.mine })}>Only mine</B>
        {filtered ? <B cls="sm ghost" onClick={() => setF(none)}>Clear</B> : null}
        <span className={k("ml-auto f gap2 ac")}><span className={k("small mut3")}>{list.length} of {all.length}</span><Group label="View" options={modes} on={mode} set={setMode} /><MenuB cls="icon-btn" label="Choose where Projects opens for you" rows={() => [{ title: "Projects opens in" }, ...modes.map((m) => ({ label: m.label, icon: m.icon, on: first === m.key, run: () => { opensIn = m.key; setFirst(m.key); say(`Projects will open in ${m.label} for you`); } }))]}><Ic n="kebab" /></MenuB></span>
      </div></Card>
      {!list.length ? <div className={k("empty")}><div className={k("e-ico")}>◌</div><h4>No projects match</h4><p>Adjust the filters, or create one.</p><B cls="primary" onClick={create}>＋ New project</B></div>
        : mode === "list" ? <List list={list} /> : mode === "table" ? <Table list={list} /> : mode === "kanban" ? <Board list={list} /> : mode === "timeline" ? <Timeline list={list} /> : mode === "calendar" ? <ProjectCalendar list={list} /> : <Gallery list={list} />}
    </>
  );
}

function List({ list }: { list: Project[] }) {
  const { d, me, go } = useM();
  const { remove } = useProjectMoves();
  return <>{order.filter((s) => list.some((p) => p.status === s)).map((s) => { const rows = list.filter((p) => p.status === s); return (
    <div key={s} className={k("sec")}><div className={k("sec-head")}><Pill s={projStatus[s]} /><span className={k("small mut3")}>{rows.length}</span></div>
      <div className={k("card")}><div className={k("card-body flush")}>{rows.map((p) => { const pct = projectProgress(d, p.id), work = liveDeliverables(d, p.id), t = typeOf(p.type); return (
        <div key={p.id} className={k("list-row proj-row")} {...opens(() => go(`/media/projects/${p.id}`))} aria-label={`Open ${p.name}`}>
          <span className={k("pj-ico")} style={{ color: t.color }}><Mark of={t.icon} /></span>
          <span className={k("lr-main")}><b>{p.name}</b><span><span className={k("code")}>{p.code}</span> · {t.name} · {unitName(p.unit)} · {fmt(p.start)}–{fmt(p.end)}</span></span>
          <span className={k("hide-sm pj-prog")}><Bar pct={pct} /><span className={k("xsmall b pj-pct")}>{pct}%</span></span>
          <span className={k("hide-sm chip pj-dl")} title="Deliverables delivered">{work.filter((x) => x.status === "delivered").length}/{work.length} ◆</span>
          <span className={k("hide-sm")}><AvStack ids={p.crew.map((c) => c.user)} max={3} /></span><Pri p={p.priority} />
          {me.role === "admin" ? <IconB icon="trash" label={`Delete ${p.name}`} style={{ flex: "0 0 auto", color: "var(--danger)" }} onClick={() => remove(p)} /> : <span className={k("hide-sm")} aria-hidden />}
        </div>); })}</div></div></div>); })}</>;
}

type Col = "name" | "code" | "type" | "unit" | "status" | "priority" | "progress" | "owner" | "start" | "end";
const cols: [Col, string][] = [["name", "Project"], ["code", "Code"], ["type", "Type"], ["unit", "Academic Unit"], ["status", "Status"], ["priority", "Priority"], ["progress", "Progress"], ["owner", "Owner"], ["start", "Start"], ["end", "End"]];
function Table({ list }: { list: Project[] }) {
  const { d, me, go } = useM();
  const { remove } = useProjectMoves();
  const [sort, setSort] = useState<{ by: Col; up: boolean }>({ by: "end", up: true });
  const [dense, setDense] = useState(false);
  const [off, setOff] = useState<Col[]>([]);
  const value = (p: Project): string | number => sort.by === "progress" ? projectProgress(d, p.id) : sort.by === "type" ? typeOf(p.type).name : sort.by === "unit" ? unitName(p.unit) : sort.by === "owner" ? userOf(d, p.owner).name : sort.by === "status" ? order.indexOf(p.status) : sort.by === "priority" ? priorities.indexOf(p.priority) : p[sort.by];
  const rows = [...list].sort((a, b) => { const x = value(a), y = value(b); return (x < y ? -1 : x > y ? 1 : 0) * (sort.up ? 1 : -1); }), shown = cols.filter(([key]) => !off.includes(key));
  const cell = (p: Project, key: Col) => { const t = typeOf(p.type), pct = projectProgress(d, p.id); return ({
    name: <td className={k("t-main")}>{p.name}</td>, code: <td className={k("code")}>{p.code}</td>, type: <td><Chip><span className={k("dot")} style={{ background: t.color }} />{t.name}</Chip></td>, unit: <td className={k("small")}>{unitName(p.unit)}</td>, status: <td><Pill s={projStatus[p.status]} /></td>, priority: <td><Pri p={p.priority} /></td>,
    progress: <td><div className={k("f ac gap2")}><Bar pct={pct} /><span className={k("xsmall")}>{pct}%</span></div></td>, owner: <td><Av id={p.owner} /></td>, start: <td className={k("small nowrap")}>{fmt(p.start)}</td>, end: <td className={k("small nowrap")}>{fmt(p.end)}</td> })[key]; };
  return (
    <Card title="Table view" body="flush" actions={<><B cls="xs" aria-pressed={dense} onClick={() => setDense(!dense)}>Density</B><MenuB cls="btn xs" rows={() => cols.slice(1).map(([key, label]) => ({ label, on: !off.includes(key), run: () => setOff(off.includes(key) ? off.filter((x) => x !== key) : [...off, key]) }))}>Columns</MenuB></>}>
      <div className={k("tbl-wrap")} tabIndex={0} role="region" aria-label="Projects table"><table className={k(`tbl ${dense ? "dense" : ""}`)}><thead><tr>{shown.map(([key, label]) => <th key={key} className={k("sortable")} aria-sort={sort.by === key ? (sort.up ? "ascending" : "descending") : "none"}><button type="button" style={{ font: "inherit", color: "inherit" }} onClick={() => setSort({ by: key, up: sort.by === key ? !sort.up : true })}>{label}{sort.by === key ? (sort.up ? " ▲" : " ▼") : ""}</button></th>)}<th className={k("num")}>Deliverables</th><th className={k("num")}>Hours</th>{me.role === "admin" && <th aria-label="Delete" />}</tr></thead>
        <tbody>{rows.map((p) => { const work = liveDeliverables(d, p.id); return <tr key={p.id} className={k("click")} {...opens(() => go(`/media/projects/${p.id}`))}>{shown.map(([key]) => <Cell key={key}>{cell(p, key)}</Cell>)}<td className={k("num")}>{work.filter((x) => x.status === "delivered").length}/{work.length}</td><td className={k("num")}>{projectHours(d, p.id).toFixed(0)}h</td>{me.role === "admin" && <td className={k("num")}><IconB icon="trash" label={`Delete ${p.name}`} style={{ color: "var(--danger)" }} onClick={() => remove(p)} /></td>}</tr>; })}</tbody></table></div>
    </Card>
  );
}
const Cell = ({ children }: { children: React.ReactNode }) => <>{children}</>;

function Board({ list }: { list: Project[] }) {
  const { d, me, go, say } = useM();
  const { move, rows } = useProjectMoves();
  const columns = (["proposed", "approved", "planning", "in_production", "in_review", "delivered", "completed"] as ProjStatus[]).filter((c) => c !== "proposed" || list.some((p) => p.status === "proposed"));
  const may = (p: Project) => projectMoves(d, p, me).length > 0;
  return (
    <>
      <div className={k("note mb3")}><span className={k("hide-m")}>Drag a card to change status.</span><span className={k("m-only")}>Tap ⋯ on a card to change its status.</span>{!list.some((p) => runsProject(d, p, me)) && " You have read-only access to status here."}</div>
      <Kanban items={list} idOf={(p) => p.id} columnOf={(p) => p.status} titleOf={(p) => p.name} movable={may} moves={rows} open={(p) => go(`/media/projects/${p.id}`)}
        columns={columns.map((c) => ({ id: c, name: projStatus[c].l, head: <Pill s={projStatus[c]} /> }))}
        drop={(p, to) => projectMoves(d, p, me).includes(to as ProjStatus) ? move(p, to as ProjStatus) : say(to === "completed" && p.status === "delivered" ? `${plural(closeBlockers(d, p.id).length, "deliverable")} must be delivered first.` : `It cannot go from ${projStatus[p.status].l} to ${projStatus[to as ProjStatus].l}.`, true)}
        card={(p, button) => { const t = typeOf(p.type); return <><div className={k("kc-top")}><Chip style={{ borderColor: t.color }}><span className={k("dot")} style={{ background: t.color }} />{t.name}</Chip>{(p.priority === "urgent" || p.priority === "high") && <Pri p={p.priority} />}{button}</div><div className={k("kc-title")}>{p.name}</div><Bar pct={projectProgress(d, p.id)} /><div className={k("kc-foot mt2")}><span className={k("code")}>{p.code}</span><span className={k("sp")} /><AvStack ids={p.crew.map((c) => c.user)} max={3} cls="xs" /><span>{fmt(p.end)}</span></div></>; }} />
    </>
  );
}

function Timeline({ list }: { list: Project[] }) {
  const { d, go } = useM();
  const from = addMonths(d.today, -5), to = addMonths(d.today, 4), span = daysBetween(from, to), at = (day: string) => (daysBetween(from, day) / span) * 100, now = at(d.today);
  const months = Array.from({ length: 9 }, (_, i) => addMonths(from, i));
  return (
    <div className={k("gantt")} tabIndex={0} role="region" aria-label="Projects on a timeline"><div className={k("gantt-grid")}>
      <div className={k("gantt-head")}><div className={k("gh-name")}>Project</div><div className={k("gh-months")}>{months.map((m) => <div key={m} className={k("gh-m")}>{monthOf(m)}</div>)}</div></div>
      {[...list].filter((p) => p.end >= from && p.start < to).sort((a, b) => a.start.localeCompare(b.start)).map((p) => { const l = Math.max(0, at(p.start)); return <div key={p.id} className={k("gantt-row")}><div className={k("g-name")} title={p.name}>{p.name}</div><div className={k("g-track")}><button type="button" className={k("gantt-bar")} style={{ left: `${l}%`, width: `${Math.max(1.2, Math.min(100, at(p.end)) - l)}%`, background: typeOf(p.type).color }} title={`${p.name} · ${fmt(p.start)}–${fmt(p.end)}`} onClick={() => go(`/media/projects/${p.id}`)}>{p.name}</button></div></div>; })}
      <div className={k("gantt-today")} style={{ left: `calc(230px + (100% - 230px) * ${now / 100})` }} title="Today" />
    </div></div>
  );
}

export const coverOf = (color: string): CSSProperties => ({ background: `linear-gradient(150deg,${color},color-mix(in srgb,${color} 55%, #000))` });
function Gallery({ list }: { list: Project[] }) {
  const { d, go } = useM();
  const done = list.filter((p) => ["delivered", "completed", "archived", "in_review"].includes(p.status));
  return (
    <>
      <div className={k("note mb4")}>A visual index of delivered work. Cover images come from the project’s first delivered photo set; placeholders render the type colour until one exists.</div>
      <div className={k("gal")}>{(done.length ? done : list).map((p) => { const t = typeOf(p.type), work = liveDeliverables(d, p.id); return <button key={p.id} type="button" className={k("gal-card")} style={{ textAlign: "left" }} onClick={() => go(`/media/projects/${p.id}`)}><div className={k("gal-cover")} style={coverOf(t.color)}>{t.icon}</div><div className={k("gal-body")}><h4>{p.name}</h4><div className={k("f wrap gap2 mb2")}><span className={k("tag")}>{academicYear(p.start)}</span><span className={k("tag")}>{t.name}</span></div><div className={k("between")}><span className={k("xsmall mut3")}>{work.filter((x) => x.status === "delivered").length}/{work.length} delivered</span><Pill s={projStatus[p.status]} /></div></div></button>; })}</div>
      {!list.length && <Empty>Nothing here yet.</Empty>}
    </>
  );
}
