"use client";

import { DAYS, fmtLong, isHoliday, monthGrid, plural, rel, weekday } from "@/lib/demos/nerve-media";
import { k, useM } from "./media-context";

export interface DayEvent { c: string; t: string; open?: () => void; cls?: string }
const Line = ({ e, sunday }: { e: DayEvent; sunday: boolean }) => {
  const at = e.t.indexOf(" — "), a = at > 0 ? e.t.slice(0, at) : e.t, b = at > 0 ? e.t.slice(at + 3) : "";
  // A project that runs on says its name once, and again at the start of each week
  const on = !sunday && (e.cls === "span-mid" || e.cls === "span-last");
  const inner = <><span>{a}</span>{b && <span className={k("cal-ev-s")}>{b}</span>}</>, cls = k(`cal-ev ${e.cls ?? ""} ${on ? "span-cont" : ""}`);
  return e.open ? <button type="button" className={cls} style={{ background: e.c, textAlign: "left" }} title={e.t} onClick={e.open}>{inner}</button> : <div className={cls} style={{ background: e.c, cursor: "default" }} title={e.t}>{inner}</div>;
};
/** Brings a day's list into view by scrolling the page area only, never the window around it. */
const show = (from: HTMLElement, day: string) => {
  const page = from.closest("main"), box = page?.querySelector(`[data-day="${day}"]`);
  if (page && box) page.scrollTo({ top: page.scrollTop + box.getBoundingClientRect().top - page.getBoundingClientRect().top - 70, behavior: "smooth" });
};
/** A month of days with what happens on each. On a phone the days are dots and the list below names them. */
export function MonthGrid({ month, events, project, pick }: { month: string; events: (day: string) => DayEvent[]; project?: boolean; pick?: (day: string) => void }) {
  const { d, phone } = useM();
  const first = monthGrid(month), same = (day: string) => day.slice(0, 7) === month.slice(0, 7);
  const cap = project ? 8 : 4;
  const list = phone ? first.filter(same).flatMap((day) => { const h = isHoliday(d, day), found = events(day), all = h && !found.some((e) => e.t === `★ ${h.name}`) ? [{ c: "var(--cat-3)", t: `★ ${h.name}` }, ...found] : found; return all.length ? [{ day, all }] : []; }) : [];
  return (
    <>
      <div className={k(`cal ${project ? "cal-proj" : ""}`)}>
        <div className={k("cal-dow")}>{DAYS.map((x) => <div key={x}>{x}</div>)}</div>
        <div className={k("cal-grid")}>{first.map((day) => {
          const cls = k(`cal-cell ${same(day) ? "" : "other"} ${day === d.today ? "today" : ""}`), n = Number(day.slice(8));
          if (phone) {
            const all = list.find((x) => x.day === day)?.all ?? [];
            const inner = <><div className={k("cal-num")}>{n}</div>{all.slice(0, 6).map((e, i) => <i key={i} className={k("cal-dot")} style={{ background: e.c }} />)}{all.length > 6 && <span className={k("cal-more")}>+{all.length - 6}</span>}</>;
            return all.length ? <button key={day} type="button" className={cls} aria-label={`${fmtLong(day)}, ${plural(all.length, "event")}`} onClick={(e) => show(e.currentTarget, day)}>{inner}</button> : <div key={day} className={cls}>{inner}</div>;
          }
          const all = events(day), h = isHoliday(d, day);
          return <div key={day} className={cls}><div className={k("cal-num")}>{pick ? <button type="button" className={k("cal-date")} title={`Open ${fmtLong(day)}`} onClick={() => pick(day)}>{n}</button> : n}{h && <span className={k("tag")} style={{ fontSize: 9 }}>{h.name}</span>}</div>
            {all.slice(0, cap).map((e, i) => <Line key={i} e={e} sunday={weekday(day) === 0} />)}
            {all.length > cap && (pick ? <button type="button" className={k("cal-more")} onClick={() => pick(day)}>+{all.length - cap} more</button> : <div className={k("cal-more")} title={all.slice(cap).map((e) => e.t).join(", ")}>+{all.length - cap} more</div>)}</div>;
        })}</div>
      </div>
      {phone && <div className={k("cal-list")}>{list.map(({ day, all }) => <div key={day} className={k("cal-day")} data-day={day}><div className={k("cal-day-h")}><b>{fmtLong(day)}</b><span className={k("xsmall mut3")}>{rel(day, d.today)}</span></div>{all.map((e, i) => e.open ? <button key={i} type="button" className={k("cal-li")} onClick={e.open}><i style={{ background: e.c }} /><span>{e.t}</span></button> : <div key={i} className={k("cal-li")}><i style={{ background: e.c }} /><span>{e.t}</span></div>)}</div>)}{!list.length && <div className={k("empty")} style={{ padding: 28 }}><p>Nothing on the calendar this month.</p></div>}</div>}
    </>
  );
}
