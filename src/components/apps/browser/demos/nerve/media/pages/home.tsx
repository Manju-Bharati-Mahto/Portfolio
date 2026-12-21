"use client";

import { useState, type CSSProperties } from "react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { activeStatuses, dayProgress, gearSummary, liveDeliverables, monthOf, overdue, pendingToday, plural, projectProgress, shortDate, stillOpen, toMin, typeOf, visibleProjects, waitingReviews, teamOf } from "@/lib/demos/nerve-media";
import { projStatus, projectTypes } from "@/lib/demos/nerve-media-config";
import type { Project } from "@/lib/demos/nerve-media-types";
import { ExportForm, TaskForm } from "../forms";
import { Hero } from "../Hero";
import { Ic } from "../icons";
import { k, useM } from "../media-context";
import { andList, AvStack, B, Bar, Dialog, Mark, MenuB, Pill, Switch } from "../ui";
import { TeamStatus } from "./home/team-status";
import { Activity, Approvals, Attention, Availability, Contributors, GearDue, Heat, NextDays, PendingReports, Summary, UpcomingShoots, Velocity } from "./home/widgets";

const widgets = ["overview", "projects", "charts", "activity", "attention", "contributors", "availability", "pending", "equipment", "summary", "heatmap"] as const;
type Widget = (typeof widgets)[number];
// Kept while the page is open, as a person's own choice
let hidden: Widget[] = [];

