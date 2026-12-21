"use client";

import { useState, type ReactNode } from "react";
import { fmt } from "@/lib/demos/nerve-media";
import { activeCycle, cycleOf, placesOf, statement, teamName } from "@/lib/demos/nerve-media-creator-rules";
import { before, creatorRows, funnel, money, needRows, production, quality, ranges, recognition, review, signals, spanOf, teamRows, type Range, type Signal, type Span } from "@/lib/demos/nerve-media-creator-stats";
import { ExportForm } from "../../forms";
import { k, useTab } from "../../media-context";
import { B, Bar, Card, Chip, Dialog, TableWrap } from "../../ui";
import { Facts, hrs, None, Pick, rs, share, Subs, title, useCreators } from "./parts";

export const Trend = ({ now, old }: { now: number; old: number }) => {
  if (!old && !now) return <span className={k("t-sub")}>No previous-period baseline</span>;
  const n = now - old;
  return <span className={k("t-sub")} style={{ color: n ? `var(--${n > 0 ? "success" : "danger"})` : "var(--text-2)" }}>{n ? (n > 0 ? "↑" : "↓") : "→"} {Math.abs(n)}{old ? ` (${n > 0 ? "+" : ""}${Math.round((n / old) * 100)}%)` : ""} vs previous</span>;
};
const views = [["overview", "Overview"], ["creators", "Creators"], ["teams", "Teams"], ["content", "Content & review"], ["signals", "Signals"]] as const;
export function Analytics() {
  const { c, modal } = useCreators();
  const [tab, setTab] = useTab(views.map((v) => v[0])), [f, setF] = useState<{ range: Range; from: string; to: string }>({ range: "30d", from: "", to: "" }), s = spanOf(c, f.range, f.from, f.to);
  const day = (key: "from" | "to", label: string) => <input className={k("inp")} type="date" aria-label={label} style={{ width: "auto", height: 30, fontSize: 12 }} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />;
  return (
    <>
      <Subs tabs={views} on={tab} set={setTab}><Pick label="Period" value={f.range} set={(range) => setF({ ...f, range: range as Range })} options={ranges} />{f.range === "custom" && <>{day("from", "From")}{day("to", "To")}</>}<B cls="xs" onClick={() => modal(<ExportForm what={tab === "teams" ? "teams" : tab === "content" ? "opportunities" : "creators"} rows={tab === "teams" ? teamRows(c, s).length : tab === "content" ? needRows(c, s).length : c.creators.length} />)}>Export CSV</B></Subs>
      {tab === "creators" ? <People s={s} /> : tab === "teams" ? <TeamTable s={s} /> : tab === "content" ? <Content s={s} /> : tab === "signals" ? <Signals /> : <Summary s={s} all={() => setTab("signals")} />}
    </>
  );
}
const live = <span className={k("small mut3")}>Live</span>;
function Summary({ s, all }: { s: Span; all: () => void }) {
  const { c, now } = useCreators();
  const p = production(c, s), o = production(c, before(s)), r = review(c, s, now), m = money(c, s), w = recognition(c, s), sig = signals(c, now), bad = quality(c);
  const tile = (label: string, value: ReactNode, meta: string, a: number, b: number) => <div className={k("stat")}><span className={k("stat-main")}><span className={k("stat-label")}>{label}</span><span className={k("stat-val")}>{value}</span><span className={k("stat-meta")}>{meta}</span><Trend now={a} old={b} /></span></div>;
  return (
    <>
      <div className={k("between mb2")}><div className={k("small mut3")}>{s.label} · {fmt(s.from)} – {fmt(s.to)}</div>{live}</div>
      <div className={k("grid g4 sec")}>{tile("Operationally active", p.active, `of ${c.creators.filter((x) => x.status !== "archived").length} on the network`, p.active, o.active)}{tile("Approved content", p.approved, `${p.reviewed} reviewed`, p.approved, o.approved)}{tile("Approval rate", p.rate === null ? "—" : `${p.rate}%`, "of reviewed versions", p.rate ?? 0, o.rate ?? 0)}{tile("Points earned", p.points, "from the point ledger", p.points, o.points)}</div>
      {!!sig.length && <Card cls="mb4" title="Signals" body="flush" actions={<B cls="xs ghost" onClick={all}>All signals</B>}><SignalRows list={sig.slice(0, 4)} /></Card>}
      <div className={k("grid g2 sec")}><Funnel s={s} /><Card title="Review performance" body="pad"><Facts rows={[["Median review time", <b key="m">{hrs(r.median)}</b>], ["Average review time", hrs(r.average)], ["Completion → submission", hrs(r.toSubmit)], ["Changes requested → next version", hrs(r.toResubmit)], ["Awaiting review now", <b key="w">{r.waiting}</b>], ["Longest currently waiting", hrs(r.oldest)]]} /><div className={k("hint mt2")}>Median sits beside average because one submission left for a fortnight should not describe the week.</div></Card></div>
      <div className={k("grid g2 sec")}>
        <Card title="Cost" body="pad"><Facts rows={[["Calculated in the period", rs(m.gross)], ["Actually paid", <b key="p">{rs(m.paid)}</b>], ["Adjustments", rs(m.adjustments)], ["Outstanding (all time)", rs(m.outstanding)], ["Per approved piece (calculated)", m.each ? rs(m.each) : "—"], ["Per approved piece (paid)", m.eachPaid ? rs(m.eachPaid) : "—"]]} /><div className={k("hint mt2")}>Calculated and paid are shown apart, because approving a payout is not paying it. Outstanding is a balance across the whole ledger, not the selected period.</div></Card>
        <Card title="Recognition" body="pad"><Facts rows={[["Achievements earned", w.achievements], ["Creators recognised", w.creators], ["Creator of the Cycle awards", w.crowns], ["Competition results", w.results]]} />{!!w.most.length && <div className={k("mt3")}><div className={k("small mut3")}>Most earned</div>{w.most.map((x) => <div key={x.a.id} className={k("small")}>{x.a.icon} {x.a.name} <span className={k("mut3")}>· {x.times}</span></div>)}</div>}<div className={k("hint mt2")}>Competition scores are not Creator points and are never added to them.</div></Card>
      </div>
      {!!bad.length && <Card title="Data quality" body="flush" foot={<span className={k("hint")}>These records disagree with themselves. They are surfaced, never repaired here. Analytics does not edit the systems it reads.</span>}><TableWrap label="Data quality" head={<><th>Condition</th><th className={k("num")}>Records</th><th>Examples</th></>}>{bad.map((q) => <tr key={q.text}><td className={k("t-main")} style={{ whiteSpace: "normal" }}>{q.text}</td><td className={k("num")}>{q.ids.length}</td><td className={k("small mut3")}>{q.ids.slice(0, 3).map((id) => `#${id}`).join(", ")}</td></tr>)}</TableWrap></Card>}
    </>
  );
}
function Funnel({ s }: { s: Span }) {
  const { c } = useCreators(), f = funnel(c, s), top = Math.max(1, f.assigned);
  return <Card title="Content funnel" body="pad" actions={<span className={k("small mut3")}>unique assignments</span>}>{([["Assigned", f.assigned], ["Accepted", f.accepted], ["Completed", f.completed], ["Sent for review", f.submitted], ["Approved", f.approved]] as const).map(([l, n]) => <div key={l} className={k("mb2")}><div className={k("between small")}><span>{l}</span><b>{n}</b></div><div style={{ display: "grid" }}><Bar pct={(n / top) * 100} /></div></div>)}
    <div className={k("mt3")}><Facts rows={[["Completion rate", share(f.completionRate)], ["Submission rate (of completed)", share(f.submissionRate)], ["Approval rate (of submitted)", share(f.approvalRate)], ["Approved without a revision", share(f.firstPass)], ["Changes requested", f.changes], ["Rejected", f.rejected]]} /></div><div className={k("hint mt2")}>Every stage counts unique assignments from the period, followed to where they have reached. Review decisions are counted separately. One assignment can produce several.</div></Card>;
}
export const tones = { critical: "st-danger", attention: "st-warn", info: "st-info" };
const SignalRows = ({ list }: { list: Signal[] }) => list.length ? <TableWrap label="Signals" head={<><th style={{ width: 120 }}>Severity</th><th>Condition</th></>}>{list.map((x) => <tr key={x.kind}><td><span className={k(`status ${tones[x.level]}`)}>{title(x.level)}</span></td><td className={k("t-main")} style={{ whiteSpace: "normal" }}>{x.text}<div className={k("t-sub")}>{x.kind}</div></td></tr>)}</TableWrap> : <None title="Nothing needs attention" icon="✓" pad={26}>No operational signal is above its threshold.</None>;
function Signals() {
  const { c, now, go } = useCreators();
  return <Card title="Operational signals" body="flush" actions={<span className={k("f gap2 ac")}>{live}<B cls="xs ghost" onClick={() => go(`/media/creator/assistant?ask=${encodeURIComponent("What operational signals need attention, and what is behind them?")}`)}>Ask AI</B></span>} foot={<span className={k("hint")}>A signal describes a condition (a backlog, a deadline, a balance), never a person. Thresholds are fixed, so “critical” always means the same thing.</span>}><SignalRows list={signals(c, now)} /></Card>;
}
const N = ({ children, b }: { children: ReactNode; b?: boolean }) => <td className={k(b ? "num" : "num small")}>{b ? <b>{children}</b> : children}</td>;
const heads = (list: string[]) => list.map((h) => <th key={h} className={k("num")}>{h}</th>);
function TeamTable({ s }: { s: Span }) {
  const { c } = useCreators();
  return <Card title="Teams" body="flush" actions={live} foot={<span className={k("hint")}>Figures are the members’ own, summed on read. No team total is stored. “Produced” means a member completed an assignment or submitted content in the period. These are counts, not a ranking of teams.</span>}><TableWrap label="Teams" head={<><th>Team</th>{heads(["Members", "Produced", "Assignments", "Completed", "Submitted", "Approved", "Approval", "Points"])}</>}>{teamRows(c, s).map((x) => <tr key={x.t.id}><td className={k("t-main")}>{x.t.name}</td><N>{x.members}</N><N>{x.active}</N><N>{x.assigned}</N><N>{x.completed}</N><N>{x.submissions}</N><N b>{x.approved}</N><N>{share(x.rate)}</N><td className={k("num")}>{x.points}</td></tr>)}</TableWrap></Card>;
}
function Content({ s }: { s: Span }) {
  const { c, now } = useCreators(), r = review(c, s, now), rows = needRows(c, s), events = [...new Set(rows.map((x) => x.event))].map((e) => { const mine = rows.filter((x) => x.event === e), add = (key: "assigned" | "completed" | "approved") => mine.reduce((n, x) => n + x[key], 0); return { e, needs: mine.length, creators: new Set(mine.flatMap((x) => x.creators)).size, assigned: add("assigned"), completed: add("completed"), approved: add("approved") }; });
  return (
    <>
      <div className={k("grid g2 sec")}><Funnel s={s} /><Card title="Review" body="pad"><Facts rows={[["Reviewed in the period", r.reviewed], ["Median review time", <b key="m">{hrs(r.median)}</b>], ["Average review time", hrs(r.average)], ["Awaiting review", r.waiting]]} /></Card></div>
      <Card cls="mb4" title="What converts into content" body="flush">{rows.length ? <TableWrap label="What converts into content" head={<><th>Requirement</th><th>Event</th>{heads(["Interested", "Assigned", "Completed", "Approved", "Interest→Selected", "Assigned→Done"])}</>}>{rows.map((x) => <tr key={x.o.id}><td className={k("t-main")}>{x.o.title}</td><td className={k("small")}>{x.event.title}{x.event.date && <div className={k("t-sub")}>{fmt(x.event.date)}</div>}</td><N>{x.interested}</N><N>{x.assigned}</N><N>{x.completed}</N><N b>{x.approved}</N><N>{share(x.chosen)}</N><N>{share(x.finished)}</N></tr>)}</TableWrap> : <None pad={30}>No opportunities in this period.</None>}</Card>
      {!!events.length && <Card title="Events" body="flush"><TableWrap label="Events" head={<><th>Event</th><th>Date</th>{heads(["Requirements", "Creators", "Assignments", "Completed", "Approved"])}</>}>{events.map((x) => <tr key={x.e.id}><td className={k("t-main")}>{x.e.title}</td><td className={k("small")}>{fmt(x.e.date)}</td><N>{x.needs}</N><N>{x.creators}</N><N>{x.assigned}</N><N>{x.completed}</N><N b>{x.approved}</N></tr>)}</TableWrap></Card>}
    </>
  );
}
function People({ s }: { s: Span }) {
  const { c, modal } = useCreators(), rows = creatorRows(c, s);
  return <Card title="Creators" body="flush" actions={<Chip>{rows.length}</Chip>} foot={<span className={k("hint")}>“Weeks active” is how many weeks of the period the creator produced in. It measures spread over time, not quality. A creator can be consistent and still be asked for revisions.</span>}><TableWrap label="Creators" head={<><th>Creator</th><th>Team</th>{heads(["Assigned", "Completed", "Submitted", "Approved", "Approval", "Weeks active", "Points"])}<th className={k("num")} /></>}>{rows.map((x) => <tr key={x.p.id}><td className={k("t-main")}>{x.p.name}{x.p.status !== "active" && <div className={k("t-sub")}>{title(x.p.status)}</div>}</td><td className={k("small")}>{x.team ?? "—"}</td><N>{x.assigned}</N><N>{x.completed}</N><N>{x.submissions}</N><N b>{x.approved}</N><N>{share(x.rate)}</N><N>{x.weeks} <span className={k("mut3")}>({Math.round((x.weeks / x.of) * 100)}%)</span></N><td className={k("num")}>{x.points}</td><td className={k("num nowrap")}><B cls="xs ghost" onClick={() => modal(<One id={x.p.id} s={s} />, "wide")}>Open</B></td></tr>)}</TableWrap></Card>;
}
function One({ id, s }: { id: number; s: Span }) {
  const { c, now } = useCreators(), p = c.creators.find((x) => x.id === id)!, only = (x: number) => x === id;
  const x = production(c, s, only), o = production(c, before(s), only), f = funnel(c, s, only), r = review(c, s, now, only), row = creatorRows(c, s).find((y) => y.p.id === id)!, cycle = activeCycle(c), old = cycleOf(c, (cycle?.id ?? 0) - 1), board = cycle ? placesOf(c, cycle.id) : [], place = board.find((y) => y.creator === id), was = old && placesOf(c, old.id).find((y) => y.creator === id);
  return (
    <Dialog plain title={p.name} sub={`${teamName(c, p.team) ?? "No team"} · ${s.label}. Every figure is computed from the point ledger, the submissions and the assignments. There is no score here.`}>
      <div className={k("grid g2")} style={{ gap: 20 }}>
        <div><div className={k("small mut3 mb2")}>Production</div><Facts rows={[["Assignments", f.assigned], ["Completed", <>{x.completed} <Trend now={x.completed} old={o.completed} /></>], ["Submitted versions", <>{x.submissions} <Trend now={x.submissions} old={o.submissions} /></>], ["Approved", <><b>{x.approved}</b> <Trend now={x.approved} old={o.approved} /></>], ["Approval rate", share(x.rate)], ["First-pass approvals", share(f.firstPass)], ["Weeks produced in", `${row.weeks} of ${row.of}`]]} /></div>
        <div><div className={k("small mut3 mb2")}>Standing</div><Facts rows={[[`Rank${cycle ? ` · ${cycle.label}` : ""}`, place ? `#${place.place} of ${board.length}` : "—"], !!old && [old.label, was ? `#${was.place}` : "—"], ["Points in the period", <>{x.points} <Trend now={x.points} old={o.points} /></>], ["Median review wait", hrs(r.median)], ["Achievements", c.awards.filter((a) => a.creator === id && !a.revoked).length], ["Paid", rs(c.payouts.filter((y) => y.creator === id).reduce((n, y) => n + statement(c, y).paid, 0))]]} /></div>
      </div>
    </Dialog>
  );
}
