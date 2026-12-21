"use client";

import { type ReactNode } from "react";
import { equipStatus } from "@/lib/demos/nerve-media-config";
import { dropBooking } from "@/lib/demos/nerve-media-actions";
import { can, equipCategory, fmt, holderOf, lateBy, plural, projectOf, rupees, userOf } from "@/lib/demos/nerve-media";
import { codeOf, storeOf, verifyName, verifyOf } from "@/lib/demos/nerve-media-gear";
import type { Gear } from "@/lib/demos/nerve-media-types";
import { BookingForm } from "../../forms";
import { k, useM, useTab } from "../../media-context";
import { Av, B, Card, Chip, Empty, Kpi, Pill, TableWrap, Tabs, Tag, Who } from "../../ui";
import { CheckInForm, CheckOutForm, DamageForm, InspectForm, LabelForm, ResolveForm } from "./forms";
import { useVerify } from "./manage";
import { gearName, repairLook } from "./tabs";

const tabs = [["overview", "Overview"], ["custody", "Custody"], ["reservations", "Reservations"], ["maintenance", "Maintenance"], ["damage", "Damage & Inspection"], ["transactions", "Transactions"], ["verification", "Verification"], ["audit", "Audit"]] as const;
const no = (text: string) => <span className={k("mut3")}>{text}</span>;
const KV = ({ rows }: { rows: [string, ReactNode][] }) => <dl className={k("kv")}>{rows.map(([a, b]) => <div key={a} style={{ display: "contents" }}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>;
const Line = ({ mark, title, who, when, text }: { mark: string; title: ReactNode; who?: string; when: string; text?: ReactNode }) => <div className={k("list-row")} style={{ cursor: "default" }}><span>{mark}</span><span className={k("lr-main")}><b>{title}</b><span>{[who, when].filter(Boolean).join(" · ")}</span>{text && <span className={k("t-sub")}>{text}</span>}</span></div>;

export function EquipmentItem({ tag }: { tag: string }) {
  const { d, me, go, modal } = useM();
  const [tab, setTab] = useTab(tabs.map(([key]) => key));
  const g = d.gear.find((x) => x.tag === tag);
  if (!g) return <div className={k("empty")} style={{ padding: 48 }}><div className={k("e-ico")}>◌</div><h4>No item with tag {tag}</h4><B cls="primary mt3" onClick={() => go("/media/equipment")}>Back to Equipment</B></div>;
  const m = holderOf(d, g.id), late = lateBy(m, d.today), keep = can(me, "equipment.manage"), state = verifyOf(d.gearing, g), free = g.verified && (g.status === "available" || g.status === "booked");
  return (
    <>
      <div className={k("page-head")}><div style={{ minWidth: 0 }}>
        <div className={k("crumb")}><button type="button" style={{ font: "inherit", color: "inherit" }} onClick={() => go("/media/equipment")}>Equipment</button> › <span className={k("code")}>{g.tag}</span></div><h1 className={k("page-title")}>{gearName(g)}</h1>
        <div className={k("f gap2 wrap mt2")}><span className={k("code b")}>{codeOf(g)}</span><Chip>{storeOf(g)}</Chip><Chip>{equipCategory(g.category).icon} {equipCategory(g.category).name}</Chip>{g.pool ? <Chip cls="sel" title="One record with a quantity">Pooled · {g.pool} units</Chip> : <Chip>Serialized</Chip>}</div>
        <div className={k("f gap2 wrap mt2")}><Pill s={equipStatus[g.status]} />{late > 0 && <Tag tone="danger" mark="alert">{late}d overdue</Tag>}{state !== "active" && <Tag tone={state === "rejected" ? "danger" : "warn"} mark="alert">{verifyName[state]}</Tag>}</div>
        <div className={k("f gap4 wrap mt2 small mut3")}><span>Serial <span className={k("mono")}>{g.serial}</span></span><span>QR <span className={k("mono")}>{codeOf(g)}</span></span></div></div>
        <div className={k("page-actions")}>{free && <B cls="primary" onClick={() => modal(<CheckOutForm items={[g.id]} />)}>Check out</B>}{m && (m.user === me.id || keep) && <B cls="primary" onClick={() => modal(<CheckInForm item={g.id} />)}>Check in</B>}<B onClick={() => modal(<BookingForm item={g.id} />, "wide")}>Book</B><B onClick={() => modal(<LabelForm item={g.id} />)}>▦ QR label</B>{keep && <B onClick={() => modal(<DamageForm item={g.id} />)}>⚠ Report damage</B>}</div></div>
      <Tabs on={tab} set={setTab} tabs={tabs.map(([key, label]) => ({ key, label }))} />
      {tab === "overview" ? <Overview g={g} /> : tab === "custody" ? <Custody g={g} /> : tab === "reservations" ? <Reservations g={g} /> : tab === "maintenance" ? <Repairs g={g} /> : tab === "damage" ? <Damage g={g} /> : tab === "transactions" ? <History g={g} /> : tab === "verification" ? <Verification g={g} /> : <Audit g={g} />}
    </>
  );
}
function Overview({ g }: { g: Gear }) {
  const { d } = useM();
  const m = holderOf(d, g.id), late = lateBy(m, d.today), b = d.bookings.find((x) => x.item === g.id && x.status === "reserved"), open = d.repairs.filter((r) => r.item === g.id && !r.resolved).length, state = verifyOf(d.gearing, g), small = (text: string) => <span style={{ fontSize: 16, lineHeight: 1.35 }}>{text}</span>;
  return (
    <div className={k("grid g21")}><div className={k("fc gap4")}>
      <Card title="Identity"><KV rows={[["Asset name", gearName(g)], ["Internal code", <span key="c" className={k("mono b")}>{codeOf(g)}</span>], ["Asset tag", <span key="t" className={k("mono")}>{g.tag}</span>], ["Category", equipCategory(g.category).name], ["Manufacturer", g.make], ["Model", g.model || no("Not recorded")], ["Manufacturer serial", g.serial === "—" ? no("Not recorded") : <span key="s" className={k("mono")}>{g.serial}</span>], ["QR identifier", <span key="q" className={k("mono")}>{codeOf(g)}</span>]]} /></Card>
      <Card title="Inventory"><KV rows={[["Inventory", storeOf(g)], ["Tracking mode", g.pool ? "Pooled inventory" : "Serialized asset"], ...(g.pool ? [["Pool quantity", `${g.pool} units`] as [string, ReactNode]] : []), ["Kept in", g.place]]} /></Card>
      <Card title="Record"><KV rows={[["Condition", <Chip key="c">{g.condition}</Chip>], ["Purchase date", fmt(g.bought)], ["Purchase cost", g.cost ? rupees(g.cost) : no("Not recorded")], ["Warranty until", fmt(g.warranty)], ["Campus", "Riverside Main Campus"], ...(g.notes ? [["Notes", g.notes] as [string, ReactNode]] : [])]} /></Card>
    </div><div className={k("fc gap4")}>
      <Card title="Current state" actions={<Chip title="These are five separate facts, not one availability word">5 dimensions</Chip>}><div className={k("grid g2 gap2")}><Kpi label="Lifecycle" value={small(equipStatus[g.status].l)} meta="persisted" /><Kpi label="Verification" value={small(verifyName[state])} meta={state === "active" ? "part of the inventory" : "not inventory yet"} /><Kpi label="Custody" value={small(m ? "Checked out" : "Not held")} meta={m ? userOf(d, m.user).name : "no current holder"} /><Kpi label="Reservation" value={small(b ? "Reserved" : "None")} meta={b ? `${fmt(b.from)} → ${fmt(b.to)}` : "nothing booked"} /><Kpi label="Maintenance" value={small(open ? "Open" : "Clear")} meta={open ? plural(open, "open record") : "no open records"} /></div></Card>
      {late > 0 && <Card title="Overdue"><div className={k("note danger")}>Overdue by {plural(late, "day")}. {late >= 7 ? "The holder cannot check out more gear until it is back." : late >= 3 ? "Team leads and admins have been told." : "The holder and custodian have been told."}</div></Card>}
    </div></div>
  );
}
function Custody({ g }: { g: Gear }) {
  const { d } = useM();
  const m = holderOf(d, g.id), late = lateBy(m, d.today), list = d.moves.filter((x) => x.item === g.id).reverse();
  return (
    <>
      {m ? <Card title="Currently checked out"><KV rows={[["Holder", <span key="h" className={k("f ac gap2")}><Av id={m.user} cls="xs" />{userOf(d, m.user).name}</span>], ["Since", `${fmt(m.at)}, ${m.time}`], ["Due", m.due ? fmt(m.due) : no("No due date")], ["Recorded via", m.via], ...(late ? [["Overdue", <Tag key="o" tone="danger" mark="alert">{plural(late, "day")}</Tag>] as [string, ReactNode]] : [])]} /></Card> : <Card><Empty icon="check" title="Currently available" pad={28}>No current holder. Nobody has this asset checked out.</Empty></Card>}
      <div className={k("sec-head mt4")}><span className={k("sec-title")}>Custody history</span></div>
      <Card body="flush">{list.map((x) => <Line key={x.id} mark={x.action === "check_out" ? "→" : "←"} title={x.action === "check_out" ? "Checked out" : "Checked in"} who={userOf(d, x.user).name} when={`${fmt(x.at)}, ${x.time}`} text={[`Condition noted: ${x.condition}`, x.due && `due ${fmt(x.due)}`, x.via].filter(Boolean).join(" · ")} />)}{!list.length && <Empty pad={28}>No custody history. This asset has never been checked out.</Empty>}</Card>
    </>
  );
}
function Reservations({ g }: { g: Gear }) {
  const { d, me, change } = useM();
  const [view, setView] = useTab(["now", "history"] as const, "now", "show");
  const list = d.bookings.filter((b) => b.item === g.id && (view === "now" ? b.status === "reserved" || b.status === "active" : b.status === "completed" || b.status === "cancelled"));
  return (
    <>
      <div className={k("card mb4")}><div className={k("card-head")} style={{ gap: 8 }}><B cls={`xs ${view === "now" ? "primary" : ""}`} onClick={() => setView("now")}>Current &amp; upcoming</B><B cls={`xs ${view === "history" ? "primary" : ""}`} onClick={() => setView("history")}>History</B><span className={k("ml-auto small mut3")}>{plural(list.length, "reservation")}</span></div></div>
      <Card body="flush">{list.length ? <TableWrap label="Reservations" head={<><th>Start</th><th>End</th><th>Requester</th><th>Project</th><th>Shoot</th><th>Status</th><th aria-label="Actions" /></>}>{list.map((b) => <tr key={b.id}><td className={k("nowrap")}>{fmt(b.from)}</td><td className={k("nowrap")}>{fmt(b.to)}</td><td><Who id={b.user} sub={null} /></td><td className={k("small")}>{b.project ? projectOf(d, b.project)?.name : no("—")}</td><td className={k("small")}>{d.shoots.find((s) => s.id === b.shoot)?.title ?? no("—")}</td><td><Chip>{b.status}</Chip></td><td className={k("num")}>{b.status === "reserved" && (b.user === me.id || can(me, "equipment.manage")) && <B cls="xs" onClick={() => change((now) => dropBooking(now, b.id), "Booking cancelled")}>Cancel</B>}</td></tr>)}</TableWrap> : <Empty pad={28}>{view === "now" ? "No current or upcoming reservations." : "No past reservations."}</Empty>}</Card>
    </>
  );
}
function Repairs({ g, only }: { g: Gear; only?: "damage_report" }) {
  const { d, me, modal } = useM();
  const list = d.repairs.filter((r) => r.item === g.id && (only ? r.kind === only : true)).reverse();
  return <Card body="flush">{list.map((r) => <div key={r.id} className={k("list-row")} style={{ cursor: "default" }}><span>{r.kind === "damage_report" ? "⚠" : "⚒"}</span><span className={k("lr-main")}><b>{r.text}</b><span>{[fmt(r.opened), "→", r.resolved ? fmt(r.resolved) : "open", r.cost ? `· ${rupees(r.cost)}` : "", r.vendor ? `· ${r.vendor}` : "", `· ${userOf(d, r.by).name}`].join(" ")}</span>{r.next && <span className={k("t-sub")}>Next due {fmt(r.next)}</span>}</span>{repairLook(r.kind)}{r.resolved ? <Tag tone="success" mark="check">Completed</Tag> : <Tag tone="warn" mark="clock">Open</Tag>}{!r.resolved && can(me, "equipment.manage") && <B cls="xs" onClick={() => modal(<ResolveForm id={r.id} />)}>Mark resolved</B>}</div>)}{!list.length && <Empty pad={28}>{only ? "No damage reports for this asset." : "No maintenance records for this asset."}</Empty>}</Card>;
}
function Damage({ g }: { g: Gear }) {
  const { d, me, modal } = useM();
  const list = d.gearing.inspections.filter((i) => i.item === g.id).reverse();
  return <><Repairs g={g} only="damage_report" /><div className={k("sec-head mt4")}><span className={k("sec-title")}>Inspection</span>{can(me, "equipment.manage") && <B cls="xs primary ml-auto" onClick={() => modal(<InspectForm item={g.id} />)}>Record inspection</B>}</div><Card body="flush">{list.map((i) => <Line key={i.id} mark={i.ok ? "✔" : "⚠"} title={i.ok ? "Passed" : "Maintenance required"} who={userOf(d, i.by).name} when={fmt(i.on)} text={[`Observed: ${i.condition}`, i.note].filter(Boolean).join(" · ")} />)}{!list.length && <Empty pad={28}>No inspections recorded for this asset yet.</Empty>}</Card></>;
}
/** Everything that happened to one item, from the ledger, the repairs and the inspections */
const eventsOf = (d: ReturnType<typeof useM>["d"], g: Gear) => [
  ...d.moves.filter((m) => m.item === g.id).map((m) => ({ key: `m${m.id}`, on: m.at, time: m.time, title: m.action === "check_out" ? "Checked out" : "Checked in", by: m.user, tone: m.action === "check_out" ? "tone-brand" : "ok", text: [`Condition ${m.condition}`, m.due && `expected back ${fmt(m.due)}`].filter(Boolean).join(" · "), chip: m.via as string })),
  ...d.repairs.filter((r) => r.item === g.id).map((r) => ({ key: `r${r.id}`, on: r.opened, time: "", title: r.kind === "damage_report" ? "Damage reported" : r.kind === "repair" ? "Repair" : "Maintenance", by: r.by, tone: "warn", text: `${r.text}${r.resolved ? ` · resolved ${fmt(r.resolved)}` : ""}`, chip: r.resolved ? "completed" : "open" })),
  ...d.gearing.inspections.filter((i) => i.item === g.id).map((i) => ({ key: `i${i.id}`, on: i.on, time: "", title: i.ok ? "Inspection passed" : "Inspection failed", by: i.by, tone: i.ok ? "ok" : "bad", text: `Observed ${i.condition}`, chip: "inspection" })),
].sort((a, b) => `${b.on}${b.time}`.localeCompare(`${a.on}${a.time}`));
function History({ g }: { g: Gear }) {
  const { d } = useM();
  const list = eventsOf(d, g);
  return <Card title="Asset history" actions={<Chip>immutable</Chip>}><div className={k("tl")}>{list.map((e) => <div key={e.key} className={k("tl-item")}><span className={k(`tl-dot ${e.tone}`)} /><div className={k("tl-head")}><b>{e.title}</b><Av id={e.by} cls="xs" /><span className={k("mut")}>{userOf(d, e.by).name}</span><Chip>{e.chip}</Chip><span className={k("tl-time")} style={{ marginLeft: "auto" }}>{fmt(e.on)} {e.time}</span></div><div className={k("tl-body")}>{e.text}</div></div>)}</div>{!list.length && <Empty pad={28}>No history yet. Nothing has happened to this asset.</Empty>}</Card>;
}
function Verification({ g }: { g: Gear }) {
  const { d, me } = useM();
  const actions = useVerify(), state = verifyOf(d.gearing, g), r = d.gearing.review.find((x) => x.item === g.id);
  return (
    <>
      <Card title="Verification"><KV rows={[["State", <Tag key="s" tone={state === "active" ? "success" : state === "rejected" ? "danger" : "warn"} mark={state === "active" ? "check" : "alert"}>{verifyName[state]}</Tag>], ["In the inventory", state === "active" ? "Yes, this record can be booked and issued." : "No, this record cannot be booked or issued yet."], ...(state === "rejected" ? [["Reason", r?.note ?? no("No reason recorded")] as [string, ReactNode]] : [])]} />{can(me, "equipment.manage") && <div className={k("mt3")}>{actions(g, state)}</div>}</Card>
      <div className={k("sec-head mt4")}><span className={k("sec-title")}>Verification history</span></div><Card body="flush">{r ? <Line mark="◈" title={verifyName[r.state]} who={userOf(d, r.by).name} when={fmt(r.on)} text={r.note} /> : <Line mark="◈" title="Approved" who={userOf(d, 1).name} when={fmt(g.bought)} />}</Card>
    </>
  );
}
function Audit({ g }: { g: Gear }) {
  const { d, me } = useM();
  if (!can(me, "equipment.manage")) return <Card><Empty icon="◌" title="Not available" pad={36}>The audit trail is available to Equipment Custodians and Admins.</Empty></Card>;
  const log = d.log.filter((l) => l.what.includes(g.tag)), list = eventsOf(d, g);
  return <Card body="flush">{log.map((l) => <Line key={l.id} mark="▪" title={l.what} who={userOf(d, l.user).name} when={`${fmt(l.date)}, ${l.time}`} />)}{list.map((e) => <Line key={e.key} mark="▪" title={e.title} who={userOf(d, e.by).name} when={`${fmt(e.on)}${e.time && `, ${e.time}`}`} />)}<Line mark="▪" title="Record created" who={userOf(d, 1).name} when={fmt(g.bought)} /></Card>;
}
