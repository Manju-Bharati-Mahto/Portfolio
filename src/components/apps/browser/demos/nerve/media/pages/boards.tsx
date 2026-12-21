"use client";

import { useState } from "react";
import { moveCard } from "@/lib/demos/nerve-media-actions";
import { delivStatus } from "@/lib/demos/nerve-media-config";
import { fmt, plural } from "@/lib/demos/nerve-media";
import type { Board } from "@/lib/demos/nerve-media-types";
import { CardDrawer, labels } from "../drawers";
import { NewCardForm } from "../forms";
import { Ic } from "../icons";
import { Kanban } from "../kanban";
import { k, useM, useTab } from "../media-context";
import { andList, AvStack, B, Chip, Denied, Dialog, Field, Kpi, Live, MenuB, Num, PageHero, Pill, Pri, Switch, Tag } from "../ui";

export default function BoardsPage() {
  const { d, me, change, drawer, modal } = useM();
  const [on, setOn] = useTab(d.boards.map((b) => String(b.id)), "1", "board");
  if (me.role === "employee") return <Denied>Management boards are for Team Leads and Admins. Employees use the project Kanban scoped to their own work.</Denied>;
  const b = d.boards.find((x) => String(x.id) === on)!, ids = b.columns.map((c) => c.id);
  const cards = d.cards.filter((c) => ids.includes(c.column) && !c.archived), hot = cards.filter((c) => c.priority === "urgent" || c.priority === "high").length, linked = cards.filter((c) => c.deliverable).length;
  const checks = cards.flatMap((c) => c.checks), ticked = checks.filter((c) => c.done).length, over = b.columns.filter((c) => c.limit && cards.filter((x) => x.column === c.id).length > c.limit).length;
  const move = (id: number, title: string, to: number) => change((now) => moveCard(now, id, to), `${title} → ${b.columns.find((c) => c.id === to)?.name}`, { kind: "status", what: `moved the card “${title}”` });
  return (
    <>
      <PageHero icon="board" group="Production" title="Production Board" tag="Plan it, move it, ship it"
        live={over ? <Live tone="warn">{plural(over, "column")} over WIP limit</Live> : <Live tone="info" still={!b.sync}>{b.name} · sync {b.sync ? "on" : "off"}</Live>}
        sub={<>Cards can stand alone or track a project or deliverable: {andList([<><b>{plural(cards.length, "card")}</b> across <b>{plural(b.columns.length, "column")}</b></>, <><b>{hot}</b> urgent or high</>, <><b>{linked}</b> linked to real work</>])}.</>}
        actions={<><MenuB rows={() => d.boards.map((x) => ({ label: x.name, on: x.id === b.id, run: () => setOn(String(x.id)) }))}><Ic n="board" /> {b.name} <Ic n="down" /></MenuB><B icon="settings" aria-label="Board settings" title="Board settings" onClick={() => modal(<BoardSettings b={b} />)} /><B cls="primary" icon="plus" onClick={() => modal(<NewCardForm board={b.id} />, "wide")}>Card</B></>}
        kpis={[<Kpi key="a" label="Open cards" value={cards.length} meta={plural(b.columns.length, "column")} />, <Kpi key="b" label="Urgent or high" value={hot} tone={hot ? "alert" : ""} />, <Kpi key="c" label="Linked" value={linked} meta="track a project or deliverable" />, <Kpi key="d" label="Checklists" value={checks.length ? <Num n={Math.round((ticked / checks.length) * 100)} u="%" /> : "—"} meta={checks.length ? `${ticked} of ${checks.length} items done` : "no checklist items"} />, <Kpi key="e" label="Over WIP limit" value={over} tone={over ? "alert" : ""} meta={over ? "columns to unblock" : "all within limits"} />]} />
      <div className={k("note mb4")}><b>{b.about}</b> · Two-way sync with linked objects is <b>{b.sync ? "on" : "off"}</b> for this board. Moving a linked card {b.sync ? "updates" : "does not update"} the linked deliverable’s status (per-board setting).</div>
      <Kanban key={b.id} items={cards} idOf={(c) => c.id} columnOf={(c) => String(c.column)} titleOf={(c) => c.title} movable={() => true} open={(c) => drawer(<CardDrawer id={c.id} />)}
        columns={b.columns.map((c) => ({ id: String(c.id), name: c.name, limit: c.limit, head: <>{c.name}{c.maps && <span className={k("f ac g1")} title={`Two-way sync: a linked deliverable moved here becomes ${delivStatus[c.maps].l}`}>→ <Pill s={delivStatus[c.maps]} /></span>}</> }))}
        drop={(c, to) => move(c.id, c.title, Number(to))}
        moves={(c) => [{ title: "Move to" }, ...b.columns.filter((x) => x.id !== c.column).map((x) => ({ label: `→ ${x.name}`, run: () => move(c.id, c.title, x.id) }))]}
        card={(c, button) => { const x = d.deliverables.find((v) => v.id === c.deliverable); return <>
          {c.labels.length > 0 && <div className={k("f gap1 mb2")}>{labels.filter((l) => c.labels.includes(l.id)).map((l) => <span key={l.id} title={l.name} style={{ height: 5, width: 26, borderRadius: 3, background: l.color }} />)}</div>}{button}
          <div className={k("kc-title")}>{c.title}</div>{x && <div className={k("mb2")}><Chip>◆ {x.title.slice(0, 30)} <Pill s={delivStatus[x.status]} /></Chip></div>}
          <div className={k("kc-foot")}>{(c.priority === "urgent" || c.priority === "high") && <Pri p={c.priority} />}{c.checks.length > 0 && <Chip>☑ {c.checks.filter((y) => y.done).length}/{c.checks.length}</Chip>}{c.due && (c.due < d.today ? <Tag tone="danger" mark="flag">{fmt(c.due)}</Tag> : <Chip>{fmt(c.due)}</Chip>)}<span className={k("sp")} /><AvStack ids={c.people} max={3} cls="xs" /></div></>; }} />
    </>
  );
}

function BoardSettings({ b }: { b: Board }) {
  const { change, closeModal } = useM();
  const [f, setF] = useState({ name: b.name, about: b.about, sync: b.sync });
  const [tried, setTried] = useState(false);
  const save = () => { if (!f.name.trim()) return setTried(true); change((now) => ({ boards: now.boards.map((x) => (x.id === b.id ? { ...x, ...f, name: f.name.trim() } : x)) }), "Board settings saved", { kind: "other", what: `changed the settings of “${f.name.trim()}”` }); closeModal(); };
  return (
    <Dialog title={`${b.name}: settings`} foot={<B cls="primary" onClick={save}>Save</B>}>
      <Field label="Board name" error={tried && !f.name.trim() ? "Board name is required" : null}><input className={k("inp")} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Description"><input className={k("inp")} value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
      <div className={k("switch-row")}><div className={k("sr-txt")}><b>Two-way status sync</b><span>Moving a linked card updates the linked object’s status</span></div><Switch label="Two-way status sync" on={f.sync} set={(sync) => setF({ ...f, sync })} /></div>
      <div className={k("note mt3")}>Without this, boards drift from reality and die. With it, the board is a view of the system rather than a parallel truth.</div>
    </Dialog>
  );
}
