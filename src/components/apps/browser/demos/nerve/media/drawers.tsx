"use client";

import { useState } from "react";
import { addComment, reviewReport, reviewVersion, setDeliverable, tell } from "@/lib/demos/nerve-media-actions";
import { delivStatus, equipStatus, type DelivStatus } from "@/lib/demos/nerve-media-config";
import { assignments, canDeliver, canReview, canSubmit, delivMovesFor, dtypeOf, employeeToday, equipCategory, fmt, fmtLong, hm, latest, leaveOn, minutesOf, plural, projectOf, rel, runsProject, stillOpen, tasksOf, teamIds, userOf } from "@/lib/demos/nerve-media";
import { daysBetween } from "@/lib/demos/dates";
import { AssignWork, BookingForm, NewCardForm, RequestChanges, ReturnReport, SubmitVersion } from "./forms";
import { submitLabel } from "./forms/daily";
import { k, useM } from "./media-context";
import { AssignmentRow, LivePill, ReportCard, ReportPill, TaskRow, typeLine } from "./parts";
import { Av, B, Bar, Card, Chip, Dialog, DrawerFrame, Empty, Field, MenuB, Pill, Pri, Tag } from "./ui";

/** Comments under anything, with the box to add one. */
export function Comments({ on, target }: { on: "project" | "deliverable" | "card"; target: number }) {
  const { d, me, change } = useM();
  const [text, setText] = useState("");
  const list = d.comments.filter((c) => c.on === on && c.target === target);
  return (
    <>
      {list.map((c) => <div key={c.id} className={k("f gap2 mb3")}><Av id={c.user} cls="xs" /><div style={{ flex: 1, minWidth: 0 }}><div className={k("between")}><b className={k("xsmall")}>{userOf(d, c.user).name}</b><span className={k("xsmall mut3")} title={c.time}>{c.date === d.today ? `today ${c.time}` : fmt(c.date)}</span></div><div className={k("small mut")}>{c.text}</div></div></div>)}
      {!list.length && <div className={k("small mut3 mb3")}>No comments.</div>}
      <textarea className={k("inp")} placeholder="Add a comment…" aria-label="Add a comment" value={text} onChange={(e) => setText(e.target.value)} />
      <B cls="sm mt2" disabled={!text.trim()} onClick={() => { change((now) => addComment(now, me.id, on, target, text), "Comment posted"); setText(""); }}>Comment</B>
    </>
  );
}

function Reassign({ id }: { id: number }) {
  const { d, me, change, closeModal } = useM();
  const x = d.deliverables.find((v) => v.id === id)!;
  const [to, setTo] = useState(x.owner);
  return (
    <Dialog title="Reassign deliverable" sub="Media Crew members receive this in their assignments." foot={<B cls="primary" onClick={() => { if (to !== x.owner) change((now) => ({ deliverables: now.deliverables.map((v) => (v.id === id ? { ...v, owner: to, team: v.team.filter((u) => u !== to) } : v)), ...tell(now, me.id, [to], { title: "New work assigned to you", body: `${x.title} on ${projectOf(now, x.project)?.name}.`, icon: "layers", go: "/media/my-day" }) }), `${x.title} → ${userOf(d, to).name}`, { kind: "other", what: `handed “${x.title}” to ${userOf(d, to).name}`, project: x.project }); closeModal(); }}>Reassign</B>}>
      <Field label="Owner" need><select className={k("inp")} value={to} onChange={(e) => setTo(Number(e.target.value))}>{d.users.filter((u) => u.active && u.role !== "admin").map((u) => <option key={u.id} value={u.id}>{u.name} — {u.job}</option>)}</select></Field>
      {to !== x.owner && <div className={k("note warn")}>{userOf(d, x.owner).name} stops being accountable for it.</div>}
    </Dialog>
  );
}