export default function HomePage() {
  const { d, me, go, modal } = useM();
  const [off, setOff] = useState(hidden);
  const show = (w: Widget) => !off.includes(w);
  const crew = me.role === "employee";
  const mine = <T extends { owner: number; team: number[] }>(list: T[]) => (crew ? list.filter((x) => x.owner === me.id || x.team.includes(me.id)) : list);
  const shoots = d.shoots.filter((s) => s.date === d.today && s.status !== "cancelled" && (!crew || s.crew.includes(me.id)));
  const late = mine(overdue(d)), due = mine(d.deliverables.filter((x) => stillOpen(x) && x.due >= d.today && x.due <= addDays(d.today, 7)));
  const active = visibleProjects(d, me).filter((p) => activeStatuses.includes(p.status)), before = visibleProjects(d, me).filter((p) => p.start < addDays(d.today, -30) && ["planning", "in_production", "in_review"].includes(p.status)).length;
  const inProd = active.filter((p) => p.status === "in_production" || p.status === "in_review").length, change = active.length - before;
  const reviews = waitingReviews(d, me).length, gear = gearSummary(d), pct = Math.round((gear.out / gear.total) * 100), prog = dayProgress(d, me.id);
  const split = Object.entries((late.length ? late : due).reduce<Record<string, number>>((n, x) => { const t = teamOf(d, x.owner)?.name.replace(/\s+team$/i, "") ?? "no team"; n[t] = (n[t] ?? 0) + 1; return n; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, n]) => `${n} ${t}`).join(" • ");
  const now = new Date(), min = now.getHours() * 60 + now.getMinutes(), live = shoots.filter((s) => toMin(s.call) <= min && toMin(s.end) > min).length;
  const n = (count: number, one: string, many?: string) => <b>{plural(count, one, many)}</b>;
  const bits = [
    ...(late.length ? [<>{n(late.length, "overdue deliverable")} {late.length === 1 ? "needs" : "need"} a decision</>] : []),
    ...(reviews ? [<>{n(reviews, "version")} {reviews === 1 ? "awaits" : "await"} review</>] : []),
    ...(due.length ? [<>{n(due.length, "deliverable")} {due.length === 1 ? "is" : "are"} due this week</>] : []),
  ].slice(0, 2);
  const field = shoots.length ? <>{n(shoots.length, "shoot")} {shoots.length === 1 ? "is" : "are"} on today’s call sheet</> : <>nothing is scheduled in the field</>;
  const pending = pendingToday(d, me);

  return (
    <>
      <Hero
        link={<button type="button" className={k("hero-switch")} onClick={() => go("/media/my-day")}>Switch to My Day view ({prog.pct}% logged)<Ic n="right" /></button>}
        sub={<>{crew ? "Here is your day at a glance." : "Here is what is happening across the Media Crew today."} Right now, {andList([...(bits.length ? bits : [<>nothing is waiting on a decision</>]), field])}.</>}
        actions={<>
          <MenuB rows={() => [0, -1, -2].map((m) => ({ label: monthOf(addDays(`${d.today.slice(0, 8)}15`, m * 30)), on: m === 0, run: () => go(crew ? "/media/performance" : "/media/analytics") }))}><Ic n="calendar" /> {monthOf(d.today).replace("'", " 20")} <Ic n="down" /></MenuB>
          <B cls="brand-outline" icon="plus" onClick={() => modal(<TaskForm />, "wide")}>Log Task (≤60s)</B>
          <B cls="primary" icon="download" onClick={() => modal(<ExportForm what={crew ? "my report" : "the monthly pack"} rows={crew ? d.reports.filter((r) => r.user === me.id).length : d.reports.length} />)}>{crew ? "Download my report" : "Download Report"}</B>
        </>} />

      {show("overview") && (
        <div className={k("grid g4 sec")}>
          <Tile to="/media/projects" icon="folder" label="Active Projects" sub={crew ? "your ongoing work" : "ongoing production"} value={active.length} pill={<span className={k(`hs-pill ${change > 0 ? "up" : change < 0 ? "dn" : ""}`)}><Ic n={change < 0 ? "down" : "up"} /> {change > 0 ? "+" : ""}{change} vs {monthOf(addDays(d.today, -30)).split(" ")[0]}</span>} foot={<><span>{inProd} in production</span><b className={k("hs-tag")}>{active.length - inProd} pre-production</b></>} />
          <Tile to="/media/calendar" icon="video" tint="violet" label="Shoots Today" sub="scheduled in the field" value={shoots.length} pill={shoots.length ? <span className={k("hs-pill info")}>{live ? `${live} live` : "Scheduled"}</span> : <span className={k("hs-pill")}>Standby</span>} foot={shoots.length ? <><span>{shoots[0].title}{shoots.length > 1 ? ` +${shoots.length - 1}` : ""}</span><span className={k("hs-go")}>Call sheet ›</span></> : <><span className={k("hs-mute")}>Nothing in the field today</span><span className={k("hs-go")}>Calendar ›</span></>} />
          {late.length
            ? <Tile to="/media/pipeline" icon="file" tint="red" tone="alert" label="Overdue deliverables" sub={`${due.length || "no"} more due in 7 days`} value={late.length} foot={<><span>{split}</span><span className={k("hs-go")}>Resolve queue ›</span></>} />
            : <Tile to="/media/pipeline" icon="file" tint="amber" label="Deliverables Due" sub="due in the next 7 days" value={due.length} pill={<span className={k("hs-pill up")}><Ic n="check" /> none overdue</span>} foot={<><span>{split || "Nothing due this week"}</span><span className={k("hs-go")}>Resolve queue ›</span></>} />}
          <Tile to="/media/equipment" icon="camera" tint="sky" label="Equipment Out" sub={`${gear.available} available in studio`} value={<>{gear.out}<small>/{gear.total}</small></>} pill={<span className={k("hs-pill info")}>{pct}% in custody</span>} foot={<><span className={k("hs-meter")}><Bar pct={pct} cls="sky" /></span><span className={k("hs-go")}>{gear.overdue ? `${gear.overdue} overdue · ` : ""}Locker ›</span></>} />
        </div>
      )}
      {show("projects") && <ActiveProjects list={active} />}
      {!crew && <TeamStatus />}
      <div className={k("grid g21 sec")}>{show("charts") && <Velocity />}{show("activity") && <Activity />}</div>
      <div className={k("grid g2 sec")}><UpcomingShoots />{(me.role === "admin" || me.role === "team_lead") && <Approvals />}</div>
      <div className={k("grid g21 sec")}>
        <div className={k("fc")} style={{ gap: 20 }}>{show("attention") && <Attention late={late} />}{show("contributors") && <Contributors />}</div>
        <div className={k("fc")} style={{ gap: 20 }}>{show("availability") && !crew && <Availability />}{show("pending") && !crew && <PendingReports ids={pending} />}{show("equipment") && <GearDue />}</div>
      </div>
      {show("summary") && <Summary />}
      {show("heatmap") && <div className={k("grid g2 sec")}><Heat /><NextDays /></div>}
      <div className={k("f gap2 wrap")} style={{ marginTop: 8 }}><B cls="sm" icon="settings" onClick={() => modal(<Configure start={off} done={(list) => { hidden = list; setOff(list); }} />)}>Configure widgets</B><span className={k("small mut3")} style={{ alignSelf: "center" }}>Widget visibility and order are configurable per role by Admin, and per user individually.</span></div>
    </>
  );
}

