"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { addDeliverables, book, tell } from "@/lib/demos/nerve-media-actions";
import { deliverableTypes, workTypes, type Priority } from "@/lib/demos/nerve-media-config";
import { activeStatuses, fmt, leaveOn, onProject, projectOf, runsProject, stillOpen, userOf } from "@/lib/demos/nerve-media";
import { k, useM } from "../media-context";
import { B, Dialog, Field, priorityOptions, Row } from "../ui";

type Mode = "new" | "existing" | "none";
/** Give someone work: a new deliverable, one that exists, or a shoot. */
export function AssignWork({ project, shoot }: { project?: number; shoot?: boolean }) {
  const { d, me, change, say, closeModal } = useM();
  const pool = d.projects.filter((p) => activeStatuses.includes(p.status) && runsProject(d, p, me));
  const [pid, setPid] = useState(project ?? pool[0]?.id ?? 0);
  const [mode, setMode] = useState<Mode>(shoot ? "none" : "new");
  const [kind, setKind] = useState(shoot ? 2 : 1);
  const [f, setF] = useState({ type: 2, existing: 0, title: "", due: addDays(d.today, 5), priority: "normal" as Priority, date: d.today, call: "08:00", end: "17:00", place: "", notes: "" });
  const [who, setWho] = useState<number[]>([]);
  const [owner, setOwner] = useState(0);
  const [gear, setGear] = useState<number[]>([]);
  const [tried, setTried] = useState(false);
  const set = (part: Partial<typeof f>) => setF((x) => ({ ...x, ...part }));
  const p = projectOf(d, pid), open = d.deliverables.filter((x) => x.project === pid && stillOpen(x));
  if (!p) return <Dialog plain title="Assign work" sub="You can assign work only on projects you are part of." />;
  const isShoot = mode === "none" && [2, 3].includes(kind);
  const day = isShoot ? f.date : d.today;
  const first = who.includes(owner) ? owner : who[0];
  const error = mode === "existing" ? (!f.existing ? "Pick the deliverable" : !who.length ? "Assign the work to at least one member" : null) : !f.title.trim() ? "Title is required" : !who.length ? "Assign the work to at least one member" : null;
  const save = () => {
    setTried(true);
    if (error) return;
    if (isShoot) {
      change((now) => {
        const id = now.next, base = { ...now, next: id + 1 };
        const booked = { ...base, ...book(base, gear, { user: who[0], from: f.date, to: addDays(f.date, 1), project: pid, shoot: id }) };
        return { shoots: [...now.shoots, { id, project: pid, title: f.title.trim(), date: f.date, call: f.call, end: f.end, place: f.place.trim() || "TBC", crew: who, status: "planned", kind, gear, notes: f.notes.trim() }], bookings: booked.bookings, gear: booked.gear, projects: now.projects.map((x) => (x.id === pid ? { ...x, crew: [...x.crew, ...who.filter((u) => !onProject(x, u)).map((user) => ({ user, as: "Crew" }))] } : x)), ...tell(booked, me.id, who, { title: "You are on a shoot", body: `${f.title.trim()}, ${fmt(f.date)} at ${f.call}.`, icon: "video", go: "/media/calendar" }) };
      }, "Shoot scheduled. The crew has been told.", { kind: "create", what: `scheduled “${f.title.trim()}”`, project: pid });
    } else if (mode === "existing") {
      change((now) => ({ deliverables: now.deliverables.map((x) => (x.id === f.existing ? { ...x, owner: first, team: who.filter((u) => u !== first), planned: now.today } : x)), ...tell(now, me.id, who, { title: "New work assigned to you", body: `${open.find((x) => x.id === f.existing)?.title} on ${p.name}.`, icon: "layers", go: "/media/my-day" }) }), "Work assigned.", { kind: "other", what: "assigned work", project: pid });
    } else {
      change((now) => ({ ...addDeliverables(now, me.id, pid, [{ type: mode === "new" ? f.type : 14, title: f.title, owner: first, team: who.filter((u) => u !== first), due: f.due, priority: f.priority }]), projects: now.projects.map((x) => (x.id === pid ? { ...x, crew: [...x.crew, ...who.filter((u) => !onProject(x, u)).map((user) => ({ user, as: "Crew" }))] } : x)) }), "Work assigned. It is in their My Day now.", { kind: "create", what: `assigned “${f.title.trim()}”`, project: pid });
    }
    closeModal();
  };
  const people = d.users.filter((u) => u.active && u.role !== "admin").sort((a, b) => Number(onProject(p, b.id)) - Number(onProject(p, a.id)));
  const seg = (key: Mode, label: string) => <button type="button" role="radio" aria-checked={mode === key} className={k(mode === key ? "on" : "")} onClick={() => setMode(key)}>{label}</button>;
  return (
    <Dialog title="Assign work" foot={<B cls="primary" onClick={save}>Assign work</B>} left={tried && error ? <span className={k("small")} role="alert" style={{ color: "var(--danger)" }}>{error}</span> : undefined}>
      <Field label="Project" need><select className={k("inp")} value={pid} disabled={!!project} onChange={(e) => { setPid(Number(e.target.value)); set({ existing: 0 }); }}>{(project ? [p] : pool).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <div className={k("field")}><span className={k("lbl")}>Deliverable</span><div className={k("seg")} role="radiogroup" aria-label="Deliverable" style={{ flexWrap: "wrap" }}>{seg("new", "New deliverable")}{open.length > 0 && seg("existing", `Existing on this project (${open.length})`)}{seg("none", "No deliverable")}</div><div className={k("hint")}>{mode === "new" ? "Created on this project for the people you assign, and due when the work is due." : mode === "none" ? "Plain work with no project output." : ""}</div></div>
      {mode === "new" && <Field label="Type" need><select className={k("inp")} value={f.type} onChange={(e) => set({ type: Number(e.target.value) })}>{deliverableTypes.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}</select></Field>}
      {mode === "existing" && <Field label="Which one" need><select className={k("inp")} value={f.existing} onChange={(e) => { const x = open.find((y) => y.id === Number(e.target.value)); set({ existing: x?.id ?? 0 }); if (x) { setWho([x.owner, ...x.team]); setOwner(x.owner); } }}><option value={0}>— Choose</option>{open.map((x) => <option key={x.id} value={x.id}>{x.title} — {userOf(d, x.owner).name}</option>)}</select></Field>}
      {mode === "none" && <Field label="Kind of work" need><select className={k("inp")} value={kind} onChange={(e) => setKind(Number(e.target.value))}>{workTypes.map((w) => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}</select></Field>}
      {mode !== "existing" && <Field label="Title" need><input className={k("inp")} placeholder={isShoot ? "e.g. Day 1 — morning session" : "e.g. Edit convocation highlights"} value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>}
      {isShoot && <><Row><Field label="Date" need><input className={k("inp")} type="date" value={f.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></Field><Field label="Call time"><input className={k("inp")} type="time" value={f.call} onChange={(e) => set({ call: e.target.value })} /></Field><Field label="End time"><input className={k("inp")} type="time" value={f.end} onChange={(e) => set({ end: e.target.value })} /></Field></Row><Field label="Venue"><input className={k("inp")} placeholder="Venue / location" value={f.place} onChange={(e) => set({ place: e.target.value })} /></Field></>}
      <div className={k("field")}><span className={k("lbl")}>{isShoot ? "Crew (project crew first)" : "Assign to"} <span className={k("req")}>*</span></span><div className={k("f wrap gap2")} role="group" aria-label="People">{people.map((u) => { const on = who.includes(u.id), away = leaveOn(d, u.id, day); return <button key={u.id} type="button" aria-pressed={on} className={k(`chip ${on ? "sel" : ""}`)} onClick={() => { setWho(on ? who.filter((x) => x !== u.id) : [...who, u.id]); if (!on && away) say(`${u.name} is on leave that day`, true); }}>{u.name}{away ? " ⚠" : ""}</button>; })}</div><div className={k("hint")}>{isShoot ? "⚠ = approved leave that day. Assigning them is an override that is logged." : "Everyone you pick sees the deliverable in their My Day and can upload versions of it."}</div></div>
      {!isShoot && who.length > 1 && <Field label="Owner (accountable — submits it for review)"><select className={k("inp")} value={first} onChange={(e) => setOwner(Number(e.target.value))}>{who.map((u) => <option key={u} value={u}>{userOf(d, u).name}</option>)}</select></Field>}
      {isShoot && <div className={k("field")}><span className={k("lbl")}>Equipment <span className={k("mut3")}>(booked against the date)</span></span><div className={k("f wrap gap1")}>{d.gear.filter((g) => g.status === "available" && g.verified).map((g) => { const on = gear.includes(g.id); return <button key={g.id} type="button" aria-pressed={on} title={`${g.make} ${g.model}`} className={k(`chip ${on ? "sel" : ""}`)} onClick={() => setGear(on ? gear.filter((x) => x !== g.id) : [...gear, g.id])}>{g.tag}</button>; })}</div></div>}
      {!isShoot && mode !== "existing" && <Row><Field label="Due date"><input className={k("inp")} type="date" value={f.due} onChange={(e) => e.target.value && set({ due: e.target.value })} /></Field><Field label="Priority"><select className={k("inp")} value={f.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>{priorityOptions}</select></Field></Row>}
      {isShoot && <Field label="Run-sheet notes"><textarea className={k("inp")} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>}
    </Dialog>
  );
}
