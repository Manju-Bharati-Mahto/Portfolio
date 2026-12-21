"use client";

import type { ReactNode } from "react";
import { toMin } from "@/lib/demos/nerve-media";
import { Ic } from "./icons";
import { k, useM } from "./media-context";
import { Clock, dayLong, ShiftPill, useNow } from "./ui";

/** What is happening on location right now, if anything. */
function LiveNote() {
  const { d, me } = useM();
  const now = useNow(30_000), min = now.getHours() * 60 + now.getMinutes();
  const list = d.shoots.filter((s) => s.date === d.today && s.status !== "cancelled" && (me.role !== "employee" || s.crew.includes(me.id)));
  const on = list.filter((s) => toMin(s.call) <= min && toMin(s.end) > min).length;
  const next = list.filter((s) => toMin(s.call) > min).sort((a, b) => a.call.localeCompare(b.call))[0];
  return on ? <span className={k("live-note")}><Ic n="video" />{on} shoot{on === 1 ? "" : "s"} on location now</span> : next ? <span className={k("live-note")}><Ic n="clock" />Next call time {next.call}</span> : null;
}
interface Props { title?: string; tag?: string; sub?: ReactNode; link?: ReactNode; mid?: ReactNode; actions?: ReactNode; stack?: boolean }
/** The big card at the top of Home and My Day. With no title it greets the person. */
export function Hero({ title, tag, sub, link, mid, actions, stack }: Props) {
  const { me } = useM();
  const now = useNow(60_000), h = now.getHours();
  return (
    <section className={k(`hero ${mid ? "has-mid" : ""}`)} aria-label="Today">
      <div className={k("hero-in")}>
        <div className={k("hero-l")}>
          <div className={k("hero-live")}><ShiftPill /><LiveNote /><span className={k("hero-meta")}><Clock /><span className={k("hero-sep")} aria-hidden>•</span><span>{dayLong(now)}</span><span className={k("hero-sep")} aria-hidden>•</span><span>Riverside Campus</span></span>{link}</div>
          {title ? <h1 className={k("hero-greet hg-stack")}><span className={k("hg-hi")}>{title}</span><span className={k("hg-tag")}>{tag}</span></h1> : <h1 className={k("hero-greet")}><span className={k("hg-hi")}>{h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening"},</span> <span className={k("hg-name")}>{me.name.split(" ")[0]}</span></h1>}
          {sub && <p className={k("hero-sub")}>{sub}</p>}
        </div>
        {mid && <div className={k("hero-mid")}>{mid}</div>}
        {actions && <div className={k("hero-r")}><div className={k(`hero-acts ${stack ? "as-stack" : ""}`)}>{actions}</div></div>}
      </div>
    </section>
  );
}
