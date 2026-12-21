"use client";

import { reportStatus, taskCategories } from "@/lib/demos/nerve-media-config";
import { dtypeOf, fmt, fmtLong, hm, minutesOf, plural, projectOf, rel, tasksOf, taskCategory, toMin, toTime, typeOf, userOf, type Assignment, type employeeToday } from "@/lib/demos/nerve-media";
import type { Report, Task } from "@/lib/demos/nerve-media-types";
import { DeliverableDrawer, ShootDrawer } from "./drawers";
import { SubmitReport, TaskForm } from "./forms";
import { k, useM } from "./media-context";
import { B, Chip, Empty, opens, Pill, Pri, Tag } from "./ui";

/** Parts more than one page shows. */
const live = { leave: ["warn", "umbrella", "On leave"], reported: ["success", "check", "Reported"], working: ["info", "play", "Working"], idle: ["warn", "clock", "Nothing logged"], offline: ["neutral", "pending", "No activity"] } as const;
export const LivePill = ({ s }: { s: ReturnType<typeof employeeToday>["status"] }) => <Tag tone={live[s][0]} mark={live[s][1]}>{live[s][2]}</Tag>;
export const ReportPill = ({ r }: { r: Report }) => <Pill s={reportStatus[r.edited && r.status === "submitted" ? "edited" : r.status]} />;
export const TaskPill = ({ t }: { t: Task }) => t.status === "blocked" ? <Tag tone="danger" mark="pause">Blocked</Tag> : t.status === "in_progress" ? <Tag tone="info" mark="play">In progress</Tag> : <Tag tone="success" mark="check">Done</Tag>;
/** 09:00 to 11:00 as the app writes it */
export const spanOf = (t: Task) => `${t.start}–${toTime(toMin(t.start) + t.minutes)}`;

export function TaskRow({ t }: { t: Task }) {
  const { d } = useM();
  const p = projectOf(d, t.project);
  return (
    <div className={k("list-row")} style={{ cursor: "default" }}><span style={{ fontSize: 15 }}>{taskCategory(t.category).icon}</span>
      <span className={k("lr-main")}><b>{t.text}</b><span><span className={k("code")}>{p?.code}</span> {p?.name} · {hm(t.minutes)}</span>{t.blocker && <span className={k("xsmall")} style={{ color: "var(--danger)" }}>⚠ {t.blocker}</span>}</span><TaskPill t={t} /></div>
  );
}
/** One thing to do today. Opens its deliverable or its shoot. */
export function AssignmentRow({ a, log = true }: { a: Assignment; log?: boolean }) {
  const { d, drawer, modal } = useM();
  const late = a.due < d.today;
  return (
    <div className={k("list-row")} {...opens(() => drawer(a.shoot ? <ShootDrawer id={a.shoot} /> : <DeliverableDrawer id={a.deliverable!} />))} aria-label={`Open ${a.title}`}>
      <span style={{ fontSize: 15 }}>{a.icon}</span>
      <span className={k("lr-main")}><b>{projectOf(d, a.project)?.name}</b><span>{a.title} · {a.time || <span style={late ? { color: "var(--danger)", fontWeight: 600 } : undefined}>due {rel(a.due, d.today)}</span>}</span></span>
      <Pri p={a.priority} />
      {a.logged ? <Tag tone="success" mark="check">Logged</Tag> : log ? <B cls="xs" onClick={() => modal(<TaskForm project={a.project} deliverable={a.deliverable ?? undefined} />, "wide")}>Log</B> : <Tag tone="neutral" mark="pending">Not logged</Tag>}
    </div>
  );
}