function Configure({ start, done }: { start: Widget[]; done: (off: Widget[]) => void }) {
  const { closeModal } = useM();
  const [off, setOff] = useState(start);
  return (
    <Dialog plain title="Configure widgets" sub="Admin sets show/hide and order per role; each user can reorder their own." foot={<B cls="primary" onClick={() => { done(off); closeModal(); }}>Done</B>}>
      {widgets.map((w) => <div key={w} className={k("switch-row")}><div className={k("sr-txt")}><b>{w[0].toUpperCase() + w.slice(1)}</b></div><Switch label={w} on={!off.includes(w)} set={(on) => setOff(on ? off.filter((x) => x !== w) : [...off, w])} /></div>)}
    </Dialog>
  );
}

interface TileProps { to: string; icon: string; tint?: string; tone?: string; label: string; sub: string; value: React.ReactNode; pill?: React.ReactNode; foot: React.ReactNode }
function Tile({ to, icon, tint = "", tone = "", label, sub, value, pill, foot }: TileProps) {
  const { go } = useM();
  return <button type="button" className={k(`stat hs ${tone}`)} onClick={() => go(to)}><span className={k("hs-row")}><span className={k(`stat-ico ${tint}`)}><Ic n={icon} /></span><span className={k("hs-txt")}><span className={k("stat-label")}>{label}</span><span className={k("hs-sub")}>{sub}</span></span><span className={k("hs-num")}><span className={k("stat-val")}>{value}</span>{pill}</span></span><span className={k("hs-foot")}>{foot}</span></button>;
}

function ActiveProjects({ list }: { list: Project[] }) {
  const { me, go } = useM();
  const [type, setType] = useState(0);
  const shown = list.filter((p) => !type || p.type === type).sort((a, b) => a.end.localeCompare(b.end)).slice(0, 4);
  return (
    <section className={k("sec")}>
      <div className={k("sec-row")}><div><h2 className={k("sec-title")}>Active Projects &amp; Workspaces</h2><div className={k("sec-sub")}>{me.role === "employee" ? "Projects you are on." : "Closest deadlines first."} Progress is measured by deliverables, not tasks.</div></div>
        <div className={k("sec-row-acts")}><MenuB cls="btn sm" rows={() => [{ label: "All types", on: !type, run: () => setType(0) }, ...projectTypes.map((t) => ({ label: t.name, icon: t.icon, on: type === t.id, run: () => setType(t.id) }))]}><Ic n="filter" /> {type ? typeOf(type).name : "All types"} <Ic n="down" /></MenuB><button type="button" className={k("sec-link")} onClick={() => go("/media/projects")}>View all {plural(list.length, "project")} <Ic n="arrow" /></button></div></div>
      {shown.length ? <div className={k("grid g4 hp-grid")}>{shown.map((p) => <FolderCard key={p.id} p={p} />)}</div> : <div className={k("card")}><div className={k("empty")} style={{ padding: 28 }}><div className={k("e-ico")}><Ic n="folder" /></div><p>{type ? "No active projects of this type." : "No active projects right now."}</p></div></div>}
    </section>
  );
}
export function FolderCard({ p }: { p: Project }) {
  const { d, go } = useM();
  const t = typeOf(p.type), pct = projectProgress(d, p.id), list = liveDeliverables(d, p.id), done = list.filter((x) => x.status === "approved" || x.status === "delivered").length, left = daysBetween(d.today, p.end);
  const tone = ({ planning: "var(--fill-violet)", approved: "var(--fill-green)", in_review: "var(--fill-amber)" } as Record<string, string>)[p.status] ?? "var(--fill-brand)";
  return (
    <button type="button" className={k("pcard")} title={`Open ${p.name}`} onClick={() => go(`/media/projects/${p.id}`)}>
      <span className={k("pc-top")}><span className={k("pc-ico")} style={{ "--pc": t.color } as CSSProperties}><Mark of={t.icon} /></span><Pill s={projStatus[p.status]} /></span>
      <span className={k("pc-title")}>{p.name}</span><span className={k("pc-meta")}><span className={k("code")}>{p.code}</span> • {t.name}</span>
      <span className={k("pc-prog")}><span className={k("pc-pl")}><span>{done}/{list.length} deliverables ready</span><b>{pct}%</b></span><span className={k("pc-bar")} role="img" aria-label={`${pct}% weighted progress`}><i style={{ width: `${pct}%`, background: tone }} /></span>
        <span className={k("pc-foot")}><AvStack ids={p.crew.map((c) => c.user)} max={3} cls="xs" /><span className={k(`pc-due ${left < 0 ? "late" : ""}`)}>{left < 0 ? `${-left}d overdue` : `Due ${shortDate(p.end)}`}</span></span></span>
    </button>
  );
}
