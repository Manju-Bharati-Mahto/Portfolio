"use client";

import { useState, type ReactNode } from "react";
import { setDeliverable } from "@/lib/demos/nerve-media-actions";
import { delivStatus, projStatus } from "@/lib/demos/nerve-media-config";
import { assignments, canDeliver, canSubmit, dayProgress, delivTeam, dtypeOf, equipCategory, expectsReport, fmt, heldBy, hm, lateBy, latest, leaveOn, minutesOf, onDeliv, onProject, plural, projectOf, reportFor, sentIn, shortName, tasksOf, taskCategory, typeOf, userOf, type Assignment } from "@/lib/demos/nerve-media";
import type { Deliverable } from "@/lib/demos/nerve-media-types";
import { DeliverableDrawer, ShootDrawer } from "../drawers";
import { SubmitReport, SubmitVersion, TaskForm } from "../forms";
import { submitLabel } from "../forms/daily";
import { Hero } from "../Hero";
import { Ic } from "../icons";
import { k, useM } from "../media-context";
import { ReportPill, TaskPill } from "../parts";
import { andList, B, Card, Chip, Empty, Mark, Pill, Ring, Tag } from "../ui";

const priColor = { urgent: "var(--danger)", high: "var(--warn)", normal: "var(--info)", low: "var(--text-3)" };

/** Why a version came back, in the reviewer's own words. */
function SentBack({ x }: { x: Deliverable }) {
  const { d } = useM();
  const v = latest(x);
  return v?.status === "changes" ? <div className={k("dlv-note")}>↩ {shortName(userOf(d, v.reviewer ?? 0).name)} asked for changes to v{v.no}{v.comment && `: ${v.comment}`}</div> : null;
}

function AssignmentCard({ a }: { a: Assignment }) {
  const { d, drawer, modal } = useM();
  const p = projectOf(d, a.project), x = d.deliverables.find((v) => v.id === a.deliverable), s = d.shoots.find((v) => v.id === a.shoot);
  const kit = s ? d.gear.filter((g) => s.gear.includes(g.id) || d.bookings.some((b) => b.shoot === s.id && b.item === g.id && b.status !== "cancelled")) : [];
  const team = x ? delivTeam(x) : [];
  return (
    <div className={k("asg")}>
      <div className={k("asg-top")}><span className={k("pri-dot")} style={{ background: priColor[a.priority] }} title={`${a.priority} priority`} /><Chip cls="wt-badge">{a.icon} {a.label}</Chip><b className={k("asg-title")}>{x ? p?.name : a.title}</b>{x ? <Pill s={delivStatus[x.status]} /> : <Tag tone="neutral" mark="pending">Not started</Tag>}</div>
      <div className={k("asg-meta")}><span><span className={k("code")}>{p?.code}</span> {x ? <span className={k("dlv-name")}>{a.title}</span> : p?.name}</span>
        {a.time && <span title="Scheduled time">◷ {a.time}</span>}
        {x && (a.due < d.today ? <Chip cls="overdue">⚑ Overdue · due {fmt(a.due)}</Chip> : <span>due {fmt(a.due)}</span>)}
        {a.logged && <Chip cls="logged" title="You have logged work on this today">✓ Logged today</Chip>}
        {x && team.length > 1 && <Chip title={team.map((id) => userOf(d, id).name + (id === x.owner ? " (owner)" : "")).join(", ")}>◆ {team.length} on it</Chip>}</div>
      {s && <div className={k("asg-x")}>
        <div className={k("asg-xrow")}><span className={k("asg-k")}>Call</span><b>{s.call}</b><span className={k("mut3")}>wraps {s.end}</span></div>
        <div className={k("asg-xrow")}><span className={k("asg-k")}>Venue</span>{s.place}</div>
        <div className={k("asg-xrow")}><span className={k("asg-k")}>Crew</span>{s.crew.map((id) => shortName(userOf(d, id).name)).join(", ")}</div>
        <div className={k("asg-xrow")}><span className={k("asg-k")}>Kit</span>{kit.length ? kit.map((g) => <Chip key={g.id}>{equipCategory(g.category).icon} {g.make} {g.model}</Chip>) : <span className={k("mut3")}>Nothing booked yet</span>}</div>
      </div>}
      {x && <SentBack x={x} />}
      <div className={k("asg-acts")}><B cls="xs" title="Log work on this with the project filled in" onClick={() => modal(<TaskForm project={a.project} deliverable={a.deliverable ?? undefined} />, "wide")}>✎ Log</B><B cls="xs" onClick={() => drawer(s ? <ShootDrawer id={s.id} /> : <DeliverableDrawer id={a.deliverable!} />)}>Open</B></div>
    </div>
  );
}

