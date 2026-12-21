"use client";

import { useState } from "react";
import { reviewReport, reviewVersion, saveTask, submitReport, submitVersion } from "@/lib/demos/nerve-media-actions";
import { delivStatus, taskCategories } from "@/lib/demos/nerve-media-config";
import { assignments, canSubmit, flagReason, fmt, fmtLong, hm, latest, minutesOf, onProject, plural, projectOf, reportFor, stillOpen, tasksOf, taskCategory, toMin, toTime } from "@/lib/demos/nerve-media";
import type { Deliverable, MediaCore, Task, User } from "@/lib/demos/nerve-media-types";
import { k, useM } from "../media-context";
import { B, Chip, Dialog, Field, Row } from "../ui";

/** Projects a person can log time on: theirs, or any open one for people who run the department. */
export const logPool = (d: MediaCore, me: User) => d.projects.filter((p) => !["archived", "cancelled", "proposed"].includes(p.status) && (me.role === "admin" || onProject(p, me.id)));
const DRIVE = /^https:\/\/(drive|docs)\.google\.com\//;
export const driveError = (url: string, need = true) => (!url.trim() ? (need ? "Add the Google Drive link for this version." : null) : DRIVE.test(url.trim()) ? null : "Use a Google Drive or Google Docs link.");
const sent = (x?: Deliverable) => { const v = x && latest(x); return v && v.status !== "changes" && ["in_review", "approved", "delivered"].includes(x.status) ? v : null; };
export const submitLabel = (x: Deliverable) => (latest(x) ? `⤴ Submit v${latest(x)!.no + 1} for review` : "⤴ Submit for review");

