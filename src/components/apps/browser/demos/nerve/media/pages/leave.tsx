"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { decideLeave, tell } from "@/lib/demos/nerve-media-actions";
import { dayTypes, leaveStatus, leaveTypes } from "@/lib/demos/nerve-media-config";
import { addMonths, can, fmt, leaveClashes, leaveDays, leaveOn, leaveQueue, monthOf, plural, presence, projectOf, shortName, teamIds, userOf, weekday } from "@/lib/demos/nerve-media";
import type { Leave } from "@/lib/demos/nerve-media-types";
import { ShootDrawer } from "../drawers";
import { LeaveForm } from "../forms";
import { Ic } from "../icons";
import { k, useM, useTab } from "../media-context";
import { MonthGrid } from "../MonthGrid";
import { andList, Av, B, Card, Chip, Confirm, Dialog, Empty, Field, Kpi, Live, PageHero, Pill, TableWrap, Tabs, Tag } from "../ui";

const typeName = (id: number) => leaveTypes.find((t) => t.id === id)?.name ?? "Leave";
type Tab = "approvals" | "mine" | "calendar";
export default function LeavePage() {
  const { d, me, modal } = useM();
  const decides = can(me, "leave.approve");
  const [tab, setTab] = useTab<Tab>(decides ? ["approvals", "mine", "calendar"] : ["mine", "calendar"]);
  const scope = teamIds(d, me), away = scope.filter((id) => leaveOn(d, id, d.today)).length, own = d.leaves.filter((l) => l.user === me.id);
  const queue = decides ? leaveQueue(d, me) : own.filter((l) => l.status === "pending"), pending = queue.length;
  const soon = d.leaves.filter((l) => l.status === "approved" && l.from > d.today && l.from <= addDays(d.today, 7) && scope.includes(l.user)).length;
  const clashes = queue.filter((l) => { const c = leaveClashes(d, l); return c.shoots.length || c.due.length; }).length, first = decides ? "approvals" : "mine";
  return (
    <>
      <PageHero icon="umbrella" group="Planning" title="Leave" tag="Rest is part of the work"
        live={decides && pending ? <Live tone="warn">{pending} waiting for your decision</Live> : away ? <Live tone="info">{away} away today</Live> : <Live still>Everyone in today</Live>}
        sub={<>Who’s away, who’s applied and who is covering: {andList([<><b>{away}</b> away today</>, <><b>{pending}</b> {decides ? "awaiting your decision" : "of yours pending"}</>, <><b>{soon}</b> starting in the next 7 days</>])}.</>}
        actions={<B cls="primary" icon="plus" onClick={() => modal(<LeaveForm />)}>Request leave</B>}
        kpis={[<Kpi key="a" label="Away today" value={away} meta={decides ? "in your team" : "you"} onClick={() => setTab("calendar")} />, <Kpi key="b" label={decides ? "Awaiting decision" : "My pending"} value={pending} tone={decides && pending ? "alert" : ""} onClick={() => setTab(first)} />, <Kpi key="c" label="Starting this week" value={soon} meta="approved, next 7 days" onClick={() => setTab("calendar")} />, <Kpi key="d" label="Clash with work" value={clashes} tone={clashes ? "alert" : ""} meta="pending, over a shoot or deadline" onClick={() => setTab(first)} />, <Kpi key="e" label="My requests" value={own.length} meta="all time" onClick={() => setTab("mine")} />]} />
      <Tabs on={tab} set={setTab} tabs={[...(decides ? [{ key: "approvals" as const, label: "Approvals", count: pending }] : []), { key: "mine", label: "My leave", count: own.length }, { key: "calendar", label: "Leave calendar" }]} />
      {tab === "approvals" ? <Approvals list={queue} /> : tab === "mine" ? <Mine list={own} /> : <LeaveCalendar scope={decides ? scope : [me.id]} />}
    </>
  );
}