export function DeliverableDrawer({ id }: { id: number }) {
  const { d, me, change, go, say, modal } = useM();
  const x = d.deliverables.find((v) => v.id === id);
  const p = x && projectOf(d, x.project);
  if (!x || !p) return <DrawerFrame title="Deliverable not found"><Empty pad={20}>It may have been removed.</Empty></DrawerFrame>;
  const open = stillOpen(x), late = open && x.due < d.today, last = latest(x), waiting = open && last?.status === "pending", review = canReview(x, me);
  const moves = delivMovesFor(d, x, me), logs = d.tasks.filter((t) => t.deliverable === id), kind = typeLine(x.title, x.type);
  const set = (status: DelivStatus, text: string) => change((now) => setDeliverable(now, id, status), text, { kind: status === "delivered" ? "complete" : "status", what: `${status === "delivered" ? "delivered" : "moved"} “${x.title}”`, project: p.id, before: delivStatus[x.status].l, after: delivStatus[status].l });
  return (
    <DrawerFrame
      top={<><span style={{ fontSize: 17 }}>{dtypeOf(x.type).icon}</span><Pill s={delivStatus[x.status]} />{late && <Tag tone="danger" mark="flag">{daysBetween(x.due, d.today)}d overdue</Tag>}</>}
      title={<button type="button" title="Open the project" style={{ font: "inherit", color: "inherit", textAlign: "left" }} onClick={() => go(`/media/projects/${p.id}`)}>{p.name}</button>}
      meta={<><b style={{ color: "var(--text-2)" }}>{x.title}</b><span className={k("code")}>{p.code}</span>{kind && <><span>·</span><span>{kind}</span></>}</>}
      foot={<>
        {x.status === "not_started" && moves.includes("in_progress") && <B onClick={() => set("in_progress", "Started. It is in progress now.")}>▶ Start work</B>}
        {canSubmit(d, x, me) && <B cls="primary" onClick={() => modal(<SubmitVersion id={id} />)}>{submitLabel(x)}</B>}
        {review && waiting && <><B cls="primary" onClick={() => change((now) => reviewVersion(now, me, id, true), `v${last!.no} approved. Everyone on it has been told`, { kind: "approve", what: `approved v${last!.no} of “${x.title}”`, project: p.id, before: "In review", after: "Approved" })}>✔ Approve</B><B onClick={() => modal(<RequestChanges id={id} />)}>↩ Request changes</B></>}
        {waiting && !review && <span className={k("small mut3")} style={{ alignSelf: "center" }}>{last!.by === me.id ? "You submitted this version. Someone else must approve it." : "Waiting for a Team Lead to review."}</span>}
        {canDeliver(d, x, me) && <B cls="primary" onClick={() => set("delivered", "Marked delivered")}>✔ Mark delivered{x.status === "approved" ? "" : " (review-exempt)"}</B>}
        <MenuB cls="btn ghost ml-auto" label="More actions" rows={() => [{ label: "Copy project link", icon: "link", run: () => say("Link copied. This is a demo, so it points nowhere.") }, { label: "Mark not required", icon: "ban", off: !moves.includes("not_required"), run: () => set("not_required", "Marked not required") }, { label: "Cancel deliverable", icon: "x", danger: true, off: !moves.includes("cancelled"), run: () => set("cancelled", "Deliverable cancelled") }]}>⋯</MenuB>
      </>}>
      <dl className={k("kv mb4")}>
        <dt>Due date</dt><dd style={late ? { color: "var(--danger)", fontWeight: 700 } : undefined}>{fmt(x.due)}{open && <span className={k("mut3 small")}> ({rel(x.due, d.today)})</span>}</dd>
        {x.done && <><dt>Delivered</dt><dd>{fmt(x.done)}</dd></>}
        <dt>Priority</dt><dd><Pri p={x.priority} /></dd>
      </dl>
      <div className={k("sec-head")}><span className={k("sec-title")}>Assignment</span></div>
      <dl className={k("kv mb3")}><dt>Owner</dt><dd><div className={k("f ac gap2")}><Av id={x.owner} cls="xs" /><b className={k("small")}>{userOf(d, x.owner).name}</b><span className={k("xsmall mut3")}>{userOf(d, x.owner).job}</span></div></dd>
        {x.team.length > 0 && <><dt>Working with</dt><dd>{x.team.map((u) => <div key={u} className={k("f ac gap2")}><b className={k("small")}>{userOf(d, u).name}</b><span className={k("xsmall mut3")}>{userOf(d, u).job}</span></div>)}</dd></>}</dl>
      {me.role !== "employee" && runsProject(d, p, me) && open && <B cls="sm mb3" onClick={() => modal(<Reassign id={id} />)}>Reassign deliverable</B>}
      <div className={k("sec-head")}><span className={k("sec-title")}>Versions</span><span className={k("ml-auto chip")}>{x.versions.length}</span></div>
      {x.versions.length ? <div className={k("tl mb4")}>{[...x.versions].reverse().map((v) => (
        <div key={v.no} className={k("tl-item")}><span className={k(`tl-dot ${v.status === "approved" ? "ok" : v.status === "changes" ? "bad" : "warn"}`)} />
          <div className={k("tl-head")}><b>v{v.no}</b>{v.status === "approved" ? <Tag tone="success" mark="check">Approved</Tag> : v.status === "changes" ? <Tag tone="danger" mark="undo">Changes requested</Tag> : <Tag tone="warn" mark="clock">Pending review</Tag>}<span className={k("tl-time")} style={{ marginLeft: "auto" }}>{fmt(v.on)}</span></div>
          <div className={k("tl-body")}>{v.note}<div className={k("f gap2 mt2 wrap")}><Av id={v.by} cls="xs" /><span className={k("xsmall mut3")}>{userOf(d, v.by).name}</span><B cls="xs" onClick={() => say("This demo does not open Drive.")}>↗ Open in Drive</B></div>
            {v.reviewer && <div className={k("xsmall mut3 mt2")}>{v.status === "approved" ? "Approved" : "Changes requested"} by {userOf(d, v.reviewer).name}{v.reviewed && ` · ${fmt(v.reviewed)}`}</div>}
            {v.comment && <div className={k(`note ${v.status === "approved" ? "" : "warn"} mt2`)}><b>Review note:</b> {v.comment}</div>}</div></div>
      ))}</div> : <Empty pad={20}>No versions submitted yet.</Empty>}
      {logs.length > 0 && <><div className={k("sec-head")}><span className={k("sec-title")}>Linked task logs</span><span className={k("ml-auto chip")}>{(minutesOf(logs) / 60).toFixed(1)}h</span></div><div className={k("mb4")}>{logs.slice(-6).reverse().map((t) => { const r = d.reports.find((y) => y.id === t.report); return <div key={t.id} className={k("list-row")} style={{ cursor: "default" }}><Av id={r?.user ?? 0} cls="xs" /><span className={k("lr-main")}><b>{t.text}</b><span>{fmt(r?.date)} · {hm(t.minutes)}</span></span></div>; })}</div></>}
      <div className={k("sec-head")}><span className={k("sec-title")}>Comments</span></div>
      <Comments on="deliverable" target={id} />
    </DrawerFrame>
  );
}

