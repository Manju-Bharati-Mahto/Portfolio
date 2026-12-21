"use client";

import { useState } from "react";
import { closeBlockers, heldBy, plural, stillOpen, userOf, projectOf } from "@/lib/demos/nerve-media";
import { duties, units, type Duty, type Role } from "@/lib/demos/nerve-media-config";
import { mailOf, moduleGroups, modules, roleMeta, roleModules, type AnyRole } from "@/lib/demos/nerve-media-admin";
import { editCreator } from "@/lib/demos/nerve-media-creator-rules";
import { instituteName, institutes, saveMember } from "@/lib/demos/nerve-media-smc";
import type { Team } from "@/lib/demos/nerve-media-types";
import { Ic, isIcon } from "../icons";
import { k, useM } from "../media-context";
import { clockNow } from "@/lib/demos/nerve-media-actions";
import { Av, B, Card, Chip, Dialog, Field, Mark, Row, Switch } from "../ui";

export const crewRoles: Role[] = ["employee", "team_lead", "coordinator", "admin"];
export const creatorRoles: AnyRole[] = ["creator_admin", "creator_team_lead", "creator"];
/** A creator's role is called "team_lead" inside the network and "Creator Team Lead" everywhere else. */
export const creatorRoleIn = (r: AnyRole) => (r === "creator_team_lead" ? "team_lead" : r) as "creator_admin" | "team_lead" | "creator";
export const creatorRoleOut = (r: string) => (r === "team_lead" ? "creator_team_lead" : r) as AnyRole;

/** The tick list of menu items, in the menu's own groups and order. */
function ModuleTicks({ picked, set, locked }: { picked: string[]; set: (keys: string[]) => void; locked?: boolean }) {
  return (
    <div className={k("mg-wrap")} style={{ opacity: locked ? 0.6 : 1 }}>
      {moduleGroups.map((g) => {
        const items = modules.filter((m) => m.group === g), keys = items.map((m) => m.key);
        return (
          <div key={g} className={k("mg")}>
            <div className={k("mg-head")}><span className={k("mg-title")}>{g}</span><span className={k("f gap1")}>
              <B cls="xs ghost" disabled={locked} onClick={() => set([...new Set([...picked, ...keys])])}>Select all</B><B cls="xs ghost" disabled={locked} onClick={() => set(picked.filter((x) => !keys.includes(x)))}>Clear</B>
            </span></div>
            <div className={k("mg-items")}>{items.map((m) => <label key={m.key} className={k("chk mg-item")}><input type="checkbox" disabled={locked} checked={picked.includes(m.key)} onChange={() => set(picked.includes(m.key) ? picked.filter((x) => x !== m.key) : [...picked, m.key])} /><span className={k("mg-ico")}><Ic n={m.icon} /></span><span>{m.label}</span></label>)}</div>
          </div>
        );
      })}
    </div>
  );
}
/** One person's menu. Saving changes what they see the next time they sign in. */
export function PersonModules({ user }: { user: number }) {
  const { d, change, closeModal } = useM();
  const u = userOf(d, user), base = d.admin.defaults[u.role] ?? [...roleModules(u.role), ...u.granted];
  const [free, setFree] = useState(!u.modules);
  const [picked, setPicked] = useState(u.modules ?? base);
  const save = () => { closeModal(); change((now) => ({ users: now.users.map((x) => (x.id === user ? { ...x, modules: free ? undefined : picked } : x)) }), "Module access updated", { kind: "other", what: `changed module access for ${u.name}` }); };
  return (
    <Dialog title={`Module access: ${u.name}`} sub={<>Exactly the sidebar this member will see. Ticking a module <b>grants</b> it on top of their role, and unticking one removes it.</>} foot={<B cls="primary" onClick={save}>Save access</B>}>
      <label className={k("chk mb3")}><input type="checkbox" checked={free} onChange={() => { setFree(!free); setPicked(base); }} /> <span><b>Unrestricted (role based)</b>:<span className={k("mut3")}> inherit every module the {roleMeta[u.role].l.toLowerCase()} role allows; the ticks below are ignored</span></span></label>
      <ModuleTicks picked={free ? base : picked} set={setPicked} locked={free} />
      <div className={k("hint mt3")}><b>Creator Network</b> controls access to Creator Management inside Media Ops. It does not make somebody a creator and it cannot restore a suspended one. What a person <i>is</i> on the network is their creator role, set on their card or in Creator Management.</div>
    </Dialog>
  );
}
/** What everyone in a role starts with. A person's own list always wins over this. */
export function RoleModules({ role }: { role: AnyRole }) {
  const { d, change, closeModal } = useM();
  const saved = d.admin.defaults[role], [picked, setPicked] = useState(saved ?? roleModules(role));
  const save = () => { closeModal(); change((now) => ({ admin: { ...now.admin, defaults: { ...now.admin.defaults, [role]: picked } } }), `Defaults saved for ${roleMeta[role].p}`, { kind: "other", what: `set default modules for ${roleMeta[role].p}` }); };
  return (
    <Dialog title={`Default module access: ${roleMeta[role].p}`} sub="Set the default module access for members of this group. Individual member access can still be customised separately, and an existing customisation is never overwritten by a change here." foot={<B cls="primary" onClick={save}>Save defaults</B>}>
      {!saved && <div className={k("note mb3")} style={{ padding: "8px 11px", fontSize: 11.5 }}>This group has no saved default yet. The ticks below show what its role currently implies. Saving makes it explicit.</div>}
      <ModuleTicks picked={picked} set={setPicked} />
    </Dialog>
  );
}