export function TaskForm({ task, project, deliverable }: { task?: Task; project?: number; deliverable?: number }) {
  const { d, me, change, closeModal } = useM();
  const pool = logPool(d, me);
  const report = reportFor(d, me.id, d.today), logged = report ? tasksOf(d, report.id) : [];
  const shoot = d.shoots.find((s) => s.date === d.today && s.status !== "cancelled" && s.crew.includes(me.id));
  const mine = new Set(d.reports.filter((r) => r.user === me.id).map((r) => r.id));
  const recent = [...new Set(d.tasks.filter((t) => mine.has(t.report)).slice(-30).map((t) => t.project))].filter((id) => pool.some((p) => p.id === id)).slice(0, 4);
  const last = logged.map((t) => toMin(t.start) + t.minutes).sort((a, b) => b - a)[0] ?? 9 * 60;
  const [f, setF] = useState(() => ({
    project: task?.project ?? project ?? shoot?.project ?? recent[0] ?? pool[0]?.id ?? 0, category: task?.category ?? (shoot ? 1 : 2), text: task?.text ?? "",
    start: task?.start ?? toTime(last), end: toTime(task ? toMin(task.start) + task.minutes : last + 120), quantity: task?.quantity ? String(task.quantity) : "", unit: "",
    deliverable: task?.deliverable ?? deliverable ?? 0, status: task?.status ?? ("" as Task["status"] | ""), blocker: task?.blocker ?? "",
  }));
  const [tried, setTried] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const set = (part: Partial<typeof f>) => setF((x) => ({ ...x, ...part }));
  const linked = d.deliverables.find((x) => x.id === f.deliverable);
  // Work that still needs a reviewer is not done yet, so that is what it starts as
  const status = f.status || (linked && !sent(linked) ? "in_progress" : "done");
  const minutes = toMin(f.end || "00:00") - toMin(f.start || "00:00");
  const others = logged.filter((t) => t.id !== task?.id), total = minutesOf(others) + Math.max(0, minutes);
  const overlap = others.some((t) => toMin(t.start) < toMin(f.end || "00:00") && toMin(t.start) + t.minutes > toMin(f.start || "00:00"));
  const save = () => {
    setTried(true);
    if (!f.project || !f.text.trim() || minutes <= 0 || (status === "blocked" && !f.blocker.trim())) return;
    const draft = { id: task?.id, project: f.project, deliverable: f.deliverable || null, category: f.category, text: f.text.trim(), start: f.start, minutes, status, blocker: status === "blocked" ? f.blocker.trim() : undefined, quantity: Number(f.quantity) || undefined };
    const reopened = report && ["submitted", "approved", "auto_approved", "flagged"].includes(report.status);
    change((now) => { const next = { ...now, ...saveTask(now, me.id, draft) }; return { tasks: next.tasks, next: next.next, reports: reopened ? next.reports.map((r) => (r.id === report.id ? { ...r, status: "submitted" as const, edited: true } : r)) : next.reports }; }, task ? "Task updated." : `Task logged. ${hm(total)} today.`, { kind: "report", what: `logged “${draft.text}”`, project: f.project });
    closeModal();
  };
  return (
    <Dialog title={task ? "Edit task log" : "Log a task"} sub={shoot && !task ? <>Project pre-filled from today’s shoot: <b>{shoot.title}</b>.</> : undefined}
      left={task ? <B cls="ghost" onClick={() => { change((now) => ({ tasks: now.tasks.filter((t) => t.id !== task.id) }), "Task deleted."); closeModal(); }}>Delete</B> : <span className={k("small mut3")}>Saves to today’s draft report</span>}
      foot={<B cls="primary" onClick={save}>{task ? "Save" : "Log task"}</B>}>
      {recent.length > 0 && <div className={k("f wrap gap2 mb2")}>{recent.map((id) => <button key={id} type="button" aria-pressed={f.project === id} className={k(`chip rec ${f.project === id ? "sel" : ""}`)} onClick={() => set({ project: id, deliverable: 0 })}><span className={k("trunc")}>{projectOf(d, id)?.name}</span></button>)}</div>}
      <Field label="Project" need hint="Project category derives from the project. It is never re-entered."><select className={k("inp")} value={f.project} onChange={(e) => set({ project: Number(e.target.value), deliverable: 0 })}>{pool.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.code}</option>)}</select></Field>
      <div className={k("field")}><span className={k("lbl")}>Task category <span className={k("req")}>*</span></span><div className={k("f wrap gap2")} role="group" aria-label="Task category">{taskCategories.map((c) => <button key={c.id} type="button" aria-pressed={f.category === c.id} className={k(`chip ${f.category === c.id ? "sel" : ""}`)} onClick={() => set({ category: c.id })}>{c.icon} {c.name}</button>)}</div></div>
      <Field label="Description" need error={tried && !f.text.trim() ? "Say what you did." : null}><input className={k("inp")} placeholder="What did you do?" value={f.text} onChange={(e) => set({ text: e.target.value })} /></Field>
      <Row><Field label="Start" need><input className={k("inp")} type="time" value={f.start} onChange={(e) => set({ start: e.target.value })} /></Field><Field label="End" need><input className={k("inp")} type="time" value={f.end} onChange={(e) => set({ end: e.target.value })} /></Field></Row>
      <div role="status" style={{ margin: "-6px 0 12px" }}>{minutes <= 0 ? <div className={k("err-msg")}>⚠ End must be after start.</div> : total > 16 * 60 ? <div className={k("err-msg")}>⚠ Total would exceed 16h. Confirmation required and the report is auto-flagged.</div> : overlap ? <div className={k("warn-msg")}>ⓘ Overlaps another task today. Allowed: parallel work like “rendering while shooting” is real.</div> : <div className={k("hint")}>Duration {hm(minutes)} · day total {hm(total)}</div>}</div>
      <Row><Field label="Quantity"><input className={k("inp")} type="number" min={0} placeholder="e.g. 1800" value={f.quantity} onChange={(e) => set({ quantity: e.target.value })} /></Field><Field label="Unit"><input className={k("inp")} placeholder="photos / videos / reels" value={f.unit} onChange={(e) => set({ unit: e.target.value })} /></Field></Row>
      <Field label="Linked deliverable (optional)" hint="Filtered to the chosen project."><select className={k("inp")} value={f.deliverable} onChange={(e) => set({ deliverable: Number(e.target.value) })}><option value={0}>— none —</option>{d.deliverables.filter((x) => x.project === f.project).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
      <div className={k("field")}><span className={k("lbl")}>Submit for review</span>
        {!linked ? <div className={k("hint")}>Link a deliverable to submit this work for review.</div>
          : sent(linked) ? <div className={k("tl-sent")} role="status">✔ v{latest(linked)!.no} {latest(linked)!.status === "approved" ? "approved" : "submitted for review"}</div>
            : !canSubmit(d, linked, me) ? <div className={k("hint")}>{stillOpen(linked) ? "Only people working on this deliverable can submit it." : `Nothing to submit: this deliverable is ${delivStatus[linked.status].l.toLowerCase()}.`}</div>
              : link === null ? <B cls="primary" onClick={() => setLink(`https://drive.google.com/file/d/demo-${linked.id}-v${(latest(linked)?.no ?? 0) + 1}`)}>{submitLabel(linked)}</B>
                : <div className={k("f gap2 wrap")}><input className={k("inp")} style={{ flex: "1 1 220px" }} aria-label="Drive link" value={link} onChange={(e) => setLink(e.target.value)} /><B cls="primary" disabled={!!driveError(link)} onClick={() => { change((now) => submitVersion(now, me, linked.id, link.trim(), ""), "Submitted for review.", { kind: "upload", what: `submitted “${linked.title}”`, project: linked.project }); setLink(null); set({ status: "done" }); }}>Send</B></div>}
      </div>
      <div className={k("field")}><span className={k("lbl")}>Status</span><div className={k("seg")} role="group" aria-label="Status">{([["done", "✔ Done"], ["in_progress", "▶ In progress"], ["blocked", "‖ Blocked"]] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={status === key} className={k(status === key ? "on" : "")} onClick={() => set({ status: key })}>{label}</button>)}</div>
        {status === "blocked" && <div style={{ marginTop: 8 }}><input className={k("inp")} aria-label="What is blocking this?" placeholder="What is blocking this? (required)" value={f.blocker} onChange={(e) => set({ blocker: e.target.value })} />{tried && !f.blocker.trim() && <div className={k("err-msg")}>⚠ Say what is blocking it.</div>}</div>}
        {status === "done" && linked && !sent(linked) && <div className={k("warn-msg")}>⚠ Not submitted yet — submit it for review, or log it as In progress.</div>}</div>
    </Dialog>
  );
}

