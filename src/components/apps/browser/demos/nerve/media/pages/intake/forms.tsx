"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { deliverableTypes, projectTypes, units, type Priority } from "@/lib/demos/nerve-media-config";
import { answered, askProblem, askStatus, clarify, convertAsk, dispatch, moveAsk, saveAsk, type AskDraft, type AskStatus } from "@/lib/demos/nerve-media-intake";
import { dtypeOf, fmt, plural, projectOf, rupees, userOf } from "@/lib/demos/nerve-media";
import { tell } from "@/lib/demos/nerve-media-actions";
import { workTypes } from "@/lib/demos/nerve-media-config";
import { k, useM } from "../../media-context";
import { B, Chip, Dialog, DrawerFrame, Empty, Field, Pill, Pri, priorityOptions, Row } from "../../ui";
import { askLate } from "@/lib/demos/nerve-media-intake";
import { Tag } from "../../ui";

export const managesIntake = (role: string) => role === "admin" || role === "coordinator";
const venues = ["Main Auditorium", "City Convention Hall", "Open Lawn, Stage A", "Seminar Hall", "Studio A", "Online", "Off Campus"];

export function AskForm({ id }: { id?: number }) {
  const { d, change, closeModal } = useM();
  const a = d.intake.asks.find((x) => x.id === id);
  const [f, setF] = useState<AskDraft>({ event: a?.event ?? "", institute: a?.institute ?? "", unit: a?.unit ?? null, contact: a?.contact ?? "", email: a?.email ?? "", phone: a?.phone ?? "", venue: a?.venue ?? "", date: a?.date ?? addDays(d.today, 14), time: a?.time ?? "", end: a?.end ?? "", requirement: a?.requirement ?? "", type: a?.type ?? null, priority: a?.priority ?? "normal", about: a?.about ?? "", wants: a?.wants ?? [], needs: a?.needs ?? [], meeting: a?.meeting ?? false, vendor: a?.vendor ?? false, budget: a?.budget ?? null, notes: a?.notes ?? "" });
  const [tried, setTried] = useState(false);
  const set = (part: Partial<AskDraft>) => setF((x) => ({ ...x, ...part }));
  const error = !f.institute.trim() ? "Institute is required" : !f.contact.trim() ? "Stakeholder is required" : askProblem(f);
  const text = (key: "event" | "institute" | "contact" | "email" | "phone" | "venue" | "requirement", placeholder = "", type = "text") => <input className={k("inp")} type={type} list={key === "venue" ? "mo-venues" : undefined} placeholder={placeholder} value={f[key]} onChange={(e) => set({ [key]: e.target.value })} />;
  return (
    <Dialog title={a ? "Edit request" : "New request"} sub={<>Log what the institute asked for. It sits in the intake queue until it has everything production needs. Pressing <b>Convert to project</b> later is what actually starts the work.</>}
      foot={<B cls="primary" onClick={() => { setTried(true); if (error) return; change((now) => saveAsk(now, f, id), a ? "Request saved" : "Request logged", { kind: a ? "other" : "create", what: `${a ? "edited" : "logged"} the request “${f.event.trim()}”` }); closeModal(); }}>{a ? "Save changes" : "Log request"}</B>}>
      {tried && error && <div className={k("note warn mb3")} role="alert">{error}</div>}
      <Row><Field label="Institute" need>{text("institute", "e.g. Faculty of Engineering & Technology")}</Field><Field label="Department / unit"><select className={k("inp")} value={f.unit ?? 0} onChange={(e) => set({ unit: Number(e.target.value) || null })}><option value={0}>— none —</option>{units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field></Row>
      <Row><Field label="Stakeholder" need>{text("contact", "Who is asking")}</Field><Field label="Email">{text("email", "name@riverside.example", "email")}</Field><Field label="Phone">{text("phone", "", "tel")}</Field></Row>
      <Field label="Event / requirement name" need>{text("event", "e.g. Engineering Convocation")}</Field>
      <Row><Field label="Venue">{text("venue", "Convention Hall")}</Field><Field label="Date"><input type="date" className={k("inp")} value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field><Field label="Time"><input type="time" className={k("inp")} value={f.time} onChange={(e) => set({ time: e.target.value })} /></Field><Field label="Ends"><input type="date" className={k("inp")} value={f.end} onChange={(e) => set({ end: e.target.value })} /></Field></Row>
      <datalist id="mo-venues">{venues.map((v) => <option key={v} value={v} />)}</datalist>
      <Row><Field label="Requirement">{text("requirement", "e.g. Full-day photo + video coverage")}</Field><Field label="Likely project type" hint="Decides which template, and therefore which deliverables, conversion creates."><select className={k("inp")} value={f.type ?? 0} onChange={(e) => set({ type: Number(e.target.value) || null })}><option value={0}>— decide at conversion —</option>{projectTypes.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}</select></Field><Field label="Priority"><select className={k("inp")} value={f.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>{priorityOptions}</select></Field></Row>
      <Field label="Description"><textarea className={k("inp")} placeholder="What they described on the call" value={f.about} onChange={(e) => set({ about: e.target.value })} /></Field>
      <div className={k("field")}><span className={k("lbl")}>Expected deliverables <span className={k("mut3")}>(tap to toggle. A hint for conversion, not a commitment)</span></span><div className={k("f wrap gap1")}>{deliverableTypes.map((t) => { const on = f.wants.includes(t.id); return <button key={t.id} type="button" aria-pressed={on} className={k(`chip ${on ? "sel" : ""}`)} onClick={() => set({ wants: on ? f.wants.filter((x) => x !== t.id) : [...f.wants, t.id] })}>{t.icon} {t.name}</button>; })}</div></div>
      <Row><label className={k("chk")}><input type="checkbox" checked={f.meeting} onChange={(e) => set({ meeting: e.target.checked })} /> Meeting required</label><label className={k("chk")}><input type="checkbox" checked={f.vendor} onChange={(e) => set({ vendor: e.target.checked })} /> Vendor involvement required</label><Field label="Budget (optional)"><input type="number" min={0} className={k("inp")} value={f.budget ?? ""} onChange={(e) => set({ budget: Number(e.target.value) || null })} /></Field></Row>
      <Field label="Notes"><textarea className={k("inp")} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
    </Dialog>
  );
}

export function ClarifyForm({ id }: { id: number }) {
  const { d, me, change, closeModal } = useM();
  const a = d.intake.asks.find((x) => x.id === id)!;
  const [f, setF] = useState({ subject: "", remind: addDays(d.today, 2), notes: "" });
  const [tried, setTried] = useState(false);
  return (
    <Dialog title="Request clarification" sub={`${a.event}. This also opens a follow-up so the pending question is tracked, never just remembered.`} foot={<B cls="primary" onClick={() => { setTried(true); if (!f.subject.trim()) return; change((now) => clarify(now, me.id, id, f.subject.trim(), f.remind, f.notes.trim()), "Follow-up opened. This demo sends no email", { kind: "other", what: `asked for clarification on “${a.event}”` }); closeModal(); }}>Send &amp; track</B>}>
      <Field label="What do you need to know?" need error={tried && !f.subject.trim() ? "Say what you need clarified" : null}><input className={k("inp")} placeholder="e.g. Confirm the exact call time and venue" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
      <Field label="Remind me on"><input type="date" className={k("inp")} value={f.remind} onChange={(e) => setF({ ...f, remind: e.target.value })} /></Field><Field label="Notes"><textarea className={k("inp")} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      <div className={k("note")}>Stakeholder: <b>{a.contact}</b> · {a.email || "no contact on file"}</div>
    </Dialog>
  );
}
export function ConvertForm({ id }: { id: number }) {
  const { d, me, change, closeModal, closeDrawer } = useM();
  const a = d.intake.asks.find((x) => x.id === id)!;
  const [f, setF] = useState({ type: a.type ?? 1, team: a.team ?? 0, start: a.date || d.today, end: a.end || a.date || d.today });
  const bad = f.end < f.start;
  const save = () => { change((now) => { const part = convertAsk(now, me, id, { ...f, team: f.team || null }), lead = now.teams.find((t) => t.id === f.team)?.lead; return lead && part.next ? { ...part, ...tell({ ...now, ...part }, me.id, [lead], { title: "New project for your team", body: a.event, icon: "folder", go: `/media/projects/${now.next}` }) } : part; }, "Project created. Production has started", { kind: "create", what: `converted the request “${a.event}” to a project` }); closeModal(); closeDrawer(); };
  return (
    <Dialog title="Convert to project" sub={`${a.event}. This creates the project, applies the event template, generates its deliverables with due dates and hands it to a Team Lead. Production starts immediately.`} foot={<B cls="primary" disabled={bad} onClick={save}>⤴ Convert to project</B>}>
      <Row><Field label="Project type" need hint="Decides which template (and therefore which deliverables) are created."><select className={k("inp")} value={f.type} onChange={(e) => setF({ ...f, type: Number(e.target.value) })}>{projectTypes.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}</select></Field>
        <Field label="Route to team" need hint={<>Operations routes work to a <b>team</b>, never to an individual. Its lead becomes project owner and PM, and assigns the work internally.</>}><select className={k("inp")} value={f.team} onChange={(e) => setF({ ...f, team: Number(e.target.value) })}><option value={0}>— assign later (flagged Needs assignment) —</option>{d.teams.map((t) => <option key={t.id} value={t.id}>{t.name} · lead {userOf(d, t.lead).name}</option>)}</select></Field></Row>
      <Row><Field label="Start date"><input type="date" className={k("inp")} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field><Field label="End date" hint="Deliverable due dates are offset from this." error={bad ? "The end is before the start" : null}><input type="date" className={k("inp")} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field></Row>
    </Dialog>
  );
}
export function PortalForm() {
  const { me, change, closeModal } = useM();
  const [f, setF] = useState({ name: "", about: "", from: "", until: "", domain: "riverside.example" });
  const [tried, setTried] = useState(false);
  return (
    <Dialog title="Create request link" sub="Circulate this to institutes, departments and event coordinators. They sign in with their university account and their requirement lands straight in this queue." foot={<B cls="primary" onClick={() => { setTried(true); if (!f.name.trim()) return; change((now) => ({ intake: { ...now.intake, portals: [{ id: now.next, ...f, name: f.name.trim(), on: true, made: now.today, by: me.id }, ...now.intake.portals] }, next: now.next + 1 }), "Request portal ready", { kind: "create", what: `created the request link “${f.name.trim()}”` }); closeModal(); }}>Create link</B>}>
      <Field label="Link name" need error={tried && !f.name.trim() ? "Give the portal a name" : null}><input className={k("inp")} placeholder="e.g. University Media Request Portal" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Description"><textarea className={k("inp")} placeholder="Shown to requesters on the portal" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
      <Row><Field label="Opens"><input type="date" className={k("inp")} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field><Field label="Expiry" hint="After this date the portal closes itself. Submitted requests are untouched."><input type="date" className={k("inp")} value={f.until} onChange={(e) => setF({ ...f, until: e.target.value })} /></Field></Row>
      <Field label="Allowed domain" hint={me.role === "admin" ? "Only change this if a portal genuinely needs a different domain." : "Locked to the university domain. Only an Admin can change it."}><input className={k("inp")} readOnly={me.role !== "admin"} value={f.domain} onChange={(e) => setF({ ...f, domain: e.target.value })} /></Field>
    </Dialog>
  );
}

export function AskDrawer({ id }: { id: number }) {
  const { d, change, go, modal } = useM();
  const a = d.intake.asks.find((x) => x.id === id);
  if (!a) return <DrawerFrame title="Request not found"><Empty pad={20}>Nothing here.</Empty></DrawerFrame>;
  const portal = d.intake.portals.find((p) => p.id === a.portal), p = a.project ? projectOf(d, a.project) : undefined, follow = d.intake.follows.find((f) => f.ask === id && f.open);
  const to = (status: AskStatus, text: string) => change((now) => moveAsk(now, id, status), text, { kind: "status", what: `set the request “${a.event}” to ${askStatus[status].l.toLowerCase()}`, before: askStatus[a.status].l, after: askStatus[status].l });
  const lead = d.teams.find((t) => t.id === a.team)?.lead;
  return (
    <DrawerFrame top={<><Pill s={askStatus[a.status]} /><Chip>{a.source === "external" ? "External" : "Manual entry"}</Chip>{askLate(a, d.today) && <Tag tone="danger" mark="flag">Overdue</Tag>}</>} title={a.event} meta={<><span className={k("code")}>{a.code}</span><span>·</span><span>{a.institute}</span><span>·</span><span>received {fmt(a.made)}</span></>}
      foot={<>{a.status === "new" && <B cls="primary" onClick={() => to("under_review", "Review started")}>Start review</B>}{["under_review", "needs_clarification", "ready"].includes(a.status) && <B cls="primary" onClick={() => modal(<ConvertForm id={id} />, "wide")}>⤴ Convert to project</B>}{["under_review", "needs_clarification"].includes(a.status) && <B onClick={() => modal(<ClarifyForm id={id} />)}>? Clarification</B>}{["new", "under_review"].includes(a.status) && <B onClick={() => to("rejected", "Request rejected")}>Reject</B>}{!a.project && <B cls="ghost ml-auto" onClick={() => modal(<AskForm id={id} />, "wide")}>✎ Edit</B>}</>}>
      {follow && <div className={k("note warn mb4")}><b>Waiting for an answer.</b> {follow.subject}<div className={k("xsmall mut3 mt2")}>Reminder {fmt(follow.remind)} · asked by {userOf(d, follow.by).name}</div><B cls="xs mt2" onClick={() => change((now) => answered(now, id), "Follow-up closed. The request is ready to convert")}>They answered</B></div>}
      <h4 className={k("small b mb2")}>Requester</h4><dl className={k("kv mb4")}><dt>Contact</dt><dd>{a.contact}</dd><dt>Email</dt><dd className={k("mono")}>{a.email || "—"}</dd><dt>Phone</dt><dd>{a.phone || "—"}</dd><dt>Institute</dt><dd>{a.institute}</dd><dt>Department</dt><dd>{units.find((u) => u.id === a.unit)?.name ?? "—"}</dd></dl>
      <h4 className={k("small b mb2")}>Event</h4><dl className={k("kv mb4")}><dt>Venue</dt><dd>{a.venue || "—"}</dd><dt>Date</dt><dd>{fmt(a.date)}{a.time && ` · ${a.time}`}</dd><dt>Ends</dt><dd>{fmt(a.end)}</dd></dl>
      <h4 className={k("small b mb2")}>Requirement</h4><dl className={k("kv mb4")}><dt>Summary</dt><dd>{a.requirement || "—"}</dd><dt>Needs</dt><dd>{a.needs.map((x) => <span key={x}><Chip>{workTypes.find((w) => w.id === x)?.name}</Chip> </span>)}{!a.needs.length && "—"}</dd><dt>Deliverables</dt><dd>{a.wants.map((x) => <span key={x}><Chip>{dtypeOf(x).name}</Chip> </span>)}{!a.wants.length && "—"}</dd><dt>Priority</dt><dd><Pri p={a.priority} /></dd>{a.budget && <><dt>Budget</dt><dd>{rupees(a.budget)}</dd></>}</dl>
      {a.about && <><h4 className={k("small b mb2")}>Description</h4><div className={k("note mb4")}>{a.about}</div></>}{a.notes && <><h4 className={k("small b mb2")}>Additional requirements</h4><div className={k("note mb4")}>{a.notes}</div></>}
      {(a.meeting || a.vendor) && <><h4 className={k("small b mb2")}>Coordination</h4><dl className={k("kv mb4")}>{a.meeting && <><dt>Meeting</dt><dd>Requested</dd></>}{a.vendor && <><dt>Vendor</dt><dd>Needed</dd></>}</dl></>}
      <h4 className={k("small b mb2")}>Workflow</h4><dl className={k("kv mb4")}><dt>Source</dt><dd>{a.source === "external" ? `External request link${portal ? ` — ${portal.name}` : ""}` : "Manual entry"}</dd><dt>Status</dt><dd><Pill s={askStatus[a.status]} /></dd>{p && <><dt>Converted to</dt><dd><button type="button" style={{ font: "inherit", color: "var(--primary-text)", textAlign: "left" }} onClick={() => go(`/media/projects/${p.id}`)}><span className={k("code")}>{p.code}</span> {p.name}</button></dd></>}{lead && <><dt>Team Lead</dt><dd>{userOf(d, lead).name}</dd></>}</dl>
    </DrawerFrame>
  );
}

export function DispatchForm({ id, email }: { id: number; email?: boolean }) {
  const { d, me, change, closeModal } = useM();
  const x = d.deliverables.find((v) => v.id === id)!, p = projectOf(d, x.project)!, known = d.intake.asks.find((a) => a.project === p.id)?.email ?? "";
  const [f, setF] = useState({ to: known, subject: `${p.name}: ${x.title}`, notes: "" });
  const [tried, setTried] = useState(false);
  return (
    <Dialog title={email ? "Compose email" : "Dispatch deliverable"} sub={`${p.name} · ${x.title}. Record who it goes to; nothing is archived without a recipient.`} foot={<B cls="primary" onClick={() => { setTried(true); if (!f.to.trim()) return; change((now) => dispatch(now, me.id, id, f), "Dispatch recorded. This demo sends no email", { kind: "complete", what: `dispatched “${x.title}” to ${f.to.trim()}`, project: p.id }); closeModal(); }}>✓ {email ? "Send & record" : "Mark as dispatched"}</B>}>
      <Field label="Sent to" need error={tried && !f.to.trim() ? "Say who received it" : null}><input className={k("inp")} placeholder="name@riverside.example" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
      <Field label="Subject"><input className={k("inp")} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
      <Field label={email ? "Message" : "Notes"}><textarea className={k("inp")} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      <div className={k("note")}>{plural(x.versions.length, "version")} on record. The approved Drive link goes with it.</div>
    </Dialog>
  );
}