/** One form for crew, SMC members and creators: the role decides which list the person joins. */
export function AddMember() {
  const { d, me, change, closeModal } = useM();
  const [f, setF] = useState({ name: "", email: "", role: "employee" as AnyRole, job: "", team: "", unit: "", creatorTeam: "", skills: [] as string[] });
  const [tried, setTried] = useState(false);
  const smc = f.role === "smc_member", creator = f.role.startsWith("creator"), skills = [...new Set(d.users.flatMap((u) => u.skills))].sort();
  const bad = { name: f.name.trim().length < 2, email: !/^\S+@\S+\.\S+$/.test(f.email.trim()), unit: smc && !f.unit };
  const save = () => {
    setTried(true);
    if (bad.name || bad.email || bad.unit) return;
    const name = f.name.trim(), email = f.email.trim();
    closeModal();
    change((now) => {
      if (smc) return { smc: saveMember(now.smc, me.name, `${now.today}T${clockNow()}`, { name, email, phone: "", unit: Number(f.unit), title: f.job.trim() || "SMC Member", joined: now.today, area: "", active: true }) };
      if (creator) { const c = now.creator; return { creator: { ...c, next: c.next + 1, creators: [...c.creators, { id: c.next, name, email, role: creatorRoleIn(f.role), team: Number(f.creatorTeam) || null, status: "active", kind: "Reels", joined: now.today }] } }; }
      return { next: now.next + 1, users: [...now.users, { id: now.next, name, email, job: f.job.trim() || "Crew", role: f.role as Role, team: Number(f.team) || null, skills: f.skills, duties: [], joined: now.today, active: true, granted: [] }] };
    }, `${name} added. The demo sends no invitation`, { kind: "create", what: `added ${name} as ${roleMeta[f.role].l}` });
  };
  const text = (key: "name" | "email" | "job", placeholder: string, type = "text") => <input className={k("inp")} type={type} placeholder={placeholder} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />;
  return (
    <Dialog title="Add member" sub="The role decides what is created: Media Ops crew, an SMC member, or a Creator Network member. No real account is made in this demo." foot={<B cls="primary" onClick={save}>Create member</B>}>
      <Field label="Full name" need error={tried && bad.name ? "Add their name" : null}>{text("name", "e.g. Anita Verma")}</Field>
      <Field label="Email" need error={tried && bad.email ? "Add an email address" : null}>{text("email", "name@riverside.example", "email")}</Field>
      <Row>
        <Field label="Role"><select className={k("inp")} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as AnyRole })}>
          <optgroup label="Media Ops roles">{[...crewRoles, "smc_member" as const].map((r) => <option key={r} value={r}>{roleMeta[r].l}</option>)}</optgroup>
          <optgroup label="Creator Network roles">{creatorRoles.map((r) => <option key={r} value={r}>{roleMeta[r].l}</option>)}</optgroup>
        </select></Field>
        <Field label="Designation">{text("job", "e.g. Video Editor")}</Field>
      </Row>
      {creator && f.role !== "creator_admin" && <Field label="Creator team" hint="Creator teams are the Creator Network’s own teams, not Media Ops production teams. They are managed under Creator Management → Teams."><select className={k("inp")} value={f.creatorTeam} onChange={(e) => setF({ ...f, creatorTeam: e.target.value })}><option value="">— unassigned —</option>{d.creator.teams.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>}
      {smc && <Field label="Institute" need error={tried && bad.unit ? "Choose the institute they cover" : null} hint="SMC members cover one institute. They are created on the SMC network, not the Media Crew."><select className={k("inp")} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}><option value="">— choose —</option>{institutes.filter((i) => i.active).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>}
      {!smc && !creator && <>
        <Field label="Primary team"><select className={k("inp")} value={f.team} onChange={(e) => setF({ ...f, team: e.target.value })}><option value="">— none yet —</option>{d.teams.filter((t) => !t.archived).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
        <div className={k("field")}><span className={k("lbl")}>Skills</span><div className={k("f wrap gap2")}>{skills.map((s) => <button key={s} type="button" aria-pressed={f.skills.includes(s)} className={k(`chip ${f.skills.includes(s) ? "sel" : ""}`)} onClick={() => setF({ ...f, skills: f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s] })}>{s}</button>)}</div></div>
      </>}
    </Dialog>
  );
}
export function EditMember({ user }: { user: number }) {
  const { d, change, closeModal } = useM();
  const u = userOf(d, user), [f, setF] = useState({ name: u.name, email: mailOf(u), job: u.job });
  const save = () => { if (f.name.trim().length < 2) return; closeModal(); change((now) => ({ users: now.users.map((x) => (x.id === user ? { ...x, ...f, name: f.name.trim() } : x)) }), "Member updated", { kind: "other", what: `edited the profile of ${f.name.trim()}` }); };
  return (
    <Dialog title={`Edit member: ${u.name}`} foot={<B cls="primary" onClick={save}>Save changes</B>}>
      <Row><Field label="Full name" error={f.name.trim().length < 2 ? "Name is required" : null}><input className={k("inp")} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Email"><input className={k("inp")} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field></Row>
      <Field label="Designation" hint="Role, team, duties and module access have their own controls on this row / in the Team directory."><input className={k("inp")} value={f.job} onChange={(e) => setF({ ...f, job: e.target.value })} /></Field>
    </Dialog>
  );
}
/** Gives a duty to someone or takes it back. */
export const useDuty = () => {
  const { change, d } = useM();
  return (user: number, duty: Duty) => {
    const has = userOf(d, user).duties.includes(duty);
    change((now) => ({ users: now.users.map((u) => (u.id === user ? { ...u, duties: has ? u.duties.filter((x) => x !== duty) : [...u.duties, duty] } : u)) }), `${duties[duty].name} ${has ? "revoked" : "granted"}`, { kind: "other", what: `${has ? "revoked" : "granted"} the ${duties[duty].name} duty ${has ? "from" : "to"} ${userOf(d, user).name}` });
  };
};
export function ManageDuties({ user }: { user: number }) {
  const { d, closeModal } = useM();
  const u = userOf(d, user), toggle = useDuty();
  return (
    <Dialog plain title={`Duties: ${u.name}`} sub="Duty flags route notifications and default assignments. They grant no data visibility beyond their narrow function. They are not a fourth role." foot={<B cls="primary" onClick={closeModal}>Done</B>}>
      {(Object.keys(duties) as Duty[]).map((x) => <div key={x} className={k("switch-row")}><div className={k("sr-txt")}><b>{duties[x].name}</b><span>{duties[x].desc}</span></div><Switch on={u.duties.includes(x)} set={() => toggle(user, x)} label={duties[x].name} /></div>)}
    </Dialog>
  );
}
export function AssignToProject({ user }: { user: number }) {
  const { d, change, closeModal } = useM();
  const list = d.projects.filter((p) => !["completed", "archived", "cancelled", "delivered"].includes(p.status) && !p.crew.some((c) => c.user === user) && p.owner !== user);
  const [pick, setPick] = useState(list[0]?.id ?? 0);
  const u = userOf(d, user);
  const save = () => { closeModal(); change((now) => ({ projects: now.projects.map((p) => (p.id === pick ? { ...p, crew: [...p.crew, { user, as: u.job }] } : p)) }), `${u.name} added to ${projectOf(d, pick)?.name}`, { kind: "other", what: `added ${u.name} to the crew`, project: pick }); };
  return (
    <Dialog title={`Assign ${u.name} to a project`} sub="They join the project’s crew and are told." foot={<B cls="primary" disabled={!list.length} onClick={save}>Assign</B>}>
      {list.length ? <Field label="Project"><select className={k("inp")} value={pick} onChange={(e) => setPick(Number(e.target.value))}>{list.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.code}</option>)}</select></Field> : <div className={k("note")}>{u.name} is already on every project that is running.</div>}
    </Dialog>
  );
}
/** Removing somebody with open work asks for a new owner and a typed REMOVE. Their history stays. */
export function RemoveMember({ user }: { user: number }) {
  const { d, change, closeModal, go } = useM();
  const u = userOf(d, user), others = d.users.filter((x) => x.active && x.id !== user), open = d.deliverables.filter((x) => x.owner === user && stillOpen(x));
  const owned = d.projects.filter((p) => p.owner === user && closeBlockers(d, p.id).length), led = d.teams.filter((t) => t.lead === user && !t.archived), held = heldBy(d, user).length;
  const shoots = d.shoots.filter((s) => s.date >= d.today && s.status === "planned" && s.crew.includes(user)).length, reviews = open.filter((x) => x.status === "in_review").length;
  const reports = d.reports.filter((r) => r.user === user).length, entries = d.log.filter((l) => l.user === user).length, hot = !!(open.length || owned.length || shoots);
  const [f, setF] = useState({ to: "", lead: "", typed: "" });
  const line = (l: string, n: number) => <div className={k("between small")} style={{ padding: "3px 0" }}><span>{l}</span><Chip cls={n ? "warnchip" : ""}>{n}</Chip></div>;
  const run = () => {
    const to = Number(f.to) || 0, lead = Number(f.lead) || 0;
    closeModal(); go("/media/team?tab=directory");
    change((now) => ({
      users: now.users.map((x) => (x.id === user ? { ...x, active: false, left: now.today } : x)),
      deliverables: to ? now.deliverables.map((x) => (x.owner === user && stillOpen(x) ? { ...x, owner: to } : x)) : now.deliverables,
      projects: now.projects.map((p) => ({ ...p, owner: p.owner === user && to ? to : p.owner, pm: p.pm === user ? to || null : p.pm, crew: p.crew.filter((c) => c.user !== user || ["completed", "archived", "delivered"].includes(p.status)) })),
      shoots: now.shoots.map((s) => (s.date >= now.today ? { ...s, crew: s.crew.filter((c) => c !== user) } : s)),
      teams: now.teams.map((t) => (t.lead === user ? { ...t, lead } : t)),
    }), `${u.name} removed. Their history is kept`, { kind: "other", what: `removed ${u.name}`, before: "Active", after: "Removed" });
  };
  return (
    <Dialog title={`${hot ? "Force remove" : "Remove"} ${u.name}?`} foot={<B cls="danger" disabled={!!held || (hot && f.typed.trim().toUpperCase() !== "REMOVE")} onClick={run}>{hot ? "Force remove member" : "Remove member"}</B>}
      sub={<>This removes their account and access to Nerve. Their history stays: <b>{reports}</b> {reports === 1 ? "daily report" : "daily reports"} and <b>{entries}</b> {entries === 1 ? "audit entry" : "audit entries"} remain, and their name keeps rendering on everything they did.</>}>
      {!!held && <div className={k("note danger mb3")} role="alert"><b>They still hold {plural(held, "item")} of equipment.</b> Check it in first, then remove them.</div>}
      {hot ? <>
        <div className={k("note warn mb3")}><b>This member has active work.</b> Removing the account does not delete any of it, but nobody will own it unless you reassign it first.</div>
        <Card title="Active work" cls="mb3">{line("Projects owned", owned.length)}{line("Open deliverables", open.length)}{line("Versions awaiting review", reviews)}{line("Upcoming assignments", shoots)}</Card>
        <Field label="Reassign active work to" hint="Moves their open projects and deliverables. Completed work is never touched."><select className={k("inp")} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}><option value="">Leave it as it is</option>{others.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.job}</option>)}</select></Field>
      </> : <div className={k("note mb3")}>Nothing active is assigned to {u.name.split(" ")[0]}, so nothing needs reassigning.</div>}
      {!!led.length && <Card title="This user is currently a Team Lead" cls="mb3" style={{ borderColor: "var(--warn)" }}>
        {led.map((t) => <div key={t.id} className={k("small")} style={{ padding: "3px 0" }}><b>{t.name}</b> · {plural(d.users.filter((x) => x.active && x.team === t.id && x.id !== user).length, "member")}</div>)}
        <Field label="Hand the team to" hint={<>The team, its members and its projects all survive either way. Without a replacement it simply shows as <b>Lead unassigned</b> until you pick one.</>}><select className={k("inp")} value={f.lead} onChange={(e) => setF({ ...f, lead: e.target.value })}><option value="">Leave the team without a lead</option>{others.filter((x) => x.role === "team_lead" || x.role === "admin").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      </Card>}
      <Card><b className={k("small")}>What removal does</b><ul className={k("small mut")} style={{ margin: "6px 0 0 16px", lineHeight: 1.7 }}><li>revokes their sign-in immediately, including any open session</li><li>takes them out of the directory, team membership and every assignment picker</li><li><b>preserves all historical records</b>: reports, deliverables, reviews, comments, dispatch and audit</li></ul></Card>
      {hot && <div className={k("mt3")}><Field label="Type REMOVE to confirm" need><input className={k("inp")} placeholder="REMOVE" autoComplete="off" value={f.typed} onChange={(e) => setF({ ...f, typed: e.target.value })} /></Field></div>}
    </Dialog>
  );
}

