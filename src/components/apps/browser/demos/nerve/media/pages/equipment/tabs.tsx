"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { dropBooking } from "@/lib/demos/nerve-media-actions";
import { equipCategories, equipStatus } from "@/lib/demos/nerve-media-config";
import { can, equipCategory, fmt, fmtLong, gearSummary, heldBy, holderOf, lateBy, plural, projectOf, rel, rupees, userOf, weekday } from "@/lib/demos/nerve-media";
import { daysBetween } from "@/lib/demos/dates";
import { storeOf, stores } from "@/lib/demos/nerve-media-gear";
import type { Booking, Gear, Repair } from "@/lib/demos/nerve-media-types";
import { ShootDrawer } from "../../drawers";
import { BookingForm, ExportForm } from "../../forms";
import { k, useM } from "../../media-context";
import { Av, B, Card, Chip, Empty, matches, opens, Pill, TableWrap, Tag, Who } from "../../ui";
import { CheckInForm, CheckOutForm, DamageForm, ResolveForm } from "./forms";

export const gearName = (g: Gear) => `${g.make} ${g.model}`;
export const Pager = ({ from, size, total, set }: { from: number; size: number; total: number; set: (n: number) => void }) => total > size ? <div className={k("card-foot f ac gap2")}><span className={k("small mut3")}>Showing {from + 1}–{Math.min(from + size, total)} of {total}</span><span className={k("ml-auto f gap2")}><B cls="xs" disabled={!from} onClick={() => set(from - size)}>← Previous</B><B cls="xs" disabled={from + size >= total} onClick={() => set(from + size)}>Next →</B></span></div> : null;
export const Select = ({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: readonly (readonly [string, string])[] }) => <select className={k("inp")} style={{ width: "auto" }} aria-label={label} value={value} onChange={(e) => set(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
export const categoryOptions = [["all", "All categories"], ...equipCategories.map((c) => [String(c.id), c.name] as const)] as const;
export const storeOptions = [["all", "All inventories"], ...stores.map((s) => [s, s] as const)] as const;
export const repairLook = (kind: Repair["kind"]) => kind === "damage_report" ? <Tag tone="danger" mark="alert">Damage</Tag> : kind === "repair" ? <Tag tone="warn" mark="wrench">Repair</Tag> : <Tag tone="info" mark="settings">Maintenance</Tag>;

export function Catalog() {
  const { d, me, go, modal } = useM();
  const [f, setF] = useState({ q: "", status: "all", category: "all", store: "all" });
  const list = d.gear.filter((g) => matches(f.q, g.tag, g.make, g.model, g.serial) && (f.status === "all" || g.status === f.status) && (f.category === "all" || String(g.category) === f.category) && (f.store === "all" || storeOf(g) === f.store));
  return (
    <div className={k("card")}>
      <div className={k("card-head")} style={{ gap: 8, flexWrap: "wrap" }}><input type="search" className={k("inp")} style={{ maxWidth: 280 }} aria-label="Search equipment" placeholder="Search code, tag, make, model or serial…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /><Select label="Status" value={f.status} set={(status) => setF({ ...f, status })} options={[["all", "All statuses"], ...(["available", "checked_out", "booked", "maintenance", "lost"] as const).map((s) => [s, equipStatus[s].l] as const)]} /><Select label="Category" value={f.category} set={(category) => setF({ ...f, category })} options={categoryOptions} /><Select label="Inventory" value={f.store} set={(store) => setF({ ...f, store })} options={storeOptions} /><span className={k("ml-auto small mut3")}>{plural(list.length, "asset")}</span></div>
      {list.length ? <div className={k("card-body flush")}><div className={k("tbl-wrap")} tabIndex={0} role="region" aria-label="Equipment"><table className={k("tbl m-cards eq-cat")}><thead><tr><th>Asset tag</th><th>Item</th><th>Serial</th><th>Condition</th><th>Holder</th><th>Warranty</th><th>Status</th><th aria-label="Actions" /></tr></thead>
        {equipCategories.filter((c) => list.some((g) => g.category === c.id)).map((c) => { const items = list.filter((g) => g.category === c.id); return (
          <tbody key={c.id}><tr className={k("eq-grp")}><th colSpan={8} scope="rowgroup"><span className={k("eq-grp-h")}>{c.icon} {c.name} <Chip>{items.length}</Chip><Chip cls={items[0].pool ? "sel" : ""} title="Pooled items are counted, not tracked individually">{items[0].pool ? "pooled" : "individual"}</Chip></span></th></tr>
            {items.map((g) => { const m = holderOf(d, g.id), left = daysBetween(d.today, g.warranty), soon = left >= 0 && left < 30, late = lateBy(m, d.today), take = g.verified && (g.status === "available" || g.status === "booked"), back = m?.user === me.id; return (
              <tr key={g.id} className={k("click")} {...opens(() => go(`/media/equipment/${g.tag}`))}><td data-m="hide"><span className={k("code b")}>{g.tag}</span>{g.pool && <div className={k("t-sub")}>pool ×{g.pool}</div>}</td>
                <td data-m="title"><div className={k("t-main")}>{gearName(g)}</div><div className={k("t-sub mono m-only")}>{g.tag}{g.pool ? ` · pool ×${g.pool}` : ""}</div>{g.notes && <div className={k("t-sub")}>{g.notes}</div>}<div className={k("m-only eq-m-meta")}><Chip>{g.condition}</Chip>{m && <span>{userOf(d, m.user).name}</span>}</div></td>
                <td data-m="hide" className={k("small mono")}>{g.serial}</td><td data-m="hide"><Chip>{g.condition}</Chip></td><td data-m="hide">{m ? <Av id={m.user} /> : <span className={k("mut3")}>—</span>}</td><td data-m="hide" className={k("small nowrap")}>{fmt(g.warranty)}{soon && <div className={k("t-sub")} style={{ color: "var(--warn)" }}>ends within 30 days</div>}</td>
                <td data-m="aside"><Pill s={equipStatus[g.status]} />{(late > 0 || !g.verified) && <div className={k("t-sub eq-chips")} style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 3 }}>{late > 0 && <Tag tone="danger" mark="alert">{late}d overdue</Tag>}{!g.verified && <Tag tone="warn" mark="alert">Not verified</Tag>}</div>}</td>
                <td data-m={take || back ? "actions" : "hide"} className={k("num nowrap")}>{take && <B cls="xs" onClick={() => modal(<CheckOutForm items={[g.id]} />)}>Check out</B>}{back && <B cls="xs primary" onClick={() => modal(<CheckInForm item={g.id} />)}>Check in</B>}</td></tr>); })}</tbody>); })}
      </table></div></div> : <Empty icon="◌" title="No assets match" pad={40}>Adjust the search or the filters.</Empty>}
    </div>
  );
}