export function ReportDrawer({ id }: { id: number }) {
  const { d, me, change, modal } = useM();
  const r = d.reports.find((x) => x.id === id);
  if (!r) return <DrawerFrame title="Report not found"><Empty pad={20}>Nothing here.</Empty></DrawerFrame>;
  const review = r.user !== me.id && (me.role === "admin" || me.role === "team_lead") && teamIds(d, me).includes(r.user), tasks = tasksOf(d, id);
  return (
    <DrawerFrame top={<><Av id={r.user} /><b>{userOf(d, r.user).name}</b><ReportPill r={r} /></>} title={fmtLong(r.date)} meta={<><span>{plural(tasks.length, "task")}</span><span>·</span><span>{hm(minutesOf(tasks))}</span>{r.late && <><span>·</span><span style={{ color: "var(--warn)" }}>late submission</span></>}</>}
      foot={review && ["flagged", "submitted"].includes(r.status) ? <>
        <B cls="primary" onClick={() => change((now) => reviewReport(now, me, id, "approved"), "Report approved.", { kind: "approve", what: `approved ${userOf(d, r.user).name}’s report for ${fmt(r.date)}` })}>✔ Approve</B>
        <B onClick={() => modal(<ReturnReport id={id} />)}>↩ Comment &amp; return</B>
        {r.status !== "flagged" && <B cls="ghost" onClick={() => modal(<ReturnReport id={id} flag />)}>⚑ Flag</B>}
      </> : undefined}>
      <ReportCard r={r} flat editable={r.user === me.id && daysBetween(r.date, d.today) <= 1} />
    </DrawerFrame>
  );
}

