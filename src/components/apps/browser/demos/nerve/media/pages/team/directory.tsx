"use client";

import { useState } from "react";
import { activeStatuses, consistency, fmt, onProject, plural, presence, presenceLook, stillOpen, teamOf } from "@/lib/demos/nerve-media";
import { duties, type Role } from "@/lib/demos/nerve-media-config";
import { mailOf, roleMeta, type AnyRole } from "@/lib/demos/nerve-media-admin";
import { instituteName, toggleMember, type SmcMember } from "@/lib/demos/nerve-media-smc";
import { clockNow } from "@/lib/demos/nerve-media-actions";
import type { Creator } from "@/lib/demos/nerve-media-creator";
import type { User } from "@/lib/demos/nerve-media-types";
import { creatorRoleOut, creatorRoles, crewRoles, PersonModules, RemoveMember, RoleModules, useCreatorRole } from "../../forms/people";
import { k, useM } from "../../media-context";
import { Av, B, Chip, Empty, Face, IconB, Mark, matches, opens } from "../../ui";
import { MemberDetail, MemberForm } from "../smc/forms";

type Entry = { key: string; role: AnyRole; name: string; active: boolean; text: string } & ({ kind: "crew"; u: User } | { kind: "smc"; m: SmcMember } | { kind: "creator"; c: Creator });
/** Everyone in one place: crew, SMC members and creators, grouped by role. */
export function Directory() {
  const { d, me, modal } = useM();
  const [q, setQ] = useState(""), [pick, setPick] = useState("all"), [shut, setShut] = useState<string[]>([]);
  const all: Entry[] = [
    ...d.users.map((u): Entry => ({ kind: "crew", u, key: `u${u.id}`, role: u.role, name: u.name, active: u.active, text: `${u.job} ${mailOf(u)} ${teamOf(d, u.id)?.name ?? ""}` })),
    ...d.smc.members.map((m): Entry => ({ kind: "smc", m, key: `s${m.id}`, role: "smc_member", name: m.name, active: m.active, text: `${m.title} ${m.email} ${instituteName(m.unit)} smc member` })),
    ...d.creator.creators.map((c): Entry => ({ kind: "creator", c, key: `c${c.id}`, role: creatorRoleOut(c.role), name: c.name, active: c.status !== "archived", text: `${c.email} creator network ${d.creator.teams.find((t) => t.id === c.team)?.name ?? ""}` })),
  ];
  const live = all.filter((x) => x.active), gone = all.filter((x) => !x.active), away = (x: Entry) => x.kind === "crew" && ["leave", "half_day"].includes(presence(d, x.u.id));
  const crew = live.filter((x) => x.kind === "crew"), byRank = (a: AnyRole, b: AnyRole) => roleMeta[a].rank - roleMeta[b].rank;
  const roles = [...new Set(live.map((x) => x.role))].sort(byRank);
  const list = (pick === "removed" ? gone : pick === "available" ? crew.filter((x) => !away(x)) : pick === "unavailable" ? crew.filter(away) : pick === "all" ? live : live.filter((x) => x.role === pick)).filter((x) => matches(q, x.name, x.text)).sort((a, b) => a.name.localeCompare(b.name));
  const chips: [string, string, number][] = [["all", "All", live.length], ...roles.map((r): [string, string, number] => [r, roleMeta[r].p, live.filter((x) => x.role === r).length]), ["available", "Available", crew.filter((x) => !away(x)).length], ["unavailable", "Unavailable", crew.filter(away).length], ...(gone.length ? [["removed", "Removed", gone.length] as [string, string, number]] : [])];
  const groups = [...new Set(list.map((x) => x.role))].sort(byRank);
  return (
    <>
      <div className={k("dir-bar")}>
        <div className={k("dir-search")}><input className={k("inp")} aria-label="Search people" placeholder="Search people, designation or team…" value={q} onChange={(e) => setQ(e.target.value)} />{q && <IconB icon="x" label="Clear" cls="dir-x" onClick={() => setQ("")} />}</div>
        <div className={k("f wrap gap1")}>{chips.map(([key, l, n]) => <button key={key} type="button" aria-pressed={pick === key} className={k(`chip ${pick === key ? "sel" : ""}`)} onClick={() => setPick(key)}>{l} <span className={k("mut3")}>{n}</span></button>)}</div>
      </div>
      {q.trim() && <div className={k("small mut3 mb3")}>{plural(list.length, "match", "matches")} for “{q}”. Matching groups are expanded.</div>}
      {!groups.length && <><Empty icon="◎" pad={30}>Nobody matches {q ? `“${q}”` : "that filter"}.</Empty><div style={{ textAlign: "center" }}><B onClick={() => { setQ(""); setPick("all"); }}>Clear filters</B></div></>}
      {groups.map((r) => { const people = list.filter((x) => x.role === r), open = !!q.trim() || !shut.includes(r); return (
        <div key={r} className={k("dir-grp")}>
          <div className={k("dir-head-row")}>
            <button type="button" className={k("dir-head")} aria-expanded={open} disabled={!!q.trim()} onClick={() => setShut(open ? [...shut, r] : shut.filter((x) => x !== r))}><span className={k("dir-caret")} style={{ transform: `rotate(${open ? 90 : 0}deg)` }}>▶</span><span className={k("dir-title")}>{roleMeta[r].p}</span><span className={k("dir-cnt")}>{people.length}</span></button>
            {me.role === "admin" && <B cls="xs dir-mods" title="Default module access for this group" onClick={() => modal(<RoleModules role={r} />, "wide")}>⚿ Modules</B>}
          </div>
          {open && <div className={k("dir-body grid g3")}>{people.map((x) => (x.kind === "crew" ? <CrewCard key={x.key} u={x.u} /> : x.kind === "smc" ? <SmcCard key={x.key} m={x.m} /> : <CreatorCard key={x.key} c={x.c} />))}</div>}
        </div>
      ); })}
    </>
  );
}
function CrewCard({ u }: { u: User }) {
  const { d, me, go, modal, change } = useM();
  const t = teamOf(d, u.id), admin = me.role === "admin" && u.id !== me.id && u.active;
  return (
    <div className={k("card")} style={{ cursor: "pointer" }} {...opens(() => go(`/media/team/${u.id}`))}>
      <div className={k("card-body pad")}>
        <div className={k("f gap3 ac mb3")}><Av id={u.id} cls="xl" live />
          <div style={{ minWidth: 0, flex: 1 }}><b className={k("trunc")} style={{ display: "block", fontSize: 15 }}>{u.name}</b><span className={k("small mut trunc")} style={{ display: "block" }}>{u.job}</span>
            <div className={k("dir-meta")}><span className={k("dir-role")}>{roleMeta[u.role].l}</span><span className={k("dir-team")}><span className={k("mut3")}>·</span>{t ? <><span className={k("ic-sm")} style={{ color: t.color }}><Mark of={t.icon} /></span><span className={k(t.lead === u.id ? "b" : "mut3")}>{t.name}</span>{t.lead === u.id && <Chip style={{ height: 17, padding: "0 6px", fontSize: 9.5 }}>Lead</Chip>}</> : <span className={k("mut3")}>Unassigned</span>}</span></div></div>
          {admin && <IconB icon="trash" label={`Remove ${u.name}`} style={{ color: "var(--danger)", alignSelf: "flex-start" }} onClick={() => modal(<RemoveMember user={u.id} />, "wide")} />}
        </div>
        {!u.active && <div className={k("note mb2")} style={{ padding: "7px 10px", fontSize: 11.5 }}><b>Removed{u.left ? ` ${fmt(u.left)}` : ""}.</b> No access; their past work is unchanged. {me.role === "admin" && <B cls="xs mt2" onClick={() => change((now) => ({ users: now.users.map((x) => (x.id === u.id ? { ...x, active: true, left: undefined } : x)) }), `${u.name} restored`, { kind: "other", what: `restored ${u.name}` })}>Restore</B>}</div>}
        <div className={k("f wrap gap2 mb2")}>{u.skills.slice(0, 3).map((s, i) => <span key={s} className={k("tag")}>{s} {"●".repeat(5 - ((u.id + i * 2) % 3))}</span>)}</div>
        {!!u.duties.length && <div className={k("f wrap gap2")}>{u.duties.map((x) => <Chip key={x} cls="sel">⚑ {duties[x].name}</Chip>)}</div>}
        <div className={k("divider")} />
        <div className={k("between small mut3")}><span>{plural(d.projects.filter((p) => activeStatuses.includes(p.status) && onProject(p, u.id)).length, "project")}</span><span>{d.deliverables.filter((x) => x.owner === u.id && stillOpen(x)).length} open ◆</span><span>{consistency(d, u.id)}% consistency</span></div>
        {admin && <div className={k("mt3 f gap2 ac")} data-stop>
          <select className={k("inp")} aria-label={`Role of ${u.name}`} style={{ height: 32, fontSize: 12, flex: 1 }} value={u.role} onChange={(e) => { const role = e.target.value as Role; change((now) => ({ users: now.users.map((x) => (x.id === u.id ? { ...x, role } : x)) }), `Role updated to ${roleMeta[role].l.toLowerCase()}`, { kind: "other", what: `changed the role of ${u.name}`, before: roleMeta[u.role].l, after: roleMeta[role].l }); }}>{crewRoles.map((r) => <option key={r} value={r}>{roleMeta[r].l}</option>)}</select>
          <B cls="xs" title="Module access" onClick={() => modal(<PersonModules user={u.id} />, "wide")}>⚿ Modules{u.modules ? ` (${u.modules.length})` : ""}</B>
        </div>}
        <span className={k("sr-only")}>{presenceLook[presence(d, u.id)].l}</span>
      </div>
    </div>
  );
}
function SmcCard({ m }: { m: SmcMember }) {
  const { d, me, modal, change } = useM();
  const n = d.smc.jobs.filter((j) => j.member === m.id).length;
  return (
    <div className={k("card")} style={{ cursor: "pointer" }} {...opens(() => modal(<MemberDetail id={m.id} />, "wide"))}>
      <div className={k("card-body pad")}>
        <div className={k("f gap3 ac mb3")}><Face id={m.id} name={m.name} woman={m.woman} cls="xl" /><div style={{ minWidth: 0 }}><b className={k("trunc")} style={{ display: "block", fontSize: 15 }}>{m.name}</b><span className={k("small mut trunc")} style={{ display: "block" }}>{m.title}</span><div className={k("dir-meta")}><span className={k("dir-role")}>SMC Member</span><span className={k("dir-team mut3")}>· {instituteName(m.unit)}</span></div></div></div>
        {!m.active && <div className={k("note mb2")} style={{ padding: "7px 10px", fontSize: 11.5 }}><b>Inactive.</b> Receives no new assignments; their history is unchanged.</div>}
        <div className={k("f wrap gap2 mb2")}><Chip>{m.email}</Chip>{m.area && <span className={k("tag")}>{m.area}</span>}</div>
        <div className={k("divider")} /><div className={k("between small mut3")}><span>{plural(n, "assignment")}</span><span>{m.active ? "Active" : "Inactive"}</span></div>
        {me.role === "admin" && <div className={k("mt3 f gap2 ac")} data-stop><B cls="xs" style={{ flex: 1 }} onClick={() => modal(<MemberForm id={m.id} />, "wide")}>Edit</B><B cls="xs" onClick={() => change((now) => ({ smc: toggleMember(now.smc, me.name, `${now.today}T${clockNow()}`, m.id) }), m.active ? "Member deactivated" : "Member activated")}>{m.active ? "Deactivate" : "Activate"}</B></div>}
      </div>
    </div>
  );
}
function CreatorCard({ c }: { c: Creator }) {
  const { d, me, go } = useM();
  const team = d.creator.teams.find((t) => t.id === c.team), setRole = useCreatorRole(), open = () => go(`/media/creator/creators?id=${c.id}`);
  return (
    <div className={k("card")} style={{ cursor: "pointer" }} {...opens(open)}>
      <div className={k("card-body pad")}>
        <div className={k("f gap3 ac mb3")}><Face id={c.id + 400} name={c.name} woman={isWoman(c.name)} cls="xl" /><div style={{ minWidth: 0 }}><b className={k("trunc")} style={{ display: "block", fontSize: 15 }}>{c.name}</b><span className={k("small mut trunc")} style={{ display: "block" }}>{c.kind}</span><div className={k("dir-meta")}><span className={k("dir-role")}>{roleMeta[creatorRoleOut(c.role)].l}</span><span className={k("dir-team mut3")}>· {team?.name ?? (c.role === "creator_admin" ? "Network-wide" : "No creator team")}</span>{team?.lead === c.id && <span className={k("tag")}>Leads</span>}</div></div></div>
        {c.status !== "active" && <div className={k("note mb2")} style={{ padding: "7px 10px", fontSize: 11.5 }}><b>{c.status[0].toUpperCase() + c.status.slice(1)}.</b> Their records are unchanged; they cannot enter the network.</div>}
        <div className={k("f wrap gap2 mb2")}><Chip>{c.email}</Chip><span className={k("tag")}>Creator Network</span></div>
        <div className={k("divider")} /><div className={k("between small mut3")}><span>Joined {fmt(c.joined)}</span><span>{c.status[0].toUpperCase() + c.status.slice(1)}</span></div>
        {me.role === "admin" && <div className={k("mt3")} data-stop><select className={k("inp mb2")} aria-label={`Creator role of ${c.name}`} style={{ height: 32, fontSize: 12 }} value={creatorRoleOut(c.role)} onChange={(e) => setRole(c.id, e.target.value as AnyRole, c.name)}>{creatorRoles.map((r) => <option key={r} value={r}>{roleMeta[r].l}</option>)}</select><B cls="xs" style={{ width: "100%" }} onClick={open}>Open in Creator Management</B></div>}
      </div>
    </div>
  );
}
const women = ["Aarohi", "Rhea", "Sanya", "Kiara", "Tanvi", "Pooja", "Lavanya", "Simran", "Esha", "Mitali"];
export const isWoman = (name: string) => women.includes(name.split(" ")[0]);
