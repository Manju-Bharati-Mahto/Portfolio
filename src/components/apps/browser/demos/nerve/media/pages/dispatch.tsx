"use client";

import { useState, type ReactNode } from "react";
import { archiveSent, dispatchQueue, DISPATCH_SLA, sentOf, waited, waitingSince } from "@/lib/demos/nerve-media-intake";
import { dtypeOf, fmt, latest, projectOf, userOf } from "@/lib/demos/nerve-media";
import type { Deliverable } from "@/lib/demos/nerve-media-types";
import { DeliverableDrawer } from "../drawers";
import { k, useM, useTab } from "../media-context";
import { typeLine } from "../parts";
import { andList, B, Card, Chip, Denied, Dialog, Empty, Kpi, Live, matches, opens, PageHero, TableWrap, Tabs, Tag } from "../ui";
import { DispatchForm, managesIntake } from "./intake/forms";

const KV = ({ l, children }: { l: string; children: ReactNode }) => <div className={k("dc-kv")}><span className={k("dc-k")}>{l}</span><span className={k("dc-v")}>{children}</span></div>;
export default function DispatchPage() {
  const { d, me, change, drawer } = useM();
  const [tab, setTab] = useTab(["queue", "delivered", "archive"] as const);
  const [q, setQ] = useState("");
  if (!managesIntake(me.role)) return <Denied>The dispatch queue belongs to the Operations Coordinator.</Denied>;
  const queue = dispatchQueue(d), late = queue.filter((x) => waited(x, d.today) >= DISPATCH_SLA).length, sent = d.intake.sent.filter((s) => s.state === "sent"), old = d.intake.sent.filter((s) => s.state === "archived"), today = d.intake.sent.filter((s) => s.on === d.today).length, hours = `${DISPATCH_SLA * 24}h`;
  const rows = (tab === "archive" ? old : sent).flatMap((s) => { const x = d.deliverables.find((v) => v.id === s.deliverable), p = x && projectOf(d, x.project); return x && p && matches(q, x.title, p.name, s.to) ? [{ s, x, p }] : []; }).sort((a, b) => b.s.on.localeCompare(a.s.on));
  return (
    <>
      <PageHero icon="send" group="Operations" title="Dispatch" tag="Out the door, on time" live={late ? <Live tone="bad">{late} waiting over {hours}</Live> : queue.length ? <Live tone="info">{queue.length} ready to send</Live> : <Live tone="neutral" still>Queue clear</Live>}
        sub={<>Approved work, out the door. Nothing is archived without a recorded recipient: {andList([<><b>{queue.length}</b> ready for dispatch</>, <><b>{today}</b> dispatched today</>, <><b>{old.length}</b> archived</>])}.</>}
        kpis={[<Kpi key="1" label="Ready for dispatch" value={queue.length} tone={late ? "alert" : ""} onClick={() => setTab("queue")} />, <Kpi key="2" label="Waiting too long" value={late} tone={late ? "alert" : ""} meta={`over ${hours} in the queue`} onClick={() => setTab("queue")} />, <Kpi key="3" label="Dispatched today" value={today} onClick={() => setTab("delivered")} />, <Kpi key="4" label="Dispatched" value={sent.length} meta="not yet archived" onClick={() => setTab("delivered")} />, <Kpi key="5" label="Archived" value={old.length} onClick={() => setTab("archive")} />]} />
      <Tabs on={tab} set={setTab} tabs={[{ key: "queue", label: "Ready for dispatch", count: queue.length }, { key: "delivered", label: "Dispatched", count: sent.length }, { key: "archive", label: "Archive", count: old.length }]} />
      {tab === "queue" ? <>{queue.length > 1 && <p className={k("small mut3 mb2")}>Oldest first: whatever has waited longest is at the top.</p>}<Card body="flush">{queue.map((x) => <Line key={x.id} x={x} />)}{!queue.length && <Empty icon="check" pad={30}>Nothing waiting to go out. Approved work arrives here automatically.</Empty>}</Card></> : <>
        <div className={k("search-wrap mb3")} style={{ maxWidth: 360 }}><input type="search" className={k("inp")} aria-label="Search dispatches" placeholder="Search project, deliverable or recipient…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Card body="flush">{rows.length ? <TableWrap cls="m-cards" label="Dispatches" head={<><th>Project</th><th>Deliverable</th><th>Approved by</th><th>Dispatched by</th><th>Recipient</th><th>Dispatched</th><th aria-label="Actions" /></>}>{rows.map(({ s, x, p }) => <tr key={x.id} className={k("click")} {...opens(() => drawer(<DeliverableDrawer id={x.id} />))}><td data-m="title"><div className={k("t-main")}>{p.name}</div><div className={k("t-sub code")}>{p.code}</div></td><td data-m="meta" className={k("small")}>{x.title}<div className={k("t-sub")}>{typeLine(x.title, x.type)}</div></td><td data-m="hide" className={k("small")}>{latest(x)?.reviewer ? userOf(d, latest(x)!.reviewer!).name : "—"}</td><td data-m="hide" className={k("small")}>{userOf(d, s.by).name}</td><td data-m="meta" className={k("small")}>{s.to}</td><td data-m="meta" className={k("small nowrap")}>{fmt(s.on)}, {s.time}</td><td data-m="actions" className={k("num nowrap")}>{s.state === "sent" ? <B cls="xs" onClick={() => change((now) => archiveSent(now, x.id), "Archived", { kind: "other", what: `archived the dispatch of “${x.title}”`, project: p.id })}>⛁ Archive</B> : <Tag tone="neutral" mark="archive">Archived</Tag>}</td></tr>)}</TableWrap> : <Empty pad={30}>Nothing {tab === "delivered" ? "dispatched" : "archived"} yet{q && " matching that search"}.</Empty>}</Card></>}
    </>
  );
}
function Line({ x }: { x: Deliverable }) {
  const { d, modal, drawer, say } = useM();
  const p = projectOf(d, x.project)!, v = latest(x), days = waited(x, d.today), late = days >= DISPATCH_SLA, open = () => drawer(<DeliverableDrawer id={x.id} />), venue = d.shoots.find((s) => s.project === p.id)?.place;
  const act = (title: string, mark: string, run: () => void) => <button type="button" className={k("dc-btn")} title={title} aria-label={`${title}: ${x.title}`} onClick={run}><span>{mark}</span></button>;
  return (
    <div className={k(`dc ${late ? "late" : ""}`)}>
      <div className={k("dc-head")}><span className={k("dc-ico")}>{dtypeOf(x.type).icon}</span><button type="button" className={k("dc-title")} style={{ textAlign: "left", fontWeight: 700 }} onClick={open}>{p.name}</button>{late ? <Tag tone="danger" mark="flag">{days}d overdue</Tag> : <Tag tone="brand" mark="send">Ready for dispatch</Tag>}</div>
      <div className={k("dc-grid")}><KV l="Deliverable"><span className={k("code")}>{p.code}</span> {x.title}</KV><KV l="Venue">{venue ?? "—"}</KV><KV l="Approved by">{v?.reviewer ? userOf(d, v.reviewer).name : "—"}</KV><KV l="Approved">{fmt(v?.reviewed)}</KV><KV l="Team lead">{userOf(d, p.owner).name}</KV><KV l="Owner">{userOf(d, x.owner).name}</KV></div>
      <div className={k("dc-foot")}><Chip cls={v ? "sel" : ""}>{v ? "⛁ Drive link ready" : "⚠ No Drive link"}</Chip><span className={k("xsmall mut")}>Waiting since {fmt(waitingSince(x))}</span>
        <div className={k("dc-acts")}>{act("Copy Drive link", "⧉", () => say(v ? "Link copied. This is a demo, so it points nowhere." : "The approved version has no Drive link", !v))}{act("Compose email", "✉", () => modal(<DispatchForm id={x.id} email />))}{act("View history", "◷", () => modal(<History x={x} />))}<B cls="sm primary" title="Record who it was sent to" onClick={() => modal(<DispatchForm id={x.id} />)}>✓ Dispatch…</B></div></div>
    </div>
  );
}
function History({ x }: { x: Deliverable }) {
  const { d } = useM();
  const s = sentOf(d, x.id);
  return <Dialog plain title="Dispatch history" sub={x.title}><div className={k("tl")}>{x.versions.map((v) => <div key={v.no} className={k("tl-item")}><span className={k(`tl-dot ${v.status === "approved" ? "ok" : "warn"}`)} /><div className={k("tl-head")}><b>v{v.no}</b> submitted by {userOf(d, v.by).name}</div><div className={k("tl-time")}>{fmt(v.on)}{v.reviewed && ` · reviewed ${fmt(v.reviewed)}`}</div></div>)}{s && <div className={k("tl-item")}><span className={k("tl-dot ok")} /><div className={k("tl-head")}>Sent to {s.to}</div><div className={k("tl-time")}>{fmt(s.on)}</div></div>}</div>{!x.versions.length && <Empty pad={20}>Delivered without a review version.</Empty>}</Dialog>;
}