export function Availability() {
  const { d, go, modal } = useM();
  const [from, setFrom] = useState(d.today);
  const days = Array.from({ length: 14 }, (_, i) => addDays(from, i)), list = d.gear.filter((g) => !g.pool && g.verified);
  const mark = (g: Gear, day: string) => {
    if (g.status === "maintenance") return ["⚒", "Under maintenance", "var(--danger)"];
    const m = holderOf(d, g.id), b = d.bookings.find((x) => x.item === g.id && (x.status === "active" || x.status === "reserved") && day >= x.from && day <= x.to);
    if (m && day <= (m.due && m.due > d.today ? m.due : d.today) && day >= m.at) return ["●", `Out with ${userOf(d, m.user).name}`, "var(--info)"];
    return b ? ["◐", `Reserved by ${userOf(d, b.user).name}`, "var(--warn)"] : ["·", "Free", "var(--success)"];
  };
  return (
    <div className={k("card")}><div className={k("card-head")} style={{ gap: 8, flexWrap: "wrap" }}><h3>Live availability: 14 days from {fmt(from)}</h3><div className={k("ca")} style={{ gap: 6 }}><input type="date" className={k("inp")} style={{ width: "auto" }} aria-label="Start from" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /><B cls="xs" onClick={() => setFrom(d.today)}>Today</B><B cls="sm" onClick={() => modal(<ExportForm what="equipment transactions" rows={d.moves.length} />)}>⤓ Export CSV</B></div></div>
      <div className={k("card-body flush")}><TableWrap cls="dense" label="Availability by day" head={<><th style={{ minWidth: 200 }}>Item</th>{days.map((x) => <th key={x} className={k("num")} title={fmtLong(x)}>{Number(x.slice(8))}<div className={k("t-sub")}>{"SMTWTFS"[weekday(x)]}</div></th>)}</>}>{list.map((g) => <tr key={g.id} className={k("click")} {...opens(() => go(`/media/equipment/${g.tag}`))}><td><div className={k("t-main small")}>{gearName(g)}</div><div className={k("t-sub code")}>{g.tag}</div></td>{days.map((x) => { const [ch, title, color] = mark(g, x); return <td key={x} className={k("num")} title={`${fmt(x)}: ${title}`}><span style={{ color, opacity: ch === "·" ? 0.5 : 1 }}>{ch}</span></td>; })}</tr>)}</TableWrap></div>
      <div className={k("card-foot")}>● checked out · ◐ reserved · ⚒ maintenance · · free. Double-booking is impossible: two bookings of one item can never share a day.</div></div>
  );
}