function Approvals({ list }: { list: Leave[] }) {
  const { d, me, go, change, modal } = useM();
  if (!list.length) return <Empty icon="✔" title="No pending requests">Nothing waiting on you. This queue covers every user, including Team Leads.</Empty>;
  const decide = (l: Leave, ok: boolean, remark = "") => change((now) => decideLeave(now, me, l.id, ok, remark), `Leave ${ok ? "approved" : "rejected"}. ${userOf(d, l.user).name.split(" ")[0]} has been told.`, { kind: ok ? "approve" : "other", what: `${ok ? "approved" : "rejected"} ${userOf(d, l.user).name}’s leave`, before: "Pending", after: ok ? "Approved" : "Rejected" });
  return <>{list.map((l) => {
    const c = leaveClashes(d, l), n = leaveDays(l), u = userOf(d, l.user), p = l.project ? projectOf(d, l.project) : null, hits = c.shoots.length + c.due.length;
    const free = c.shoots[0] ? d.users.filter((x) => x.active && x.role !== "admin" && x.id !== u.id && x.skills.some((s) => u.skills.includes(s)) && presence(d, x.id, c.shoots[0].date) === "present").slice(0, 3) : [];
    return (
      <Card key={l.id} cls="mb4" title={<span className={k("f ac gap3")} style={{ fontWeight: 400 }}><Av id={l.user} /><span><b>{u.name}</b> {u.role === "team_lead" && <Chip>Team Lead · escalated to Admin</Chip>}<span className={k("t-sub")} style={{ display: "block" }}>{typeName(l.type)} · {fmt(l.from)} → {fmt(l.to)} · {plural(n, "day")} · {dayTypes[l.day]}</span></span></span>}
        actions={hits ? <Tag tone="warn" mark="alert">{plural(hits, "conflict")}</Tag> : <Tag tone="success" mark="check">No conflicts</Tag>}>
        <div className={k("small mut mb3")}>{l.reason}</div>
        {p && <div className={k("note mb3")}><b>Affected project</b><br />◆ <button type="button" style={{ font: "inherit", color: "var(--link, var(--brand))" }} onClick={() => go(`/media/projects/${p.id}`)}>{p.name}</button></div>}
        {l.cover && <div className={k("small mb3")}><b>Requested replacement:</b> <Av id={l.cover} cls="xs" /> {userOf(d, l.cover).name}</div>}
        {l.remark && <div className={k("small mut mb3")}><b>Remarks:</b> {l.remark}</div>}
        {c.shoots.length > 0 && <div className={k("note warn mb3")}><b>Shoot conflicts</b>{c.shoots.map((s) => <div key={s.id}>◉ {s.title} — {fmt(s.date)}, {s.place}</div>)}<div className={k("mt2 f gap2 wrap")}><span className={k("small")}>Suggested same-skill replacements:</span>{free.map((x) => <button key={x.id} type="button" className={k(`chip ${l.cover === x.id ? "" : "sel"}`)} aria-pressed={l.cover === x.id} onClick={() => { const ids = c.shoots.map((s) => s.id); change((now) => ({ leaves: now.leaves.map((y) => (y.id === l.id ? { ...y, cover: x.id } : y)), shoots: now.shoots.map((s) => (ids.includes(s.id) ? { ...s, crew: [...new Set([...s.crew.filter((y) => y !== l.user), x.id])] } : s)), ...tell(now, me.id, [x.id], { title: "You are on a shoot", body: `You cover for ${u.name} on ${c.shoots[0].title}.`, icon: "video", go: "/media/calendar" }) }), `${x.name} takes over the shoot.`, { kind: "other", what: `put ${x.name} on “${c.shoots[0].title}” for ${u.name}`, project: c.shoots[0].project }); }}><Av id={x.id} cls="xs" /> {shortName(x.name)}</button>)}{!free.length && <span className={k("small mut3")}>nobody free that day</span>}</div></div>}
        {c.due.length > 0 && <div className={k("note danger mb3")}><b>Deliverable deadlines inside the window</b>{c.due.map((x) => <div key={x.id}>◆ {x.title}, due {fmt(x.due)}</div>)}</div>}
        <div className={k("f gap2 wrap")}><B cls="primary" onClick={() => decide(l, true)}>Approve</B><B onClick={() => modal(<Confirm title="Reject leave" sub={`${u.name} · ${fmt(l.from)} → ${fmt(l.to)}`} yes="Reject request" danger ask="Reason, shown to them" run={(why) => decide(l, false, why)} />)}>Reject</B><B onClick={() => modal(<Remark l={l} />)}>Add comment</B><span className={k("small mut3 ml-auto")}>Approving never reassigns a shoot silently; pick a replacement above.</span></div>
      </Card>
    );
  })}</>;
}
function Remark({ l }: { l: Leave }) {
  const { me, change, closeModal } = useM();
  const [text, setText] = useState(l.remark ?? "");
  return <Dialog title="Add comment" sub="The person sees this on their request." foot={<B cls="primary" disabled={!text.trim()} onClick={() => { change((now) => ({ leaves: now.leaves.map((x) => (x.id === l.id ? { ...x, remark: text.trim() } : x)), ...tell(now, me.id, [l.user], { title: "Comment on your leave request", body: text.trim(), icon: "umbrella", go: "/media/leave?tab=mine" }) }), "Comment added"); closeModal(); }}>Add comment</B>}><Field label="Comment" need><textarea className={k("inp")} value={text} onChange={(e) => setText(e.target.value)} /></Field></Dialog>;
}