/** A whole daily report. `editable` adds the task and submit buttons. */
export function ReportCard({ r, editable, flat }: { r: Report; editable?: boolean; flat?: boolean }) {
  const { d, go, modal, closeDrawer } = useM();
  const tasks = tasksOf(d, r.id).sort((a, b) => a.start.localeCompare(b.start)), total = minutesOf(tasks);
  const per = new Map<number, number>();
  for (const t of tasks) per.set(t.project, (per.get(t.project) ?? 0) + t.minutes);
  const open = (id: number) => { closeDrawer(); go(`/media/projects/${id}`); };
  return (
    <div className={k(`card ${flat ? "" : "mb4"}`)}>
      <div className={k("card-head")}><h3>{fmtLong(r.date)}</h3><ReportPill r={r} /><div className={k("ca")}><Chip>{plural(tasks.length, "task")}</Chip><Chip>{hm(total)}</Chip>{editable && r.date === d.today && <B cls="xs" onClick={() => modal(<TaskForm />, "wide")}>＋ Task</B>}</div></div>
      <div className={k("card-body")}>
        {r.edited && r.status === "submitted" && <div className={k("note warn mb4")}><b>Edited after submission, back with the reviewer.</b> The previous approval was invalidated. This report will not auto-approve. A Team Lead must review it again.</div>}
        {r.status === "flagged" && <div className={k("note danger mb4")}><b>Flagged for review.</b> {r.flag}<br /><span className={k("small")}>Auto-approval is blocked until a Team Lead acts.</span></div>}
        {r.status === "returned" && <div className={k("note warn mb4")}><b>Returned for edit.</b> {r.comment ?? "See the reviewer’s comment."} Reopen, fix and resubmit.</div>}
        {r.status === "submitted" && !r.edited && <div className={k("note info mb4")}><b>Auto-approves 48h after submission</b> unless flagged. No one needs to rubber-stamp it.</div>}
        {editable && ["submitted", "approved", "auto_approved", "flagged"].includes(r.status) && !r.edited && <div className={k("note mb4 small")}><b>Already submitted.</b> Editing any task sends this report back to your Team Lead for re-review.</div>}
        {tasks.length ? (
          <div className={k("day-tl")}>{tasks.map((t) => (
            <div key={t.id} className={k("day-slot")}><div className={k("day-time")}>{t.start}<br /><span className={k("mut3")}>{toTime(toMin(t.start) + t.minutes)}</span></div>
              <div className={k(`day-block ${t.status === "blocked" ? "blocked" : t.status === "in_progress" ? "progress" : ""}`)}>
                <div className={k("between")}><b className={k("small")}>{t.text}</b><span className={k("f gap2 ac")}>{t.quantity && <Chip>{t.quantity}</Chip>}<Chip>{hm(t.minutes)}</Chip>{editable && <B cls="xs ghost" aria-label={`Edit ${t.text}`} onClick={() => modal(<TaskForm task={t} />, "wide")}>✎</B>}</span></div>
                <div className={k("small mut mt1")}>{taskCategory(t.category).icon} {taskCategory(t.category).name} · <button type="button" style={{ color: "var(--link, var(--brand))", font: "inherit" }} onClick={() => open(t.project)}>{projectOf(d, t.project)?.name}</button>{t.deliverable && <> · <Chip>◆ {d.deliverables.find((x) => x.id === t.deliverable)?.title}</Chip></>}</div>
                {t.blocker && <div className={k("small mt2")} style={{ color: "var(--danger)" }}>‖ {t.blocker}</div>}
              </div></div>
          ))}</div>
        ) : <Empty pad={26}>No tasks on this report.</Empty>}
        {per.size > 0 && <><div className={k("divider")} /><div className={k("small b mb2")}>Per-project subtotals</div><div className={k("f wrap gap2")}>{[...per].map(([id, m]) => { const p = projectOf(d, id); return <Chip key={id}><span className={k("dot")} style={{ background: typeOf(p?.type ?? 8).color }} />{p?.name} · {hm(m)}</Chip>; })}</div></>}
        {r.note && <div className={k("note mt4")}><b>Note:</b> {r.note}</div>}
      </div>
      {editable && (r.status === "draft" || r.status === "returned") && r.date === d.today && <div className={k("card-foot")}><B cls="primary sm" onClick={() => modal(<SubmitReport />, "wide")}>Review &amp; submit</B><span className={k("small mut3")}>Total {hm(total)} · {plural(tasks.length, "task")}</span></div>}
    </div>
  );
}
/** "Edited Photos · Photos — Edited", without saying the type twice */
export const typeLine = (title: string, type: number) => (title === dtypeOf(type).name ? "" : dtypeOf(type).name);
export const nameAndDay = (d: Parameters<typeof userOf>[0], user: number, day: string) => `${userOf(d, user).name} · ${fmt(day)}`;
export const categoryCount = taskCategories.length;