export function ShootDrawer({ id }: { id: number }) {
  const { d, me, change, go, modal } = useM();
  const s = d.shoots.find((x) => x.id === id), p = s && projectOf(d, s.project);
  if (!s || !p) return <DrawerFrame title="Shoot not found"><Empty pad={20}>Nothing here.</Empty></DrawerFrame>;
  const run = me.role !== "employee" && runsProject(d, p, me);
  const kit = [...new Set([...s.gear, ...d.bookings.filter((b) => b.shoot === id && b.status !== "cancelled").map((b) => b.item)])].flatMap((g) => d.gear.filter((x) => x.id === g));
  return (
    <DrawerFrame top={<><span style={{ color: "var(--info)", fontSize: 16 }}>◉</span><Chip>{s.status}</Chip></>} title={s.title} meta={<><button type="button" style={{ font: "inherit", color: "var(--link, var(--brand))" }} onClick={() => go(`/media/projects/${p.id}`)}>{p.name}</button><span>·</span><span>{fmtLong(s.date)}</span></>}
      foot={<>{run && <B cls="primary" onClick={() => modal(<AssignCrew id={id} />)}>＋ Assign crew</B>}<B onClick={() => modal(<BookingForm shoot={id} />, "wide")}>▣ Book equipment</B><B cls="ghost ml-auto" onClick={() => go(`/media/projects/${p.id}?tab=shoots`)}>Open project</B></>}>
      <dl className={k("kv mb4")}><dt>Call time</dt><dd><b>{s.call}</b> → {s.end}</dd><dt>Location</dt><dd>{s.place}</dd>{s.notes && <><dt>Run sheet</dt><dd className={k("small")}>{s.notes}</dd></>}</dl>
      <div className={k("sec-head")}><span className={k("sec-title")}>Crew</span><span className={k("ml-auto chip")}>{s.crew.length}</span></div>
      <div className={k("mb4")}>{s.crew.map((u) => <div key={u} className={k("list-row")} style={{ cursor: "default" }}><Av id={u} /><span className={k("lr-main")}><b>{userOf(d, u).name}</b><span>{userOf(d, u).job}</span></span>{leaveOn(d, u, s.date) ? <Tag tone="danger" mark="alert">On leave</Tag> : <Tag tone="success" mark="check">Available</Tag>}{run && <button type="button" className={k("icon-btn")} style={{ color: "var(--danger)" }} aria-label={`Take ${userOf(d, u).name} off this shoot`} onClick={() => change((now) => ({ shoots: now.shoots.map((x) => (x.id === id ? { ...x, crew: x.crew.filter((y) => y !== u) } : x)) }), `${userOf(d, u).name} is off this shoot.`, { kind: "other", what: `took ${userOf(d, u).name} off “${s.title}”`, project: p.id })}>✕</button>}</div>)}</div>
      <div className={k("sec-head")}><span className={k("sec-title")}>Equipment booked</span></div>
      <div className={k("mb4")}>{kit.map((g) => <div key={g.id} className={k("list-row")} style={{ cursor: "default" }}><span>{equipCategory(g.category).icon}</span><span className={k("lr-main")}><b>{g.make} {g.model}</b><span className={k("code")}>{g.tag}</span></span><Pill s={equipStatus[g.status]} /></div>)}{!kit.length && <Empty pad={18}>No equipment booked for this shoot.</Empty>}</div>
      <div className={k("note")}>The crew gets a reminder 24h before with call time, location and the kit list; unfilled crew slots alert the Team Lead.</div>
    </DrawerFrame>
  );
}
function AssignCrew({ id }: { id: number }) {
  const { d, me, change, closeModal } = useM();
  const s = d.shoots.find((x) => x.id === id)!;
  const [who, setWho] = useState(s.crew);
  return (
    <Dialog title="Assign crew" sub={`${s.title} · ${fmt(s.date)}`} foot={<B cls="primary" onClick={() => { change((now) => ({ shoots: now.shoots.map((x) => (x.id === id ? { ...x, crew: who } : x)), ...tell(now, me.id, who.filter((u) => !s.crew.includes(u)), { title: "You are on a shoot", body: `${s.title}, ${fmt(s.date)} at ${s.call}.`, icon: "video", go: "/media/calendar" }) }), "Crew saved. Anyone new has been told.", { kind: "other", what: `set the crew for “${s.title}”`, project: s.project }); closeModal(); }}>Save crew</B>}>
      <div className={k("f wrap gap2")} role="group" aria-label="Crew">{d.users.filter((u) => u.active && u.role !== "admin").map((u) => { const on = who.includes(u.id); return <button key={u.id} type="button" aria-pressed={on} className={k(`chip ${on ? "sel" : ""}`)} onClick={() => setWho(on ? who.filter((x) => x !== u.id) : [...who, u.id])}><Av id={u.id} cls="xs" /> {u.name}{leaveOn(d, u.id, s.date) ? " ⚠" : ""}</button>; })}</div>
      <div className={k("hint mt3")}>⚠ = approved leave that day. Assigning them is an override that is logged.</div>
    </Dialog>
  );
}