const current = (s: string): Booking["status"][] => s === "current" ? ["reserved", "active", "cancelled"] : s === "live" ? ["reserved", "active"] : s === "all" ? ["reserved", "active", "cancelled", "completed"] : [s as Booking["status"]];
export function BookingsTab() {
  const { d, me, go, change, modal, drawer } = useM();
  const [status, setStatus] = useState("current");
  const list = d.bookings.filter((b) => current(status).includes(b.status)).sort((a, b) => b.from.localeCompare(a.from));
  return (
    <Card title="Bookings" body="flush" actions={<><Select label="Show" value={status} set={setStatus} options={[["current", "Current"], ["live", "Live only"], ["reserved", "Reserved"], ["active", "Active"], ["cancelled", "Cancelled"], ["completed", "Completed"], ["all", "All"]]} /><B cls="xs primary" onClick={() => modal(<BookingForm />, "wide")}>＋ Book</B></>} foot={plural(list.length, "booking")}>
      {list.length ? <TableWrap cls="m-cards" label="Bookings" head={<><th>Item</th><th>Booked by</th><th>Window</th><th>Linked to</th><th>Status</th><th aria-label="Actions" /></>}>{list.map((b) => { const g = d.gear.find((x) => x.id === b.item)!, s = d.shoots.find((x) => x.id === b.shoot), p = b.project ? projectOf(d, b.project) : undefined; return <tr key={b.id}><td data-m="title"><div className={k("t-main small")}>{gearName(g)}</div><div className={k("t-sub code")}>{g.tag}</div></td><td data-m="meta"><Who id={b.user} sub={null} /></td><td data-m="meta" className={k("small nowrap")}>{fmt(b.from)} → {fmt(b.to)}<div className={k("t-sub")}>{rel(b.from, d.today)}</div></td><td data-m="hide" className={k("small")}>{s ? <button type="button" className={k("chip")} onClick={() => drawer(<ShootDrawer id={s.id} />)}>◉ {s.title}</button> : p ? <button type="button" className={k("chip")} onClick={() => go(`/media/projects/${p.id}`)}>▤ {p.name}</button> : <span className={k("mut3")}>—</span>}</td><td data-m="aside"><Chip cls={b.status === "active" ? "sel" : ""}>{b.status}</Chip></td><td data-m="actions" className={k("num")}>{b.status === "reserved" && (b.user === me.id || can(me, "equipment.manage")) && <B cls="xs" onClick={() => change((now) => dropBooking(now, b.id), "Booking cancelled", { kind: "other", what: `cancelled the booking of ${g.tag}` })}>Cancel</B>}</td></tr>; })}</TableWrap> : <Empty icon="▣" title="No bookings" pad={36}>Nothing matches this filter.</Empty>}</Card>
  );
}

