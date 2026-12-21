"use client";

import { useState } from "react";
import { plural, userOf } from "@/lib/demos/nerve-media";
import { duties, type Duty } from "@/lib/demos/nerve-media-config";
import type { Team } from "@/lib/demos/nerve-media-types";
import { TeamForm, useDuty } from "../../forms/people";
import { k, useM } from "../../media-context";
import { Av, B, Card, Chip, Confirm, Empty, Mark, MenuB } from "../../ui";
import { GearPermissions } from "../equipment/forms";

/** Who reports to whom, and who looks after which shared job. */
export function Structure() {
  const { d, me, modal, change } = useM();
  const admin = me.role === "admin", live = d.teams.filter((t) => !t.archived), gone = d.teams.filter((t) => t.archived);
  const loose = d.users.filter((u) => u.active && u.role !== "admin" && !live.some((t) => t.id === u.team || t.lead === u.id));
  const toggle = useDuty(), [from, setFrom] = useState(0), [over, setOver] = useState(0);
  const place = (id: number, before: number) => change((now) => { const moved = now.teams.find((t) => t.id === id)!, rest = now.teams.filter((t) => t.id !== id), at = rest.findIndex((t) => t.id === before); const down = now.teams.findIndex((t) => t.id === id) < now.teams.findIndex((t) => t.id === before); rest.splice(at + (down ? 1 : 0), 0, moved); return { teams: rest }; }, "Team order saved");
  return (
    <div className={k("grid g21")}>
      <div className={k("fc")} style={{ gap: 20 }}>
        <Card title="Teams" actions={<><Chip>{live.length}</Chip>{admin && <B cls="sm primary" icon="plus" onClick={() => modal(<TeamForm />, "wide")}>Add team</B>}</>}>
          {live.length ? <div className={k("tm-list")}>{live.map((t) => (
            <div key={t.id} className={k(`tm ${from === t.id ? "drag" : ""} ${over === t.id && from !== t.id ? "over" : ""}`)} draggable={admin} onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setFrom(t.id); }} onDragEnd={() => { setFrom(0); setOver(0); }} onDragOver={(e) => { if (from) { e.preventDefault(); setOver(t.id); } }} onDrop={(e) => { e.preventDefault(); if (from && from !== t.id) place(from, t.id); setFrom(0); setOver(0); }}>
              <TeamBody t={t} admin={admin} place={place} live={live} />
            </div>
          ))}</div> : <Empty icon="◎" pad={26}>No teams yet. Create one to define who reports to whom. Dashboards, Assign Work, review routing and leave approval all follow this structure.</Empty>}
          {!!loose.length && <div className={k("note mt3")}><b>{plural(loose.length, "person", "people")} not on a team.</b> They have no Team Lead, so their reports and leave escalate straight to Admin.<div className={k("f wrap gap1 mt2")}>{loose.map((u) => <Chip key={u.id}><Av id={u.id} cls="xs" /> {u.name}</Chip>)}</div></div>}
          {admin && <div className={k("hint mt3")}>Drag a card by its handle to reorder. That order is used wherever teams appear.</div>}
        </Card>
        {!!gone.length && <Card title="Archived teams" actions={<Chip>{gone.length}</Chip>} body="flush">{gone.map((t) => <div key={t.id} className={k("list-row")} style={{ cursor: "default" }}><span style={{ color: t.color }}><Mark of={t.icon} /></span><span className={k("lr-main")}><b>{t.name}</b><span>lead {t.lead ? userOf(d, t.lead).name : "—"}</span></span>{admin && <span className={k("lr-acts")}><B cls="xs" onClick={() => change((now) => ({ teams: now.teams.map((x) => (x.id === t.id ? { ...x, archived: false } : x)) }), `${t.name} restored`)}>Restore</B><B cls="xs ghost" onClick={() => modal(<Confirm danger title={`Delete ${t.name}?`} sub="Its members keep their accounts and their work." yes="Delete team" run={() => change((now) => ({ teams: now.teams.filter((x) => x.id !== t.id), users: now.users.map((u) => (u.team === t.id ? { ...u, team: null } : u)) }), "Team deleted", { kind: "other", what: `deleted the team ${t.name}` })} />, "small")}>Delete</B></span>}</div>)}</Card>}
      </div>
      <Card title="Duty flags">
        {(Object.keys(duties) as Duty[]).map((x) => { const held = d.users.filter((u) => u.active && u.duties.includes(x)), gear = x === "equipment_custodian"; return (
          <div key={x} className={k("mb4")}>
            <div className={k("between mb1")}><b className={k("small")}>⚑ {duties[x].name}</b><Chip cls="mono">{x}</Chip></div><div className={k("small mut mb2")}>{duties[x].desc}</div>
            <div className={k("f wrap gap2 ac")}>
              {held.map((u) => <Chip key={u.id} cls="sel"><Av id={u.id} cls="xs" /> {u.name}{admin && !gear && <button type="button" className={k("chip-x")} aria-label={`Revoke ${duties[x].name} from ${u.name}`} onClick={() => toggle(u.id, x)}>×</button>}</Chip>)}{!held.length && <span className={k("small mut3")}>Nobody assigned</span>}
              {admin && !gear && <select className={k("inp")} aria-label={`Grant ${duties[x].name}`} style={{ height: 30, fontSize: 12, maxWidth: 180 }} value="" onChange={(e) => e.target.value && toggle(Number(e.target.value), x)}><option value="">＋ Grant…</option>{d.users.filter((u) => u.active && !u.duties.includes(x)).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>}
              {admin && gear && <B cls="xs" icon="shield" onClick={() => modal(<GearPermissions />)}>Set in Equipment → Permissions</B>}
            </div>
          </div>
        ); })}
        <div className={k("note warn")}>Duties route notifications and default assignments. They grant <b>no</b> data visibility beyond their narrow function. Nerve-wide three-role parity is preserved.</div>
      </Card>
    </div>
  );
}
function TeamBody({ t, admin, live, place }: { t: Team; admin: boolean; live: Team[]; place: (id: number, at: number) => void }) {
  const { d, modal, change } = useM();
  const members = d.users.filter((u) => u.active && u.team === t.id && u.id !== t.lead), pool = d.users.filter((u) => u.active && u.team !== t.id && u.id !== t.lead), at = live.indexOf(t);
  const move = (user: number, team: number | null) => change((now) => ({ users: now.users.map((u) => (u.id === user ? { ...u, team } : u)) }), team ? `${userOf(d, user).name} joined ${t.name}` : `${userOf(d, user).name} left ${t.name}`, { kind: "other", what: `${team ? "moved" : "removed"} ${userOf(d, user).name} ${team ? "to" : "from"} ${t.name}` });
  return (
    <>
      <div className={k("tm-top")}>
        {admin && <span className={k("tm-grip hide-m")} title="Drag to reorder" aria-hidden>⣿</span>}
        <span className={k("tm-ico")} style={{ background: `color-mix(in srgb, ${t.color} 12%, transparent)`, color: t.color }}><Mark of={t.icon} /></span><span className={k("tm-name")}>{t.name}</span>
        <Chip title="Every team has exactly one Team Lead">{t.lead ? <><Av id={t.lead} cls="xs" /> {userOf(d, t.lead).name}</> : "Lead unassigned"}</Chip><Chip cls="mut">{plural(members.length, "member")}</Chip>
        {admin && <MenuB cls="icon-btn ml-auto" label={`Actions for ${t.name}`} rows={() => [{ title: t.name }, { label: "Move up", icon: "up", off: at <= 0, run: () => place(t.id, live[at - 1].id) }, { label: "Move down", icon: "down", off: at >= live.length - 1, run: () => place(t.id, live[at + 1].id) }, { line: true }, { label: "Rename / edit", icon: "edit", run: () => modal(<TeamForm id={t.id} />, "wide") }, { label: "Change lead", icon: "user", run: () => modal(<TeamForm id={t.id} />, "wide") }, { line: true }, { label: "Archive", icon: "archive", danger: true, run: () => change((now) => ({ teams: now.teams.map((x) => (x.id === t.id ? { ...x, archived: true } : x)) }), `${t.name} archived`, { kind: "other", what: `archived the team ${t.name}` }) }]}>⋯</MenuB>}
      </div>
      {t.note && <div className={k("tm-desc")}>{t.note}</div>}
      <div className={k("tm-body")}>
        <span className={k("tm-k")}>Members</span>
        {members.map((u) => <Chip key={u.id}><Av id={u.id} cls="xs" /> {u.name}{admin && <button type="button" className={k("chip-x")} aria-label={`Remove ${u.name} from ${t.name}`} onClick={() => move(u.id, null)}>×</button>}</Chip>)}{!members.length && <span className={k("small mut3")}>No members yet.</span>}
        {admin && <select className={k("inp")} aria-label={`Add a member to ${t.name}`} style={{ height: 28, fontSize: 12, maxWidth: 200 }} value="" onChange={(e) => e.target.value && move(Number(e.target.value), t.id)}><option value="">＋ Add member…</option>{pool.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.job}</option>)}</select>}
      </div>
    </>
  );
}
