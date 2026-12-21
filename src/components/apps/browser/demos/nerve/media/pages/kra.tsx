"use client";

import { useState } from "react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { tell } from "@/lib/demos/nerve-media-actions";
import { fmt, kraAchieved, kraTotals, plural, reviews, teamIds, userOf } from "@/lib/demos/nerve-media";
import type { Kra } from "@/lib/demos/nerve-media-types";
import { k, useM } from "../media-context";
import { andList, B, Bar, Card, Chip, Dialog, Field, Kpi, Live, Num, opens, PageHero, Row, TableWrap, Who } from "../ui";

export default function KraPage() {
  const { d, me, go, modal, say } = useM();
  const c = d.cycle, manages = reviews(me), mine = d.kras.filter((x) => x.user === me.id), { weight: total, scored, score } = kraTotals(d, mine);
  const selfDone = mine.filter((x) => x.self !== undefined).length, leadDone = mine.filter((x) => x.lead !== undefined).length, left = daysBetween(d.today, c.to), ended = left < 0;
  const scope = teamIds(d, me), state = !mine.length ? "Reviews open" : leadDone >= mine.length ? "Reviewed" : selfDone >= mine.length ? "Manager review" : "Self review due";
  const selfReview = () => mine.length ? modal(<Review user={me.id} by="self" />, "wide") : say("You have no KRAs to review this cycle", true);
  return (
    <>
      <PageHero icon="target" group="Insight" title="KRA" tag="What we’re measured on"
        live={ended ? <Live tone="warn">Cycle ended {fmt(c.to)} · {state.toLowerCase()}</Live> : total !== 100 ? <Live tone="warn">Weights total {total} of 100</Live> : <Live tone="info">{plural(left, "day")} left in {c.label}</Live>}
        sub={<>{ended ? `${c.label} ended on ${fmt(c.to)}` : `Objectives for ${c.label}`}: {andList([<><b>{plural(mine.length, "KRA")}</b> weighted <b>{total}/100</b></>, ...(mine.length ? [scored < total ? <>a score of <b>{score.toFixed(1)}</b> from the {scored}% scored so far</> : <>a projected score of <b>{score.toFixed(1)}</b></>] : [])])}.</>}
        actions={<>{manages && <B icon="plus" onClick={() => modal(<NewCycle />)}>New cycle</B>}<B icon="plus" onClick={() => modal(<NewKra user={me.id} />)}>Add KRA</B><B cls="primary" icon="edit" onClick={selfReview}>{!selfDone ? "Start" : selfDone < mine.length ? "Continue" : "Edit"} self review</B></>}
        kpis={[<Kpi key="a" label="Cycle" txt value={c.label} meta={`${fmt(c.from)} → ${fmt(c.to)}`} />, <Kpi key="b" label="Weightage" value={<Num n={total} u="/100" />} tone={total !== 100 ? "alert" : ""} meta={total === 100 ? <span className={k("delta up")}>✔ valid</span> : "must total exactly 100 at submission"} />, <Kpi key="c" label={scored < total ? "Score so far" : "Projected score"} value={score.toFixed(1)} meta={scored < total ? `${total - scored}% of weight not scored yet` : "weight × achievement, summed"} />, ended ? <Kpi key="d" label="Review status" txt value={state} meta={`Cycle ended ${fmt(c.to)}`} /> : <Kpi key="d" label="Days left in cycle" value={left} meta="reviews open at cycle end" />]} />
      <div className={k("card mb4")}>
        <div className={k("card-head")}><h3>My KRAs: {c.label}</h3></div>
        <div className={k("card-body flush")}><div className={k("tbl-wrap")} tabIndex={0} role="region" aria-label="My KRAs"><table className={k("tbl")}><thead><tr><th>KRA</th><th>Source</th><th>Target</th><th className={k("num")}>Weight</th><th style={{ width: 180 }}>Achievement</th><th className={k("num")}>Contribution</th></tr></thead>
          <tbody>{mine.map((x) => { const a = kraAchieved(d, x); return <tr key={x.id}><td className={k("t-main")}>{x.title}</td><td>{x.auto ? <Chip cls="sel">⚙ auto</Chip> : <Chip>✎ manual</Chip>}</td><td className={k("small mut")}>{x.target}</td><td className={k("num b")}>{x.weight}%</td><td>{a === null ? <span className={k("small mut3")}>{x.auto ? "not measured yet" : "manager-scored"}</span> : <div className={k("f ac gap2")}><Bar pct={a} cls={a < 70 ? "danger" : a < 90 ? "warn" : ""} /><span className={k("xsmall b")}>{a}%</span></div>}</td><td className={k("num")}>{a === null ? "—" : ((x.weight * a) / 100).toFixed(1)}</td></tr>; })}{!mine.length && <tr><td colSpan={6} className={k("tbl-empty")}>No KRAs set for this cycle.</td></tr>}</tbody>
          {mine.length > 0 && <tfoot><tr style={{ background: "var(--surface-2)" }}><td colSpan={3} className={k("b")}>Total</td><td className={k("num b")} style={total !== 100 ? { color: "var(--danger)" } : undefined}>{total}%</td><td /><td className={k("num b")}>{score.toFixed(1)}{scored < total && <div className={k("t-sub nowrap")}>{scored}% scored</div>}</td></tr></tfoot>}</table></div></div>
        {total !== 100 && <div className={k("card-foot")} style={{ background: "var(--danger-bg)", color: "var(--danger)" }}><span><b>Weights must total exactly 100</b> before the cycle can be submitted. Currently {total}.</span></div>}
      </div>
      <div className={k("grid g2")}>
        <Card title="Review flow"><div className={k("tl")}>
          <div className={k("tl-item")}><span className={k(`tl-dot ${mine.length && selfDone >= mine.length ? "ok" : ""}`)} /><div className={k("tl-head")}><b>Self review</b>{mine.length > 0 && <Chip>{selfDone} of {mine.length} reviewed</Chip>}</div><div className={k("tl-body")}>Comment + self score per item. You can revise until the manager phase opens.</div></div>
          <div className={k("tl-item")}><span className={k(`tl-dot ${mine.length && leadDone >= mine.length ? "ok" : ""}`)} /><div className={k("tl-head")}><b>Manager review</b><Chip>{ended ? "open since" : "opens"} {fmt(c.to)}</Chip></div><div className={k("tl-body")}>Comment + score. Auto-metric items arrive pre-filled from snapshots. The conversation is about the manual items and the context, not about reconstructing numbers.</div></div>
          <div className={k("tl-item")}><span className={k("tl-dot")} /><div className={k("tl-head")}><b>Final score</b></div><div className={k("tl-body")}>Σ(weight × achievement). History is immutable per quarter.</div></div>
        </div></Card>
        {manages && <Card title="Team roll-up" body="flush" foot={`${scope.filter((id) => !d.kras.some((x) => x.user === id)).length} people have no KRAs set this cycle.`}>
          <TableWrap label="Team KRAs" head={<><th>Person</th><th className={k("num")}>KRAs</th><th className={k("num")}>Weight</th><th className={k("num")}>Score</th><th><span className={k("sr-only")}>Actions</span></th></>}>{scope.map((id) => { const list = d.kras.filter((x) => x.user === id), t = kraTotals(d, list); return <tr key={id} className={k("click")} {...opens(() => go(`/media/team/${id}`))}><td><Who id={id} sub={null} /></td><td className={k("num")}>{list.length || <span className={k("mut3")}>—</span>}</td><td className={k("num")} style={list.length && t.weight !== 100 ? { color: "var(--danger)" } : undefined}>{list.length ? `${t.weight}%` : "—"}</td><td className={k("num")}>{list.length ? <>{t.score.toFixed(0)}{t.scored < t.weight && <div className={k("t-sub")}>{t.scored}% scored</div>}</> : "—"}</td><td className={k("num nowrap")}><B cls="xs" aria-label={`Add a KRA for ${userOf(d, id).name}`} onClick={() => modal(<NewKra user={id} />)}>＋</B>{list.length > 0 && <> <B cls="xs" onClick={() => modal(<Review user={id} by="lead" />, "wide")}>Review</B></>}</td></tr>; })}</TableWrap>
        </Card>}
      </div>
    </>
  );
}