export function Mine() {
  const { d, me, modal, go } = useM();
  const held = heldBy(d, me.id), mine = d.bookings.filter((b) => b.user === me.id && b.status !== "completed");
  return (
    <div className={k("grid g2")}>
      <Card title="In my possession" body="flush">{held.map(({ gear: g, move: m }) => { const late = lateBy(m, d.today); return <div key={g.id} className={k("list-row")} {...opens(() => go(`/media/equipment/${g.tag}`))}><span style={{ fontSize: 16 }}>{equipCategory(g.category).icon}</span><span className={k("lr-main")}><b>{gearName(g)}</b><span><span className={k("code")}>{g.tag}</span> · out since {fmt(m.at)} · via {m.via}</span></span><span className={k(late ? "status st-danger" : "chip")}>{late ? `${late}d overdue` : m.due ? `due ${fmt(m.due)}` : "no due date"}</span><B cls="xs primary" onClick={() => modal(<CheckInForm item={g.id} />)}>Check in</B></div>; })}{!held.length && <Empty pad={24}>Nothing checked out to you.</Empty>}</Card>
      <Card title="My upcoming bookings" body="flush">{mine.map((b) => { const g = d.gear.find((x) => x.id === b.item)!; return <div key={b.id} className={k("list-row")} {...opens(() => go(`/media/equipment/${g.tag}`))}><span style={{ fontSize: 16 }}>{equipCategory(g.category).icon}</span><span className={k("lr-main")}><b>{gearName(g)}</b><span>{fmt(b.from)} → {fmt(b.to)}</span></span><Chip>{b.status}</Chip></div>; })}{!mine.length && <Empty pad={24}>No bookings.</Empty>}</Card>
    </div>
  );
}

export function Transactions() {
  const { d } = useM();
  const [action, setAction] = useState("all");
  const [from, setFrom] = useState(0);
  const list = d.moves.filter((m) => action === "all" || m.action === action).sort((a, b) => b.id - a.id);
  return (
    <>
      <div className={k("note mb4")}><b>Immutable ledger.</b> Current holder = latest transaction per item. Nothing here is ever edited or deleted.</div>
      <div className={k("card")}><div className={k("card-head")} style={{ gap: 8, flexWrap: "wrap" }}><Select label="Action" value={action} set={(v) => { setAction(v); setFrom(0); }} options={[["all", "All actions"], ["check_out", "Check out"], ["check_in", "Check in"]]} /><span className={k("ml-auto small mut3")}>{plural(list.length, "transaction")}</span></div>
        <div className={k("card-body flush")}><TableWrap cls="m-cards" label="Transactions" head={<><th>When</th><th>Item</th><th>Action</th><th>Holder</th><th>Condition</th><th>Expected return</th><th>Via</th><th>Recorded by</th></>}>{list.slice(from, from + 25).map((m) => { const g = d.gear.find((x) => x.id === m.item)!; return <tr key={m.id}><td data-m="meta" className={k("small mono nowrap")}>{fmt(m.at)}, {m.time}</td><td data-m="title"><div className={k("t-main small")}>{gearName(g)}</div><div className={k("t-sub code")}>{g.tag}</div></td><td data-m="aside">{m.action === "check_out" ? <Tag tone="info" mark="→">Check out</Tag> : <Tag tone="success" mark="←">Check in</Tag>}</td><td data-m="meta"><Av id={m.user} /></td><td data-m="hide"><Chip>{m.condition}</Chip></td><td data-m="hide" className={k("small nowrap")}>{m.due ? fmt(m.due) : "—"}</td><td data-m="hide"><Chip>{m.via}</Chip></td><td data-m="hide" className={k("small")}>{userOf(d, m.by).name.split(" ")[0]}</td></tr>; })}</TableWrap></div><Pager {...{ from, size: 25, total: list.length, set: setFrom }} /></div>
    </>
  );
}

