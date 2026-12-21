"use client";

import { useState, type CSSProperties } from "react";
import { addDays } from "@/lib/demos/dates";
import { dayOf } from "@/lib/demos/nerve-media-actions";
import { delivStatus, projStatus } from "@/lib/demos/nerve-media-config";
import { addMonths, fmt, fmtLong, liveDeliverables, MONTHS_LONG, plural, projectOf, rel, toMin, typeOf, userOf } from "@/lib/demos/nerve-media";
import type { Project, Shoot } from "@/lib/demos/nerve-media-types";
import { ShootDrawer } from "../../drawers";
import { Ic } from "../../icons";
import { k, useM } from "../../media-context";
import { MonthGrid } from "../../MonthGrid";
import { B, Dialog, Pill, Pri, useNow } from "../../ui";

const H = 48;
const clock = (m: number) => { const h = Math.floor(m / 60) % 24, r = m % 60; return `${h % 12 || 12}${r ? `:${String(r).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`; };
const dayLabel = (p: Project, day: string) => { const x = dayOf(p, day); return x && x.total > 1 ? `Day ${x.n} of ${x.total}` : ""; };

/** Projects as bands across the days with their shoots, and any day hour by hour. */
export function ProjectCalendar({ list }: { list: Project[] }) {
  const { d, modal } = useM();
  const [month, setMonth] = useState(addMonths(d.today, 0));
  const [day, setDay] = useState<string | null>(null);
  const ids = new Set(list.map((p) => p.id)), shootsOn = (x: string) => d.shoots.filter((s) => s.date === x && s.status !== "cancelled" && ids.has(s.project));
  const running = (x: string) => list.filter((p) => p.status !== "cancelled" && dayOf(p, x)).sort((a, b) => a.start.localeCompare(b.start));
  const project = (p: Project, x: string) => modal(<ProjectCard p={p} day={x} />, "small"), shoot = (s: Shoot) => modal(<ShootCard s={s} />, "small");
  if (day) return <DayView {...{ day, setDay, running: running(day), shoots: shootsOn(day), project, shoot }} />;
  return (
    <>
      <div className={k("pcal-bar")}><div className={k("btn-group")}><button type="button" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><Ic n="left" /></button><button type="button" onClick={() => setMonth(addMonths(d.today, 0))}>Today</button><button type="button" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><Ic n="right" /></button></div><b>{MONTHS_LONG[Number(month.slice(5, 7)) - 1]} {month.slice(0, 4)}</b><span className={k("xsmall mut3 hide-m")}>Click a date to see that day hour by hour</span></div>
      <MonthGrid project month={month} pick={setDay} events={(x) => [
        ...running(x).map((p) => { const at = dayOf(p, x)!; return { c: typeOf(p.type).color, t: p.name + (at.total > 1 ? ` — Day ${at.n} of ${at.total}` : ""), cls: at.total < 2 ? "" : at.n === 1 ? "span-first" : at.n === at.total ? "span-last" : "span-mid", open: () => project(p, x) }; }),
        ...shootsOn(x).map((s) => ({ c: typeOf(projectOf(d, s.project)!.type).color, t: `◉ ${s.title}`, open: () => shoot(s) })),
      ]} />
    </>
  );
}

function DayView({ day, setDay, running, shoots, project, shoot }: { day: string; setDay: (day: string | null) => void; running: Project[]; shoots: Shoot[]; project: (p: Project, day: string) => void; shoot: (s: Shoot) => void }) {
  const { d } = useM();
  const now = useNow(60_000), min = now.getHours() * 60 + now.getMinutes();
  const list = shoots.map((s) => ({ s, from: toMin(s.call), to: toMin(s.end) })).sort((a, b) => a.from - b.from);
  const h0 = Math.min(7, ...list.map((x) => Math.floor(x.from / 60))), h1 = Math.max(21, ...list.map((x) => Math.ceil(x.to / 60)));
  // Shoots that overlap share the width
  const lanes: typeof list[] = [];
  for (const x of list) { const lane = lanes.find((l) => l.at(-1)!.to <= x.from); if (lane) lane.push(x); else lanes.push([x]); }
  const hours = Array.from({ length: h1 - h0 + 1 }, (_, i) => h0 + i), color = (s: Shoot) => typeOf(projectOf(d, s.project)!.type).color;
  return (
    <div className={k("pcal-day")}>
      <div className={k("pcal-d-head")}><div className={k("btn-group")}><button type="button" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}><Ic n="left" /></button><button type="button" onClick={() => setDay(d.today)}>Today</button><button type="button" aria-label="Next day" onClick={() => setDay(addDays(day, 1))}><Ic n="right" /></button></div><div className={k("pcal-d-title")}><b>{fmtLong(day)}</b><span className={k("small mut3")}>{rel(day, d.today)}</span></div><span className={k("small mut3")}>{plural(running.length + shoots.length, "event")}</span><B cls="sm" icon="calendar" onClick={() => setDay(null)}>Month</B></div>
      <div className={k("pcal-d-allday")}><span>All day</span><div className={k("pcal-d-chips")}>{running.map((p) => <button key={p.id} type="button" className={k("pcal-d-chip")} style={{ "--c": typeOf(p.type).color } as CSSProperties} onClick={() => project(p, day)}>{p.name}{dayLabel(p, day) && ` — ${dayLabel(p, day)}`}</button>)}{!running.length && <span className={k("xsmall mut3")}>No project runs on this day.</span>}</div></div>
      {!list.length && <div className={k("pcal-d-empty")}>Nothing on the hours this day.</div>}
      <div className={k("pcal-d-body")} tabIndex={0} role="region" aria-label="Hours"><div className={k("pcal-d-grid")} style={{ height: (h1 - h0) * H }}>
        <div className={k("pcal-d-hours")}>{hours.map((h) => <span key={h} className={k("pcal-d-hl")} style={{ top: (h - h0) * H, transform: h === h0 ? "none" : undefined }}>{clock(h * 60)}</span>)}</div>
        <div className={k("pcal-d-lane")} style={{ height: (h1 - h0) * H }}>{lanes.flatMap((lane, i) => lane.map(({ s, from, to }) => { const tall = Math.max(22, ((to - from) / 60) * H - 2); return <button key={s.id} type="button" className={k("pcal-d-ev")} style={{ "--c": color(s), top: ((from - h0 * 60) / 60) * H, height: tall, left: `calc(${(i / lanes.length) * 100}% + 2px)`, width: `calc(${100 / lanes.length}% - 4px)` } as CSSProperties} onClick={() => shoot(s)}><b>{s.title}</b><span>{clock(from)} – {clock(to)}</span>{tall > 58 && <span>{projectOf(d, s.project)?.name}</span>}</button>; }))}{day === d.today && min >= h0 * 60 && min <= h1 * 60 && <div className={k("pcal-d-now")} style={{ top: ((min - h0 * 60) / 60) * H }} />}</div>
      </div></div>
    </div>
  );
}

const Line = ({ l, children }: { l: string; children: React.ReactNode }) => <div><span>{l}</span><span>{children}</span></div>;
function ProjectCard({ p, day }: { p: Project; day: string }) {
  const { d, go } = useM();
  const t = typeOf(p.type), work = liveDeliverables(d, p.id), team = d.teams.find((x) => x.id === p.team);
  return (
    <Dialog title={<span className={k("f ac gap2")}><span className={k("pcal-sq")} style={{ background: t.color, margin: 0 }} />{p.name}</span>} sub={<>{fmtLong(day)}{dayLabel(p, day) && ` · ${dayLabel(p, day)}`}<br />{fmt(p.start)} → {fmt(p.end)}</>} foot={<B cls="primary" onClick={() => go(`/media/projects/${p.id}`)}>Open project</B>}>
      <div className={k("pcal-kv")}><Line l="Status"><Pill s={projStatus[p.status]} /></Line><Line l="Type">{t.name}</Line>{team && <Line l="Team">{team.name}</Line>}<Line l="Lead">{userOf(d, p.owner).name}</Line><Line l="Priority"><Pri p={p.priority} /></Line><Line l="Deliverables">{work.length ? `${work.filter((x) => x.status === "approved" || x.status === "delivered").length} of ${work.length} approved or delivered` : <span className={k("mut3")}>None yet</span>}</Line></div>
      {work.length > 0 && <div className={k("pcal-dl")}>{work.slice(0, 6).map((x) => <div key={x.id}><span>{x.title}</span><Pill s={delivStatus[x.status]} /></div>)}{work.length > 6 && <div className={k("xsmall mut3")}>+{work.length - 6} more on the project</div>}</div>}
    </Dialog>
  );
}
function ShootCard({ s }: { s: Shoot }) {
  const { d, go, drawer, closeModal } = useM();
  const p = projectOf(d, s.project)!;
  return (
    <Dialog title={<span className={k("f ac gap2")}><span className={k("pcal-sq")} style={{ background: typeOf(p.type).color, margin: 0 }} />{s.title}</span>} sub={`${fmtLong(s.date)} · ${s.call} – ${s.end}`} foot={<><B onClick={() => go(`/media/projects/${p.id}`)}>Project</B><B cls="primary" onClick={() => { closeModal(); drawer(<ShootDrawer id={s.id} />); }}>Open shoot</B></>}>
      <div className={k("pcal-kv")}><Line l="Project">{p.name}</Line><Line l="Location">{s.place}</Line><Line l="Status">{s.status}</Line><Line l="Crew">{s.crew.length ? s.crew.map((u) => userOf(d, u).name).join(", ") : <span className={k("mut3")}>No crew yet</span>}</Line>{s.notes && <Line l="Notes">{s.notes}</Line>}</div>
    </Dialog>
  );
}