export function SubmitReport() {
  const { d, me, change, closeModal } = useM();
  const [note, setNote] = useState("");
  const r = reportFor(d, me.id, d.today), tasks = r ? tasksOf(d, r.id) : [];
  if (!tasks.length) return <Dialog plain title="Nothing to submit" sub="Log at least one task first." />;
  if (r && r.status !== "draft" && r.status !== "returned") return <Dialog plain title="Already submitted" sub="One report per person per calendar day. Editing any of today’s tasks sends it back to your Team Lead." />;
  const total = minutesOf(tasks), flag = flagReason(tasks), plan = assignments(d, me.id), due = d.deliverables.filter((x) => x.owner === me.id && x.due === d.today && stillOpen(x));
  const line = (a: string, b: string | number) => <div className={k("between small")}><span>{a}</span><span className={k("b")}>{b}</span></div>;
  return (
    <Dialog title="Review & submit" sub={`${fmtLong(d.today)} · ${plural(tasks.length, "task")} · ${hm(total)}. This is a confirmation, not a re-typing exercise.`}
      foot={<B cls="primary" onClick={() => { change((now) => submitReport(now, me.id, note.trim()), flag ? "Report submitted and flagged for review." : "Report submitted. It approves itself in 48h unless someone flags it.", { kind: "report", what: "submitted the daily report" }); closeModal(); }}>Submit report</B>}>
      <div className={k("note mb3")}><b>Auto-composed from your day. Review, don’t re-type:</b><div style={{ height: 6 }} />{line("Today’s assignments", plan.length)}{line("Task logs", tasks.length)}{line("Deliverables due today", due.length)}{line("Working hours", hm(total))}</div>
      {tasks.map((t) => <div key={t.id} className={k("list-row")} style={{ cursor: "default" }}><span>{taskCategory(t.category).icon}</span><span className={k("lr-main")}><b>{t.text}</b><span>{t.start}–{toTime(toMin(t.start) + t.minutes)} · {projectOf(d, t.project)?.name}</span></span><Chip>{hm(t.minutes)}</Chip></div>)}
      <div className={k("divider")} />
      <Field label="Note (optional)"><textarea className={k("inp")} placeholder="Anything your lead should know?" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {flag ? <div className={k("note warn")}><b>This report will be flagged for review:</b><br />· {flag}<br /><span className={k("small")}>Flagged reports block auto-approval until a lead acts. Submit anyway. Flagging is not rejection.</span></div> : <div className={k("note")}><b>No flags.</b> This report auto-approves in 48h unless a lead flags it manually or it lands in the 10% random sample.</div>}
    </Dialog>
  );
}

