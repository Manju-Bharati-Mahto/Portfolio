"use client";

import { can, heldBy, plural, teamOf } from "@/lib/demos/nerve-media";
import { caps, duties, type Cap, type Duty } from "@/lib/demos/nerve-media-config";
import { mailOf, roleMeta } from "@/lib/demos/nerve-media-admin";
import { AddMember, EditMember, ManageDuties, PersonModules, RemoveMember } from "../../forms/people";
import { k, useM } from "../../media-context";
import { Av, B, Card, Chip, MenuB, TableWrap, Tag } from "../../ui";
import { Ic } from "../../icons";
import { GearPermissions } from "../equipment/forms";

export function Users() {
  const { d, me, modal, change } = useM();
  const admins = d.users.filter((u) => u.role === "admin" && u.active);
  return (
    <>
      <Card title="Users" cls="mb4" body="flush" actions={<B cls="xs primary" icon="plus" onClick={() => modal(<AddMember />, "wide")}>Add member</B>} foot="Removing a member revokes their access and takes them out of every active list. Their history (reports, deliverables, reviews and audit entries) is kept, and their name keeps rendering on it.">
        <TableWrap label="Users" head={<><th>Person</th><th>Role</th><th>Primary team</th><th>Duties</th><th>Modules</th><th>Status</th><th /></>}>
          {d.users.map((u) => { const t = teamOf(d, u.id), held = heldBy(d, u.id).length; return (
            <tr key={u.id}>
              <td><div className={k("f ac gap2")}><Av id={u.id} /><div><div className={k("t-main")}>{u.name}</div><div className={k("t-sub")}>{mailOf(u)}</div><div className={k("t-sub")}><span className={k("mono")}>NRV-{1000 + u.id * 7}</span> · RMC{held ? ` · holds ${plural(held, "item")} of gear` : ""}</div></div></div></td>
              <td><Chip cls={u.role === "admin" ? "sel" : ""}>{roleMeta[u.role].l}</Chip></td><td className={k("small")}>{t ? `${t.name}${t.lead === u.id ? " · lead" : ""}` : <span className={k("mut3")}>—</span>}</td>
              <td>{u.duties.length ? u.duties.map((x) => <Chip key={x} cls="sel">⚑ {duties[x].name}</Chip>) : <span className={k("mut3")}>—</span>}</td>
              <td className={k("small")}><button type="button" className={k("chip")} disabled={u.role === "admin"} title={u.role === "admin" ? "An Admin opens every module" : "Module access"} onClick={() => modal(<PersonModules user={u.id} />, "wide")}>⚿ {u.role === "admin" ? "All" : u.modules ? u.modules.length : "Role"}</button></td>
              <td>{u.active ? <Tag tone="success" mark="check">Active</Tag> : <Tag tone="neutral" mark="archive">Removed</Tag>}</td>
              <td className={k("num nowrap")}><B cls="xs" onClick={() => modal(<EditMember user={u.id} />)}>Edit</B> <B cls="xs" title="Equipment, kiosk, inventories and custodian duty" onClick={() => modal(<GearPermissions />)}>▤ Equipment</B> <MenuB cls="btn xs" label={`More actions for ${u.name}`} rows={() => [{ title: u.name }, { label: "Duties", icon: "flag", run: () => modal(<ManageDuties user={u.id} />) }, { line: true }, u.active ? { label: "Remove", icon: "trash", danger: true, off: u.id === me.id, run: () => modal(<RemoveMember user={u.id} />, "wide") } : { label: "Restore", icon: "undo", run: () => change((now) => ({ users: now.users.map((x) => (x.id === u.id ? { ...x, active: true, left: undefined } : x)) }), `${u.name} restored`, { kind: "other", what: `restored ${u.name}` }) }]}><Ic n="dots" /></MenuB></td>
            </tr>
          ); })}
        </TableWrap>
      </Card>
      <div className={k("grid g2")}>
        <Card title="Duty flags">{(Object.keys(duties) as Duty[]).map((x) => <div key={x} className={k("mb3")}><div className={k("between")}><b className={k("small")}>⚑ {duties[x].name}</b><Chip cls="mono">{x}</Chip></div><div className={k("small mut")}>{duties[x].desc}</div></div>)}</Card>
        <Card title="Admin bus-factor">{admins.length < 2 && <div className={k("note danger mb3")}><b>Only one Admin remains.</b> If that account becomes unavailable, the platform’s own administrators have to restore access.</div>}<dl className={k("kv")}><dt>{admins.length === 1 ? "Current Admin" : `Current Admins (${admins.length})`}</dt><dd>{admins.map((a) => <div key={a.id} className={k("f ac gap2")}><Av id={a.id} cls="xs" /> {a.name}</div>)}</dd><dt>Break-glass</dt><dd className={k("small")}>By request, with approval. Every use is audited</dd><dt>Last drill</dt><dd className={k("small")}>Not yet performed. Schedule before go-live</dd></dl></Card>
      </div>
    </>
  );
}
const matrix: [string, string, string, string][] = [
  ["Submit / edit own report & tasks", "S", "S", "S"], ["View reports", "S", "T", "✓"], ["Flag / approve / return reports", "—", "T", "✓"], ["Unlock past report", "—", "T", "✓"], ["Create project", "✓ (they own it)", "T", "✓"], ["Approve an older proposed project", "—", "✓", "✓"], ["Complete a project with work still open (reason recorded)", "—", "—", "✓"],
  ["Edit project (owner / PMᴰ)", "own / PM only", "T", "✓"], ["Change project status", "own / PM only", "T", "✓"], ["Assign team to projects / shoots", "—", "T", "✓"], ["Archive / unarchive projects", "—", "—", "✓"], ["Create / edit deliverables", "on own projects", "T", "✓"], ["Submit deliverable version", "owner", "✓", "✓"], ["Approve deliverable version", "— (PMᴰ: ✓)", "✓", "✓"],
  ["View pipeline board", "own items", "T", "✓"], ["Management Kanban boards", "—", "✓", "✓"], ["Book equipment / check in-out", "S", "S", "S"], ["Manage equipment catalog", "Custodianᴰ: transactions, damage, maintenance", "—", "✓"], ["View equipment analytics", "—", "✓", "✓"], ["Request leave", "S", "S", "S"], ["Approve leave", "—", "T", "✓"], ["View team workload / analytics", "—", "T", "✓"],
  ["View own performance / KRA", "S", "S", "S"], ["Create / score KRAs", "self-review", "T review", "✓"], ["Department analytics & exports", "—", "T", "✓"], ["Media Library search", "✓ (all non-HR data)", "✓", "✓"], ["Manage lookups / categories / templates", "—", "—", "✓"], ["Manage automations", "—", "—", "✓"], ["Manage users / roles / duties / teams", "—", "—", "✓"], ["View audit logs", "—", "—", "✓"],
];
const Mark = ({ v }: { v: string }) => <span className={k(v === "✓" ? "yes" : v === "—" ? "no" : v === "S" || v === "T" ? "scope" : "duty small")}>{v}</span>;
export function Permissions() {
  const { me } = useM();
  return (
    <>
      <div className={k("note mb4")}><b>What each role may do.</b> <span className={k("scope")}>✓</span> allowed · <span className={k("scope")}>S</span> own records only · <span className={k("scope")}>T</span> own team only · <span className={k("no")}>—</span> not allowed · <span className={k("duty")}>ᴰ</span> granted by a duty flag. Every rule below is enforced on the server; hiding a control in the browser is not what stops anyone.</div>
      <Card title="Permission matrix" foot="Projects and deliverables are visible to everyone in the department. Other people’s reports, leave and performance are visible only to them, their Team Lead and Admin."><div className={k("tbl-wrap")} tabIndex={0} role="region" aria-label="Permission matrix"><table className={k("matrix perm-matrix")}><thead><tr><th className={k("cap-col")}>Capability</th><th className={k("c")}>Employee</th><th className={k("c")}>Team Lead</th><th className={k("c")}>Admin</th></tr></thead><tbody>{matrix.map((c) => <tr key={c[0]}><td>{c[0]}</td>{[1, 2, 3].map((i) => <td key={i} className={k("c")}><Mark v={c[i]} /></td>)}</tr>)}</tbody></table></div></Card>
      <Card title={`Live check: what ${me.name} can do right now`} cls="mt4"><div className={k("f wrap gap2")}>{(Object.keys(caps) as Cap[]).map((x) => <Chip key={x} cls={can(me, x) ? "sel" : ""}>{can(me, x) ? "✓" : "✕"} <span className={k("mono")}>{x}</span></Chip>)}</div></Card>
    </>
  );
}
