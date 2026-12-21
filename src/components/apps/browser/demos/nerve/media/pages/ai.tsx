"use client";

import { useState } from "react";
import { askNerve, digest, duplicates, shortfalls, THRESHOLD, type Answer } from "@/lib/demos/nerve-media-ai";
import { fmt, plural } from "@/lib/demos/nerve-media";
import { k, useM } from "../media-context";
import { B } from "../ui";

const LIMIT = 20;
// Counted for the visit, as the real app counts them for the day
let used = 4;
const List = ({ items }: { items: string[] }) => <ul className={k("small")} style={{ lineHeight: 1.8, margin: "0 0 10px", paddingLeft: 20 }}>{items.map((x) => <li key={x}>{x}</li>)}</ul>;

export default function AiPage() {
  const { d, me, go, say } = useM();
  const [at, setAt] = useState(() => new Date());
  const g = digest(d, me), twins = duplicates(d, me), short = shortfalls(d), clean = !g.over.length && !g.stalls.length && !g.blocked.length, shoots = d.shoots.filter((s) => s.date >= d.today && s.status === "planned").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  return (
    <>
      <div className={k("page-head")}><div><div className={k("crumb")}>Computed live</div><h1 className={k("page-title")}>AI Assist</h1><div className={k("page-sub")}>Computed live from your data. Every output is editable, and nothing is committed for you.</div></div><div className={k("page-actions")}><B onClick={() => { setAt(new Date()); say("AI insights recomputed from the live data."); }}>↻ Regenerate</B></div></div>
      <Ask />
      <div className={k("ai-box mb5")}>
        <div className={k("between mb3")}><b>Weekly digest</b><span className={k("ai-chip")}>✦ Computed {at.toTimeString().slice(0, 5)}</span></div>
        <p className={k("small mb3")}><b>{plural(g.reports, "report")} in the last 7 days · {g.attention} need attention.</b></p>
        <ul className={k("small")} style={{ lineHeight: 1.9, paddingLeft: 18 }}>{g.over.map((x) => <li key={x}><b>Over hours:</b> {x}</li>)}{g.stalls.map((x) => <li key={x}><b>Stalled:</b> {x}</li>)}{g.blocked.map((x) => <li key={x}><b>Blocked:</b> {x}</li>)}{clean && <li className={k("mut3")}>No anomalies detected in this window.</li>}</ul>
        {g.good.length > 0 && <div className={k("note mt3")}><b>Positive:</b> {g.good.join(" · ")}</div>}
        <div className={k("f gap2 mt3")}><B cls="sm primary" onClick={() => go("/media/reports")}>Open reports</B></div>
      </div>
      <div className={k("grid g2 mb5")}>
        <div className={k("ai-box")}><div className={k("between mb3")}><b>Duplicate detection</b><span className={k("ai-chip")}>✦ Computed</span></div>{twins.map((x) => <div key={x.a + x.b} className={k("note warn mb2")}><b>{x.a}</b> ~ <b>{x.b}</b><br /><span className={k("small")}>similarity {x.score} · {x.why.join(", ")}</span></div>)}{!twins.length && <div className={k("hint")}>No likely duplicates above the {THRESHOLD} threshold.</div>}</div>
        <div className={k("ai-box")}><div className={k("between mb3")}><b>Equipment demand forecast</b><span className={k("ai-chip")}>✦ Computed</span></div>{short.map((s) => <div key={s.name} className={k("note mb2")}><b>{s.name}</b>: {plural(s.bookings, "upcoming booking")} for {plural(s.items, "item")} in stock. Short by about {plural(s.short, "item")}.</div>)}{!short.length && <div className={k("hint")}>Inventory covers all upcoming bookings.</div>}<div className={k("small mut mt2")}>Next shoots: {shoots.map((s) => `${s.title} (${fmt(s.date)})`).join(" · ") || "none scheduled"}</div></div>
      </div>
    </>
  );
}

function Ask() {
  const { d, me } = useM();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<{ a: Answer; n: number } | null>(null);
  const run = () => {
    if (!q.trim() || busy) return;
    setBusy(true); setR(null);
    setTimeout(() => { used = Math.min(LIMIT, used + 1); setR({ a: askNerve(d, me, q), n: used }); setBusy(false); }, 700);
  };
  const a = r?.a;
  return (
    <div className={k("ai-box mb5")}>
      <div className={k("between mb3")}><b>Ask Nerve AI</b><span className={k("ai-chip")}>✦ Read-only</span></div>
      <div className={k("f gap2 mb3")} style={{ alignItems: "flex-start" }}><input className={k("inp")} style={{ flex: 1 }} maxLength={1000} aria-label="Ask Nerve AI" placeholder="e.g. What do I have today?" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run()} /><B cls="primary" style={{ flex: "0 0 auto" }} disabled={busy} onClick={run}>{busy ? "Asking…" : "Ask"}</B></div>
      <div role="status">
        {busy ? <><div className={k("skel")} style={{ height: 14, width: "52%", marginBottom: 9 }} /><div className={k("skel")} style={{ height: 14, width: "88%", marginBottom: 9 }} /><div className={k("skel")} style={{ height: 14, width: "66%" }} /></>
          : a ? <><div className={k("note mb3")}>{a.answer}</div>{a.facts.length > 0 && <><h4 className={k("small b mb2")}>From your Nerve data</h4><List items={a.facts} /></>}{a.next.length > 0 && <><h4 className={k("small b mb2")}>Suggested next steps</h4><List items={a.next} /></>}{a.warnings.length > 0 && <div className={k("note warn mb3")}><b>Worth knowing:</b> {a.warnings.join(" ")}</div>}<div className={k("xsmall mut3")}>{a.sources.length ? `Based on your Nerve data · ${a.sources.join(" · ")}` : "No Nerve data was read for this answer."}</div><div className={k("xsmall mut3 mt1")}>{r!.n} of {LIMIT} AI requests used today. This demo answers from its own rules, no AI service is called.</div></>
            : <div className={k("hint")}>Ask about your own day or your overdue work. Answers come from your Nerve data, and Nerve AI can only read. It never changes anything.</div>}
      </div>
    </div>
  );
}