function Mine({ list }: { list: Leave[] }) {
  const { d, change, modal } = useM();
  return (
    <Card body="flush"><TableWrap label="My leave" head={<><th>Type</th><th>Duration</th><th>Dates</th><th className={k("num")}>Days</th><th>Reason</th><th>Status</th><th>Decision</th><th><span className={k("sr-only")}>Actions</span></th></>}>
      {[...list].sort((a, b) => b.from.localeCompare(a.from)).map((l) => <tr key={l.id}><td className={k("t-main")}>{typeName(l.type)}</td><td className={k("small")}>{dayTypes[l.day]}</td><td className={k("small")}>{fmt(l.from)} → {fmt(l.to)}</td><td className={k("num")}>{leaveDays(l)}</td><td className={k("small mut")}>{l.reason}</td><td><Pill s={leaveStatus[l.status]} /></td><td className={k("small")}>{l.decidedBy ? userOf(d, l.decidedBy).name.split(" ")[0] : "—"}{l.remark && <div className={k("t-sub")}>{l.remark}</div>}</td>
        <td className={k("num nowrap")}>{l.status === "pending" && <><B cls="xs" onClick={() => modal(<LeaveForm edit={l.id} />)}>Edit</B> <B cls="xs" onClick={() => change((now) => ({ leaves: now.leaves.map((x) => (x.id === l.id ? { ...x, status: "cancelled" } : x)) }), "Leave request cancelled.", { kind: "other", what: "cancelled a leave request" })}>Cancel</B></>}</td></tr>)}
      {!list.length && <tr><td colSpan={8} className={k("tbl-empty")}>No leave requests.</td></tr>}
    </TableWrap></Card>
  );
}

const legend: [string, string | null, string][] = [["Present", null, "·"], ["Approved leave", "var(--cat-6)", "◐"], ["Half day", "var(--cat-2)", "◑"], ["Pending leave", "var(--warn)", "◔"], ["Rejected leave", "var(--danger)", "✕"], ["Holiday", "var(--cat-3)", "★"], ["Week off", "var(--text-3)", "○"]];
/** The month buttons both calendars use. */
export function MonthButtons({ month, set }: { month: string; set: (month: string) => void }) {
  const { d } = useM();
  return <div className={k("btn-group")} role="group" aria-label="Month"><button type="button" aria-label="Previous month" onClick={() => set(addMonths(month, -1))}><Ic n="left" /></button><button type="button" title="Back to this month" onClick={() => set(addMonths(d.today, 0))}>{monthOf(month)}</button><button type="button" aria-label="Next month" onClick={() => set(addMonths(month, 1))}><Ic n="right" /></button></div>;
}
function LeaveCalendar({ scope }: { scope: number[] }) {
  const { d, drawer } = useM();
  const [month, setMonth] = useState(addMonths(d.today, 0));
  return (
    <Card title={monthOf(month)} actions={<MonthButtons month={month} set={setMonth} />} body="flush" foot={<div className={k("small mut f gap3 wrap")}>{legend.map(([l, c, i]) => <span key={l}><span style={{ color: c ?? undefined }}>{i}</span> {l}</span>)}</div>}>
      <MonthGrid month={month} events={(day) => [
        ...(weekday(day) === 0 ? [{ c: "var(--text-3)", t: "○ Week off" }] : []),
        ...d.holidays.filter((h) => h.date === day).map((h) => ({ c: "var(--cat-3)", t: `★ ${h.name}` })),
        ...d.leaves.filter((l) => day >= l.from && day <= l.to && scope.includes(l.user) && l.status !== "cancelled").map((l) => { const n = userOf(d, l.user).name; return l.status === "approved" ? (l.day === "full" ? { c: "var(--cat-6)", t: `◐ ${n}` } : { c: "var(--cat-2)", t: `◑ Half day: ${n}` }) : l.status === "pending" ? { c: "var(--warn)", t: `◔ Pending: ${n}` } : { c: "var(--danger)", t: `✕ Rejected: ${n}` }; }),
        ...d.shoots.filter((s) => s.date === day && s.status !== "cancelled" && (scope.length > 1 || s.crew.includes(scope[0]))).slice(0, 2).map((s) => ({ c: "var(--info)", t: `◉ ${s.title}`, open: () => drawer(<ShootDrawer id={s.id} />) })),
      ]} />
    </Card>
  );
}