export const labels = [
  { id: 1, name: "Procurement", color: "var(--cat-2)" }, { id: 2, name: "Gear", color: "var(--cat-1)" }, { id: 3, name: "Ops", color: "var(--cat-4)" },
  { id: 4, name: "Content", color: "var(--cat-5)" }, { id: 5, name: "Coordination", color: "var(--cat-3)" },
];
export function CardDrawer({ id }: { id: number }) {
  const { d, change, modal, drawer, closeDrawer } = useM();
  const c = d.cards.find((x) => x.id === id), b = d.boards.find((x) => x.columns.some((y) => y.id === c?.column));
  if (!c || !b) return <DrawerFrame title="Card not found"><Empty pad={20}>Nothing here.</Empty></DrawerFrame>;
  const done = c.checks.filter((x) => x.done).length, link = d.deliverables.find((x) => x.id === c.deliverable);
  const column = b.columns.find((x) => x.id === c.column);
  return (
    <DrawerFrame top={labels.filter((l) => c.labels.includes(l.id)).map((l) => <span key={l.id} className={k("tag")} style={{ borderColor: l.color, color: l.color }}>{l.name}</span>)} title={c.title}
      meta={<><span>{b.name}</span><span>·</span><span>{column?.name}</span>{c.due && <><span>·</span><span style={c.due < d.today ? { color: "var(--danger)" } : undefined}>due {fmt(c.due)}</span></>}</>}
      foot={<><B onClick={() => modal(<NewCardForm edit={id} />, "wide")}>Edit</B><B cls="ghost" onClick={() => { change((now) => ({ cards: now.cards.map((x) => (x.id === id ? { ...x, archived: true } : x)) }), "Card archived.", { kind: "other", what: `archived the card “${c.title}”` }); closeDrawer(); }}>Archive</B></>}>
      {c.about && <div className={k("note mb4")}>{c.about}</div>}
      <dl className={k("kv mb4")}><dt>Assignees</dt><dd className={k("f wrap gap1")}>{c.people.length ? c.people.map((u) => <Chip key={u}><Av id={u} cls="xs" /> {userOf(d, u).name}</Chip>) : <span className={k("mut3")}>Unassigned</span>}</dd><dt>Priority</dt><dd><Pri p={c.priority} /></dd>
        {link && <><dt>Linked to</dt><dd className={k("f wrap gap2")}><B cls="xs" onClick={() => drawer(<DeliverableDrawer id={link.id} />)}>◆ {link.title}</B><Pill s={delivStatus[link.status]} /></dd></>}</dl>
      {c.checks.length > 0 && <><div className={k("sec-head")}><span className={k("sec-title")}>Checklist</span><span className={k("ml-auto chip")}>{done}/{c.checks.length}</span></div><div className={k("mb4")}><Bar pct={(done / c.checks.length) * 100} />{c.checks.map((x, i) => <label key={x.text} className={k("chk mt3")} style={{ display: "flex" }}><input type="checkbox" checked={x.done} onChange={() => change((now) => ({ cards: now.cards.map((y) => (y.id === id ? { ...y, checks: y.checks.map((z, n) => (n === i ? { ...z, done: !z.done } : z)) } : y)) }))} /><span style={x.done ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>{x.text}</span></label>)}</div></>}
      <div className={k("sec-head")}><span className={k("sec-title")}>Comments</span></div>
      <Comments on="card" target={id} />
      <div className={k("small mut3 mt4")}>Moving a linked card {b.sync ? "updates" : "does not update"} the linked object’s status (per-board setting).</div>
    </DrawerFrame>
  );
}

export function PersonDrawer({ id }: { id: number }) {
  const { d, me, go, drawer, modal } = useM();
  const u = userOf(d, id), s = employeeToday(d, id), list = assignments(d, id);
  return (
    <DrawerFrame top={<><Av id={id} live /><LivePill s={s.status} /></>} title={u.name} meta={<><span>{u.job}</span><span>·</span><span>{fmtLong(d.today)}</span><span>·</span><span>{list.length} assigned · {s.tasks.length} logged · {hm(s.mins)}</span></>}
      foot={<>{me.role !== "employee" && <B onClick={() => go(`/media/team/${id}`)}>Open dashboard</B>}{s.report && <B onClick={() => drawer(<ReportDrawer id={s.report!.id} />)}>Today’s report</B>}{me.role === "admin" && <B cls="ghost ml-auto" onClick={() => modal(<AssignWork />, "wide")}>Assign work</B>}</>}>
      <Card title="Today’s assignments" actions={<Chip>{list.length}</Chip>} body="flush" cls="mb4">{list.length ? list.map((a) => <AssignmentRow key={a.key} a={a} log={false} />) : <Empty pad={20}>Nothing scheduled for today.</Empty>}</Card>
      <Card title="Today’s task log" actions={<Chip>{s.tasks.length} · {hm(s.mins)}</Chip>} body="flush">{s.tasks.length ? s.tasks.map((t) => <TaskRow key={t.id} t={t} />) : <Empty pad={20}>Nothing logged yet today.</Empty>}</Card>
    </DrawerFrame>
  );
}
