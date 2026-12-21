"use client";

import { useState } from "react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { reviewVersion, setDeliverable } from "@/lib/demos/nerve-media-actions";
import { deliverableTypes, delivStatus, projectTypes, units, type DelivStatus } from "@/lib/demos/nerve-media-config";
import { canDeliver, delivMovesFor, dtypeOf, fmt, onDeliv, plural, projectOf, reviews, shortName, stillOpen, typeOf, userOf, waitingReviews } from "@/lib/demos/nerve-media";
import type { Deliverable } from "@/lib/demos/nerve-media-types";
import { DeliverableDrawer } from "../drawers";
import { AssignWork, ExportForm, RequestChanges, SubmitVersion } from "../forms";
import { Kanban } from "../kanban";
import { k, useM } from "../media-context";
import { andList, Av, B, Card, Chip, Kpi, Live, matches, PageHero, PickMenu, Pill, Search, Tag } from "../ui";

const columns: DelivStatus[] = ["not_started", "in_progress", "in_review", "changes_requested", "approved", "delivered"];
const verb: Partial<Record<DelivStatus, string>> = { in_progress: "Start work", in_review: "Submit for review", approved: "Approve", changes_requested: "Request changes", delivered: "Mark delivered", not_required: "Mark not required", cancelled: "Cancel" };

/** What moving a deliverable does: some moves need a link or a reason first. Project pages use it too. */
export function useMoveDeliverable() {
  const { me, change, modal, say } = useM();
  return (x: Deliverable, to: DelivStatus) => {
    if (to === "in_review") return modal(<SubmitVersion id={x.id} />);
    if (to === "changes_requested") return modal(<RequestChanges id={x.id} />);
    if (to === "approved") return change((now) => reviewVersion(now, me, x.id, true), "Approved. Everyone on it has been told", { kind: "approve", what: `approved “${x.title}”`, project: x.project, before: delivStatus[x.status].l, after: "Approved" });
    change((now) => setDeliverable(now, x.id, to), `${x.title} → ${delivStatus[to].l}`, { kind: to === "delivered" ? "complete" : "status", what: `moved “${x.title}”`, project: x.project, before: delivStatus[x.status].l, after: delivStatus[to].l });
    if (to === "cancelled") say(`${x.title} is cancelled.`);
  };
}

