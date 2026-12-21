"use client";

import { useState, type ReactNode } from "react";
import { clockNow } from "@/lib/demos/nerve-media-actions";
import { fmt } from "@/lib/demos/nerve-media";
import { addJob, cancelJob, escalate, instituteName, institutes, memberRecord, missed, reassign, reviewJob, saveMember, smcLevels, smcStatus, type SmcData, type SmcJob, type SmcLevel } from "@/lib/demos/nerve-media-smc";
import { k, useM, type LogLine } from "../../media-context";
import { B, Chip, Confirm, Dialog, Field, Row } from "../../ui";

export const SmcChip = ({ s }: { s: SmcJob["status"] }) => <Chip cls={smcStatus[s].c}>{smcStatus[s].l}</Chip>;
export const stamp = (t: string) => `${fmt(t.slice(0, 10))}, ${t.slice(11)}`;
export const hours = (j: SmcJob) => [j.start, j.end].filter(Boolean).join(" – ") || "—";
export const SmcEmpty = ({ children, title, icon, sm }: { children: ReactNode; title?: string; icon?: string; sm?: boolean }) => <div className={k(`smc-empty ${sm ? "sm" : ""}`)}>{icon && <div className={k("e-ico")}>{icon}</div>}{title && <h4>{title}</h4>}<p>{children}</p></div>;
/** Every SMC change also lands in the shared audit log. */
export const useSmc = () => {
  const { d, me, change } = useM();
  return (edit: (s: SmcData, by: string, on: string) => SmcData, message: string, log?: LogLine) => change((now) => ({ smc: edit(now.smc, me.name, `${d.today}T${clockNow()}`) }), message, log);
};
const useJob = (id: number) => useM().d.smc.jobs.find((j) => j.id === id)!;
const memberOf = (s: SmcData, id: number | null) => s.members.find((m) => m.id === id);