export function Maintenance() {
  const { d, me, go, modal } = useM();
  const [f, setF] = useState({ status: "all", kind: "all" });
  const keep = can(me, "equipment.manage"), list = d.repairs.filter((r) => (f.status === "all" || (f.status === "open") === !r.resolved) && (f.kind === "all" || r.kind === f.kind)).sort((a, b) => b.opened.localeCompare(a.opened));
  return (
    <Card title="Maintenance & damage" body="flush" actions={<><Select label="Status" value={f.status} set={(status) => setF({ ...f, status })} options={[["all", "All records"], ["open", "Open"], ["resolved", "Resolved"]]} /><Select label="Kind" value={f.kind} set={(kind) => setF({ ...f, kind })} options={[["all", "All kinds"], ["damage_report", "Damage"], ["repair", "Repair"], ["maintenance", "Maintenance"]]} />{keep && <B cls="sm" onClick={() => modal(<ExportForm what="maintenance records" rows={list.length} />)}>⤓ Export CSV</B>}<B cls="xs" onClick={() => modal(<DamageForm />)}>＋ Report damage</B></>}
      foot={<>Cost of ownership to date: {rupees(d.repairs.reduce((n, r) => n + r.cost, 0))} maintenance on {rupees(gearSummary(d).value)} of assets.</>}>
      {list.length ? <TableWrap cls="m-cards" label="Maintenance" head={<><th>Item</th><th>Kind</th><th>Description</th><th>Vendor</th><th className={k("num")}>Cost</th><th>Opened</th><th>Resolved</th><th>Next due</th></>}>{list.map((r) => { const g = d.gear.find((x) => x.id === r.item)!; return <tr key={r.id} className={k("click")} {...opens(() => go(`/media/equipment/${g.tag}?tab=maintenance`))}><td data-m="title"><div className={k("t-main small")}>{gearName(g)}</div><div className={k("t-sub code")}>{g.tag}</div></td><td data-m="aside">{repairLook(r.kind)}</td><td data-m="meta" className={k("small")}>{r.text}</td><td data-m="hide" className={k("small")}>{r.vendor || "—"}</td><td data-m="hide" className={k("num")}>{r.cost ? rupees(r.cost) : "—"}</td><td data-m="meta" className={k("small nowrap")}>{fmt(r.opened)}</td><td data-m="actions" className={k("small nowrap")}>{r.resolved ? fmt(r.resolved) : keep ? <B cls="xs" onClick={() => modal(<ResolveForm id={r.id} />)}>Mark resolved</B> : <span style={{ color: "var(--warn)" }}>open</span>}</td><td data-m="hide" className={k("small nowrap")}>{r.next ? `${fmt(r.next)}${daysBetween(d.today, r.next) < 14 ? " ⚠" : ""}` : "—"}</td></tr>; })}</TableWrap> : <Empty icon="◌" title="No maintenance records" pad={40}>Adjust the filters.</Empty>}</Card>
  );
}

export function Kits() {
  const { d, modal, go } = useM();
  return <div className={k("grid g2")}>{d.kits.map((kit) => { const items = kit.items.flatMap((id) => d.gear.filter((g) => g.id === id)), free = items.filter((g) => g.status === "available" && g.verified).length; return (
    <Card key={kit.id} title={kit.name} body="flush" actions={<>{free === items.length ? <Tag tone="success" mark="check">Complete</Tag> : <Tag tone="warn" mark="half">Partly out</Tag>}<B cls="xs primary" disabled={!free} onClick={() => modal(<CheckOutForm items={kit.items} title={`Check out ${kit.name}`} />)}>Check out kit</B></>} foot={`${items.length} items · one checkout action`}><div style={{ padding: "10px 16px" }} className={k("small mut")}>{kit.note}</div>{items.map((g) => <div key={g.id} className={k("list-row")} {...opens(() => go(`/media/equipment/${g.tag}`))}><span>{equipCategory(g.category).icon}</span><span className={k("lr-main")}><b>{gearName(g)}</b><span className={k("code")}>{g.tag}</span></span><Pill s={equipStatus[g.status]} /></div>)}</Card>); })}</div>;
}