function NewCycle() {
  const { d, change, closeModal, say } = useM();
  const [f, setF] = useState({ label: "", from: d.today, to: addDays(d.today, 90) });
  const save = () => { if (!f.label.trim()) return say("Label is required", true); if (f.to <= f.from) return say("The cycle ends before it starts", true); change((now) => ({ cycle: { ...f, label: f.label.trim(), closed: false }, kras: now.kras.map(({ self: _s, selfNote: _n, lead: _l, leadNote: _m, ...x }) => x) }), "KRA cycle opened. Goals carried over, scores start fresh", { kind: "create", what: `opened the KRA cycle “${f.label.trim()}”` }); closeModal(); };
  return <Dialog title="New KRA cycle" foot={<B cls="primary" onClick={save}>Open cycle</B>}><Field label="Label" need><input className={k("inp")} placeholder="e.g. Q3 2026-27" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></Field><Row><Field label="Starts"><input className={k("inp")} type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field><Field label="Ends"><input className={k("inp")} type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field></Row></Dialog>;
}
function NewKra({ user }: { user: number }) {
  const { d, me, change, closeModal, say } = useM();
  const [f, setF] = useState({ user, title: "", auto: "" as "" | NonNullable<Kra["auto"]>, weight: 20, target: "" });
  const save = () => { if (!f.title.trim()) return say("Title is required", true); change((now) => ({ kras: [...now.kras, { id: now.next, user: f.user, title: f.title.trim(), auto: f.auto || null, weight: Math.max(0, Math.min(100, f.weight)), target: f.target.trim() }], ...tell(now, me.id, [f.user], { title: "A KRA was added for you", body: f.title.trim(), icon: "target", go: "/media/kra" }, now.next + 1) }), "KRA added", { kind: "create", what: `added the KRA “${f.title.trim()}”` }); closeModal(); };
  return <Dialog title="Add KRA" foot={<B cls="primary" onClick={save}>Add KRA</B>}>
    {reviews(me) && <Field label="For"><select className={k("inp")} value={f.user} onChange={(e) => setF({ ...f, user: Number(e.target.value) })}>{d.users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>}
    <Field label="Title" need><input className={k("inp")} placeholder="e.g. Reporting consistency ≥ 95%" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
    <Row><Field label="Source"><select className={k("inp")} value={f.auto} onChange={(e) => setF({ ...f, auto: e.target.value as typeof f.auto })}><option value="">Manual</option><option value="consistency">Auto: reporting consistency</option><option value="on_time">Auto: on-time delivery</option><option value="delivered">Auto: deliverables completed</option><option value="team">Auto: team consistency</option></select></Field><Field label="Weight (%)"><input className={k("inp")} type="number" min={0} max={100} value={f.weight} onChange={(e) => setF({ ...f, weight: Number(e.target.value) })} /></Field></Row>
    <Field label="Target"><input className={k("inp")} placeholder="e.g. ≥ 95% on-time" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></Field></Dialog>;
}
function Review({ user, by }: { user: number; by: "self" | "lead" }) {
  const { d, me, change, closeModal, say } = useM();
  const list = d.kras.filter((x) => x.user === user), self = by === "self";
  const [f, setF] = useState(() => Object.fromEntries(list.map((x) => [x.id, { score: String((self ? x.self : x.lead) ?? (self ? "" : kraAchieved(d, x) ?? "")), note: (self ? x.selfNote : x.leadNote) ?? "" }])));
  const set = (id: number, part: Partial<{ score: string; note: string }>) => setF({ ...f, [id]: { ...f[id], ...part } });
  const save = () => {
    if (Object.values(f).some((x) => x.score !== "" && (Number(x.score) < 0 || Number(x.score) > 100))) return say("Scores go from 0 to 100", true);
    if (Object.values(f).every((x) => x.score === "")) return say("Nothing to submit", true);
    change((now) => ({ kras: now.kras.map((x) => { const y = f[x.id]; return !y || y.score === "" ? x : self ? { ...x, self: Number(y.score), selfNote: y.note } : { ...x, lead: Number(y.score), leadNote: y.note }; }), ...tell(now, me.id, self ? now.users.filter((u) => u.role === "admin").map((u) => u.id) : [user], { title: self ? "Self review submitted" : "Your KRAs were reviewed", body: self ? `${me.name} finished the self review.` : `${me.name} scored your KRAs.`, icon: "target", go: "/media/kra" }) }), `${self ? "Self" : "Manager"} review submitted`, { kind: "other", what: self ? "submitted a KRA self review" : `reviewed ${userOf(d, user).name}’s KRAs` });
    closeModal();
  };
  return <Dialog title={self ? "Self review" : `Manager review: ${userOf(d, user).name}`} sub={self ? "Score each KRA 0–100 and add context; the manager scores next." : "Achievement per KRA, 0–100. Measured goals are filled in from the figures."} foot={<B cls="primary" onClick={save}>Submit {self ? "self" : "manager"} review</B>}>
    {list.map((x) => <div key={x.id} className={k("field")}><span className={k("lbl")}>{x.title} <span className={k("mut3")}>({x.weight}%)</span></span><Row><input className={k("inp")} type="number" min={0} max={100} aria-label={`Score for ${x.title}`} placeholder="score 0–100" value={f[x.id].score} disabled={!self && !!x.auto} onChange={(e) => set(x.id, { score: e.target.value })} /><input className={k("inp")} aria-label={`Comment on ${x.title}`} placeholder="comment" value={f[x.id].note} onChange={(e) => set(x.id, { note: e.target.value })} /></Row>{!self && x.self !== undefined && <span className={k("hint")}>Self score {x.self}{x.selfNote && `: ${x.selfNote}`}</span>}</div>)}</Dialog>;
}
