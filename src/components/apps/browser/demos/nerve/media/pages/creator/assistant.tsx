"use client";

import { useState } from "react";
import { fmt } from "@/lib/demos/nerve-media";
import { ask, before, funnel, money, production, ranges, recognition, review, signals, spanOf, type Answer, type Range } from "@/lib/demos/nerve-media-creator-stats";
import { k } from "../../media-context";
import { B, Card, TableWrap } from "../../ui";
import { tones, Trend } from "./analytics";
import { Facts, hrs, Pick, rs, share, title, useCreators } from "./parts";

const prompts = ["Give me today’s Creator Network summary.", "What’s the review backlog?", "Which teams completed the most content this month?"], LIMIT = 25;
export function Assistant() {
  const { c, now, run, say, path } = useCreators();
  const first = new URLSearchParams(path.split("?")[1]).get("ask") ?? "", [q, setQ] = useState(""), [list, setList] = useState<Answer[]>(() => (first ? [ask(c, first, now)] : []));
  const go = () => {
    if (q.trim().length < 3) return say("Ask a question first", true);
    if (c.asked >= LIMIT) return say("You have reached today’s assistant limit. It resets at midnight.", true);
    setList([ask(c, q.trim(), now), ...list].slice(0, 8)); setQ(""); run((x) => ({ asked: x.asked + 1 }));
  };
  return (
    <>
      <Card cls="mb4" title="Ask" body="pad" actions={<span className={k("small mut3")}>{c.asked} of {LIMIT} today · tools in your scope</span>}>
        <textarea className={k("inp")} rows={2} aria-label="Your question" placeholder={prompts[0]} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) go(); }} />
        <div className={k("between wrap mt2")} style={{ gap: 8 }}><span className={k("f gap2 wrap")}>{prompts.map((x) => <B key={x} cls="xs ghost" onClick={() => setQ(x)}>{x}</B>)}</span><B cls="primary" onClick={go}>Ask</B></div>
        <div className={k("hint mt2")}>Answers come from your own Creator Network data. The assistant cannot award points, move money or approve work, and it asks before sending anything. In this demo the answers are worked out on this page, with no AI service.</div>
      </Card>
      <div aria-live="polite">{list.map((a, i) => <Card key={list.length - i} cls="mb4" title={a.question} body="pad" foot={!!a.sources.length && <span className={k("hint")}>Read from {a.sources.join(", ")}</span>}><div>{a.answer}</div>{!!a.facts.length && <Points head="From your Creator Network data" list={a.facts} />}{!!a.advice.length && <Points head="Suggested: the assistant’s interpretation, not a Nerve figure" list={a.advice} />}</Card>)}</div>
      <Brief /><Automations />
      <Card cls="sec" title="External platforms" body="pad"><div className={k("small mut3")}>No platform is connected. Nothing is published, imported or measured from Instagram, YouTube or any other service.</div><div className={k("hint mt2")}>A platform can be added when access is granted. When one is, external metrics stay separate from Creator points.</div></Card>
    </>
  );
}
const Points = ({ head, list }: { head: string; list: string[] }) => <div className={k("mt3")}><div className={k("small mut3")}>{head}</div><ul className={k("small")} style={{ margin: "4px 0 0", paddingLeft: 18, listStyle: "disc" }}>{list.map((x) => <li key={x}>{x}</li>)}</ul></div>;
function Brief() {
  const { c, now, say } = useCreators(), [range, setRange] = useState<Range>("7d");
  const s = spanOf(c, range), p = production(c, s), o = production(c, before(s)), f = funnel(c, s), r = review(c, s, now), m = money(c, s), w = recognition(c, s), sig = signals(c, now), both = (a: number, b: number) => <>{a} <Trend now={a} old={b} /></>;
  const copy = () => { const text = [`Management brief, ${s.label}`, `Approved: ${p.approved}`, `Submissions: ${p.submissions}`, `Points earned: ${p.points}`, `Awaiting review: ${r.waiting}`, `Outstanding: ${rs(m.outstanding)}`, ...sig.map((x) => x.text)].join("\n"); if (!navigator.clipboard) return say("Copying is not available in this browser", true); navigator.clipboard.writeText(text).then(() => say("Brief copied"), () => say("Copying is not allowed here", true)); };
  return (
    <Card cls="mb4" title="Management brief" body="pad" actions={<span className={k("f gap2 ac wrap")}><span className={k("small mut3")}>Computed by Nerve · {fmt(c.today)}</span><Pick label="Period" value={range} set={(x) => setRange(x as Range)} options={ranges.filter((x) => x[0] !== "custom")} /><B cls="xs" onClick={copy}>Copy</B></span>} foot={<span className={k("hint")}>Every figure is computed from the point ledger, the submissions, the payouts and the recognition records. Nothing here was written by a model, and nothing here changed anything.</span>}>
      <div className={k("small mut3 mb2")}>{s.label} · {fmt(s.from)} – {fmt(s.to)}</div>
      <div className={k("grid g2")} style={{ gap: 24 }}>
        <div><div className={k("small mut3 mb2")}>Production</div><Facts rows={[["Operationally active creators", both(p.active, o.active)], ["Assignments completed", both(p.completed, o.completed)], ["Submissions", both(p.submissions, o.submissions)], ["Approved", both(p.approved, o.approved)], ["Approval rate", share(p.rate)], ["First-pass approvals", share(f.firstPass)], ["Points earned", both(p.points, o.points)]]} /></div>
        <div><div className={k("small mut3 mb2")}>Review and recognition</div><Facts rows={[["Awaiting review", <b key="w">{r.waiting}</b>], ["Waiting over 24 hours", r.over24], ["Median review time", hrs(r.median)], ["Achievements earned", w.achievements], ["Creator of the Cycle awards", w.crowns], ["Competitions running", c.comps.filter((x) => x.status === "active").length]]} /></div>
      </div>
      <div className={k("mt3")}><div className={k("small mut3 mb2")}>Money</div><Facts rows={[["Calculated", rs(m.gross)], ["Paid", <b key="p">{rs(m.paid)}</b>], ["Outstanding (all time)", rs(m.outstanding)]]} /></div>
      {sig.length ? <div className={k("mt3")}><div className={k("small mut3 mb2")}>Operational signals</div>{sig.map((x) => <div key={x.kind} className={k("small mb2")}><span className={k(`status ${tones[x.level]}`)}>{title(x.level)}</span> {x.text}</div>)}</div> : <div className={k("hint mt3")}>No operational signal is above its threshold.</div>}
    </Card>
  );
}
function Automations() {
  const { c, run } = useCreators();
  return <Card cls="mb4" title="Automations" body="flush" actions={<span className={k("small mut3")}>Last run {fmt(c.today)} · 2 notifications</span>} foot={<span className={k("hint")}>Each rule notices a condition and notifies somebody; none awards points, moves money or calls a model. A repeated notification is held back while the first is still unread.</span>}>
    <TableWrap label="Automations" head={<><th>Rule</th><th>When it fires</th><th>What it does</th><th className={k("num")}>Status</th></>}>{c.automations.map((a) => <tr key={a.key}><td className={k("t-main")}>{a.name}<div className={k("t-sub")}>{a.key}</div></td><td className={k("small")} style={{ whiteSpace: "normal" }}>{a.trigger}</td><td className={k("small")} style={{ whiteSpace: "normal" }}>{a.action}</td><td className={k("num nowrap")}><span className={k(`status ${a.on ? "st-success" : "st-neutral"}`)}>{a.on ? "On" : "Off"}</span> <B cls="xs ghost" onClick={() => run((now) => ({ automations: now.automations.map((x) => (x.key === a.key ? { ...x, on: !x.on } : x)) }), `${a.key} ${a.on ? "disabled" : "enabled"}`, `${a.on ? "disabled" : "enabled"} ${a.key}`)}>{a.on ? "Disable" : "Enable"}</B></td></tr>)}</TableWrap>
  </Card>;
}
