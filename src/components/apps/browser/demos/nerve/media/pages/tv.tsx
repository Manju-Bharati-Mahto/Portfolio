"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { addDays } from "@/lib/demos/dates";
import { opensModule } from "@/lib/demos/nerve-media-admin";
import { nav } from "@/lib/demos/nerve-media-config";
import { DAYS, DAYS_LONG, MONTHS, MONTHS_LONG, dtypeOf, equipCategory, expectsReport, gearSummary, isHoliday, overdue, overdueGear, plural, presence, projectOf, reportFor, sentIn, toMin, waitingReviews, weekday } from "@/lib/demos/nerve-media";
import type { Shoot } from "@/lib/demos/nerve-media-types";
import { useM } from "../media-context";
import { useNow } from "../ui";
import s from "./tv.module.css";

const c = (names: string) => names.split(" ").filter(Boolean).map((n) => s[n] ?? n).join(" ");
const icons = {
  calendar: <><path d="M8 2.5v3M16 2.5v3M3.5 9.5h17" /><rect x="3.5" y="4.5" width="17" height="16" rx="2.4" /></>, live: <><circle cx="12" cy="12" r="3" /><path d="M6.6 6.6a7.6 7.6 0 0 0 0 10.8M17.4 17.4a7.6 7.6 0 0 0 0-10.8" /></>,
  users: <><circle cx="9" cy="8" r="3.4" /><path d="M2.8 20a6.4 6.4 0 0 1 12.4 0M16.5 5.2a3.4 3.4 0 0 1 0 6.6M18 20a6 6 0 0 0-2-4.2" /></>, camera: <><path d="M3.5 8.5h3l1.6-2.4h7.8L17.5 8.5h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.4" /></>,
  file: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>, trend: <><path d="M3.5 16.5 9 10.8l3.6 3.6L20.5 6.5" /><path d="M15.5 6.5h5v5" /></>,
  mark: <path d="M5 20V5.6L19 20V4" />, go: <path d="m9 6 6 6-6 6" />, full: <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />, out: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />, tick: <><circle cx="12" cy="12" r="9" /><path d="m8.4 12.3 2.5 2.5 4.7-5" /></>,
  film: <><path d="M14.5 4h-5L7 8H4a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1h-3z" /><circle cx="12" cy="13" r="3.4" /></>,
};
const Svg = ({ n, w = 1.9, cls }: { n: keyof typeof icons; w?: number; cls?: string }) => <svg className={cls && c(cls)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{icons[n]}</svg>;
const time = (hhmm: string) => { const h = Number(hhmm.slice(0, 2)); return { t: `${h % 12 || 12}:${hhmm.slice(3, 5)}`, ap: h < 12 ? "AM" : "PM" }; };
const day = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const Empty = ({ t, children }: { t: string; children: ReactNode }) => <div className={c("empty")}><b>{t}</b><span>{children}</span></div>;
const Card = ({ at, title, chip, children }: { at: string; title: string; chip?: ReactNode; children: ReactNode }) => <section className={c(`card ${at}`)}><div className={c("c-head")}><h2>{title}</h2>{chip !== undefined && <span className={c("chip")}>{chip}</span>}</div><div className={c("c-body")}>{children}</div></section>;
/** Sized in the board's own unit, so it grows with the screen */
function Donut({ size, width, parts, mid, label }: { size: number; width: number; parts: [number, string][]; mid: ReactNode; label: string }) {
  const r = 50 - width / 2, round = 2 * Math.PI * r, total = parts.reduce((n, p) => n + p[0], 0) || 1, box = `calc(${size} * var(--u))`;
  const arcs = parts.map(([n, color], i) => ({ color, len: (n / total) * round, from: (parts.slice(0, i).reduce((x, p) => x + p[0], 0) / total) * round })).filter((a) => a.len > 0);
  return <div className={c("ring")} style={{ width: box, height: box }}><svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden><circle cx="50" cy="50" r={r} fill="none" stroke="#EAEFF6" strokeWidth={width} />{arcs.map((a) => <circle key={a.color} cx="50" cy="50" r={r} fill="none" stroke={a.color} strokeWidth={width} strokeDasharray={`${a.len} ${round - a.len}`} strokeDashoffset={-a.from} />)}</svg><div className={c("mid")}><b>{mid}</b><span>{label}</span></div></div>;
}
/** The office wall display. It is its own full screen in the real product, so it draws without the Media Ops menu around it. */
export default function TvPage({ signOut }: { signOut: () => void }) {
  const { d, me, go, say } = useM();
  const now = useNow(1000), [born] = useState(() => Date.now()), [open, setOpen] = useState(false), [touched, setTouched] = useState(0);
  const root = useRef<HTMLDivElement>(null), drawer = useRef<HTMLElement>(null), handle = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!open) return; drawer.current?.querySelector("button")?.focus(); const t = setTimeout(() => setOpen(false), 25_000); return () => clearTimeout(t); }, [open, touched]);
  const shut = () => { setOpen(false); handle.current?.focus(); };

  const min = now.getHours() * 60 + now.getMinutes(), on = (iso: string) => d.shoots.filter((x) => x.date === iso && x.status !== "cancelled").sort((a, b) => a.call.localeCompare(b.call));
  const state = (x: Shoot) => (min < toMin(x.call) ? "upcoming" : min >= toMin(x.end) ? "completed" : "live"), words = { upcoming: "Upcoming", completed: "Completed", live: "Live" };
  const team = (x: Shoot) => d.teams.find((t) => t.id === projectOf(d, x.project)?.team)?.name, sub = (x: Shoot) => [x.place, team(x), x.crew.length > 1 ? `${x.crew.length} crew` : ""].filter(Boolean);
  const today = on(d.today), live = today.filter((x) => state(x) === "live"), shown = today.slice(0, 6);
  const crew = d.users.filter((u) => u.active && u.role !== "admin"), where = (list: typeof crew, ...kinds: string[]) => list.filter((u) => kinds.includes(presence(d, u.id))).length;
  const field = where(crew, "shoot", "tour"), half = where(crew, "half_day"), away = where(crew, "leave"), campus = crew.length - field - half - away, duty = crew.length - away;
  const week = Array.from({ length: 7 }, (_, i) => addDays(d.today, i)), ahead = Array.from({ length: 7 }, (_, i) => addDays(d.today, i + 1)).flatMap(on);
  const gear = gearSummary(d), cats = [...new Set(d.gear.map((g) => g.category))].map((id) => { const all = d.gear.filter((g) => g.category === id && g.verified && g.status !== "retired"); return { name: equipCategory(id).name, all: all.length, free: all.filter((g) => g.status === "available").length }; }).filter((x) => x.all).sort((a, b) => b.all - a.all).slice(0, 7);
  const expected = crew.filter((u) => expectsReport(d, u.id, d.today)).length, sent = crew.filter((u) => sentIn(reportFor(d, u.id, d.today))).length;
  const versions = d.deliverables.flatMap((x) => x.versions.filter((v) => v.on === d.today).map(() => dtypeOf(x.type).name)), films = versions.filter((n) => /video|reel|film|aftermovie/i.test(n)).length, photos = versions.filter((n) => /photo/i.test(n)).length;
  const asked = d.deliverables.filter((x) => x.due === d.today && x.status !== "cancelled" && x.status !== "not_required"), back = asked.filter((x) => x.versions.length).length, pct = asked.length ? Math.round((back / asked.length) * 100) : 0;
  const late = overdue(d).length, gearLate = overdueGear(d).length, waiting = waitingReviews(d, d.users[0]).length, missing = Math.max(0, expected - sent);
  const attention = [["bad", late, `deliverable${late === 1 ? "" : "s"} overdue`], ["bad", gearLate, `equipment return${gearLate === 1 ? "" : "s"} overdue`], ["warn", waiting, "waiting for review"], ["info", missing, `report${missing === 1 ? "" : "s"} still to come`]].filter((a) => a[1]) as [string, number, string][];
  const kpi = (icon: keyof typeof icons, label: string, n: number, of: number | null, meta: string, hot = false) => <div className={c(`kpi ${hot ? "hot" : ""}`)}><div className={c("k-top")}><span className={c("k-ico")}><Svg n={icon} /></span><span className={c("k-label")}>{label}</span></div><div className={c("k-val")}>{n}{of !== null && <small>/{of}</small>}</div><div className={c("k-meta")}>{meta}</div></div>;
  const age = Math.floor((now.getTime() - born) / 1000) % 45, next = ahead.map((x) => <span key={x.id} className={c("it")}><span className={c("dt")}>{day(x.date)}</span><b>{x.title}</b></span>);
  const links = (["home", "my-day", "projects", "calendar", "team", "equipment", "library", "reports", "leave", "smc"] as const).flatMap((key) => { const i = nav.flatMap((g) => g.items).find((x) => x.key === key); return i && opensModule(me, d.admin.defaults, i) ? [{ key, label: key === "home" ? "Overview" : i.label }] : []; });
  return (
    <div ref={root} className={c(`tv ${open ? "nav-open" : ""}`)} onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); shut(); } }}>
      <div className={c("bg")} aria-hidden><div className={c("bg-glow")} /><div className={c("bg-grid")} />
        <svg className={c("bg-flow")} viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none"><defs><linearGradient id="mo-tv-flow" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2563EB" stopOpacity="0" /><stop offset=".5" stopColor="#3B82F6" stopOpacity=".5" /><stop offset="1" stopColor="#22D3EE" stopOpacity="0" /></linearGradient></defs><g stroke="url(#mo-tv-flow)" strokeWidth="1.15" opacity=".28"><path d="M-100 210C320 120 620 330 940 235S1450 130 1750 250" /><path d="M-100 330C340 250 640 450 960 360S1460 265 1750 380" /><path d="M-100 560C300 470 660 690 980 600S1470 505 1750 610" /><path d="M-100 700C330 620 630 820 950 740S1450 650 1750 745" /></g></svg>
      </div>
      <div className={c("scroll")} tabIndex={0} role="region" aria-label="Operations board"><div className={c("board")}>
        <header className={c("top")}>
          <div className={c("title")}><div className={c("mark")}><Svg n="mark" w={2.6} /></div><div><h1>Media Crew — Operations Board</h1><div className={c("sub")}>Riverside University</div></div></div>
          <div className={c("spacer")} />
          <div className={c("freshness")}><span className={c("pip")} />Updated {plural(age, "second")} ago</div>
          <div className={c("clock")}><div className={c("t")}>{now.getHours() % 12 || 12}:{String(now.getMinutes()).padStart(2, "0")}<small>{now.getHours() < 12 ? "AM" : "PM"}</small></div><div className={c("d")}>{DAYS_LONG[now.getDay()]}, {now.getDate()} {MONTHS_LONG[now.getMonth()]} {now.getFullYear()}</div></div>
        </header>
        <div className={c("kpis")}>
          {kpi("calendar", "Events today", today.length, null, today.length > shown.length ? `${shown.length} shown · ${today.length} scheduled` : "Shoots and coverage combined")}{kpi("live", "Live now", live.length, null, live.length ? `${plural(live.length, "shoot")} in progress` : "Nothing on air right now", !!live.length)}{kpi("users", "Crew on duty", duty, crew.length, `${field} in the field today`)}
          {kpi("camera", "Equipment free", gear.available, gear.total, `${Math.round((gear.available / Math.max(1, gear.total)) * 100)}% of the inventory available`)}{kpi("file", "Reports in", sent, expected, expected ? `${Math.round((sent / expected) * 100)}% of crew on duty have logged` : "No reports are due today")}{kpi("trend", "Next 7 days", ahead.length, null, "Scheduled after today")}
        </div>
        <div className={c("grid")}>
          <Card at="a-schedule" title="Today's schedule" chip={today.length}>
            {shown.map((x) => { const t = time(x.call), st = state(x); return <div key={x.id} className={c(`ev ${st === "live" ? "is-live" : ""}`)}><div className={c("ev-time")}>{t.t}<span>{t.ap}</span></div><div className={c("ev-main")}><b>{x.title}</b><div className={c("ev-meta")}>{sub(x).map((b, i) => <span key={b} style={{ display: "contents" }}>{i > 0 && <i />}{b}</span>)}</div></div><div className={c(`st st-${st}`)}><span className={c("dot")} />{words[st]}</div></div>; })}
            {today.length > shown.length && <div className={c("more")}>+ {today.length - shown.length} more today</div>}
            {!today.length && <Empty t="Nothing scheduled today">No shoots or coverage assignments on the calendar for {day(d.today)}.</Empty>}
          </Card>
          <Card at="a-live" title="Live now" chip={live.length}>
            {live.length ? <div className={c(`live-grid ${live.length === 1 ? "one" : ""}`)}>{live.map((x) => { const a = time(x.call), b = time(x.end); return <div key={x.id} className={c("lv")}><div className={c("veil")} /><span className={c("tag")}><span className={c("dot")} />LIVE</span><div className={c("when")}><b>{a.t} {a.ap} – {b.t} {b.ap}</b><span>Shoot window</span></div><div className={c("txt")}><b>{x.title}</b><span>{sub(x).join(" · ")}</span></div></div>; })}</div>
              : <Empty t="Nothing live right now">{today.length ? "The next event will appear here when it starts." : "No coverage scheduled for today."}</Empty>}
          </Card>
          <Card at="a-crew" title="Crew status">
            <div className={c("crew-top")}><Donut size={7.4} width={17} parts={[[field, "#2563EB"], [campus, "#93C5FD"], [half, "#FBBF24"], [away, "#CDD6E3"]]} mid={crew.length} label="Crew" /><div className={c("legend")}>{([["In the field", "#2563EB", field], ["On campus", "#93C5FD", campus], ["Half day", "#FBBF24", half], ["On leave", "#CDD6E3", away]] as const).map(([l, color, n]) => <div key={l} className={c("lg")}><i style={{ background: color }} />{l}<b>{n}</b></div>)}</div></div>
            <div className={c("teams")}><div className={c("th")}>Teams in the field</div>{d.teams.filter((t) => !t.archived).slice(0, 4).map((t) => { const all = crew.filter((u) => u.team === t.id); return <div key={t.id} className={c("tm")}><i style={{ background: t.color }} /><span>{t.name}</span><b>{where(all, "shoot", "tour")}<em>/{all.length}</em></b></div>; })}</div>
          </Card>
          <Card at="a-week" title="Next 7 days" chip={plural(week.flatMap(on).length, "event")}>
            <div className={c("week")}>{week.map((iso) => { const list = on(iso), off = isHoliday(d, iso); return <div key={iso} className={c(`wd ${iso === d.today ? "today" : off ? "holiday" : ""}`)}><div className={c("wd-h")}>{DAYS[weekday(iso)].toUpperCase()}</div><div className={c("wd-n")}>{Number(iso.slice(8))}</div><div className={c("wd-c")}>{off ? off.name : list.length ? plural(list.length, "event") : "Clear"}</div>{!!list.length && <div className={c("wd-t")}>{list.slice(0, 2).map((x) => x.title).join(" · ")}</div>}</div>; })}</div>
          </Card>
          <Card at="a-equip" title="Equipment available">
            {cats.map((x) => { const n = Math.round((x.free / x.all) * 100); return <div key={x.name} className={c("eq")}><span className={c("nm")}>{x.name}</span><span className={c("track")}><span className={c(`fill ${n < 34 ? "low" : ""}`)} style={{ width: `${n}%` }} /></span><span className={c("num")}>{x.free}<em>/{x.all}</em></span></div>; })}
            <div className={c("eq-foot")}>{gear.total - gear.available ? `${plural(gear.total - gear.available, "item")} checked out or in maintenance` : "Every catalogued item is on the shelf"}</div>
          </Card>
          <Card at="a-output" title="Output today">
            {asked.length ? <div style={{ display: "flex", justifyContent: "center" }}><Donut size={6.8} width={14} parts={[[pct, "#2563EB"], [100 - pct, "transparent"]]} mid={<span style={{ fontSize: "calc(1.3 * var(--u))", color: "inherit", letterSpacing: 0, margin: 0 }}>{pct}%</span>} label="Returned" /></div> : <div className={c("lead")}><b>{photos + films}</b><span>Files logged today</span></div>}
            <div className={c("out-nums")}>{([["Photos", photos], ["Videos", films], ["Versions", versions.length], ["Delivered", d.deliverables.filter((x) => x.done === d.today).length]] as const).map(([l, n]) => <div key={l} className={c("on")}>{l}<b>{n}</b></div>)}</div>
            <div className={c("rep")}><div className={c("rl")}>Daily reports<b>{sent}/{expected}</b></div><div className={c("track")}><span className={c("fill")} style={{ width: `${expected ? Math.round((sent / expected) * 100) : 0}%` }} /></div></div>
          </Card>
          <Card at="a-attention" title="Needs attention">
            {attention.map(([tone, n, l]) => <div key={l} className={c(`at ${tone}`)}><b>{n}</b><span>{l}</span></div>)}
            {!attention.length && <div className={c("allclear")}><Svg n="tick" w={1.8} /><b>All clear</b><span>Nothing overdue, flagged or waiting.</span></div>}
          </Card>
        </div>
        <footer className={c("foot")}><div className={c("statement")}><Svg n="film" />Telling the university’s story, every day.</div><div className={c("tick")}><div className={c("tick-in")} style={next.length <= 3 ? { animation: "none" } : undefined}>{next.length ? next : <span className={c("it")}>Nothing scheduled beyond today yet.</span>}{next.length > 3 && <span aria-hidden style={{ display: "contents" }}>{next}</span>}</div></div></footer>
      </div></div>
      <button ref={handle} type="button" className={c("handle")} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen(!open)}><Svg n="go" w={3} /></button>
      <div className={c("scrim")} onClick={shut} aria-hidden />
      <aside ref={drawer} className={c("drawer")} aria-label="Media Ops navigation" inert={!open} onPointerDown={() => setTouched((n) => n + 1)}>
        <div className={c("dh")}><b>Media Crew</b><span>Riverside University · Nerve Media Ops</span></div>
        <nav>{links.map((l) => <button key={l.key} type="button" className={c("item")} onClick={() => go(`/media/${l.key}`)}><Svg n="go" cls="ico" />{l.label}</button>)}</nav>
        <div className={c("df")}>
          <button type="button" className={c("item")} onClick={() => { setOpen(false); say("Maximise this window to fill the screen"); }}><Svg n="full" cls="ico" />Full screen</button>
          <button type="button" className={c("item")} style={{ color: "var(--danger)" } as CSSProperties} onClick={signOut}><Svg n="out" cls="ico" />Sign out</button>
        </div>
      </aside>
    </div>
  );
}
