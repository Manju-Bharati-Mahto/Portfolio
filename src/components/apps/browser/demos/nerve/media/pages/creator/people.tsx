"use client";

import { useState } from "react";
import { fmt, plural } from "@/lib/demos/nerve-media";
import type { CreatorRole, CreatorStatus } from "@/lib/demos/nerve-media-creator";
import { activeCycle, balance, editCreator, overdueJobs, pendingReview, saveTeam, teamName } from "@/lib/demos/nerve-media-creator-rules";
import { k } from "../../media-context";
import { B, Card, Chip, Dialog, Kpi, Search, TableWrap, Tag } from "../../ui";
import { dash, FormDialog, None, on, roleName, rs, Standing, statusLook, useCreators, usePages } from "./parts";

export function Overview() {
  const { c, go } = useCreators();
  const late = overdueJobs(c).length, waiting = pendingReview(c).length, cycle = activeCycle(c), unpaid = c.payouts.filter((p) => p.status === "approved").length, crown = [...c.crowns].sort((a, b) => b.at.localeCompare(a.at))[0], off = c.creators.filter((x) => x.status === "suspended").length;
  return (
    <>
      <div className={k("grid g4 sec")}>
        <Kpi label="Active creators" value={c.creators.filter((x) => x.status === "active").length} meta={off ? <span className={k("mut3")}>{off} suspended</span> : "on the network"} /><Kpi label="Creator teams" value={c.teams.filter((t) => t.active).length} meta="active teams" />
        <Kpi label="Active assignments" value={c.jobs.filter((j) => ["assigned", "accepted", "in_progress"].includes(j.status)).length} meta={late ? <b style={{ color: "var(--danger)" }}>{late} overdue</b> : "in flight"} /><Kpi label="Pending review" value={waiting} meta={waiting ? <span className={k("mut3")}>awaiting a verdict</span> : "nothing waiting"} />
      </div>
      <div className={k("grid g4 sec")}>
        <Kpi label="Approved content" value={c.subs.filter((s) => s.status === "approved").length} meta="all time" /><Kpi label="Current cycle" value={cycle?.label ?? "—"} meta={cycle ? <span className={k("mut3")}>to {fmt(cycle.to)}</span> : "no active cycle"} />
        <Kpi label="Outstanding" value={rs(balance(c))} meta={`${plural(unpaid, "payout")} unpaid`} /><Kpi label="Creator of the Cycle" txt value={crown ? c.creators.find((x) => x.id === crown.creator)?.name : "—"} meta={crown ? <span className={k("mut3")}>{c.cycles.find((x) => x.id === crown.cycle)?.label} · {crown.points} pts</span> : "not yet awarded"} />
      </div>
      <Card title="Where to go" body="pad"><div className={k("f wrap gap2")}>{[["creators", "Creators"], ["review", "Review"], ["payouts", "Payouts"], ["analytics", "Analytics"]].map(([key, l]) => <B key={key} cls="xs" onClick={() => go(`/media/creator/${key}`)}>{l}</B>)}</div><div className={k("hint mt3")}>Figures update each time you open this page.</div></Card>
    </>
  );
}
export function Creators() {
  const { c, path, modal } = useCreators();
  const asked = Number(new URLSearchParams(path.split("?")[1]).get("id")), [f, setF] = useState({ q: c.creators.find((x) => x.id === asked)?.email ?? "", status: "all", role: "all", team: "all" });
  const rows = c.creators.filter((x) => (f.status === "all" || x.status === f.status) && (f.role === "all" || x.role === f.role) && (f.team === "all" || x.team === Number(f.team)) && `${x.name} ${x.email}`.toLowerCase().includes(f.q.trim().toLowerCase())), page = usePages(rows);
  const lead = (team: number | null) => { const t = c.teams.find((x) => x.id === team); return t?.lead ? c.creators.find((x) => x.id === t.lead)?.name : null; };
  const set = (x: Partial<typeof f>) => { setF({ ...f, ...x }); page.first(); };
  return (
    <div className={k("card")}>
      <div className={k("card-head wrap")} style={{ gap: 8 }}>
        <Search placeholder="Search creators…" width={260} value={f.q} set={(q) => set({ q })} />
        <select className={k("inp")} style={{ width: "auto" }} aria-label="Status" value={f.status} onChange={(e) => set({ status: e.target.value })}><option value="all">All statuses</option>{Object.entries(statusLook).map(([key, v]) => <option key={key} value={key}>{v.l}</option>)}</select>
        <select className={k("inp")} style={{ width: "auto" }} aria-label="Role" value={f.role} onChange={(e) => set({ role: e.target.value })}><option value="all">All roles</option>{Object.entries(roleName).map(([key, l]) => <option key={key} value={key}>{l}</option>)}</select>
        <select className={k("inp")} style={{ width: "auto" }} aria-label="Team" value={f.team} onChange={(e) => set({ team: e.target.value })}><option value="all">All teams</option>{c.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <Chip cls="ml-auto">{plural(rows.length, "creator")}</Chip>
      </div>
      <div className={k("card-body flush")}>
        {rows.length ? <TableWrap label="Creators" head={<><th>Creator</th><th>Role</th><th>Team</th><th>Team Lead</th><th>Status</th><th>Joined</th><th className={k("num")}>Actions</th></>}>{page.shown.map((x) => <tr key={x.id}><td className={k("t-main")}>{x.name}<div className={k("t-sub")}>{x.email}</div></td><td><Chip cls={x.role === "creator_admin" ? "sel" : ""}>{roleName[x.role]}</Chip></td><td className={k("small")}>{teamName(c, x.team) ?? dash}</td><td className={k("small")}>{lead(x.team) ?? dash}</td><td><Standing s={x.status} /></td><td className={k("small")}>{on(x.joined)}</td><td className={k("num nowrap")}><B cls="xs" onClick={() => modal(<EditCreator id={x.id} />)}>Edit</B></td></tr>)}</TableWrap>
          : <None title="No creators match" pad={26}>Adjust the filters, or add the first creator.</None>}
      </div>
      {page.bar && <div className={k("card-foot")}>{page.bar}</div>}
    </div>
  );
}
export function Teams() {
  const { c, modal } = useCreators();
  return (
    <div className={k("grid g3 sec")}>{c.teams.map((t) => (
      <Card key={t.id} body="pad">
        <div className={k("between mb2")}><b>{t.name}</b>{!t.active && <Tag tone="neutral" mark="◌">Inactive</Tag>}</div>
        <dl className={k("kv")}><dt>Team Lead</dt><dd>{c.creators.find((x) => x.id === t.lead)?.name ?? <span className={k("mut3")}>Not assigned</span>}</dd><dt>Members</dt><dd>{c.creators.filter((x) => x.team === t.id && x.status !== "archived").length}</dd></dl>
        <div className={k("f gap2 mt3")}><B cls="xs" onClick={() => modal(<TeamForm id={t.id} />)}>Edit</B><B cls="xs ghost" onClick={() => modal(<Members id={t.id} />)}>Members</B></div>
      </Card>
    ))}</div>
  );
}
function Members({ id }: { id: number }) {
  const { c, run } = useCreators();
  const t = c.teams.find((x) => x.id === id)!, list = c.creators.filter((x) => x.team === id && x.status !== "archived");
  return <Dialog plain title={t.name} sub={`${plural(list.length, "member")} · Lead: ${c.creators.find((x) => x.id === t.lead)?.name ?? "not assigned"}`}>{list.length ? <div className={k("tbl-wrap")}><table className={k("tbl")}><tbody>{list.map((x) => <tr key={x.id}><td className={k("t-main")}>{x.name}</td><td><Chip>{roleName[x.role]}</Chip></td><td><Standing s={x.status} /></td><td className={k("num")}><B cls="xs ghost" onClick={() => run((now) => editCreator(now, x.id, { team: null }), `${x.name} is no longer on ${t.name}`, `took ${x.name} off ${t.name}`)}>Remove</B></td></tr>)}</tbody></table></div> : <None pad={24}>No creators on this team yet.</None>}</Dialog>;
}
export function TeamForm({ id }: { id?: number }) {
  const { c, run } = useCreators(), t = c.teams.find((x) => x.id === id);
  return <FormDialog title={t ? "Edit team" : "New creator team"} sub="Creator teams are their own structure, separate from Media Crew teams." yes={t ? "Save" : "Create team"} start={{ name: t?.name ?? "", lead: String(t?.lead ?? ""), active: t && !t.active ? "" : "1" }}
    fields={[{ key: "name", label: "Team name", need: true, place: "e.g. Reels Team" }, { key: "lead", label: "Team Lead", type: "select", options: [["", "— Not assigned"], ...c.creators.filter((x) => x.status === "active").map((x) => [String(x.id), x.name] as const)], hint: "Must already be on the Creator Network. Appointing an ordinary creator promotes them to Team Lead." }, ...(t ? [{ key: "active", label: "Active", type: "check" as const }] : [])]}
    check={(v) => (v.name.trim().length < 2 ? "A team name is required" : "")} run={(v) => run((now) => saveTeam(now, { name: v.name.trim(), lead: Number(v.lead) || null, active: v.active === "1" }, id), t ? "Team saved" : "Team created", `${t ? "edited" : "created"} the creator team ${v.name.trim()}`)} />;
}
const roles = (["creator", "team_lead", "creator_admin"] as const).map((r) => [r, roleName[r]] as const);
export function CreatorForm() {
  const { c, run } = useCreators();
  return <FormDialog title="Add creator" sub="Creates a Nerve account on the Creator Network. One identity per person. If the email already exists you will be told whose it is." yes="Add creator"
    fields={[{ key: "name", label: "Full name", need: true, place: "e.g. Misha Dalal" }, { key: "email", label: "Email", type: "email", need: true, place: "name@riverside.example", hint: "The demo creates no real account, so it asks for no password." }, { key: "role", label: "Creator role", type: "select", options: roles, half: true }, { key: "team", label: "Team", type: "select", options: [["", "— None yet"], ...c.teams.map((t) => [String(t.id), t.name] as const)], half: true }, { key: "kind", label: "Creator type", place: "e.g. Reels, Vlogs, Photography" }]}
    check={(v) => { const taken = c.creators.find((x) => x.email === v.email.trim().toLowerCase()); return v.name.trim().length < 2 ? "A name is required" : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email.trim()) ? "A valid email is required" : taken ? `${taken.name} is already on the Creator Network.` : ""; }}
    run={(v) => run((now) => ({ creators: [...now.creators, { id: now.next, name: v.name.trim(), email: v.email.trim().toLowerCase(), role: v.role as CreatorRole, team: Number(v.team) || null, status: "active", kind: v.kind.trim(), joined: now.today }], next: now.next + 1 }), `${v.name.trim()} joined the network`, `added ${v.name.trim()} to the Creator Network`)} />;
}
function EditCreator({ id }: { id: number }) {
  const { c, run } = useCreators(), x = c.creators.find((y) => y.id === id)!;
  return <FormDialog title={x.name} sub="Creator Network standing. Their Nerve account and role are not touched here." yes="Save" start={{ role: x.role, status: x.status, team: String(x.team ?? ""), kind: x.kind }}
    fields={[{ key: "role", label: "Creator role", type: "select", options: roles, half: true }, { key: "status", label: "Status", type: "select", options: Object.entries(statusLook).map(([key, v]) => [key, v.l] as const), half: true }, { key: "team", label: "Team", type: "select", options: [["", "— None"], ...c.teams.map((t) => [String(t.id), t.name] as const)], half: true }, { key: "kind", label: "Creator type", half: true }]}
    run={(v) => run((now) => editCreator(now, id, { role: v.role as CreatorRole, status: v.status as CreatorStatus, team: Number(v.team) || null, kind: v.kind.trim() }), "Creator saved", `edited ${x.name} on the Creator Network`)} />;
}
