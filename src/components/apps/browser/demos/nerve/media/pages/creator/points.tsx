"use client";

import { useState } from "react";
import { fmt, plural } from "@/lib/demos/nerve-media";
import type { CycleStatus, Entry, PointRule } from "@/lib/demos/nerve-media-creator";
import { activeCycle, adjust, canReverse, claimWaiting, creatorName, creatorOf, cycleOf, cycleProblem, cycleTotals, placesOf, reverse, setCycle, teamName } from "@/lib/demos/nerve-media-creator-rules";
import { k, useTab } from "../../media-context";
import { B, Card, Chip, Confirm, TableWrap } from "../../ui";
import { FormDialog, None, on, Pick, Pts, pts, reason, short, Subs, title, useCreators, usePages, whole } from "./parts";

export const sources = { approved_submission: "Approved work", manual: "Manual adjustment", reversal: "Reversal" };
export const useCycles = () => { const { c } = useCreators(); return c.cycles.map((x) => [String(x.id), x.label] as const); };
export function Points() {
  const { modal } = useCreators();
  const [tab, setTab] = useTab(["board", "ledger", "setup"] as const);
  return <><Subs tabs={[["board", "Leaderboard"], ["ledger", "Ledger"], ["setup", "Rules & cycles"]]} on={tab} set={setTab}><B cls="xs" onClick={() => modal(<AdjustForm />)}>Manual adjustment</B></Subs>{tab === "ledger" ? <Ledger /> : tab === "setup" ? <Setup /> : <Board />}</>;
}
function Board() {
  const { c } = useCreators(), cycles = useCycles(), [pick, setPick] = useState("active");
  const x = pick === "active" ? activeCycle(c) : cycleOf(c, Number(pick)), rows = x ? placesOf(c, x.id) : [];
  return (
    <div className={k("card")}>
      <div className={k("card-head wrap")}><h3>{x?.label ?? "Leaderboard"}</h3><div className={k("ca f gap2 ac wrap")}>{x && <><Chip cls={x.status === "active" ? "sel" : ""}>{title(x.status)}</Chip><span className={k("small mut3")}>{fmt(x.from)} – {fmt(x.to)}</span></>}<Pick label="Cycle" value={pick} set={setPick} options={[["active", "Active cycle"], ...cycles]} /></div></div>
      <div className={k("card-body flush")}>{!x ? <None title="No scoring cycle is running">Open Rules &amp; cycles to start one. Points earned meanwhile are kept and placed into a cycle later.</None> : !rows.length ? <None title={`Nothing earned yet in ${x.label}`}>The board fills as submissions are approved.</None>
        : <TableWrap label="Leaderboard" head={<><th style={{ width: 64 }}>Place</th><th>Creator</th><th>Team</th><th className={k("num")}>Points</th></>}>{rows.map((r) => { const p = creatorOf(c, r.creator)!; return <tr key={p.id}><td className={k("num")}>{r.place <= 3 ? <b>{r.place}</b> : r.place}</td><td className={k("t-main")}>{p.name}{p.status !== "active" && <div className={k("t-sub")}>{title(p.status)}</div>}</td><td className={k("small")}>{teamName(c, p.team) ?? "—"}</td><td className={k("num")}><b>{r.points}</b></td></tr>; })}</TableWrap>}</div>
    </div>
  );
}
function Ledger() {
  const { c, modal } = useCreators(), cycles = useCycles(), [f, setF] = useState({ cycle: "all", source: "all" });
  const rows = c.entries.filter((e) => (f.cycle === "all" || (f.cycle === "pending" ? e.cycle === null : e.cycle === Number(f.cycle))) && (f.source === "all" || e.source === f.source)).sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id), page = usePages(rows), sum = rows.reduce((n, e) => n + e.points, 0);
  return (
    <div className={k("card")}>
      <div className={k("card-head wrap")} style={{ gap: 8 }}><h3>Ledger</h3><div className={k("ca f gap2 ac wrap")}><Chip>{rows.length} entr{rows.length === 1 ? "y" : "ies"} · {pts(sum)}</Chip><Pick label="Cycle" value={f.cycle} set={(cycle) => { setF({ ...f, cycle }); page.first(); }} options={[["all", "All cycles"], ["pending", "Waiting for a cycle"], ...cycles]} /><Pick label="Source" value={f.source} set={(source) => { setF({ ...f, source }); page.first(); }} options={[["all", "Every source"], ...Object.entries(sources)]} /></div></div>
      <div className={k("card-body flush")}>{rows.length ? <TableWrap label="Point ledger" head={<><th>When</th><th>Creator</th><th className={k("num")}>Points</th><th>What for</th><th>Cycle</th><th>Recorded by</th><th className={k("num")}>Correct</th></>}>{page.shown.map((e) => <tr key={e.id}><td className={k("small nowrap")}>{on(e.at)}</td><td className={k("t-main")}>{creatorName(c, e.creator)}</td><td className={k("num")}><Pts n={e.points} /></td><td className={k("t-main")} style={{ whiteSpace: "normal" }}>{e.reason}<div className={k("t-sub")}>{e.rule ? `${c.rules.find((r) => r.id === e.rule)?.name} · ` : ""}{sources[e.source]}</div></td><td className={k("small")}>{cycleOf(c, e.cycle)?.label ?? <span className={k("mut3")}>Waiting for a cycle</span>}</td><td className={k("small")}>{e.by}</td><td className={k("num nowrap")}>{canReverse(c, e) ? <B cls="xs ghost" onClick={() => modal(<ReverseForm e={e} />)}>Reverse</B> : <span className={k("mut3")}>—</span>}</td></tr>)}</TableWrap> : <None title="No transactions">Points appear here as work is approved or an adjustment is recorded.</None>}</div>
      <div className={k("card-foot between wrap")} style={{ gap: 12 }}><span className={k("hint")}>Nothing here can be edited or deleted. A mistake is corrected by a reversal, which is a new transaction of its own.</span>{page.bar}</div>
    </div>
  );
}
const steps: Record<CycleStatus, [CycleStatus, string, string][]> = { draft: [["active", "Activate", "primary"], ["archived", "Archive", "ghost"]], active: [["closed", "Close", ""]], closed: [["active", "Reopen", "ghost"], ["archived", "Archive", "ghost"]], archived: [] };
function Setup() {
  const { c, modal, run, say } = useCreators();
  const loose = c.entries.filter((e) => e.cycle === null), homes = c.cycles.filter((x) => x.status === "active" || x.status === "draft"), [home, setHome] = useState("");
  const into = Number(home) || homes[0]?.id;
  const move = (id: number, label: string, to: CycleStatus) => {
    const problem = cycleProblem(c, id, to);
    if (problem) return say(problem, true);
    const go = () => run((now) => setCycle(now, id, to), `${label} is ${to === "active" ? "now active" : to}`, `set ${label} to ${to}`);
    if (to === "closed") modal(<Confirm title={`Close ${label}`} sub="The standings stay exactly as they are and remain readable. Nothing new is added to a closed cycle, and it is never restated. Later corrections belong in an open cycle. Points earned while no cycle is running are kept, waiting to be placed." yes="Close cycle" run={go} />);
    else go();
  };
  return (
    <>
      {!!loose.length && <Card cls="mb4" body="pad"><div className={k("between wrap")} style={{ gap: 12 }}><div><b>{plural(loose.length, "transaction")} ({pts(loose.reduce((n, e) => n + e.points, 0))}) {loose.length === 1 ? "is" : "are"} waiting for a cycle</b><div className={k("small mut3")}>Earned while no cycle was running. They are recorded, not lost. Place them into a cycle when you are ready.</div></div>{homes.length ? <span className={k("f gap2 ac wrap")}><Pick label="Cycle to place them in" value={String(into)} set={setHome} options={homes.map((x) => [String(x.id), x.label] as const)} /><B cls="primary" onClick={() => run((now) => claimWaiting(now, into!), `Placed into ${cycleOf(c, into!)?.label}`, "placed waiting points into a cycle")}>Place into cycle</B></span> : <span className={k("small mut3")}>Create a cycle first.</span>}</div></Card>}
      <div className={k("grid g2")}>
        <Card title="Point rules" body="flush" actions={<B cls="xs primary" icon="plus" onClick={() => modal(<RuleForm />)}>Rule</B>} foot={<span className={k("hint")}>Changing a rule affects future awards only. What was already earned keeps the value it was awarded at. A rule that has awarded points is retired, never deleted.</span>}>
          <TableWrap label="Point rules" head={<><th>Rule</th><th className={k("num")}>Points</th><th className={k("num")}>Awarded</th><th className={k("num")} /></>}>{c.rules.map((r) => <tr key={r.id}><td className={k("t-main")}>{r.name}{r.about && <div className={k("t-sub")} style={{ whiteSpace: "normal" }}>{r.about}</div>}{!r.active && <div className={k("t-sub")}>Retired</div>}</td><td className={k("num")}><b>{pts(r.points)}</b></td><td className={k("num small")}>{c.entries.filter((e) => e.rule === r.id && e.source !== "reversal").length}</td><td className={k("num nowrap")}><B cls="xs ghost" onClick={() => modal(<RuleForm r={r} />)}>Edit</B> <B cls="xs ghost" onClick={() => run((now) => ({ rules: now.rules.map((x) => (x.id === r.id ? { ...x, active: !x.active } : x)) }), r.active ? "Rule retired" : "Rule restored", `${r.active ? "retired" : "restored"} the point rule ${r.name}`)}>{r.active ? "Retire" : "Restore"}</B></td></tr>)}</TableWrap>
        </Card>
        <Card title="Cycles" body="flush" actions={<B cls="xs primary" icon="plus" onClick={() => modal(<CycleForm />)}>Cycle</B>} foot={<span className={k("hint")}>One cycle is active at a time. A closed cycle is never restated. Corrections belong in an open one.</span>}>
          <TableWrap label="Cycles" head={<><th>Cycle</th><th>Status</th><th className={k("num")}>Creators</th><th className={k("num")}>Points</th><th className={k("num")} /></>}>{c.cycles.map((x) => { const t = cycleTotals(c, x.id); return <tr key={x.id}><td className={k("t-main")}><span className={k("nowrap")}>{x.label}</span><div className={k("t-sub")} style={{ whiteSpace: "normal", minWidth: 78 }}>{fmt(x.from)} – {fmt(x.to)}</div></td><td><Chip cls={x.status === "active" ? "sel" : ""}>{title(x.status)}</Chip></td><td className={k("num small")}>{t.creators}</td><td className={k("num small")}>{t.points}</td><td className={k("num nowrap")}>{steps[x.status].map(([to, l, cls]) => <span key={to}> <B cls={`xs ${cls}`} onClick={() => move(x.id, x.label, to)}>{l}</B></span>)}{!steps[x.status].length && <span className={k("mut3")}>—</span>}</td></tr>; })}</TableWrap>
        </Card>
      </div>
    </>
  );
}
function RuleForm({ r }: { r?: PointRule }) {
  const { c, run } = useCreators(), used = r ? c.entries.filter((e) => e.rule === r.id).length : 0;
  return <FormDialog title={r?.name ?? "New point rule"} sub={!r ? "What a piece of approved work is worth. The value is copied onto each transaction as it is awarded, so changing this later never rewrites what has already been earned." : used ? `This rule has awarded ${plural(used, "transaction")}. Those keep the value they were awarded at. A change here applies to future awards only.` : "No points have been awarded under this rule yet."} yes={r ? "Save" : "Create rule"} start={{ name: r?.name ?? "", points: String(r?.points ?? 10), about: r?.about ?? "" }}
    fields={[{ key: "name", label: "Name", need: true, place: "e.g. Approved Reel" }, { key: "points", label: "Points", type: "number", need: true }, { key: "about", label: "Description", type: "area", place: "When this applies…" }]} check={(v) => (v.name.trim().length < 2 ? "A rule name is required" : whole(v.points) ? "" : "Points must be a whole number, and not zero")}
    run={(v) => { const x = { name: v.name.trim(), points: Number(v.points), about: v.about.trim() }; run((now) => ({ rules: r ? now.rules.map((y) => (y.id === r.id ? { ...y, ...x } : y)) : [...now.rules, { ...x, id: now.next, active: true }], next: now.next + 1 }), r ? "Rule saved" : "Rule created", `${r ? "edited" : "created"} the point rule ${x.name}`); }} />;
}
function CycleForm() {
  const { run } = useCreators();
  return <FormDialog title="New cycle" sub="The period points count towards. It starts as a draft and takes nothing until you activate it, and only one cycle can be active at a time." yes="Create cycle" fields={[{ key: "label", label: "Name", need: true, place: "e.g. Cycle 14" }, { key: "from", label: "Starts", type: "date", need: true, half: true }, { key: "to", label: "Ends", type: "date", need: true, half: true }]}
    check={(v) => (v.label.trim().length < 2 ? "A cycle name is required" : v.to < v.from ? "The end date must be on or after the start date" : "")} run={(v) => run((now) => ({ cycles: [{ id: now.next, label: v.label.trim(), from: v.from, to: v.to, status: "draft" }, ...now.cycles], next: now.next + 1 }), "Cycle created as a draft", `created ${v.label.trim()}`)} />;
}
function AdjustForm() {
  const { c, run } = useCreators();
  return <FormDialog title="Manual adjustment" sub="Adds a transaction to the ledger. Use a positive number to award and a negative one to take back. The reason is shown to the creator and kept on the record." yes="Record adjustment"
    fields={[{ key: "who", label: "Creator", type: "select", need: true, options: c.creators.filter((x) => x.status !== "archived").map((x) => [String(x.id), x.name] as const) }, { key: "points", label: "Points", type: "number", need: true, place: "e.g. 5 or -5", half: true }, { key: "cycle", label: "Cycle", type: "select", half: true, options: [["", "The active cycle"], ...c.cycles.filter((x) => x.status === "active" || x.status === "draft").map((x) => [String(x.id), x.label] as const)] }, reason("e.g. Covered the closing ceremony at short notice")]}
    check={(v) => (whole(v.points) ? short(v) : "Points must be a whole number, and not zero")} run={(v) => run((now, act) => adjust(now, act, Number(v.who), Number(v.points), v.why.trim(), Number(v.cycle) || null), `${pts(Number(v.points))} recorded for ${creatorName(c, Number(v.who))}`, `adjusted ${creatorName(c, Number(v.who))}’s points by ${pts(Number(v.points))}`)} />;
}
function ReverseForm({ e }: { e: Entry }) {
  const { c, run } = useCreators(), who = creatorName(c, e.creator);
  return <FormDialog danger title="Reverse this transaction" sub={`A compensating entry of ${-e.points} ${Math.abs(e.points) === 1 ? "point" : "points"} is added to ${who}’s ledger. The original transaction is not changed, deleted or hidden. Both stay on the record, and a reversal cannot itself be reversed.`} yes="Reverse" fields={[reason("e.g. Awarded under the wrong rule")]} check={short} run={(v) => run((now, act) => reverse(now, act, e.id, v.why.trim()), "Reversal recorded", `reversed ${pts(e.points)} for ${who}`)} />;
}