export default function PipelinePage({ path }: { path: string }) {
  const { d, me, go, drawer, modal, say } = useM();
  const ask = new URLSearchParams(path.split("?")[1] ?? ""), team = d.teams.find((t) => t.id === Number(ask.get("team"))), review = ask.get("tab") === "review";
  const [q, setQ] = useState("");
  const [f, setF] = useState<Record<"type" | "owner" | "unit" | "ptype", number[]>>({ type: [], owner: [], unit: [], ptype: [] });
  const move = useMoveDeliverable();
  const crew = me.role === "employee", on = (list: number[], id: number) => !list.length || list.includes(id);
  const list = d.deliverables.filter((x) => {
    const p = projectOf(d, x.project)!;
    return (!crew || onDeliv(x, me.id) || p.pm === me.id) && matches(q, x.title, p.name) && on(f.type, x.type) && on(f.owner, x.owner) && on(f.unit, p.unit) && on(f.ptype, p.type) && (!team || userOf(d, x.owner).team === team.id) && (!review || x.status === "in_review");
  }).sort((a, b) => a.due.localeCompare(b.due));
  const flight = list.filter(stillOpen), late = flight.filter((x) => x.due < d.today), projects = new Set(list.map((x) => x.project)).size, waiting = list.filter((x) => x.status === "in_review").length;
  const oldest = Math.max(0, ...late.map((x) => daysBetween(x.due, d.today))), done = list.filter((x) => x.done && x.done >= addDays(d.today, -30));
  const shown = new Set(waitingReviews(d, me).map((x) => x.id)), filtered = !!q || Object.values(f).some((x) => x.length) || !!team || review;
  const people = d.users.filter((u) => u.active && u.role !== "admin");
  const moves = (x: Deliverable) => delivMovesFor(d, x, me);
  return (
    <>
      <PageHero icon="flow" group="Production" title="Production Pipeline" tag="Keep it flowing"
        live={late.length ? <Live tone="bad">{late.length} overdue · oldest {oldest}d</Live> : waiting ? <Live tone="info">{waiting} in review</Live> : <Live>Everything on time</Live>}
        sub={<>{crew ? "Your deliverables, by status" : "Every deliverable in the department, by status"} — {andList([<><b>{flight.length}</b> in flight across <b>{plural(projects, "project")}</b></>, late.length ? <><b>{late.length}</b> overdue</> : "nothing overdue", <><b>{waiting}</b> awaiting review</>])}.</>}
        actions={<><B icon="download" onClick={() => modal(<ExportForm what="the pipeline" rows={list.length} />)}>Export</B>{!crew && <B cls="primary" icon="plus" onClick={() => modal(<AssignWork />, "wide")}>Assign work</B>}</>}
        kpis={[<Kpi key="a" label="In flight" value={flight.length} meta={`across ${plural(projects, "project")}`} />, <Kpi key="b" label="Overdue" value={late.length} tone={late.length ? "alert" : ""} meta={late.length ? `oldest ${oldest}d` : "clean"} />, <Kpi key="c" label="Awaiting review" value={waiting} meta={`${list.filter((x) => shown.has(x.id)).length} versions pending`} />, <Kpi key="d" label="Delivered (30d)" value={done.length} meta={`weighted ${done.reduce((n, x) => n + x.weight, 0)}`} />]} />
      <Card body="tight" cls="mb4"><div className={k("f wrap gap2 ac")}>
        <Search value={q} set={setQ} placeholder="Filter deliverables…" />
        <PickMenu label="Deliverable type" options={deliverableTypes} picked={f.type} set={(type) => setF({ ...f, type })} /><PickMenu label="Owner" options={people} picked={f.owner} set={(owner) => setF({ ...f, owner })} /><PickMenu label="Academic unit" options={units} picked={f.unit} set={(unit) => setF({ ...f, unit })} /><PickMenu label="Project type" options={projectTypes} picked={f.ptype} set={(ptype) => setF({ ...f, ptype })} />
        {team && <Chip>Team: {team.name}</Chip>}{review && <Chip>Status: In review</Chip>}
        {filtered && <B cls="sm ghost" onClick={() => { setQ(""); setF({ type: [], owner: [], unit: [], ptype: [] }); if (team || review) go("/media/pipeline"); }}>Clear</B>}
        <span className={k("ml-auto small mut3")}>{list.length} deliverables</span>
      </div></Card>
      <Kanban items={list} idOf={(x) => x.id} columnOf={(x) => x.status} titleOf={(x) => x.title} open={(x) => drawer(<DeliverableDrawer id={x.id} />)}
        columns={columns.map((c) => ({ id: c, name: delivStatus[c].l, head: <Pill s={delivStatus[c]} />, ...(c === "in_review" ? { limit: 8, what: "in review" } : {}) }))}
        movable={(x) => moves(x).length > 0}
        moves={(x) => [{ title: `Status: ${delivStatus[x.status].l}` }, ...moves(x).map((to) => ({ label: `→ ${verb[to] ?? delivStatus[to].l}`, run: () => move(x, to) })), { line: true as const }, { label: "Open", run: () => drawer(<DeliverableDrawer id={x.id} />) }]}
        drop={(x, to) => moves(x).includes(to as DelivStatus) ? move(x, to as DelivStatus) : say(to === "delivered" && !canDeliver(d, x, me) ? "It needs an approved version before it can be delivered." : to === "approved" ? "Only a reviewer who is not on the work can approve it, once a version is in." : `It cannot go from ${delivStatus[x.status].l} to ${delivStatus[to as DelivStatus].l}.`, true)}
        card={(x, button) => { const p = projectOf(d, x.project)!, over = x.due < d.today && x.status !== "delivered"; return <><div className={k("kc-top")}><span style={{ color: typeOf(p.type).color }}>{dtypeOf(x.type).icon}</span><span className={k("kc-name")} title={p.code}>{x.title}</span>{over && <Tag tone="danger" mark="flag">{daysBetween(x.due, d.today)}d</Tag>}{button}</div><div className={k("kc-title")}>{p.name}</div><div className={k("kc-foot")}><Av id={x.owner} cls="xs" /><span className={k("trunc")}>{shortName(userOf(d, x.owner).name)}</span><span className={k("sp")} /><span>{fmt(x.due)}</span></div></>; }} />
      <div className={k("note mt4")}><span className={k("hide-m")}>{reviews(me) ? "Drag a card to change its status." : "Drag your cards to In progress; reviewers approve from the drawer."}</span><span className={k("m-only")}>Tap ⋯ on a card to change its status.</span></div>
    </>
  );
}