export function SubmitVersion({ id }: { id: number }) {
  const { d, me, change, closeModal } = useM();
  const x = d.deliverables.find((v) => v.id === id)!, no = (latest(x)?.no ?? 0) + 1;
  const [link, setLink] = useState(`https://drive.google.com/file/d/demo-${id}-v${no}`);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const error = driveError(link);
  return (
    <Dialog title={`Submit v${no} for review`} sub="Each submission is an immutable version with its own Drive link and review outcome."
      foot={<B cls="primary" onClick={() => { setTried(true); if (error) return; change((now) => submitVersion(now, me, id, link.trim(), note.trim()), `v${no} submitted. The project’s Team Lead has been told it is waiting for review.`, { kind: "upload", what: `submitted v${no} of “${x.title}”`, project: x.project, before: delivStatus[x.status].l, after: "In review" }); closeModal(); }}>Submit v{no}</B>}>
      <Field label="Drive link" need error={tried ? error : null}><input className={k("inp")} inputMode="url" placeholder="https://drive.google.com/file/d/…" value={link} onChange={(e) => setLink(e.target.value)} /></Field>
      <Field label="Note to reviewer"><textarea className={k("inp")} placeholder="What changed since the last version?" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className={k("note")}>Any Team Lead or Admin who is not working on it reviews it, never you. The project’s Team Lead is told it is waiting.</div>
    </Dialog>
  );
}

export function RequestChanges({ id }: { id: number }) {
  const { d, me, change, closeModal } = useM();
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const x = d.deliverables.find((v) => v.id === id)!;
  return (
    <Dialog title="Request changes" sub="Your note stays with this version. Everyone working on it sees it in My Day, and any of them can resubmit."
      foot={<B cls="primary" onClick={() => { setTried(true); if (!note.trim()) return; change((now) => reviewVersion(now, me, id, false, note.trim()), "Changes requested. Everyone on it has been told", { kind: "status", what: `asked for changes on “${x.title}”`, project: x.project, before: "In review", after: "Changes requested" }); closeModal(); }}>Request changes</B>}>
      <Field label="What needs to change" need error={tried && !note.trim() ? "Say what needs to change." : null}><textarea className={k("inp")} placeholder="What needs to change, and why?" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </Dialog>
  );
}

/** A lead's note on a daily report. `flag` holds it, otherwise it goes back for a fix. */
export function ReturnReport({ id, flag }: { id: number; flag?: boolean }) {
  const { d, me, change, closeModal, closeDrawer } = useM();
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const r = d.reports.find((x) => x.id === id)!, who = d.users.find((u) => u.id === r.user)?.name;
  return (
    <Dialog title={flag ? "Flag report" : "Comment & return"} sub={`${who} · ${fmt(r.date)}. ${flag ? "Auto-approval stops until someone reviews it." : "The report reopens for editing with your comment."}`}
      foot={<B cls="primary" onClick={() => { setTried(true); if (!note.trim()) return; change((now) => reviewReport(now, me, id, flag ? "flagged" : "returned", note.trim()), flag ? "Report flagged." : `Returned to ${who} with your comment.`, { kind: "report", what: `${flag ? "flagged" : "returned"} ${who}’s report for ${fmt(r.date)}` }); closeModal(); closeDrawer(); }}>{flag ? "Flag report" : "Return report"}</B>}>
      <Field label={flag ? "Reason" : "Comment"} need error={tried && !note.trim() ? "Add a short comment." : null}><textarea className={k("inp")} placeholder={flag ? "What looks wrong?" : "What needs fixing?"} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </Dialog>
  );
}
