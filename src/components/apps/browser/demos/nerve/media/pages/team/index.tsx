"use client";

import { fmt, fmtLong, plural, presence, presenceLook, teamIds, isHoliday, userOf, weekday, workload } from "@/lib/demos/nerve-media";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { AddMember } from "../../forms/people";
import { k, useM, useTab } from "../../media-context";
import { andList, B, Bar, Card, Denied, Kpi, Live, opens, PageHero, TableWrap, Tabs, Tag, Who } from "../../ui";
import { Directory } from "./directory";
import MemberPage from "./member";
import { Structure } from "./structure";

export default function TeamPage({ path }: { path: string }) {
  const id = Number(path.split("?")[0].split("/")[3]);
  const { d, me } = useM();
  if (me.role === "employee" || me.role === "coordinator") return <Denied>The Team workspace is for Team Leads and Admins.</Denied>;
  return id && d.users.some((u) => u.id === id) ? <MemberPage user={id} /> : <Workspace />;
}
function Workspace() {
  const { d, me, modal } = useM();
  const [tab, set] = useTab(["workload", "directory", "availability", "skills", "structure"] as const);
  const ids = teamIds(d, me).filter((x) => userOf(d, x).active), now = ids.map((x) => presence(d, x));
  const count = (...p: string[]) => now.filter((x) => p.includes(x)).length, here = count("present"), field = count("shoot", "tour"), off = count("leave", "half_day"), over = ids.filter((x) => workload(d, x).over).length;
  return (
    <>
      <PageHero icon="users" group="Planning" title="Team" tag="The crew behind the camera" live={field ? <Live tone="info">{field} in the field</Live> : <Live>{here} on campus</Live>}
        sub={<>Workload, availability, skills and duties: {andList([<b key="a">{plural(ids.length, "person", "people")}</b>, <span key="b"><b>{here}</b> on campus</span>, <span key="c"><b>{field}</b> in the field</span>, <span key="d"><b>{off}</b> away</span>])}.</>}
        actions={me.role === "admin" && <B cls="primary" icon="plus" onClick={() => modal(<AddMember />, "wide")}>Add member</B>}
        kpis={[<Kpi key="a" label="People" value={ids.length} meta="in your scope" onClick={() => set("directory")} />, <Kpi key="b" label="On campus" value={here} onClick={() => set("availability")} />, <Kpi key="c" label="In the field" value={field} meta="shoots and tours" onClick={() => set("availability")} />, <Kpi key="d" label="Away" value={off} meta="leave or half day" onClick={() => set("availability")} />, <Kpi key="e" label="Overloaded" value={over} tone={over ? "alert" : ""} meta="load index over 100%" onClick={() => set("workload")} />]} />
      <Tabs on={tab} set={set} tabs={[{ key: "workload", label: "Workload" }, { key: "directory", label: "Directory", count: d.users.filter((u) => u.active).length }, { key: "availability", label: "Availability" }, { key: "skills", label: "Skills matrix" }, { key: "structure", label: "Teams & duties" }]} />
      {tab === "workload" ? <Workload ids={ids} /> : tab === "directory" ? <Directory /> : tab === "availability" ? <Availability ids={ids} /> : tab === "skills" ? <Skills /> : <Structure />}
    </>
  );
}
function Workload({ ids }: { ids: number[] }) {
  const { d, go } = useM();
  const rows = ids.map((id) => ({ id, ...workload(d, id) })).sort((a, b) => b.load - a.load), over = rows.filter((r) => r.over).length;
  return (
    <Card title="Workload" body="flush">
      <TableWrap label="Workload" head={<><th>Person</th><th>Presence</th><th className={k("num")}>Active projects</th><th className={k("num")}>Open deliverables</th><th className={k("num")}>Hours (7d)</th><th className={k("num")}>Shoots (14d)</th><th style={{ width: 170 }}>Load index</th></>}>
        {rows.map((r) => { const p = presenceLook[presence(d, r.id)]; return (
          <tr key={r.id} className={k("click")} {...opens(() => go(`/media/team/${r.id}`))}>
            <td><Who id={r.id} /></td><td><PresencePill p={p} /></td><td className={k("num")}>{r.projects}</td><td className={k("num")}>{r.open}</td><td className={k("num")}>{r.hours.toFixed(1)}h</td><td className={k("num")}>{r.shoots}</td>
            <td><div className={k("f ac gap2")}><Bar pct={r.load} cls={r.over ? "danger" : r.load > 80 ? "warn" : ""} /><span className={k("xsmall b")} style={r.over ? { color: "var(--danger)" } : undefined}>{r.load}%</span></div></td>
          </tr>
        ); })}
      </TableWrap>
      {!!over && <div className={k("card-foot")} style={{ background: "var(--danger-bg)", color: "var(--danger)" }}><b>{over} overloaded.</b> AI-6 can suggest a rebalance; the system never reassigns silently.</div>}
    </Card>
  );
}
export const PresencePill = ({ p }: { p: (typeof presenceLook)[keyof typeof presenceLook] }) => <Tag tone={{ "presence-present": "success", "presence-shoot": "info", "presence-tour": "brand" }[p.c] ?? "warn"} mark="dot">{p.l}</Tag>;
const marks = { present: ["●", "var(--success)"], shoot: ["◉", "var(--info)"], leave: ["◐", "var(--warn)"], half_day: ["◑", "var(--cat-2)"], tour: ["✈", "var(--cat-2)"] } as const;
function Availability({ ids }: { ids: number[] }) {
  const { d, go } = useM();
  const days = Array.from({ length: 21 }, (_, i) => addDays(d.today, i));
  return (
    <Card title="Availability: next 21 days" body="flush" foot="● available · ◉ on shoot · ✈ on tour · ◐ on leave · ◑ half day · · holiday/Sunday. A user on approved leave cannot be crew on a shoot that day unless a TL explicitly overrides, and the override is logged.">
      <TableWrap cls="dense" label="Availability" head={<><th style={{ minWidth: 160 }}>Person</th>{days.map((x) => <th key={x} className={k("num")} title={fmtLong(x)}>{Number(x.slice(8))}</th>)}</>}>
        {ids.map((id) => <tr key={id} className={k("click")} {...opens(() => go(`/media/team/${id}`))}><td><Who id={id} sub={null} /></td>{days.map((x) => { const p = presence(d, id, x), off = p === "present" && (!!isHoliday(d, x) || weekday(x) === 0); return <td key={x} className={k("num")} title={`${fmt(x)} — ${off ? "Holiday/Sunday" : presenceLook[p].l}`}><span style={{ color: off ? "var(--border-strong)" : marks[p][1] }}>{off ? "·" : marks[p][0]}</span></td>; })}</tr>)}
      </TableWrap>
    </Card>
  );
}
/** How well somebody knows a skill, 1 to 5, and the day a licence runs out. Invented, but the same every time. */
export const skillLevel = (user: number, at: number) => 5 - ((user + at * 2) % 3);
export const certUntil = (today: string, user: number, skill: string) => (skill === "Drone Piloting" ? addDays(today, user === 12 ? 210 : 18) : null);
function Skills() {
  const { d, go } = useM();
  const all = [...new Set(d.users.flatMap((u) => u.skills))].sort(), soon = d.users.filter((u) => u.active).flatMap((u) => u.skills.flatMap((s) => { const day = certUntil(d.today, u.id, s); return day && daysBetween(d.today, day) < 30 ? [`${u.name}, ${s} (${fmt(day)})`] : []; }));
  return (
    <Card title="Skills matrix" body="flush" foot={<>✓ certification on file. A red ✓ has expired or expires within 30 days.{!!soon.length && <span className={k("mt1")} style={{ display: "block" }}>{plural(soon.length, "certificate")} {soon.length === 1 ? "expires" : "expire"} in the next 30 days: {soon.join("; ")}.</span>}</>}>
      <TableWrap label="Skills matrix" head={<><th style={{ minWidth: 160 }}>Person</th>{all.map((s) => <th key={s} className={k("num")}>{s}</th>)}</>}>
        {d.users.filter((u) => u.active).map((u) => <tr key={u.id} className={k("click")} {...opens(() => go(`/media/team/${u.id}`))}><td><Who id={u.id} /></td>{all.map((s) => {
          const at = u.skills.indexOf(s), day = at < 0 ? null : certUntil(d.today, u.id, s), n = skillLevel(u.id, at);
          return <td key={s} className={k("num")} title={at < 0 ? undefined : `${n}/5${day ? ` · certified until ${fmt(day)}` : ""}`}>{at < 0 ? <span className={k("mut3")}>·</span> : <><span style={{ color: "var(--primary-text)", fontWeight: 700 }}>{n}</span>{day && <span style={{ color: daysBetween(d.today, day) < 30 ? "var(--danger)" : "var(--text-3)" }}> ✓</span>}</>}</td>;
        })}</tr>)}
      </TableWrap>
    </Card>
  );
}
