"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { delivStatus, type ProjStatus } from "@/lib/demos/nerve-media-config";
import { DAYS_LONG, MONTHS_LONG, delivTeam, dtypeOf, fmt, leaveOn, liveDeliverables, onDeliv, plural, rel, stillOpen, toMin, typeOf, userOf, visibleProjects } from "@/lib/demos/nerve-media";
import { dayOf } from "@/lib/demos/nerve-media-actions";
import type { Deliverable, Project, Team } from "@/lib/demos/nerve-media-types";
import { DeliverableDrawer } from "./drawers";
import { Ic } from "./icons";
import { k, useM } from "./media-context";
import { Av, AvStack, B, Clock, faceOf, IconB, useNow } from "./ui";

const SKIP: ProjStatus[] = ["proposed", "completed", "archived", "cancelled", "on_hold"];
const clock = (min: number) => `${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, "0")} ${min < 720 ? "AM" : "PM"}`;
const span = (n: number) => { const h = Math.floor(n / 60), m = n % 60; return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`; };
interface Ev { p: Project; from: number | null; to: number | null; state: "live" | "next" | "done" | "allday"; venue: string; day: { n: number; total: number }; reqs: { name: string; ids: number[]; n: number; open: number }[]; crew: number[]; team?: Team }

/** Everything on today: the events running, what is due, and who is on what. */
function useToday() {
  const { d, me } = useM();
  const now = useNow(30_000), min = now.getHours() * 60 + now.getMinutes();
  const events = visibleProjects(d, me).flatMap((p): Ev[] => {
    const day = dayOf(p, d.today);
    if (!day || day.total > 31 || SKIP.includes(p.status)) return [];
    const shoots = d.shoots.filter((s) => s.project === p.id && s.date === d.today && s.status !== "cancelled");
    const from = shoots.length ? Math.min(...shoots.map((s) => toMin(s.call))) : null, to = shoots.length ? Math.max(...shoots.map((s) => toMin(s.end))) : null;
    const reqs = new Map<string, Ev["reqs"][number]>();
    for (const x of liveDeliverables(d, p.id)) {
      const name = dtypeOf(x.type).name, r = reqs.get(name) ?? { name, ids: [], n: 0, open: 0 };
      r.ids = [...new Set([...r.ids, ...delivTeam(x)])]; r.n++; if (stillOpen(x)) r.open++;
      reqs.set(name, r);
    }
    const crew = [...new Set([...(p.pm ? [p.pm] : []), ...p.crew.map((c) => c.user), ...shoots.flatMap((s) => s.crew)])];
    return [{ p, day, from, to, venue: shoots[0]?.place ?? "", reqs: [...reqs.values()], crew, team: d.teams.find((t) => t.id === p.team), state: from === null || to === null ? "allday" : min < from ? "next" : min >= to ? "done" : "live" }];
  });
  const rank = { live: 0, next: 1, allday: 2, done: 3 };
  events.sort((a, b) => rank[a.state] - rank[b.state] || (a.from ?? -1) - (b.from ?? -1) || a.p.name.localeCompare(b.p.name));
  const busy = new Set(events.map((e) => e.p.id)), seen = new Set(visibleProjects(d, me).map((p) => p.id));
  const due = d.deliverables.filter((x) => x.due === d.today && stillOpen(x) && seen.has(x.project) && !busy.has(x.project) && (me.role !== "employee" || onDeliv(x, me.id)));
  return { min, now, events, due, live: events.filter((e) => e.state === "live").length };
}

function Button({ on, toggle }: { on: boolean; toggle: () => void }) {
  const { events, live } = useToday();
  const words = events.length ? `${plural(events.length, "event")} today${live ? `, ${live} live now` : ""}` : "nothing scheduled today";
  return <button type="button" className={k("icon-btn today-btn")} aria-haspopup="dialog" aria-expanded={on} aria-label={`Happening today: ${words}`} title="Happening today · T" onClick={toggle}><span className={k("tdb-cal")} aria-hidden><i /><b>{new Date().getDate()}</b></span><span className={k("tdb-lbl")}>Today</span>{live > 0 && <span className={k("tdb-live")} aria-hidden />}</button>;
}

export function TodayBoard({ close }: { close: () => void }) {
  const { d, me, phone, go, drawer } = useM();
  const m = useToday();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const before = document.activeElement as HTMLElement | null; box.current?.focus({ preventScroll: true }); return () => { if (before?.isConnected) before.focus({ preventScroll: true }); }; }, []);
  const color = (t?: Team) => t?.color ?? "var(--cat-8)";
  const teamFor = (x: Deliverable) => d.teams.find((t) => t.id === d.projects.find((p) => p.id === x.project)?.team);
  const groups = [...d.teams, undefined].map((team) => ({ team, events: m.events.filter((e) => e.team?.id === team?.id), due: m.due.filter((x) => teamFor(x)?.id === team?.id) })).filter((g) => g.events.length || g.due.length);

  const crew = d.users.filter((u) => u.active && (u.role === "employee" || u.role === "team_lead"));
  const on = new Map<number, string[]>();
  for (const e of m.events) for (const id of e.crew) on.set(id, [...(on.get(id) ?? []), `${e.from !== null ? `${clock(e.from)} · ` : ""}${e.p.name}`]);
  for (const x of m.due) for (const id of delivTeam(x)) if (!on.has(id)) on.set(id, [`Due today: ${x.title}`]);
  const away = crew.filter((u) => !on.has(u.id) && leaveOn(d, u.id, d.today)), free = crew.filter((u) => !on.has(u.id) && !leaveOn(d, u.id, d.today));
  const person = (id: number) => go(me.role === "employee" ? "/media/profile" : `/media/team/${id}`);
  const crewOut = new Set(m.events.flatMap((e) => e.crew)).size;

  const timed = m.events.filter((e) => e.from !== null);
  const h0 = Math.floor(Math.min(8 * 60, m.min, ...timed.map((e) => e.from!)) / 60), h1 = Math.min(24, Math.ceil(Math.max(19 * 60, m.min, ...timed.map((e) => e.to!)) / 60));
  const wide = (h1 - h0) * 60, pct = (n: number) => `${(((n - h0 * 60) / wide) * 100).toFixed(2)}%`;
  const hours: number[] = [];
  for (let h = h0; h <= h1; h += h1 - h0 > 12 ? 3 : 2) hours.push(h);
  const lanes: Ev[][] = [];
  for (const e of [...timed].sort((a, b) => a.from! - b.from!)) { const lane = lanes.find((l) => l.at(-1)!.to! <= e.from!); if (lane) lane.push(e); else lanes.push([e]); }
  const next = visibleProjects(d, me).filter((p) => !SKIP.includes(p.status) && p.start > d.today).sort((a, b) => a.start.localeCompare(b.start))[0];
  const stat = (n: number, label: string, cls = "") => <span className={k(`tdb-stat ${cls}`)}>{cls && <i className={k("live-dot")} aria-hidden />}<b>{n}</b>{label}</span>;
  const width = m.events.length >= 5 ? 1000 : m.events.length >= 2 || m.due.length > 2 || on.size > 6 ? 780 : 480;

  return (
    <>
      <div style={{ position: "absolute", inset: 0, zIndex: 88 }} onClick={close} aria-hidden />
      <div ref={box} role="dialog" aria-labelledby="mo-tdb" tabIndex={-1} className={k("tdb")} style={(phone ? { position: "absolute", inset: 0, zIndex: 89, width: "auto", maxWidth: "none", maxHeight: "none", borderRadius: 0 } : { "--tdb-w": `${width}px`, right: 12, left: "auto", top: 66, maxHeight: "calc(100% - 80px)", zIndex: 89 }) as CSSProperties}>
        <header className={k("tdb-head")}>
          <div className={k("tdb-eyebrow")}>Media Crew · {DAYS_LONG[m.now.getDay()]}, {m.now.getDate()} {MONTHS_LONG[m.now.getMonth()]}</div>
          <h2 className={k("tdb-title")} id="mo-tdb">Happening <em>today</em> <span className={k("tdb-clock")}><Clock /></span></h2>
          <IconB icon="x" label="Close" cls="tdb-x" onClick={close} />
          <div className={k("tdb-stats")}>{stat(m.events.length, m.events.length === 1 ? "event" : "events")}{m.live > 0 && stat(m.live, "live now", "live")}{crewOut > 0 && stat(crewOut, "crew on events")}{m.due.length > 0 && stat(m.due.length, "due today")}{me.role !== "employee" && away.length > 0 && stat(away.length, "on leave")}</div>
        </header>
        <div className={k("tdb-body")}>
          {!groups.length && <div className={k("tdb-empty")}><span className={k("tdb-empty-ico")}><Ic n="calendar" /></span><h4>Nothing on the schedule today</h4><p>{next ? <>Next up: <b>{next.name}</b>, {fmt(next.start)} ({rel(next.start, d.today)}).</> : "No events are coming up yet."}</p></div>}
          {timed.length > 0 && (
            <div className={k("tdb-tl")} aria-hidden>
              <div className={k("tdb-tl-hours")}>{hours.map((h) => <span key={h} className={k(h === h0 ? "l" : h === h1 ? "r" : "")} style={{ left: pct(h * 60) }}>{h % 12 || 12} {h < 12 || h === 24 ? "AM" : "PM"}</span>)}</div>
              <div className={k("tdb-tl-lanes")} style={{ "--tdb-hr": `${(6000 / wide).toFixed(3)}%` } as CSSProperties}>
                {lanes.map((l, i) => <div key={i} style={{ position: "relative", height: 30 }}>{l.map((e) => <button key={e.p.id} type="button" tabIndex={-1} className={k(`tdb-tl-bar ${e.state}`)} title={e.p.name} style={{ "--tc": color(e.team), position: "absolute", left: pct(e.from!), width: `calc(${(((e.to! - e.from!) / wide) * 100).toFixed(2)}% - 2px)` } as CSSProperties} onClick={() => go(`/media/projects/${e.p.id}`)}><span>{e.p.name}</span></button>)}</div>)}
                <i className={k("tdb-tl-now")} style={{ left: pct(m.min) }} data-t={clock(m.min)} />
              </div>
              {m.events.some((e) => e.from === null) && <div className={k("tdb-allday")}>All day: {m.events.filter((e) => e.from === null).map((e) => <span key={e.p.id} className={k("tdb-chip solo")} style={{ "--tc": color(e.team) } as CSSProperties}>{e.p.name}</span>)}</div>}
            </div>
          )}
          {groups.map((g) => (
            <section key={g.team?.id ?? 0} className={k("tdb-sec")} style={{ "--tc": color(g.team) } as CSSProperties}>
              <h3 className={k("tdb-sec-h")}><i className={k("tdb-sw")} />{g.team?.name ?? "No team"} <small>{[g.events.length ? plural(g.events.length, "event") : "", g.events.length ? `${new Set(g.events.flatMap((e) => e.crew)).size} crew` : "", g.due.length ? `${g.due.length} due` : ""].filter(Boolean).join(" · ")}</small></h3>
              {g.events.length > 0 && <div className={k("tdb-grid")}>{g.events.map((e) => <EventCard key={e.p.id} e={e} now={m.min} open={() => go(`/media/projects/${e.p.id}`)} color={color(e.team)} />)}</div>}
              {g.due.length > 0 && <div className={k("tdb-due")} style={g.events.length ? { marginTop: 10 } : undefined}>{g.due.map((x) => <button key={x.id} type="button" className={k("tdb-due-row")} onClick={() => { close(); drawer(<DeliverableDrawer id={x.id} />); }}><span className={k("tdb-dico")}><Ic n="file" /></span><span className={k("tdb-dt")}><b>{x.title}</b><span>{d.projects.find((p) => p.id === x.project)?.name} · {delivStatus[x.status].l}</span></span><AvStack ids={delivTeam(x)} max={3} /></button>)}</div>}
            </section>
          ))}
          {me.role !== "employee" && (on.size > 0 || away.length > 0) && (
            <section className={k("tdb-sec")}>
              <h3 className={k("tdb-sec-h")}>Who’s on what <small>{plural(on.size, "person", "people")} working</small></h3>
              <div className={k("tdb-who")}>
                {[...on].map(([id, what]) => <button key={id} type="button" className={k("tdb-person")} onClick={() => person(id)}><Av id={id} /><span><b>{userOf(d, id).name}</b><small title={what.join(" + ")}>{what.join(" + ")}</small></span></button>)}
                {away.map((u) => <button key={u.id} type="button" className={k("tdb-person leave")} onClick={() => person(u.id)}><Av id={u.id} /><span><b>{u.name}</b><small>On leave</small></span></button>)}
              </div>
              {free.length > 0 && <div className={k("tdb-free")}><AvStack ids={free.map((u) => u.id)} max={8} /><span>{plural(free.length, "person has", "people have")} nothing on today</span></div>}
            </section>
          )}
        </div>
        <footer className={k("tdb-foot")}><span>Press <span className={k("kbd")}>T</span> to open this from any page</span><B cls="sm" icon="calendar" onClick={() => go("/media/calendar")}>Open calendar</B></footer>
      </div>
    </>
  );
}
TodayBoard.Button = Button;

function EventCard({ e, now, open, color }: { e: Ev; now: number; open: () => void; color: string }) {
  const { d } = useM();
  const tilt = ["-3deg", "2deg", "-1.5deg", "3deg", "-2deg", "1deg"];
  const state = e.state === "live" ? <span className={k("tdb-state live")}><i />Live now</span> : e.state === "next" ? <span className={k("tdb-state next")}>Starts in {span(e.from! - now)}</span> : e.state === "done" ? <span className={k("tdb-state done")}>Wrapped</span> : <span className={k("tdb-state")}>{e.day.total > 1 ? `Day ${e.day.n} of ${e.day.total}` : "All day"}</span>;
  return (
    <button type="button" className={k(`tdb-card ${e.state}`)} style={{ "--tc": color } as CSSProperties} aria-label={`${e.p.name}, open the project`} onClick={open}>
      <div className={k("tdb-card-top")}>{state}<span className={k("tdb-type")}>{typeOf(e.p.type).name}</span></div>
      <h4>{e.p.name}</h4>
      <div className={k("tdb-meta")}><span><Ic n="clock" /><span>{e.from !== null ? <><b>{clock(e.from)} – {clock(e.to!)}</b>{e.day.total > 1 && ` · Day ${e.day.n} of ${e.day.total}`}<span className={k("mut3")}> · {span(e.to! - e.from)}</span></> : <b>All day</b>}</span></span>{e.venue && <span><Ic n="pin" /><span>{e.venue}</span></span>}</div>
      {e.reqs.length > 0 && <div className={k("tdb-req")}><span className={k("tdb-req-l")}>Req</span>{e.reqs.map((r) => <span key={r.name} className={k(`tdb-chip ${r.open ? "" : "ok"}`)} title={`${r.name}: ${r.ids.map((id) => userOf(d, id).name).join(", ")}`}>{r.ids[0] && <Av id={r.ids[0]} cls="xs" />}{r.name}{r.n > 1 ? ` ×${r.n}` : ""}</span>)}</div>}
      {e.crew.length ? <div className={k("tdb-crew")}>{e.crew.slice(0, 5).map((id, i) => <span key={id} className={k("tdb-pol")} style={{ "--r": tilt[i % 6] } as CSSProperties} title={userOf(d, id).name}><span className={k("av")} style={{ backgroundImage: faceOf(userOf(d, id)) }} /><b>{userOf(d, id).name.split(" ")[0]}</b></span>)}{e.crew.length > 5 && <span className={k("tdb-pol more")} style={{ "--r": "2deg" } as CSSProperties}>+{e.crew.length - 5}</span>}</div> : <div className={k("tdb-nocrew")}><Ic n="alert" />Nobody is on it yet</div>}
    </button>
  );
}