export function MemberForm({ id }: { id?: number }) {
  const { d, closeModal } = useM();
  const save = useSmc(), m = memberOf(d.smc, id ?? null), [tried, setTried] = useState(false);
  const [f, setF] = useState({ name: m?.name ?? "", phone: m?.phone ?? "", email: m?.email ?? "", unit: m?.unit ?? 0, title: m?.title ?? "SMC Member", joined: m?.joined ?? d.today, area: m?.area ?? "", active: m?.active ?? true });
  const text = (key: "name" | "phone" | "email" | "title" | "area", placeholder = "") => <input className={k("inp")} placeholder={placeholder} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />;
  const bad = f.name.trim().length < 2 ? "name" : !/^\S+@\S+\.\S+$/.test(f.email) ? "email" : !f.unit ? "unit" : null;
  const go = () => { setTried(true); if (bad) return; closeModal(); save((s, by, on) => saveMember(s, by, on, { ...f, name: f.name.trim() }, id), id ? "Member saved" : "SMC member created", { kind: "create", what: `${id ? "edited" : "added"} the SMC member ${f.name.trim()}` }); };
  return (
    <Dialog title={m ? "Edit SMC member" : "Add SMC member"} sub={m ? m.email : "Creates an account on the SMC network. In this demo no real account is made and nothing is emailed."} foot={<B cls="primary" onClick={go}>{m ? "Save" : "Create member"}</B>}>
      <Row><Field label="Full name" need error={tried && bad === "name" ? "Add their name" : null}>{text("name")}</Field><Field label="Phone">{text("phone")}</Field></Row>
      {!m && <Field label="Email" need error={tried && bad === "email" ? "Add an email address" : null}>{text("email", "name@riverside.example")}</Field>}
      <Row><Field label="Institute" need error={tried && bad === "unit" ? "Choose the institute they cover" : null}><select className={k("inp")} value={f.unit} onChange={(e) => setF({ ...f, unit: Number(e.target.value) })}><option value={0}>— choose —</option>{institutes.filter((i) => i.active).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field><Field label="Designation">{text("title")}</Field></Row>
      <Row><Field label="Joining date"><input type="date" className={k("inp")} value={f.joined} onChange={(e) => setF({ ...f, joined: e.target.value })} /></Field><Field label="Coverage area">{text("area", "e.g. Seminars and student activities")}</Field></Row>
      <label className={k("chk")}><input type="checkbox" checked={f.active} onChange={() => setF({ ...f, active: !f.active })} /> <span>Active<span className={k("hint")} style={{ display: "block" }}>Inactive members keep their history but receive no new assignments.</span></span></label>
    </Dialog>
  );
}
export function MemberDetail({ id }: { id: number }) {
  const { d, me, modal } = useM();
  const m = memberOf(d.smc, id)!, r = memberRecord(d.smc, id, d.today);
  return (
    <Dialog title={m.name} sub={`${instituteName(m.unit)} · ${m.email}`} left={me.role !== "employee" ? <B onClick={() => modal(<MemberForm id={id} />, "wide")}>Edit</B> : undefined} plain>
      <dl className={k("kv mb4")}><dt>Institute</dt><dd>{instituteName(m.unit)}</dd><dt>Designation</dt><dd>{m.title}</dd><dt>Status</dt><dd>{m.active ? "Active" : "Inactive"}</dd><dt>Joined</dt><dd>{fmt(m.joined)}</dd>{m.area && <><dt>Coverage area</dt><dd>{m.area}</dd></>}</dl>
      <div className={k("divider")} /><div className={k("small b mb2")}>Performance</div>
      <div className={k("smc-stats mb4")}>{([["Total", r.total], ["Accepted", r.accepted], ["Submitted", r.submitted], ["Reviewed", r.reviewed], ["Revision", r.revision], ["Missed", r.missed], ["Late", r.late]] as const).map(([l, n]) => <div key={l} className={k("smc-stat")}><b>{n}</b><span>{l}</span></div>)}</div>
      <div className={k("divider")} /><div className={k("small b mb2")}>Assignment history</div>
      {r.mine.map((j) => <div key={j.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("lr-main")}><b>{j.event}</b><span>{instituteName(j.unit)} · {fmt(j.date)}{j.work ? ` · submitted ${fmt(j.work.on.slice(0, 10))}` : ""}{j.reviewer ? ` · reviewed by ${j.reviewer}` : ""}</span></span><SmcChip s={j.status} /></div>)}
      {!r.mine.length && <SmcEmpty sm>No assignments yet.</SmcEmpty>}
    </Dialog>
  );
}
export function InstituteDetail({ id }: { id: number }) {
  const { d, modal } = useM();
  const members = d.smc.members.filter((m) => m.unit === id), jobs = d.smc.jobs.filter((j) => j.unit === id), live = members.filter((m) => m.active).length;
  return (
    <Dialog plain title={instituteName(id)} sub={`${live} active SMC ${live === 1 ? "member" : "members"} · ${jobs.length} ${jobs.length === 1 ? "assignment" : "assignments"}`}>
      <div className={k("small b mb2")}>SMC members</div>
      {members.map((m) => <div key={m.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("lr-main")}><b>{m.name}</b><span>{m.title} · {m.email}</span></span><Chip cls={m.active ? "ok" : "mut"}>{m.active ? "Active" : "Inactive"}</Chip></div>)}
      {!members.length && <SmcEmpty sm>No SMC members assigned to this institute.</SmcEmpty>}
      <div className={k("divider")} /><div className={k("small b mb2")}>Recent coverage</div>
      {jobs.slice(0, 10).map((j) => <button key={j.id} type="button" className={k("list-row")} onClick={() => modal(<JobDetail id={j.id} />, "wide")}><JobMain j={j} /><SmcChip s={j.status} /></button>)}
      {!jobs.length && <SmcEmpty sm>No coverage recorded for this institute yet.</SmcEmpty>}
    </Dialog>
  );
}
export function JobMain({ j }: { j: SmcJob }) {
  const { d } = useM();
  return <><span className={k("lr-main")}><b>{j.event}</b><span>{instituteName(j.unit)} · {memberOf(d.smc, j.member)?.name ?? "Unassigned"} · {fmt(j.date)} {hours(j)}{j.venue ? ` · ${j.venue}` : ""}</span></span>{j.escalated && <Chip cls="warn">Escalated</Chip>}</>;
}
const Work = ({ j }: { j: SmcJob }) => {
  const { say } = useM();
  return j.work ? <dl className={k("kv mb3")}>{j.work.drive && <><dt>Drive</dt><dd><button type="button" className={k("sec-link")} onClick={() => say("The demo holds no files, so this Drive folder does not open.")}>Open</button></dd></>}{j.work.photos && <><dt>Photos</dt><dd>{j.work.photos}</dd></>}<dt>Captured</dt><dd>{j.work.nPhotos} photos · {j.work.nVideos} videos</dd>{j.work.note && <><dt>Note</dt><dd>{j.work.note}</dd></>}<dt>Submitted</dt><dd>{stamp(j.work.on)}</dd></dl> : null;
};
export function JobDetail({ id }: { id: number }) {
  const { d, modal } = useM();
  const j = useJob(id), save = useSmc(), done = j.status === "cancelled" || j.status === "reviewed";
  return (
    <Dialog plain title={j.event} sub={`${instituteName(j.unit)} · ${memberOf(d.smc, j.member)?.name ?? "Unassigned"}`}
      left={!done && <B cls="danger" onClick={() => modal(<Confirm danger title="Cancel this assignment?" sub="The member is told, and the record stays in the list as cancelled." yes="Cancel assignment" run={() => save((s, by, on) => cancelJob(s, by, on, id), "Assignment cancelled", { kind: "other", what: `cancelled SMC coverage of “${j.event}”` })} />, "small")}>Cancel assignment</B>}
      foot={<>{!done && <><B onClick={() => modal(<EscalateForm id={id} />)}>Escalate</B><B onClick={() => modal(<ReassignForm id={id} />)}>Reassign</B></>}{j.work && <B cls="primary" onClick={() => modal(<ReviewForm id={id} />, "wide")}>Review</B>}<Close /></>}>
      <div className={k("f ac gap2 mb3")}><SmcChip s={j.status} />{missed(j, d.today) && <Chip cls="bad">Missed</Chip>}{j.escalated && <Chip cls="warn">Escalated</Chip>}</div>
      <dl className={k("kv mb4")}><dt>Institute</dt><dd>{instituteName(j.unit)}</dd><dt>SMC member</dt><dd>{memberOf(d.smc, j.member)?.name ?? "—"}</dd><dt>Date</dt><dd>{fmt(j.date)}</dd><dt>Time</dt><dd>{hours(j)}</dd><dt>Venue</dt><dd>{j.venue || "—"}</dd><dt>Coverage</dt><dd>{j.coverage || "—"}</dd><dt>Deliverables</dt><dd>{j.wanted || "—"}</dd><dt>Deadline</dt><dd>{j.deadline ? stamp(j.deadline) : "—"}</dd><dt>Assigned by</dt><dd>{j.by}</dd>{j.notes && <><dt>Instructions</dt><dd>{j.notes}</dd></>}{j.escalated && <><dt>Escalation</dt><dd>{j.escalated}</dd></>}</dl>
      {j.work ? <><div className={k("divider")} /><div className={k("small b mb2")}>Submission (attempt {j.work.attempt})</div><Work j={j} />{j.feedback && <div className={k(j.status === "revision_required" ? "smc-note bad" : "note")}><b>{j.status === "revision_required" ? "Revision requested" : "Reviewer feedback"}</b><span>{j.feedback}</span></div>}</> : <SmcEmpty sm>No submission yet.</SmcEmpty>}
    </Dialog>
  );
}
const Close = () => { const { closeModal } = useM(); return <B onClick={closeModal}>Close</B>; };
export function ReassignForm({ id }: { id: number }) {
  const { d, closeModal } = useM();
  const j = useJob(id), save = useSmc(), others = d.smc.members.filter((m) => m.active && m.id !== j.member), [to, setTo] = useState(0), [why, setWhy] = useState(""), [tried, setTried] = useState(false);
  return (
    <Dialog title="Reassign coverage" sub={`${j.event} · currently ${memberOf(d.smc, j.member)?.name ?? "unassigned"}`} foot={<B cls="primary" onClick={() => { setTried(true); if (!to) return; closeModal(); save((s, by, on) => reassign(s, by, on, id, to), `Reassigned to ${memberOf(d.smc, to)?.name}`, { kind: "other", what: `reassigned SMC coverage of “${j.event}” to ${memberOf(d.smc, to)?.name}${why.trim() ? `: ${why.trim()}` : ""}` }); }}>Reassign</B>}>
      <Field label="Reassign to" need error={tried && !to ? "Choose a member" : null} hint={others.length ? undefined : "No other active members are available."}><select className={k("inp")} value={to} onChange={(e) => setTo(Number(e.target.value))}><option value={0}>— choose a member —</option>{others.map((m) => <option key={m.id} value={m.id}>{m.name} — {instituteName(m.unit)}</option>)}</select></Field>
      <Field label="Reason" hint="The new member starts from Assigned. The handover is recorded."><input className={k("inp")} placeholder="e.g. Original member unavailable" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    </Dialog>
  );
}
export function EscalateForm({ id }: { id: number }) {
  const { closeModal } = useM();
  const j = useJob(id), save = useSmc(), [why, setWhy] = useState(""), [tried, setTried] = useState(false);
  return (
    <Dialog title="Escalate to Central Media" sub={j.event} foot={<B cls="primary" onClick={() => { setTried(true); if (!why.trim()) return; closeModal(); save((s, by, on) => escalate(s, by, on, id, why.trim()), "Escalated to Central Media", { kind: "other", what: `escalated “${j.event}” to Central Media` }); }}>Escalate</B>}>
      <Field label="Reason" need error={tried && !why.trim() ? "Say why" : null} hint="The event is promoted so it appears in the Central Media workflow. SMC coverage is not deleted."><textarea className={k("inp")} placeholder="Why does this need the Central Media Team?" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    </Dialog>
  );
}
export function ReviewForm({ id }: { id: number }) {
  const { d, closeModal } = useM();
  const j = useJob(id), save = useSmc(), [text, setText] = useState(j.feedback ?? ""), [bad, setBad] = useState(false);
  const decide = (ok: boolean) => {
    if (!ok && !text.trim()) return setBad(true);
    closeModal(); save((s, by, on) => reviewJob(s, by, on, id, ok, text), ok ? "Marked reviewed" : "Revision requested", { kind: ok ? "approve" : "other", what: `${ok ? "reviewed" : "asked for a revision of"} SMC coverage “${j.event}”` });
  };
  return (
    <Dialog title="Review submission" sub={`${j.event} · ${memberOf(d.smc, j.member)?.name ?? ""} · attempt ${j.work?.attempt ?? 1}`} foot={<><B onClick={() => decide(false)}>Request revision</B><B cls="primary" onClick={() => decide(true)}>Mark reviewed</B></>}>
      <Work j={j} />
      <Field label="Feedback (required when requesting a revision)" error={bad && !text.trim() ? "Say what should change" : null}><textarea className={k("inp")} placeholder="What should change?" value={text} onChange={(e) => setText(e.target.value)} /></Field>
    </Dialog>
  );
}
export function AssignmentForm() {
  const { d, closeModal } = useM();
  const save = useSmc(), events = d.projects.filter((p) => p.unit > 1 && ["planning", "approved", "in_production", "in_review"].includes(p.status));
  const [f, setF] = useState({ event: 0, member: 0, title: "", date: d.today, start: "", end: "", venue: "", priority: "normal" as SmcJob["priority"], deadline: "", coverage: "", wanted: "", notes: "", level: "institute" as SmcLevel }), [tried, setTried] = useState(false);
  const p = events.find((x) => x.id === f.event), text = (key: "title" | "venue" | "coverage" | "wanted", placeholder = "") => <input className={k("inp")} placeholder={placeholder} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />;
  const when = (key: "date" | "start" | "end" | "deadline", type: string) => <input type={type} className={k("inp")} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />;
  const go = () => {
    setTried(true);
    if (!p || !f.member) return;
    closeModal();
    save((s, by, on) => addJob(s, by, on, { event: f.title.trim() || p.name, unit: p.unit, member: f.member, date: f.date, start: f.start, end: f.end, venue: f.venue, coverage: f.coverage, wanted: f.wanted, notes: f.notes, priority: f.priority, deadline: f.deadline, level: f.level }), "Assignment created", { kind: "create", what: `assigned SMC coverage of “${f.title.trim() || p.name}”`, project: p.id });
  };
  return (
    <Dialog title="New SMC assignment" sub="Assign institute coverage from an existing NERVE event." foot={<B cls="primary" onClick={go}>Create assignment</B>}>
      <Field label="Event" need error={tried && !p ? "Choose an event" : null}><select className={k("inp")} value={f.event} onChange={(e) => setF({ ...f, event: Number(e.target.value) })}><option value={0}>— choose an event —</option>{events.map((x) => <option key={x.id} value={x.id}>{x.name} — {instituteName(x.unit)}</option>)}</select></Field>
      <Field label="SMC member" need error={tried && !f.member ? "Choose a member" : null} hint="Members are listed with the institute they cover."><select className={k("inp")} value={f.member} onChange={(e) => setF({ ...f, member: Number(e.target.value) })}><option value={0}>— choose a member —</option>{d.smc.members.filter((m) => m.active).map((m) => <option key={m.id} value={m.id}>{m.name} — {instituteName(m.unit)}</option>)}</select></Field>
      <Field label="Assignment title">{text("title", "Defaults to the event name")}</Field>
      <Row><Field label="Date">{when("date", "date")}</Field><Field label="Start">{when("start", "time")}</Field><Field label="End">{when("end", "time")}</Field></Row>
      <Row><Field label="Venue">{text("venue")}</Field><Field label="Priority"><select className={k("inp")} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as SmcJob["priority"] })}><option value="normal">Normal</option><option value="high">High</option><option value="low">Low</option></select></Field><Field label="Submission deadline">{when("deadline", "datetime-local")}</Field></Row>
      <Field label="Event level"><select className={k("inp")} value={f.level} onChange={(e) => setF({ ...f, level: e.target.value as SmcLevel })}>{Object.entries(smcLevels).map(([key, l]) => <option key={key} value={key}>{l}</option>)}</select></Field>
      <Field label="Coverage requirements">{text("coverage", "e.g. Photography + short video clips")}</Field><Field label="Required deliverables">{text("wanted", "e.g. 50 photos, 2 reels")}</Field>
      <Field label="Instructions"><textarea className={k("inp")} placeholder="Anything the member should know" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
    </Dialog>
  );
}
