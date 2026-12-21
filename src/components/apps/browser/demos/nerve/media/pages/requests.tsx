"use client";

import { useState, type ReactNode } from "react";
import { addDays } from "@/lib/demos/dates";
import { priorities, workTypes } from "@/lib/demos/nerve-media-config";
import { askLate, ASK_SLA, askStatus, moveAsk, openStates, portalState, type Ask, type AskStatus } from "@/lib/demos/nerve-media-intake";
import { fmt, plural, projectOf, userOf } from "@/lib/demos/nerve-media";
import { k, useM, useTab } from "../media-context";
import { andList, B, Card, Chip, Denied, Kpi, Live, matches, opens, PageHero, Pill, priorityName, Tabs, Tag } from "../ui";
import { AskDrawer, AskForm, ClarifyForm, ConvertForm, managesIntake, PortalForm } from "./intake/forms";

const none = { when: "", status: "", source: "", priority: "", team: 0, portal: 0, q: "" };
const KV = ({ l, children }: { l: string; children: ReactNode }) => <div className={k("dc-kv")}><span className={k("dc-k")}>{l}</span><span className={k("dc-v")}>{children}</span></div>;

export default function RequestsPage() {
  const { d, me, modal } = useM();
  const [tab, setTab] = useTab(["queue", "converted", "closed", "links"] as const);
  const [f, setF] = useState(none);
  if (!managesIntake(me.role)) return <Denied>Request intake belongs to the Operations Coordinator.</Denied>;
  const all = d.intake.asks, open = all.filter((a) => openStates.includes(a.status)), conv = all.filter((a) => a.status === "converted"), shut = all.filter((a) => a.status === "closed" || a.status === "rejected");
  const n = (s: AskStatus) => all.filter((a) => a.status === s).length, late = all.filter((a) => askLate(a, d.today)).length, fresh = all.filter((a) => a.made === d.today).length, toQueue = (part: Partial<typeof none>) => () => { setF({ ...none, ...part }); setTab("queue"); };
  const list = (tab === "queue" ? open : tab === "converted" ? conv : shut).filter((a) => (!f.when || (f.when === "today" ? a.made === d.today : f.when === "overdue" ? askLate(a, d.today) : a.made >= addDays(d.today, f.when === "week" ? -7 : -30))) && (!f.status || a.status === f.status) && (!f.source || a.source === f.source) && (!f.priority || a.priority === f.priority) && (!f.team || a.team === f.team) && (!f.portal || a.portal === f.portal) && matches(f.q, a.code, a.event, a.institute, a.contact, a.email, a.project ? projectOf(d, a.project)?.code : "")).sort((a, b) => b.made.localeCompare(a.made));
  const chip = (key: keyof typeof none, v: string | number, label: string, count?: number) => <button key={`${key}${v}`} type="button" aria-pressed={f[key] === v} className={k(`chip ${f[key] === v ? "sel" : ""}`)} onClick={() => setF({ ...f, [key]: f[key] === v ? none[key] : v })}>{label}{count !== undefined && <span className={k("mut3")}> {count}</span>}</button>;
  const create = () => modal(<AskForm />, "wide");
  return (
    <>
      <PageHero icon="inbox" group="Operations" title="Request Intake" tag="Every ask, captured" live={late ? <Live tone="bad">{late} untouched past {ASK_SLA} days</Live> : fresh ? <Live>{fresh} new today</Live> : <Live tone="neutral" still>Nothing new today</Live>}
        sub={<>A request becomes a project when you convert it and hand it to a team: {andList([<b key="a">{plural(open.length, "open request")}</b>, <><b>{n("needs_clarification")}</b> waiting on a stakeholder</>, <><b>{n("ready")}</b> ready to convert</>])}.</>}
        actions={<><B icon="link" onClick={() => setTab("links")}>Request links</B><B cls="primary" icon="plus" onClick={create}>New request</B></>}
        kpis={[<Kpi key="1" label="New requests" value={n("new")} onClick={toQueue({ status: "new" })} />, <Kpi key="2" label="Needs clarification" value={n("needs_clarification")} onClick={toQueue({ status: "needs_clarification" })} />, <Kpi key="3" label="Ready to convert" value={n("ready")} tone={n("ready") ? "alert" : ""} onClick={toQueue({ status: "ready" })} />, <Kpi key="4" label="Converted today" value={conv.filter((a) => a.converted === d.today).length} onClick={() => { setF(none); setTab("converted"); }} />, <Kpi key="5" label="Overdue" value={late} tone={late ? "alert" : ""} onClick={toQueue({ when: "overdue" })} />]} />
      <Tabs on={tab} set={setTab} tabs={[{ key: "queue", label: "Queue", count: open.length }, { key: "converted", label: "Converted", count: conv.length }, { key: "closed", label: "Closed", count: shut.length }, { key: "links", label: "Request links", count: d.intake.portals.filter((p) => portalState(p, d.today) === "Active").length }]} />
      {tab === "links" ? <Portals show={(portal, to) => { setF({ ...none, portal }); setTab(to); }} /> : <>
        <div className={k("cast-bar")}><div className={k("search-wrap cast-search")}><input type="search" className={k("inp")} aria-label="Search requests" placeholder="Search request ID, project, event, institute, stakeholder…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div><div className={k("f wrap gap1")}>{chip("when", "", "Any time")}{chip("when", "today", "Today")}{chip("when", "week", "This week")}{chip("when", "month", "This month")}{chip("when", "overdue", "Overdue", late)}</div></div>
        <div className={k("f wrap gap1 mb3")}>{openStates.map((s) => chip("status", s, askStatus[s].l, n(s)))}{chip("source", "external", "External", all.filter((a) => a.source === "external").length)}{chip("source", "manual", "Manual", all.filter((a) => a.source === "manual").length)}{priorities.map((p) => chip("priority", p, priorityName(p)))}{d.teams.map((t) => chip("team", t.id, t.name))}{!!f.portal && <button type="button" className={k("chip sel")} onClick={() => setF({ ...f, portal: 0 })}>{d.intake.portals.find((p) => p.id === f.portal)?.name} ✕</button>}</div>
        <Card body="flush">{list.map((a) => <Line key={a.id} a={a} />)}{!list.length && <div className={k("empty")} style={{ padding: 32 }}><div className={k("e-ico")}>◎</div><h4>Nothing here</h4><p>New requests arrive from the request portal automatically.</p><B cls="primary mt3" onClick={create}>＋ New request</B></div>}</Card></>}
    </>
  );
}
function Line({ a }: { a: Ask }) {
  const { d, go, change, modal, drawer } = useM();
  const late = askLate(a, d.today), act = (title: string, mark: string, run: () => void, cls = "") => <button type="button" className={k(`dc-btn ${cls}`)} title={title} aria-label={`${title}: ${a.event}`} onClick={run}><span>{mark}</span></button>;
  return (
    <div className={k(`dc ${late ? "late" : ""}`)} style={{ cursor: "pointer" }} {...opens(() => drawer(<AskDrawer id={a.id} />))}>
      <div className={k("dc-head")}><span className={k("code")}>{a.code}</span><b className={k("dc-title")}>{a.event}</b><Pill s={askStatus[a.status]} />{a.source === "external" && <Chip>External</Chip>}{a.priority !== "normal" && <Chip>{a.priority}</Chip>}{late && <Tag tone="danger" mark="flag">Overdue</Tag>}</div>
      <div className={k("dc-grid")}><KV l="Institute">{a.institute}</KV><KV l="Contact">{a.contact}</KV><KV l="Date">{fmt(a.date)}{a.time && ` · ${a.time}`}</KV><KV l="Venue">{a.venue || "—"}</KV><KV l="Needs">{a.needs.map((x) => workTypes.find((w) => w.id === x)?.name).join(", ") || "—"}</KV><KV l={a.project ? "Project" : "Portal"}>{a.project ? <span className={k("code")}>{projectOf(d, a.project)?.code ?? "—"}</span> : d.intake.portals.find((p) => p.id === a.portal)?.name ?? "manual entry"}</KV></div>
      <div className={k("dc-foot")}><Chip>received {fmt(a.made)}</Chip><div className={k("dc-acts")}>
        {a.status === "new" && act("Start review", "◔", () => change((now) => moveAsk(now, a.id, "under_review"), "Review started", { kind: "status", what: `started reviewing “${a.event}”` }))}
        {["new", "under_review", "needs_clarification"].includes(a.status) && act("Request clarification", "?", () => modal(<ClarifyForm id={a.id} />))}
        {["under_review", "ready", "needs_clarification"].includes(a.status) && act("Convert to project", "⤴", () => modal(<ConvertForm id={a.id} />, "wide"), "go")}
        {a.project && act("Open project", "↗", () => go(`/media/projects/${a.project}`))}</div></div>
    </div>
  );
}
function Portals({ show }: { show: (portal: number, tab: "queue" | "converted") => void }) {
  const { d, change, modal, say } = useM();
  return (
    <Card title="External request portals" body="flush" actions={<><Chip>{d.intake.portals.filter((p) => portalState(p, d.today) === "Active").length} open</Chip><B cls="sm primary" onClick={() => modal(<PortalForm />, "wide")}>＋ Create request link</B></>}>{d.intake.portals.map((p) => { const all = d.intake.asks.filter((a) => a.portal === p.id), state = portalState(p, d.today); return (
      <div key={p.id} className={k("dc")}><div className={k("dc-head")}><span className={k("dc-ico")}>◆</span><b className={k("dc-title")}>{p.name}</b><Tag tone={state === "Active" ? "success" : "neutral"} mark={state === "Active" ? "●" : "○"}>{state}</Tag></div>
        <div className={k("dc-grid")}><KV l="Submissions"><B cls="xs" onClick={() => show(p.id, "queue")}>{all.length}</B></KV><KV l="Open"><B cls="xs" onClick={() => show(p.id, "queue")}>{all.filter((a) => openStates.includes(a.status)).length}</B></KV><KV l="Converted"><B cls="xs" onClick={() => show(p.id, "converted")}>{all.filter((a) => a.status === "converted").length}</B></KV><KV l="Created">{fmt(p.made)} · {userOf(d, p.by).name}</KV><KV l="Last submission">{fmt(all.map((a) => a.made).sort().at(-1))}</KV><KV l="Expires">{p.until ? fmt(p.until) : "no expiry"}</KV></div>{p.about && <div className={k("dc-grid")}><KV l="About">{p.about}</KV></div>}
        <div className={k("dc-foot")}><Chip>@{p.domain} only</Chip><div className={k("dc-acts")}><button type="button" className={k("dc-btn")} title="Copy link" aria-label={`Copy link to ${p.name}`} onClick={() => say("Link copied. This is a demo, so it points nowhere.")}><span>⧉</span></button><button type="button" className={k("dc-btn")} title={p.on ? "Deactivate" : "Reactivate"} aria-label={`${p.on ? "Deactivate" : "Reactivate"} ${p.name}`} onClick={() => change((now) => ({ intake: { ...now.intake, portals: now.intake.portals.map((x) => (x.id === p.id ? { ...x, on: !x.on } : x)) } }), p.on ? "Portal closed" : "Portal open again")}><span>{p.on ? "⏸" : "▶"}</span></button></div></div></div>); })}</Card>
  );
}
