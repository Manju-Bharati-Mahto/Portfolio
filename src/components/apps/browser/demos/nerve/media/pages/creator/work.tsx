"use client";

import { useState } from "react";
import { fmt, plural } from "@/lib/demos/nerve-media";
import type { Job, JobStatus, Opp, Sub, SubStatus } from "@/lib/demos/nerve-media-creator";
import { activeCycle, addEvent, addNeed, approve, creatorName, creatorOf, eventOf, filled, hiddenBecause, jobOpp, oppOf, presetFor, selectCreator, sendBack, subsOf, teamName, type NeedDraft } from "@/lib/demos/nerve-media-creator-rules";
import { k } from "../../media-context";
import { B, Card, Chip, Dialog, Field, IconB, opens, Row, TableWrap } from "../../ui";
import { dash, eventName, FormDialog, jobLook, JobPill, None, on, Pick, pts, Standing, SubPill, useCreators } from "./parts";

const Find = ({ q, set, place }: { q: string; set: (q: string) => void; place: string }) => <span className={k("cn-search")}><input className={k("inp")} type="search" placeholder={place} aria-label={place.replace("…", "")} value={q} onChange={(e) => set(e.target.value)} />{q && <IconB icon="x" label="Clear search" onClick={() => set("")} />}</span>;
const Shown = ({ n, of, q }: { n: number; of: number; q: string }) => (q.trim() ? <div className={k("hint")} style={{ padding: "0 20px 10px" }}>{n} of {of} shown{n ? "" : `: nothing matches “${q}”`}</div> : null);

