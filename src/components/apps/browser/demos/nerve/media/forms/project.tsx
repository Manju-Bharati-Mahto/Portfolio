"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { addDeliverables, addProject, type DelivDraft } from "@/lib/demos/nerve-media-actions";
import { deliverableTypes, projectTypes, templates, units, type Priority } from "@/lib/demos/nerve-media-config";
import { fmt, fmtLong, projectOf, rel, similarity } from "@/lib/demos/nerve-media";
import type { User } from "@/lib/demos/nerve-media-types";
import { k, useM } from "../media-context";
import { Av, B, Chip, Dialog, Field, IconB, priorityOptions, Row } from "../ui";

interface Line { type: number; title: string; owner: number; due: string }
const small = { height: 34, fontSize: 13 } as const;
/** One row per deliverable: its type, who makes it and when it is due. */
function Lines({ lines, set, assign, fixed }: { lines: Line[]; set: (l: Line[]) => void; assign: boolean; fixed?: User }) {
  const { d } = useM();
  const edit = (i: number, part: Partial<Line>) => set(lines.map((l, n) => (n === i ? { ...l, ...part } : l)));
  const cell = (label: string, flex: string, node: React.ReactNode) => <label style={{ display: "flex", flexDirection: "column", gap: 2, flex }}><span className={k("xsmall mut3")}>{label}</span>{node}</label>;
  return (
    <div className={k("fc gap2")}>
      {lines.map((l, i) => (
        <div key={i} className={k("f gap2 wrap")} style={{ alignItems: "flex-end", padding: "8px 0", borderTop: i ? "1px solid var(--border)" : undefined }}>
          {cell("Type", "1 1 200px", <select className={k("inp")} style={small} value={l.type} onChange={(e) => edit(i, { type: Number(e.target.value), title: "" })}>{deliverableTypes.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}</select>)}
          {cell("Assigned to", "1 1 170px", assign ? <select className={k("inp")} style={small} value={l.owner} onChange={(e) => edit(i, { owner: Number(e.target.value) })}><option value={0}>— Project owner</option>{d.users.filter((u) => u.active && u.role !== "admin").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select> : <output className={k("inp")} style={{ ...small, paddingTop: 7 }}>{fixed?.name ?? "Unassigned · team lead assigns"}</output>)}
          {cell("Due (optional)", "0 1 140px", <input className={k("inp")} style={small} type="date" value={l.due} onChange={(e) => edit(i, { due: e.target.value })} />)}
          <IconB icon="trash" label="Remove this deliverable" style={{ color: "var(--danger)" }} onClick={() => set(lines.filter((_, n) => n !== i))} />
        </div>
      ))}
      {!lines.length && <div className={k("small mut3")}>None yet. You can add them later too.</div>}
    </div>
  );
}
const draftsOf = (lines: Line[], owner: number, end: string, priority: Priority, planned: string): DelivDraft[] => lines.map((l) => ({ type: l.type, title: l.title, owner: l.owner || owner, due: l.due || addDays(end, deliverableTypes[l.type - 1].due), priority, planned }));

export function NewProjectForm() {
  const { d, me, change, closeModal, go } = useM();
  const crewOnly = me.role === "employee", lead = me.role === "team_lead";
  const [f, setF] = useState({ name: "", type: 1, priority: "normal" as Priority, unit: 1, start: d.today, end: addDays(d.today, 7), about: "", team: "" });
  const pack = (type: number, end: string): Line[] => (templates[type] ?? []).map(([t, title, after]) => ({ type: t, title, owner: 0, due: addDays(end, after) }));
  const [lines, setLines] = useState<Line[]>(() => pack(1, f.end));
  const [touched, setTouched] = useState(false);
  const [crew, setCrew] = useState<number[]>([]);
  const [tried, setTried] = useState(false);
  const set = (part: Partial<typeof f>) => { const next = { ...f, ...part }; setF(next); if (!touched && (part.type || part.end)) setLines(pack(next.type, next.end)); };
  const name = f.name.trim(), like = name.length > 3 ? d.projects.filter((p) => similarity(p.name, name) >= 0.5).slice(0, 2) : [];
  const badDates = f.end < f.start, noTeam = !crewOnly && !lead && !f.team, badName = name.length < 3 || name.length > 120;
  const team = d.teams.find((t) => t.id === Number(f.team));
  const owner = crewOnly || lead || !team ? me.id : team.lead;
  const help = crewOnly ? "It is your own project. Each deliverable is your daily task from the project start." : lead ? "You own it. Pick who works on it, and who makes each deliverable." : me.role === "admin" ? "Route it to a team or choose no team. You can assign each deliverable now; the team lead owns a routed project." : "Route it to one team. That team’s lead becomes its owner and assigns the work.";
  const save = () => {
    setTried(true);
    if (badName || badDates || noTeam) return;
    const id = d.next;
    change((now) => addProject(now, me, { name, type: f.type, priority: f.priority, unit: f.unit, start: f.start, end: f.end, about: f.about, owner, team: team?.id ?? d.teams.find((t) => t.lead === me.id)?.id ?? me.team, crew }, draftsOf(lines, owner, f.end, f.priority, f.start)), crewOnly ? "Project proposed. Your Team Lead has been asked to approve it." : "Project created.", { kind: "create", what: "created the project", project: id });
    closeModal(); go(`/media/projects/${id}`);
  };
  return (
    <Dialog title="New project" sub={help} foot={<B cls="primary" onClick={save}>Create project</B>}>
      <Field label="Name" need hint="3–120 characters." error={tried && badName ? "Give it a name of at least 3 characters." : null}><input className={k("inp")} placeholder="e.g. Convocation 2026" value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      {like.length > 0 && <div className={k("note warn mb3")}><b>This may already exist:</b> {like.map((p) => `${p.name} (${fmt(p.start)})`).join(", ")}</div>}
      <Row><Field label="Type" need><select className={k("inp")} value={f.type} onChange={(e) => set({ type: Number(e.target.value) })}>{projectTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field><Field label="Priority"><select className={k("inp")} value={f.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>{priorityOptions}</select></Field></Row>
      <Field label="Academic unit"><select className={k("inp")} value={f.unit} onChange={(e) => set({ unit: Number(e.target.value) })}>{units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
      <Row><Field label="Start date" need><input className={k("inp")} type="date" value={f.start} onChange={(e) => e.target.value && set({ start: e.target.value })} /></Field><Field label="End date" need><input className={k("inp")} type="date" value={f.end} onChange={(e) => e.target.value && set({ end: e.target.value })} /></Field></Row>
      <div className={k("small mut2")} aria-live="polite" style={{ margin: "-4px 0 12px", color: badDates ? "var(--danger)" : undefined }}>{badDates ? "The end date must be on or after the start date." : <>Runs <b>{fmtLong(f.start)}</b> → <b>{fmtLong(f.end)}</b></>}</div>
      <Field label="Description"><textarea className={k("inp")} placeholder="Scope, constraints, who asked for it…" value={f.about} onChange={(e) => set({ about: e.target.value })} /></Field>
      {crewOnly ? <div className={k("field")}><span className={k("lbl")}>Assigned to</span><Chip>{me.name}</Chip></div>
        : lead ? <div className={k("field")}><span className={k("lbl")}>Crew</span><div className={k("f wrap gap2")} role="group" aria-label="People on this project">{d.users.filter((u) => u.active && u.role !== "admin" && u.id !== me.id).map((u) => { const on = crew.includes(u.id); return <button key={u.id} type="button" aria-pressed={on} className={k(`chip ${on ? "sel" : ""}`)} onClick={() => setCrew(on ? crew.filter((x) => x !== u.id) : [...crew, u.id])}><Av id={u.id} cls="xs" /> {u.name}</button>; })}</div></div>
          : <Field label="Team" need error={tried && noTeam ? "Choose a team, or no team." : null}><select className={k("inp")} value={f.team} onChange={(e) => set({ team: e.target.value })}><option value="" disabled>— Choose a team</option>{d.teams.map((t) => <option key={t.id} value={t.id}>{t.name} — {d.users.find((u) => u.id === t.lead)?.name}</option>)}{me.role === "admin" && <option value="none">No team — you own it</option>}</select></Field>}
      <div className={k("field")}><div className={k("between mb2")}><span className={k("lbl")} style={{ margin: 0 }}>Deliverables</span><B cls="xs" onClick={() => { setTouched(true); setLines([...lines, { type: 2, title: "", owner: 0, due: "" }]); }}>＋ Add deliverable</B></div>
        <Lines lines={lines} set={(l) => { setTouched(true); setLines(l); }} assign={lead || me.role === "admin"} fixed={crewOnly ? me : undefined} />
        <div className={k("hint")}>{crewOnly || me.role === "coordinator" ? "Pick what this project has to produce — one row per deliverable." : "One row per deliverable, and who makes it. Assigned work appears in their tasks each day from the project start until it is submitted."}</div></div>
    </Dialog>
  );
}

export function AddDeliverables({ project }: { project: number }) {
  const { d, me, change, closeModal } = useM();
  const p = projectOf(d, project)!, assign = me.role !== "employee" && me.role !== "coordinator";
  const [lines, setLines] = useState<Line[]>([{ type: 2, title: "", owner: 0, due: "" }]);
  return (
    <Dialog title="Add deliverable" sub={`${p.name} · ${assign ? "whoever you pick owns it and has it in Today’s assignments, due on its date." : "added for the project’s owner, who decides who does it."}`}
      foot={<B cls="primary" disabled={!lines.length} onClick={() => { const from = p.end > d.today ? p.end : d.today; change((now) => addDeliverables(now, me.id, project, draftsOf(lines, assign ? p.owner : me.role === "employee" ? me.id : p.owner, from, p.priority, d.today)), lines.length > 1 ? `${lines.length} deliverables added.` : `Deliverable added, due ${rel(lines[0].due || addDays(from, deliverableTypes[lines[0].type - 1].due), d.today)}.`, { kind: "create", what: "added deliverables", project }); closeModal(); }}>Add</B>}>
      <div className={k("field")}><div className={k("between mb2")}><span className={k("lbl")} style={{ margin: 0 }}>Deliverables</span><B cls="xs" onClick={() => setLines([...lines, { type: 2, title: "", owner: 0, due: "" }])}>＋ Another</B></div><Lines lines={lines} set={setLines} assign={assign} /></div>
    </Dialog>
  );
}