function DelivCard({ x, pill, meta, acts }: { x: Deliverable; pill: ReactNode; meta: ReactNode; acts: ReactNode }) {
  const { d, drawer } = useM();
  const open = () => drawer(<DeliverableDrawer id={x.id} />), p = projectOf(d, x.project);
  return (
    <div className={k("dlv")}>
      <div className={k("dlv-top")}><span style={{ fontSize: 14, flex: "0 0 auto" }}>{dtypeOf(x.type).icon}</span><button type="button" className={k("dlv-title")} style={{ textAlign: "left", font: "inherit", fontWeight: 600, fontSize: 13.5 }} onClick={open}>{p?.name}</button>{pill}</div>
      <div className={k("dlv-meta")}><span><span className={k("code")}>{p?.code}</span> <span className={k("dlv-name")}>{x.title}</span></span>{meta}</div>
      <SentBack x={x} />
      <div className={k("dlv-acts")}>{acts}<B cls="xs" onClick={open}>Open</B></div>
    </div>
  );
}

export default function MyDayPage() {
  const { d, me, go, change, modal, say } = useM();
  const [all, setAll] = useState(false);
  const r = reportFor(d, me.id, d.today), tasks = r ? tasksOf(d, r.id) : [], mins = minutesOf(tasks);
  const list = assignments(d, me.id), held = heldBy(d, me.id), prog = dayProgress(d, me.id);
  const mine = d.deliverables.filter((x) => onDeliv(x, me.id) && x.status !== "not_required" && x.status !== "cancelled");
  const landed = (x: Deliverable) => x.status === "delivered" || x.status === "approved";
  const due = mine.filter((x) => !landed(x)).sort((a, b) => a.due.localeCompare(b.due)), done = mine.filter(landed).sort((a, b) => (b.done ?? latest(b)?.reviewed ?? "").localeCompare(a.done ?? latest(a)?.reviewed ?? ""));
  const projects = d.projects.filter((p) => onProject(p, me.id)).sort((a, b) => b.id - a.id);
  const sent = sentIn(r), away = !!leaveOn(d, me.id, d.today), expects = expectsReport(d, me.id, d.today);
  const log = () => modal(<TaskForm />, "wide");
  const deliver = (x: Deliverable) => change((now) => setDeliverable(now, x.id, "delivered"), "Marked delivered", { kind: "complete", what: `delivered “${x.title}”`, project: x.project, before: delivStatus[x.status].l, after: "Delivered" });
  return (
    <>
      <Hero stack title="My Day" tag="Let’s create something great today"
        link={<button type="button" className={k("hero-switch")} onClick={() => go("/media/home")}>Switch to Home overview<Ic n="right" /></button>}
        sub={<>Everything scheduled for you today: {andList([list.length ? <><b>{plural(list.length, "assignment")}</b> in your queue</> : "nothing left in your queue", <><b>{hm(mins)}</b> logged so far</>, ...(due.length ? [<><b>{plural(due.length, "deliverable")}</b> still open</>] : [])])}.</>}
        mid={<Ring size="lg" pct={prog.pct} label="today" title={prog.total ? `${prog.done} of ${prog.total} scheduled items logged today` : `${hm(prog.mins)} logged today`} />}
        actions={<>
          <div className={k("as-row")}><span className={k("as-k")}>Today’s report</span>{away ? <Tag tone="warn" mark="half">On leave</Tag> : r ? <ReportPill r={r} /> : <Tag tone="neutral" mark="pending">Not started</Tag>}</div>
          <B cls="brand-outline" icon="plus" onClick={log}>Log task <span className={k("as-hint")}>≤ 60s</span></B>
          <B cls={sent ? "" : "primary"} disabled={sent} icon={sent ? "check" : "send"} onClick={() => modal(<SubmitReport />, "wide")}>{sent ? "Report submitted" : "Submit report"}</B>
        </>} />
      {!expects && <div className={k("note warn mb4")}><b>No report expected today.</b> {away ? "You have approved leave." : "It is a Sunday or a holiday."} Reminders are suppressed and the day is excluded from consistency metrics.</div>}
      <div className={k("myday-cols")}>
        <div className={k("myday-col")}>
          <Card title="Today’s assignments" actions={<Chip>{list.length}</Chip>} body="flush">{list.map((a) => <AssignmentCard key={a.key} a={a} />)}{!list.length && <Empty pad={26} icon="◎">Nothing scheduled for today. Every kind of work (a shoot, an edit, a meeting) lands here on the day it is scheduled for you.</Empty>}</Card>
          <Card title="Today’s task log" actions={<Chip>{tasks.length} · {hm(mins)}</Chip>} body="flush" foot={<B cls="sm primary block" onClick={log}>＋ Log task <span className={k("mut")} style={{ opacity: 0.7 }}>≤ 60s</span></B>}>
            {tasks.map((t) => {
              const x = d.deliverables.find((v) => v.id === t.deliverable), p = projectOf(d, t.project), edit = () => modal(<TaskForm task={t} />, "wide");
              return <div key={t.id} className={k("list-row")} style={{ cursor: "default" }}><span style={{ fontSize: 15 }}>{taskCategory(t.category).icon}</span><span className={k("lr-main")}><b>{t.text}</b><span><span className={k("code")}>{p?.code}</span> {p?.name}{x && <> · <Chip>◆ {x.title}</Chip></>}</span><span className={k("xsmall mut3")}>Started {t.start} · {hm(t.minutes)} logged{t.quantity ? ` · ${t.quantity}` : ""}</span></span><TaskPill t={t} />{t.status !== "done" ? <B cls="xs" title="Continue logging this task" style={{ flex: "0 0 auto" }} onClick={edit}>▶ Continue</B> : <B cls="xs ghost" aria-label={`Edit ${t.text}`} style={{ flex: "0 0 auto" }} onClick={edit}>✎</B>}</div>;
            })}
            {!tasks.length && <Empty pad={22} icon="✎">Nothing logged yet. Log as you go. End-of-day recall produces fiction.</Empty>}
          </Card>
        </div>
        <div className={k("myday-col")}>
          <Card title="My deliverables" actions={<Chip>{due.length}</Chip>} body="flush">
            {due.slice(0, 8).map((x) => {
              const late = x.due < d.today, v = latest(x), team = delivTeam(x).filter((id) => id !== me.id);
              return <DelivCard key={x.id} x={x} pill={<Pill s={delivStatus[x.status]} />}
                meta={<>{v && <Chip>v{v.no}</Chip>}<span className={k(late ? "st-danger-txt" : "")}>{late && "⚑ "}due {fmt(x.due)}</span>{x.owner !== me.id ? <Chip title={`${userOf(d, x.owner).name} owns it and submits it for review`}>with {shortName(userOf(d, x.owner).name)}</Chip> : team.length > 0 && <Chip title={team.map((id) => userOf(d, id).name).join(", ")}>＋{team.length} on it</Chip>}</>}
                acts={<>{canSubmit(d, x, me) ? <B cls="xs primary" title="A Drive link is required" onClick={() => modal(<SubmitVersion id={x.id} />)}>{submitLabel(x)}</B> : x.status === "in_review" && <Chip title="Any Team Lead or Admin who is not working on it reviews it. You cannot approve your own version.">◔ Awaiting review</Chip>}{dtypeOf(x.type).exempt && x.status === "in_progress" && <B cls="xs" title="This deliverable type is review-exempt. It is delivered without a version review" onClick={() => deliver(x)}>✔ Deliver</B>}</>} />;
            })}
            {!due.length && <Empty pad={20}>Nothing open. Every deliverable you work on has been approved.</Empty>}
          </Card>
          <div className={k("card")}>
            <div className={k("card-head")}><h3>Delivered outputs</h3><div className={k("ca")}><Chip>{done.length}</Chip></div></div>
            <div className={k("card-body flush")}>
              {(all ? done : done.slice(0, 8)).map((x) => { const v = latest(x); return <DelivCard key={x.id} x={x} pill={x.status === "delivered" ? <Pill s={delivStatus.delivered} /> : <Tag tone="success" mark="check">Approved v{v?.no}</Tag>}
                meta={<>{v?.reviewed && <span>approved {fmt(v.reviewed)}{v.reviewer && ` by ${shortName(userOf(d, v.reviewer).name)}`}</span>}{x.done && <span>delivered {fmt(x.done)}</span>}</>}
                acts={<>{canDeliver(d, x, me) && <B cls="xs primary" title="Approved. Mark it delivered once it has gone to whoever asked for it" onClick={() => deliver(x)}>✔ Mark delivered</B>}{v && <B cls="xs" onClick={() => say("This demo does not open Drive.")}>⛁ Drive</B>}</>} />; })}
              {!done.length && <Empty pad={20}>Nothing here yet. A deliverable lands here once a Team Lead approves its latest version.</Empty>}
            </div>
            {done.length > 8 && <button type="button" className={k("card-link")} onClick={() => setAll(!all)}>{all ? "Show the latest 8" : `See all ${done.length}`} <Ic n={all ? "up" : "down"} /></button>}
          </div>
        </div>
        <div className={k("myday-col")}>
          <div className={k("card")}>
            <div className={k("card-head")}><h3>My projects</h3><div className={k("ca")}><Chip>{projects.length}</Chip></div></div>
            <div className={k("card-body flush")}>{projects.slice(0, 6).map((p) => <button key={p.id} type="button" className={k("list-row")} onClick={() => go(`/media/projects/${p.id}`)}><span style={{ fontSize: 15, color: typeOf(p.type).color }}><Mark of={typeOf(p.type).icon} /></span><span className={k("lr-main")}><b>{p.name}</b><span><span className={k("code")}>{p.code}</span> · {typeOf(p.type).name}</span></span><Pill s={projStatus[p.status]} /></button>)}{!projects.length && <Empty pad={20}>No projects assigned to you yet.</Empty>}</div>
            {projects.length > 6 && <button type="button" className={k("card-link")} onClick={() => go("/media/projects")}>See all {plural(projects.length, "project")} <Ic n="right" /></button>}
          </div>
          <Card title="Equipment I hold" actions={<Chip>{held.length}</Chip>} body="flush">{held.map(({ gear: g, move }) => { const late = lateBy(move, d.today); return <button key={g.id} type="button" className={k("list-row")} onClick={() => go(`/media/equipment/${g.tag}`)}><span style={{ fontSize: 15 }}>{equipCategory(g.category).icon}</span><span className={k("lr-main")}><b>{g.make} {g.model}</b><span className={k("code")}>{g.tag}</span></span>{late ? <Tag tone="danger" mark="flag">{late}d overdue</Tag> : <Chip>Due {fmt(move.due)}</Chip>}</button>; })}{!held.length && <Empty pad={20}>Nothing checked out to you.</Empty>}</Card>
        </div>
      </div>
    </>
  );
}