const colours = ["var(--brand-500)", ...[1, 2, 3, 4, 5, 6, 7].map((n) => `var(--cat-${n})`)], marks = ["video", "camera", "sparkles", "film", "mic", "drone", "edit", "megaphone", "layers", "star"];
/** Creates a team or edits one. A person has one primary team, so adding them here moves them. */
export function TeamForm({ id }: { id?: number }) {
  const { d, change, closeModal } = useM();
  const t = d.teams.find((x) => x.id === id), people = d.users.filter((u) => u.active);
  const [f, setF] = useState({ name: t?.name ?? "", lead: t?.lead ?? 0, note: t?.note ?? "", color: t?.color ?? colours[0], icon: t?.icon ?? marks[0] });
  const [members, setMembers] = useState(t ? people.filter((u) => u.team === t.id && u.id !== t.lead).map((u) => u.id) : []);
  const [many, setMany] = useState(false), [tried, setTried] = useState(false);
  const other = d.teams.find((x) => x.lead === f.lead && x.id !== id && !x.archived);
  const bad = !f.name.trim() ? "Give the team a name" : !f.lead ? "Choose a Team Lead" : other && !many ? `They already lead ${other.name}. Tick the box below to allow it` : null;
  const save = () => {
    setTried(true);
    if (bad) return;
    closeModal();
    change((now) => {
      const key = id ?? now.next, row: Team = { id: key, name: f.name.trim(), lead: f.lead, note: f.note.trim(), color: f.color, icon: f.icon };
      return { next: now.next + 1, teams: id ? now.teams.map((x) => (x.id === id ? row : x)) : [...now.teams, row], users: now.users.map((u) => (u.id === f.lead || members.includes(u.id) ? { ...u, team: key } : u.team === key ? { ...u, team: null } : u)) };
    }, id ? "Team saved" : "Team created", { kind: "create", what: `${id ? "edited" : "created"} the team ${f.name.trim()}` });
  };
  return (
    <Dialog title={t ? "Edit team" : "Create team"} sub="Teams define the reporting hierarchy. Dashboards, Assign Work, review routing, leave approval and every team filter read this. There is no second place to configure it." foot={<B cls="primary" onClick={save}>{t ? "Save changes" : "Create team"}</B>}>
      <Row>
        <Field label="Team name" need><input className={k("inp")} placeholder="e.g. Content Team" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Team lead" need hint="Exactly one lead per team. Changing it moves review, approval and dashboard ownership immediately."><select className={k("inp")} value={f.lead} onChange={(e) => setF({ ...f, lead: Number(e.target.value) })}><option value={0}>— choose —</option>{people.filter((u) => u.role !== "employee").map((u) => <option key={u.id} value={u.id}>{u.name} · {u.job}</option>)}</select></Field>
      </Row>
      <Field label="Description (optional)"><textarea className={k("inp")} placeholder="What this team is responsible for" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <Row>
        <div className={k("field")}><span className={k("lbl")}>Colour</span><div className={k("f wrap gap1")}>{colours.map((c, i) => <button key={c} type="button" aria-label={`Colour ${i + 1}`} aria-pressed={f.color === c} className={k(`tf-sw ${f.color === c ? "sel" : ""}`)} style={{ background: c }} onClick={() => setF({ ...f, color: c })} />)}</div></div>
        <div className={k("field")}><span className={k("lbl")}>Icon</span><div className={k("f wrap gap1")}>{marks.filter(isIcon).map((m) => <button key={m} type="button" aria-label={m} aria-pressed={f.icon === m} className={k(`chip ${f.icon === m ? "sel" : ""}`)} onClick={() => setF({ ...f, icon: m })}><Mark of={m} /></button>)}</div></div>
      </Row>
      <div className={k("field")}><span className={k("lbl")}>Members</span><div className={k("f wrap gap2")}>{people.filter((u) => u.id !== f.lead).map((u) => <button key={u.id} type="button" aria-pressed={members.includes(u.id)} className={k(`chip ${members.includes(u.id) ? "sel" : ""}`)} onClick={() => setMembers(members.includes(u.id) ? members.filter((x) => x !== u.id) : [...members, u.id])}><Av id={u.id} cls="xs" /> {u.name}</button>)}</div><div className={k("hint")}>A person belongs to one primary team. Adding them here moves them off their previous team.</div></div>
      <label className={k("chk mt3")}><input type="checkbox" checked={many} onChange={() => setMany(!many)} /> <span>Allow this person to lead more than one team <span className={k("mut3")}>(off by default: one lead, one team)</span></span></label>
      {tried && bad && <div className={k("note danger mt3")} role="alert">{bad}</div>}
    </Dialog>
  );
}
export const unitOf = (id: number) => (units.some((u) => u.id === id) ? instituteName(id) : "—");
/** Keeps a creator's role in step with the network's own rules: a lead who stops leading gives up the team. */
export const useCreatorRole = () => { const { change } = useM(); return (id: number, role: AnyRole, name: string) => change((now) => ({ creator: { ...now.creator, ...editCreator(now.creator, id, { role: creatorRoleIn(role) }) } }), `${name} is now ${roleMeta[role].l}`, { kind: "other", what: `changed the creator role of ${name}` }); };