/* ── Events ────────────────────────────────────────────────────────────── */
export function Events() {
  const { c, path, go } = useCreators();
  const [q, setQ] = useState(""), id = Number(new URLSearchParams(path.split("?")[1]).get("id"));
  if (eventOf(c, id)) return <EventDetail id={id} />;
  const rows = c.events.filter((e) => `${e.title} ${e.unit} ${e.venue} ${eventName[e.status]}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => (b.date ?? "9").localeCompare(a.date ?? "9"));
  return (
    <div className={k("card")}>
      <div className={k("card-head")}><h3>Events</h3><div className={k("ca")}><Find q={q} set={setQ} place="Search event, unit or venue…" /></div></div><Shown n={rows.length} of={c.events.length} q={q} />
      <div className={k("card-body flush")}><TableWrap label="Events" head={<><th>Event</th><th>Date</th><th>Venue</th><th>Requirements</th><th>Status</th><th className={k("num")} /></>}>
        {rows.map((e) => { const open = () => go(`/media/creator/events?id=${e.id}`), list = c.opps.filter((o) => o.event === e.id), need = list.reduce((n, o) => n + o.need, 0); return <tr key={e.id} className={k("click")} {...opens(open)}><td className={k("t-main")}>{e.title}{e.unit && <div className={k("t-sub")}>{e.unit}</div>}</td><td className={k("small")}>{on(e.date)}</td><td className={k("small")}>{e.venue || "—"}</td><td className={k("small")}>{plural(list.length, "role")}{!!need && ` · ${need} needed`}</td><td><Chip cls={e.status === "open" ? "sel" : ""}>{eventName[e.status]}</Chip></td><td className={k("num")}><B cls="xs" onClick={open}>Open</B></td></tr>; })}
      </TableWrap></div>
    </div>
  );
}
function EventDetail({ id }: { id: number }) {
  const { c, go, run, modal } = useCreators();
  const e = eventOf(c, id)!, opps = c.opps.filter((o) => o.event === id), seen = opps.filter((o) => !hiddenBecause(e.status, o.status)).length, published = e.status === "open" || e.status === "closed";
  const move = (status: typeof e.status, message: string) => run((now) => ({ events: now.events.map((x) => (x.id === id ? { ...x, status } : x)) }), message, `set ${e.title} to ${eventName[status].toLowerCase()}`);
  return (
    <>
      <div className={k("between wrap gap2 mb3")}><B cls="xs" onClick={() => go("/media/creator/events")}>← All events</B><span className={k("f gap2 wrap")}>{e.status === "draft" && <B cls="xs primary" onClick={() => move("open", "Event opened")}>Open event</B>}{e.status === "open" && <B cls="xs" onClick={() => move("closed", "Event closed")}>Close</B>}{e.status === "closed" && <B cls="xs primary" onClick={() => move("open", "Event reopened")}>Reopen event</B>}<B cls="xs" icon="plus" onClick={() => modal(<NeedForm event={id} />)}>Requirement</B></span></div>
      {!opps.length ? <div className={k("note mb3")}>No requirements yet. Add one, then open it so creators can apply.</div>
        : seen === opps.length ? <div className={k("note mb3")}><b>Creators can see {seen === 1 ? "this requirement" : `all ${seen} requirements`}.</b> {seen} of {opps.length} open for applications.</div>
          : <div className={k("note warn mb3")}><b>{seen ? `${seen} of ${opps.length} requirements are visible to creators.` : `No creator can see ${opps.length === 1 ? "this requirement" : "these requirements"} yet.`}</b> {!published ? <>The event is {e.status === "draft" ? "still draft" : eventName[e.status].toLowerCase()}, so nothing inside it is published. {e.status === "draft" && <>Use <b>Open event</b> above, then open each requirement below.</>}</> : <>Each requirement has to be opened on its own. Use <b>Open</b> on the ones marked below.</>}</div>}
      <Card cls="mb4" body="pad"><div className={k("between")}><div><b style={{ fontSize: 16 }}>{e.title}</b><div className={k("small mut3")}>{[e.date && fmt(e.date), e.venue, e.unit].filter(Boolean).join(" · ") || "—"}</div></div><Chip cls={e.status === "open" ? "sel" : ""}>{eventName[e.status]}</Chip></div>{e.about && <div className={k("small mt3")}>{e.about}</div>}</Card>
      {opps.map((o) => <NeedCard key={o.id} o={o} />)}
      {!opps.length && <Card body=""><None pad={30}>No requirements on this event yet.</None></Card>}
    </>
  );
}
function NeedCard({ o }: { o: Opp }) {
  const { c, run } = useCreators();
  const event = eventOf(c, o.event)!, all = c.interests.filter((i) => i.opp === o.id), waiting = all.filter((i) => i.status === "interested"), full = filled(c, o.id), hidden = hiddenBecause(event.status, o.status);
  const edit = (x: Partial<Opp>, message: string) => run((now) => ({ opps: now.opps.map((y) => (y.id === o.id ? { ...y, ...x } : y)) }), message, `changed ${o.title} for ${event.title}`);
  return (
    <div className={k("card mb4")}>
      <div className={k("card-head wrap")}><h3>{o.title}{o.kind && ` · ${o.kind}`}</h3><div className={k("ca f gap2 ac wrap")}>
        <select className={k("inp")} style={{ width: "auto", height: 28, fontSize: 12 }} aria-label={`What ${o.title} earns when approved`} title="What this role earns when approved" value={o.rule ?? ""} onChange={(e) => edit({ rule: Number(e.target.value) || null }, "Reward saved")}><option value="">Earns nothing</option>{c.rules.filter((r) => r.active || r.id === o.rule).map((r) => <option key={r.id} value={r.id}>{r.name} · {pts(r.points)}</option>)}</select>
        <Chip>{all.length} interested</Chip><Chip cls={full >= o.need ? "sel" : ""}>{full} of {o.need} assigned</Chip><Chip cls={o.status === "open" ? "sel" : ""}>{o.status}</Chip>
        {o.status === "open" ? <B cls="xs" onClick={() => edit({ status: "closed" }, "Requirement closed")}>Close</B> : <B cls="xs primary" onClick={() => edit({ status: "open" }, "Requirement opened")}>{o.status === "draft" ? "Open" : "Reopen"}</B>}
      </div></div>
      {hidden && <div className={k("note warn")} style={{ margin: 0, borderRadius: 0 }}><b>Not visible to creators</b>: {hidden.why}. {hidden.fix === "opp" ? "Open it with the button above." : "Open the event first."}</div>}
      <div className={k(`card-body ${waiting.length ? "flush" : "pad"}`)}>
        {o.due && <div className={k("hint")} style={{ padding: waiting.length ? "8px 20px 0" : "0 0 6px" }}>Work due {fmt(o.due)}</div>}
        {waiting.length ? <TableWrap label={`Interest in ${o.title}`} head={<><th>Creator</th><th>Team</th><th>Status</th><th>Raised</th><th className={k("num")}>Decision</th></>}>{waiting.map((i) => { const x = creatorOf(c, i.creator)!; return <tr key={i.id}><td className={k("t-main")}>{x.name}</td><td className={k("small")}>{teamName(c, x.team) ?? "—"}</td><td><Standing s={x.status} /></td><td className={k("small")}>{fmt(i.on)}</td><td className={k("num nowrap")}><B cls="xs primary" onClick={() => run((now, act) => selectCreator(now, act, i.id), `${x.name} assigned`, `selected ${x.name} for ${o.title}, ${event.title}`)}>Select</B> <B cls="xs ghost" onClick={() => run((now) => ({ interests: now.interests.map((y) => (y.id === i.id ? { ...y, status: "not_selected" } : y)) }), "Marked not selected")}>Not selected</B></td></tr>; })}</TableWrap>
          : <div className={k("small mut3")}>{all.length ? "Every interest has been decided." : "No interest yet."}</div>}
      </div>
    </div>
  );
}
function NeedForm({ event }: { event: number }) {
  const { run } = useCreators();
  return <FormDialog title="Add requirement" sub="What this event needs, and how many." yes="Add" start={{ need: "1" }} check={(v) => (v.title.trim().length < 2 ? "A title is required" : Number(v.need) >= 1 ? "" : "Say how many creators are needed")}
    fields={[{ key: "title", label: "Title", need: true, place: "e.g. Event Photographer" }, { key: "kind", label: "Creator type", place: "e.g. Photography", half: true }, { key: "need", label: "How many", type: "number", need: true, half: true }, { key: "due", label: "Work deadline", type: "date" }, { key: "about", label: "Description", type: "area" }]}
    run={(v) => run((now) => addNeed(now, event, { title: v.title.trim(), kind: v.kind.trim(), need: Number(v.need), due: v.due, about: v.about.trim() }), "Requirement added. It is a draft until you open it", `added the requirement ${v.title.trim()}`)} />;
}
export function EventForm() {
  const { run, closeModal, go, c } = useCreators();
  const [f, setF] = useState({ title: "", date: "", venue: "", about: "" }), [needs, setNeeds] = useState<NeedDraft[]>([]), [error, setError] = useState("");
  const set = (i: number, x: Partial<NeedDraft>) => setNeeds(needs.map((n, at) => (at === i ? { ...n, ...x } : n)));
  const save = () => {
    if (f.title.trim().length < 3) return setError("An event name is required");
    closeModal();
    run((now) => addEvent(now, { title: f.title.trim(), date: f.date || null, venue: f.venue.trim(), about: f.about.trim() }, needs.filter((n) => n.title.trim())), "Event created as a draft", `created the creator event ${f.title.trim()}`);
    go(`/media/creator/events?id=${c.next}`);
  };
  return (
    <Dialog title="New creator event" sub="Describe the event, then say what it needs. It stays a draft until you open it." foot={<B cls="primary" onClick={save}>Create event</B>}>
      <Field label="Event name" need error={error || null}><input className={k("inp")} placeholder="e.g. Spring Fair" value={f.title} onChange={(e) => { setError(""); setF({ ...f, title: e.target.value }); }} /></Field>
      <Row><Field label="Event date"><input className={k("inp")} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="Venue"><input className={k("inp")} placeholder="e.g. Campus Ground" value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} /></Field></Row>
      <Field label="Description"><textarea className={k("inp")} placeholder="What the coverage is for…" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
      <div className={k("field")}><div className={k("between mb2")}><span className={k("lbl")} style={{ margin: 0 }}>Creator requirements</span><B cls="xs" icon="plus" onClick={() => setNeeds([...needs, { title: "", kind: "", need: 1, due: "" }])}>Add requirement</B></div>
        {needs.length ? needs.map((n, i) => <div key={i} style={{ border: "1px solid var(--border)", borderRadius: "var(--r)", padding: 10, marginBottom: 8, background: "var(--surface-2)" }}><div className={k("f gap2 ac mb2")}><input className={k("inp")} style={{ flex: 1 }} placeholder="e.g. Reel Creator" aria-label={`Requirement ${i + 1}`} value={n.title} onChange={(e) => set(i, { title: e.target.value })} /><IconB icon="trash" label={`Remove requirement ${i + 1}`} onClick={() => setNeeds(needs.filter((_, at) => at !== i))} /></div><div className={k("f gap2 wrap ac")}><input className={k("inp")} style={{ width: 170, height: 30, fontSize: 12 }} placeholder="Type (Reels, Vlogs…)" aria-label="Creator type" value={n.kind} onChange={(e) => set(i, { kind: e.target.value })} /><label className={k("f ac gap1")}><span className={k("xsmall mut3")}>Need</span><input className={k("inp")} type="number" min={1} max={999} style={{ width: 64, height: 30, fontSize: 12, textAlign: "center" }} value={n.need} onChange={(e) => set(i, { need: Math.max(1, Number(e.target.value)) })} /></label><label className={k("f ac gap1")}><span className={k("xsmall mut3")}>Work due</span><input className={k("inp")} type="date" style={{ width: "auto", height: 30, fontSize: 12 }} value={n.due} onChange={(e) => set(i, { due: e.target.value })} /></label></div></div>) : <div className={k("small mut3")} style={{ padding: "8px 0" }}>None yet.</div>}
        <div className={k("hint")}>The event date and the work deadline are separate. Set the deadline per requirement.</div></div>
    </Dialog>
  );
}

/* ── Tasks ─────────────────────────────────────────────────────────────── */
export function Tasks() {
  const { c, run, modal } = useCreators();
  const [q, setQ] = useState(""), [status, setStatus] = useState("all");
  const list = c.jobs.filter((j) => status === "all" || j.status === status).sort((a, b) => b.made.localeCompare(a.made)), about = (j: Job) => { const o = jobOpp(c, j)!, x = creatorOf(c, j.creator)!; return { o, e: eventOf(c, o.event)!, x, team: teamName(c, x.team) }; };
  const rows = list.filter((j) => { const a = about(j); return `${a.x.name} ${a.team} ${a.o.title} ${a.e.title} ${a.o.kind} ${a.e.venue}`.toLowerCase().includes(q.trim().toLowerCase()); });
  const cancel = (j: Job) => run((now) => ({ jobs: now.jobs.map((x) => (x.id === j.id ? { ...x, status: "cancelled" } : x)) }), "Assignment cancelled", `cancelled ${creatorName(c, j.creator)}’s assignment`);
  return (
    <div className={k("card")}>
      <div className={k("card-head wrap")}><h3>Tasks</h3><div className={k("ca f gap2 ac wrap")}><Find q={q} set={setQ} place="Search creator, task, event or category…" /><Pick label="Task status" value={status} set={setStatus} options={[["all", "All"], ...(Object.keys(jobLook) as JobStatus[]).map((s) => [s, jobLook[s][0]] as const)]} /></div></div><Shown n={rows.length} of={list.length} q={q} />
      <div className={k("card-body flush")}>{rows.length ? <TableWrap label="Tasks" head={<><th>Creator</th><th>Task</th><th>Event</th><th>Due</th><th>Task status</th><th>Submission</th><th className={k("num")}>Actions</th></>}>
        {rows.map((j) => { const a = about(j), subs = subsOf(c, j.id), last = subs[0], live = !["completed", "declined", "cancelled"].includes(j.status); return <tr key={j.id}><td className={k("t-main")}>{a.x.name}<div className={k("t-sub")}>{a.team ?? "—"}</div></td><td className={k("t-main")}>{a.o.title}</td><td className={k("small")}>{a.e.title}{a.e.date && <div className={k("t-sub")}>{fmt(a.e.date)}</div>}</td><td className={k("small nowrap")}>{on(a.o.due)}</td><td><JobPill s={j.status} /></td>
          <td className={k("small")}>{last ? <><Chip>V{last.version}</Chip> <SubPill s={last.status} />{(last.status === "changes_requested" || last.status === "rejected") && last.comment && <div className={k("t-sub")} style={{ whiteSpace: "normal", maxWidth: 280 }}>{last.comment} <span className={k("mut3")}>— {last.by}, {on(last.reviewed)}</span></div>}{subs.length > 1 && <div className={k("t-sub")}><B cls="xs ghost" onClick={() => modal(<History job={j.id} />)}>{subs.length} versions</B></div>}</> : j.status === "completed" ? <span className={k("mut3")}>Not submitted</span> : dash}</td>
          <td className={k("num nowrap")}>{live ? <B cls="xs ghost" onClick={() => cancel(j)}>Cancel</B> : last ? <B cls="xs ghost" onClick={() => modal(<History job={j.id} />)}>History</B> : dash}</td></tr>; })}
      </TableWrap> : <None title="No tasks" pad={40}>Assignments will appear here once creators are selected.</None>}</div>
    </div>
  );
}
const Content = ({ s }: { s: Sub }) => { const { modal } = useCreators(); return <button type="button" className={k("sec-link")} onClick={() => modal(<Preview s={s} />, "small")}>Open content ↗</button>; };
/** The real button opens a Drive link. The demo has no file to open, so it says what was sent. */
function Preview({ s }: { s: Sub }) {
  const { c } = useCreators(), job = c.jobs.find((j) => j.id === s.job)!, o = oppOf(c, job.opp)!;
  return <Dialog plain title={`${s.kind}, V${s.version}`} sub={`${creatorName(c, job.creator)} · ${o.title}`}><div style={{ aspectRatio: "16/9", borderRadius: 12, display: "grid", placeItems: "center", color: "#fff", background: "linear-gradient(150deg,var(--brand-900),var(--brand-600))" }}><b>{eventOf(c, o.event)?.title}</b></div><div className={k("small mut3 mt3")}>The real app opens the creator’s Drive link. This one is invented: <span className={k("mono")}>{s.url}</span></div></Dialog>;
}
function History({ job }: { job: number }) {
  const { c } = useCreators();
  return <Dialog plain title="Submission history" sub="Every version is kept. Nothing here can be edited after the fact.">{subsOf(c, job).map((s) => <div key={s.id} style={{ borderLeft: "3px solid var(--border)", padding: "0 0 14px 14px", marginBottom: 4 }}><div className={k("f ac gap2")}><b>V{s.version}</b><SubPill s={s.status} /><span className={k("small mut3 ml-auto")}>{on(s.sent)}</span></div><div className={k("small mt1")}><Content s={s} /> · {s.kind}</div>{s.note && <div className={k("small mut3 mt1")}>{s.note}</div>}{s.comment && <div className={k("small mt2")} style={{ background: "var(--surface-2)", padding: "8px 10px", borderRadius: "var(--r)" }}><b>{s.by}</b> · {on(s.reviewed)}<div>{s.comment}</div></div>}</div>)}</Dialog>;
}

/* ── Review ────────────────────────────────────────────────────────────── */
export function Review() {
  const { c, modal } = useCreators();
  const [status, setStatus] = useState("submitted"), rows = c.subs.filter((s) => status === "all" || s.status === status).sort((a, b) => (status === "submitted" ? a.sent.localeCompare(b.sent) : b.sent.localeCompare(a.sent)));
  return (
    <Card title="Submissions" body="flush" actions={<span className={k("f gap2 ac")}><Chip>{rows.length}</Chip><Pick label="Show" value={status} set={setStatus} options={[["submitted", "Awaiting review"], ["changes_requested", "Changes requested"], ["approved", "Approved"], ["rejected", "Not accepted"], ["all", "All"]]} /></span>}>
      {rows.length ? <TableWrap label="Submissions" head={<><th>Creator</th><th>Task</th><th>Event</th><th>Version</th><th>Status</th><th>Content</th><th className={k("num")}>Review</th></>}>
        {rows.map((s) => { const j = c.jobs.find((x) => x.id === s.job)!, o = jobOpp(c, j)!, e = eventOf(c, o.event)!, x = creatorOf(c, j.creator)!, versions = subsOf(c, j.id).length; return <tr key={s.id}><td className={k("t-main")}>{x.name}<div className={k("t-sub")}>{teamName(c, x.team) ?? "—"}</div></td><td className={k("t-main")}>{o.title}</td><td className={k("small")}>{e.title}{e.date && <div className={k("t-sub")}>{fmt(e.date)}</div>}</td><td className={k("small")}>V{s.version}{versions > 1 && <div className={k("t-sub")}><B cls="xs ghost" onClick={() => modal(<History job={j.id} />)}>{versions} versions</B></div>}</td><td><SubPill s={s.status} />{s.comment && <div className={k("t-sub")} style={{ whiteSpace: "normal", maxWidth: 240 }}>{s.comment}</div>}</td><td className={k("small nowrap")}><Content s={s} /></td><td className={k("num nowrap")}>{s.status === "submitted" ? <><B cls="xs primary" onClick={() => modal(<ApproveForm s={s} />)}>Approve</B> <B cls="xs" onClick={() => modal(<BackForm s={s} to="changes_requested" />)}>Changes</B> <B cls="xs ghost" onClick={() => modal(<BackForm s={s} to="rejected" />)}>Reject</B></> : dash}</td></tr>; })}
      </TableWrap> : <None title="Nothing here">Submissions appear as creators send work in.</None>}
    </Card>
  );
}
function BackForm({ s, to }: { s: Sub; to: Extract<SubStatus, "changes_requested" | "rejected"> }) {
  const { c, run } = useCreators(), no = to === "rejected", who = creatorName(c, c.jobs.find((j) => j.id === s.job)!.creator);
  return <FormDialog title={no ? "Not accepting this submission" : "Request changes"} sub={no ? "The creator will see this reason, and the task closes to further versions." : "Say exactly what needs to change. The creator submits the next version against this."} yes={no ? "Reject" : "Request changes"} danger={no} fields={[{ key: "why", label: "Comment", type: "area", need: true, place: "e.g. Please replace the opening shot and re-export at 1080p." }]} check={(v) => (v.why.trim().length < 3 ? "A comment is required" : "")}
    run={(v) => run((now, act) => sendBack(now, act, s.id, to, v.why.trim()), no ? "Submission not accepted" : "Changes requested", `${no ? "did not accept" : "asked for changes on"} ${who}’s submission`)} />;
}
function ApproveForm({ s }: { s: Sub }) {
  const { c, run, closeModal } = useCreators();
  const job = c.jobs.find((j) => j.id === s.job)!, preset = presetFor(c, s), rule = "rule" in preset ? preset.rule : null, [n, setN] = useState(String(rule?.points ?? 0)), [note, setNote] = useState(""), [error, setError] = useState("");
  const step = (by: number) => { setError(""); setN(String(Math.max(0, Math.min(10000, (Number(n) || 0) + by)))); };
  const go = () => {
    if (rule && (!/^\d+$/.test(n.trim()) || Number(n) > 10000)) return setError("Enter a whole number between 0 and 10000.");
    closeModal();
    const worth = rule ? Number(n) : 0;
    run((now, act) => approve(now, act, s.id, rule ? worth : null, note.trim()), rule ? `Approved${worth ? ` · ${pts(worth)} points${worth !== rule.points ? " (adjusted)" : ""}${activeCycle(c) ? "" : " · waiting for a cycle"}` : ""}` : "reason" in preset && preset.reason === "ambiguous" ? "Approved · no points: more than one rule could apply, so none was assumed" : "Approved · no points: no rule is set up yet", `approved ${creatorName(c, job.creator)}’s submission`);
  };
  return (
    <Dialog title="Approve this submission" sub={`${creatorName(c, job.creator)} · ${oppOf(c, job.opp)?.title} · V${s.version}`} foot={<B cls="primary" onClick={go}>Approve</B>}>
      {rule ? <>
        <div className={k("field")}><label className={k("lbl")} htmlFor="mo-cn-points">Points to award</label><div className={k("pts-step")}><B aria-label="Fewer points" onClick={() => step(-1)}>−</B><input id="mo-cn-points" className={k("inp")} type="number" min={0} max={10000} value={n} aria-invalid={!!error} onChange={(e) => { setError(""); setN(e.target.value); }} /><B aria-label="More points" onClick={() => step(1)}>+</B></div><div className={k("hint")}>{rule.name} sets {rule.points} for this task.</div>{error && <div className={k("field-err")} role="alert">{error}</div>}</div>
        <Field label="Why the change (only if you changed it)"><input className={k("inp")} maxLength={300} placeholder="e.g. re-shot twice after the venue changed" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </> : <div className={k("note")}>{"reason" in preset && preset.reason === "ambiguous" ? "More than one active rule could apply to this opportunity, so none is assumed." : "No point rule is set up yet."} Approving still records the verdict and tells the creator; no points are added. Set a rule under Points → Rules &amp; cycles, then approve.</div>}
    </Dialog>
  );
}
