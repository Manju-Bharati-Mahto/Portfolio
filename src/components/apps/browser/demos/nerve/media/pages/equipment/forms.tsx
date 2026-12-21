"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { checkIn, checkOut, reportDamage } from "@/lib/demos/nerve-media-actions";
import { conditions, duties, equipCategories, type Condition } from "@/lib/demos/nerve-media-config";
import { can, checkoutProblem, fmt, holderOf, lateBy, userOf, worse } from "@/lib/demos/nerve-media";
import { codeOf, inspect, resolveRepair, storeOf, stores } from "@/lib/demos/nerve-media-gear";
import type { Gear } from "@/lib/demos/nerve-media-types";
import { k, useM } from "../../media-context";
import { B, Dialog, Field, Row, Switch, Tag } from "../../ui";

const named = (g: Gear) => `${g.make} ${g.model}`;
const Pick = ({ on, set, label }: { on: Condition; set: (c: Condition) => void; label: string }) => <div className={k("seg")} role="group" aria-label={label}>{conditions.map((c) => <button key={c} type="button" aria-pressed={c === on} className={k(c === on ? "on" : "")} onClick={() => set(c)}>{c}</button>)}</div>;

export function CheckOutForm({ items, title }: { items: number[]; title?: string }) {
  const { d, me, change, say, closeModal } = useM();
  const list = d.gear.filter((g) => items.includes(g.id)), one = list.length === 1 ? list[0] : null;
  const [who, setWho] = useState(me.id);
  const [due, setDue] = useState(addDays(d.today, 7));
  const problems = list.map((g) => checkoutProblem(d, g, who, due)).filter(Boolean);
  const run = () => {
    const free = list.length - problems.length;
    if (!free) return;
    change((now) => checkOut(now, items, who, due, "desk", me.id).part, `${one ? one.tag : `${free} of ${list.length} items`} checked out${who === me.id ? "" : ` to ${userOf(d, who).name}`}. Back by ${fmt(due)}`, { kind: "checkout", what: `checked out ${list.map((g) => g.tag).join(", ")}` });
    if (problems.length) say(problems.join(". "), true);
    closeModal();
  };
  return (
    <Dialog title={title ?? "Check out"} sub={one ? named(one) : `${list.length} items, one checkout`} foot={<B cls="primary" disabled={problems.length === list.length} onClick={run}>Check out</B>}>
      {one ? <dl className={k("kv mb3")}><dt>Asset</dt><dd className={k("mono")}>{one.tag}</dd><dt>Internal code</dt><dd className={k("mono b")}>{codeOf(one)}</dd><dt>Inventory</dt><dd>{storeOf(one)}</dd><dt>Availability</dt><dd>{holderOf(d, one.id) && !one.pool ? <Tag tone="warn" mark="alert">Already out</Tag> : <Tag tone="success" mark="check">Available</Tag>}</dd></dl> : <div className={k("mb3")}>{list.map((g) => <div key={g.id} className={k("small")}><span className={k("code")}>{g.tag}</span> {named(g)}</div>)}</div>}
      {can(me, "equipment.manage") && <Field label="Holder"><select className={k("inp")} value={who} onChange={(e) => setWho(Number(e.target.value))}><option value={me.id}>{me.name} (me)</option>{d.users.filter((u) => u.active && u.id !== me.id).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>}
      <Field label="Expected return" need hint="Up to 30 days. Late gear is chased from day 1."><input type="date" className={k("inp")} min={d.today} max={addDays(d.today, 30)} value={due} onChange={(e) => e.target.value && setDue(e.target.value)} /></Field>
      {problems.map((p) => <div key={p} className={k("note warn mb2")}>{p}</div>)}
    </Dialog>
  );
}
export function CheckInForm({ item }: { item: number }) {
  const { d, me, change, closeModal } = useM();
  const g = d.gear.find((x) => x.id === item)!, m = holderOf(d, item), late = lateBy(m, d.today);
  const [cond, setCond] = useState(g.condition);
  const [note, setNote] = useState("");
  const hurt = !!m && worse(cond, m.condition);
  return (
    <Dialog title={`Check in ${g.tag}`} sub="Condition confirmation is required. A condition worse than at checkout auto-opens a damage report." foot={<B cls="primary" onClick={() => { change((now) => checkIn(now, [item], cond, "desk", me.id, note.trim()), hurt ? "Checked in. A damage report was opened" : "Checked in", { kind: hurt ? "damage" : "checkout", what: `checked in ${g.tag}${hurt ? `, ${cond}` : ""}` }); closeModal(); }}>Check in</B>}>
      <dl className={k("kv mb3")}><dt>Asset</dt><dd>{named(g)}<div className={k("t-sub mono")}>{codeOf(g)}</div></dd><dt>Current holder</dt><dd>{m ? userOf(d, m.user).name : "Not recorded"}</dd><dt>Checked out</dt><dd>{m ? `${fmt(m.at)}, ${m.time}` : "—"}</dd><dt>Expected return</dt><dd>{m?.due ? fmt(m.due) : "No due date"} {late > 0 && <Tag tone="danger" mark="alert">{late}d overdue</Tag>}</dd></dl>
      <div className={k("field")}><span className={k("lbl")}>Condition on return</span><Pick label="Condition on return" on={cond} set={setCond} /><div className={k("hint")}>Checked out as: <b>{m?.condition ?? g.condition}</b></div></div>
      {hurt && <><div className={k("note warn mb3")}>It went out {m!.condition}. This opens a damage report and the item goes to maintenance.</div><Field label="What happened"><textarea className={k("inp")} value={note} onChange={(e) => setNote(e.target.value)} /></Field></>}
    </Dialog>
  );
}
export function DamageForm({ item }: { item?: number }) {
  const { d, me, change, closeModal } = useM();
  const [id, setId] = useState(item ?? d.gear[0].id);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <Dialog title="Report damage" sub="Flips the item to Under Maintenance and notifies the custodian and Admin." foot={<B cls="danger" onClick={() => { setTried(true); if (!text.trim()) return; change((now) => reportDamage(now, id, me, text.trim()), "Damage reported. The custodian has been told", { kind: "damage", what: `reported damage on ${d.gear.find((g) => g.id === id)?.tag}` }); closeModal(); }}>Report damage</B>}>
      <Field label="Item"><select className={k("inp")} value={id} onChange={(e) => setId(Number(e.target.value))}>{d.gear.map((g) => <option key={g.id} value={g.id}>{g.tag} — {named(g)}</option>)}</select></Field>
      <Field label="What happened" need error={tried && !text.trim() ? "Describe what happened" : null}><textarea className={k("inp")} value={text} onChange={(e) => setText(e.target.value)} /></Field>
    </Dialog>
  );
}
export function NewGearForm() {
  const { me, change, closeModal } = useM();
  const [f, setF] = useState({ category: 1, make: "", model: "", serial: "", cost: "", condition: "good" as Condition, store: 0 });
  const [tried, setTried] = useState(false);
  const save = () => {
    setTried(true);
    if (!f.make.trim()) return;
    change((now) => { const stem = now.gear.find((g) => g.category === f.category)?.tag.slice(0, 3) ?? "NEW", no = Math.max(0, ...now.gear.filter((g) => g.tag.startsWith(stem)).map((g) => Number(g.tag.slice(4)))) + 1, id = Math.max(...now.gear.map((g) => g.id)) + 1; const made: Gear = { id, tag: `${stem}-${String(no).padStart(2, "0")}`, category: f.category, make: f.make.trim(), model: f.model.trim(), serial: f.serial.trim() || "—", condition: f.condition, status: "available", cost: Number(f.cost) || 0, bought: now.today, warranty: addDays(now.today, 365), notes: "", place: f.store ? "Studio A rack" : "Camera cupboard", verified: false }; return { gear: [...now.gear, made], gearing: { ...now.gearing, review: [...now.gearing.review, { item: id, state: "pending", by: me.id, on: now.today }] } }; }, `Equipment added: ${f.make.trim()}. It waits for verification`, { kind: "create", what: `added the equipment ${f.make.trim()} ${f.model.trim()}` });
    closeModal();
  };
  return (
    <Dialog title="Add equipment item" sub="The asset tag is made for you. A new record can be booked once it is verified." foot={<B cls="primary" onClick={save}>Add item</B>}>
      <Row><Field label="Category" need><select className={k("inp")} value={f.category} onChange={(e) => setF({ ...f, category: Number(e.target.value) })}>{equipCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Inventory"><select className={k("inp")} value={f.store} onChange={(e) => setF({ ...f, store: Number(e.target.value) })}>{stores.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></Field></Row>
      <Row><Field label="Make" need error={tried && !f.make.trim() ? "Make is required" : null}><input className={k("inp")} placeholder="e.g. Sony" value={f.make} onChange={(e) => setF({ ...f, make: e.target.value })} /></Field><Field label="Model"><input className={k("inp")} placeholder="e.g. FX3" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} /></Field></Row>
      <Row><Field label="Serial no."><input className={k("inp")} value={f.serial} onChange={(e) => setF({ ...f, serial: e.target.value })} /></Field><Field label="Purchase cost (₹)"><input type="number" min={0} className={k("inp")} placeholder="0" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /></Field></Row>
      <div className={k("field")}><span className={k("lbl")}>Condition</span><Pick label="Condition" on={f.condition} set={(condition) => setF({ ...f, condition })} /></div>
    </Dialog>
  );
}
export function InspectForm({ item }: { item: number }) {
  const { d, me, change, closeModal } = useM();
  const g = d.gear.find((x) => x.id === item)!;
  const [f, setF] = useState({ ok: true, condition: g.condition, note: "" });
  return (
    <Dialog title="Record inspection" sub={`${g.tag} · ${named(g)}`} foot={<B cls="primary" onClick={() => { change((now) => inspect(now, me.id, item, f.ok, f.condition, f.note.trim()), f.ok ? "Inspection recorded" : "Inspection recorded. A maintenance record was opened", { kind: f.ok ? "other" : "damage", what: `inspected ${g.tag}: ${f.ok ? "passed" : "maintenance required"}` }); closeModal(); }}>Record inspection</B>}>
      <div className={k("field")}><span className={k("lbl")}>Outcome</span><div className={k("seg")} role="group" aria-label="Outcome">{[true, false].map((ok) => <button key={String(ok)} type="button" aria-pressed={f.ok === ok} className={k(f.ok === ok ? "on" : "")} onClick={() => setF({ ...f, ok })}>{ok ? "Passed" : "Maintenance required"}</button>)}</div></div>
      <div className={k("field")}><span className={k("lbl")}>Observed condition</span><Pick label="Observed condition" on={f.condition} set={(condition) => setF({ ...f, condition })} /></div>
      <Field label="Notes"><textarea className={k("inp")} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
    </Dialog>
  );
}
export function ResolveForm({ id }: { id: number }) {
  const { d, change, closeModal } = useM();
  const r = d.repairs.find((x) => x.id === id)!, g = d.gear.find((x) => x.id === r.item)!;
  const [cost, setCost] = useState(String(r.cost || ""));
  const [next, setNext] = useState(r.next ?? "");
  return <Dialog title="Mark resolved" sub={`${g.tag} · ${r.text}`} foot={<B cls="primary" onClick={() => { change((now) => resolveRepair(now, id, Number(cost) || 0, next), `${g.tag} is ready again`, { kind: "complete", what: `closed the maintenance record on ${g.tag}` }); closeModal(); }}>Mark resolved</B>}><Row><Field label="Final cost (₹)"><input type="number" min={0} className={k("inp")} value={cost} onChange={(e) => setCost(e.target.value)} /></Field><Field label="Next service due"><input type="date" className={k("inp")} value={next} onChange={(e) => setNext(e.target.value)} /></Field></Row></Dialog>;
}
export function ScanForm() {
  const { d, go, closeModal } = useM();
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const find = () => { const q = code.trim().toUpperCase(), g = d.gear.find((x) => x.tag === q || codeOf(x) === q); if (!g) return setBad(true); closeModal(); go(`/media/equipment/${g.tag}`); };
  return <Dialog title="Scan an asset" sub="Point the camera at the QR label, or type the code printed under it." foot={<B cls="primary" onClick={find}>Open asset</B>}><div className={k("note mb3")}>This demo does not use the camera. Type the code printed under the QR instead. It opens the same page.</div><Field label="Asset code" error={bad ? "No asset carries that code" : null} hint="Try CAM-02 or LEN-01."><input className={k("inp mono")} autoCapitalize="characters" value={code} onChange={(e) => { setCode(e.target.value); setBad(false); }} onKeyDown={(e) => e.key === "Enter" && find()} /></Field></Dialog>;
}
/** A drawn stand-in for the printed label. It looks like one but holds no code. */
export function LabelForm({ item }: { item: number }) {
  const { d, say } = useM();
  const g = d.gear.find((x) => x.id === item)!, n = 21, cells: [number, number][] = [];
  const corner = (x: number, y: number) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => x >= a - 1 && x <= a + 7 && y >= b - 1 && y <= b + 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!corner(x, y) && (x * 7 + y * 13 + g.id * 31 + ((x * y) % 5)) % 3 === 0) cells.push([x, y]);
  return (
    <Dialog title={`QR label: ${g.tag}`} sub="Encodes this asset’s permanent identifier and nothing else, so the label stays correct when the holder, status or location changes." foot={<B cls="primary" onClick={() => say("Printing is switched off in this demo.")}>Print label</B>}>
      <div style={{ textAlign: "center" }}><svg viewBox="-2 -2 25 25" width="200" role="img" aria-label="Sample QR label" style={{ background: "#fff", borderRadius: 8 }}>{cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0F172A" />)}{[[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => <g key={`${x}${y}`}><rect x={x + 0.5} y={y + 0.5} width="6" height="6" fill="none" stroke="#0F172A" /><rect x={x + 2} y={y + 2} width="3" height="3" fill="#0F172A" /></g>)}</svg><div className={k("mono mt3 b")}>{codeOf(g)}</div><div className={k("small mut3")}>{g.tag} · sample label</div></div>
    </Dialog>
  );
}
export function GearPermissions() {
  const { d, change } = useM();
  return (
    <Dialog plain title="Equipment permissions" sub="Who looks after which inventory. A custodian can add items, record damage and close maintenance.">
      {stores.map((s) => <div key={s} className={k("switch-row")}><div className={k("sr-txt")}><b>{s}</b><span>{d.gear.filter((g) => storeOf(g) === s).length} assets</span></div></div>)}
      <div className={k("sec-head mt4")}><span className={k("sec-title")}>{duties.equipment_custodian.name}</span></div>
      {d.users.filter((u) => u.active && u.role === "employee").map((u) => { const on = u.duties.includes("equipment_custodian"); return <div key={u.id} className={k("switch-row")}><div className={k("sr-txt")}><b>{u.name}</b><span>{u.job}</span></div><Switch on={on} label={`${u.name} is a custodian`} set={() => change((now) => ({ users: now.users.map((x) => (x.id === u.id ? { ...x, duties: on ? x.duties.filter((y) => y !== "equipment_custodian") : [...x.duties, "equipment_custodian"] } : x)) }), on ? `${u.name} is no longer a custodian` : `${u.name} is a custodian now`, { kind: "other", what: `${on ? "removed" : "gave"} the custodian duty: ${u.name}` })} /></div>; })}
    </Dialog>
  );
}
