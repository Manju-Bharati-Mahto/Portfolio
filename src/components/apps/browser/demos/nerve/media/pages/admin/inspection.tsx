"use client";

import { useState } from "react";
import { equipCategory } from "@/lib/demos/nerve-media";
import { equipCategories } from "@/lib/demos/nerve-media-config";
import { inForce, policyClash, type Policy } from "@/lib/demos/nerve-media-gear";
import { k, useM } from "../../media-context";
import { B, Dialog, Field, TableWrap, Tag } from "../../ui";

/** How often each kind of equipment has to be checked by hand. Physical Assurance on the Equipment page reads this. */
export function Inspection() {
  const { d, modal, change, say } = useM();
  const list = d.gearing.policies;
  const toggle = (p: Policy) => {
    if (!p.active && policyClash(list, p, p.id)) return say("Another active policy already covers these days for this category.", true);
    change((now) => ({ gearing: { ...now.gearing, policies: now.gearing.policies.map((x) => (x.id === p.id ? { ...x, active: !x.active, updated: now.today } : x)) } }), p.active ? "Policy deactivated" : "Policy activated", { kind: "other", what: `${p.active ? "deactivated" : "activated"} the inspection policy for ${equipCategory(p.category).name}` });
  };
  return (
    <div className={k("card")}>
      <div className={k("card-head f wrap ac gap2")}><div style={{ flex: 1, minWidth: 240 }}><h3>Inspection policy</h3><p className={k("small mut3")}>How often each category of equipment must be physically inspected. A policy applies to <b>every asset in that category, in every inventory</b>. Assets in a category with no active policy are reported as <i>no policy</i> rather than as compliant.</p></div><B cls="primary" onClick={() => modal(<PolicyForm />, "small")}>New policy</B></div>
      <TableWrap label="Inspection policies" head={<><th>Category</th><th>Interval</th><th>Effective from</th><th>Effective to</th><th>Status</th><th>Assets</th><th>Updated</th><th /></>}>
        {list.map((p) => <tr key={p.id}><td><b>{equipCategory(p.category).name}</b>{p.note && <div className={k("small mut3")}>{p.note}</div>}</td><td className={k("nowrap")}>{p.days} days</td><td className={k("small nowrap")}>{p.from}</td><td className={k("small nowrap")}>{p.to ?? <span className={k("mut3")}>open-ended</span>}</td><td><span className={k("f wrap gap1")}>{p.active ? <Tag tone="success" mark="check">Active</Tag> : <Tag tone="neutral" mark="pause">Inactive</Tag>}{inForce(p, d.today) && <Tag tone="success" mark="check">In effect today</Tag>}</span></td><td className={k("small")}>{d.gear.filter((g) => g.category === p.category).length}</td><td className={k("small nowrap")}>{p.updated}<div className={k("mut3")}>{p.by}</div></td><td><span className={k("f gap2")}><B cls="xs" onClick={() => modal(<PolicyForm p={p} />, "small")}>Edit</B><B cls="xs" onClick={() => toggle(p)}>{p.active ? "Deactivate" : "Activate"}</B></span></td></tr>)}
      </TableWrap>
    </div>
  );
}
function PolicyForm({ p }: { p?: Policy }) {
  const { d, me, change, closeModal } = useM();
  const [f, setF] = useState({ category: p?.category ?? 0, days: String(p?.days ?? 90), from: p?.from ?? d.today, to: p?.to ?? "", note: p?.note ?? "", active: p?.active ?? true }), [error, setError] = useState("");
  const save = () => {
    const days = Number(f.days), clash = f.active && policyClash(d.gearing.policies, { category: f.category, from: f.from, to: f.to || null }, p?.id);
    const bad = !f.category ? "Choose a category." : !(days >= 1 && days <= 3650) ? "The interval must be between 1 and 3650 days." : !f.from ? "Say when it starts." : f.to && f.to < f.from ? "It ends before it starts." : clash ? "Another active policy already covers these days for this category." : "";
    if (bad) return setError(bad);
    closeModal();
    change((now) => { const row: Policy = { id: p?.id ?? now.next, category: f.category, days, from: f.from, to: f.to || null, note: f.note.trim(), active: f.active, updated: now.today, by: me.name }; return { next: now.next + 1, gearing: { ...now.gearing, policies: p ? now.gearing.policies.map((x) => (x.id === p.id ? row : x)) : [...now.gearing.policies, row] } }; }, p ? "Policy saved" : "Policy created", { kind: "other", what: `${p ? "edited" : "created"} the inspection policy for ${equipCategory(f.category).name}` });
  };
  return (
    <Dialog title={`${p ? "Edit" : "New"} inspection policy`} sub={p ? equipCategory(p.category).name : "How often a category must be physically checked"} foot={<B cls="primary" onClick={save}>{p ? "Save" : "Create"}</B>}>
      {p ? <div className={k("hint mb3")}>A policy cannot be moved to another category. End this one and write a new one instead.</div> : <Field label="Category"><select className={k("inp")} value={f.category} onChange={(e) => setF({ ...f, category: Number(e.target.value) })}><option value={0}>Choose…</option>{equipCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>}
      <Field label="Inspection interval (days)" hint={<>Between 1 and 3650 days. Applies to <b>every asset in this category, in every inventory</b>.</>}><input className={k("inp")} type="number" min={1} max={3650} value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></Field>
      <Field label="Effective from"><input className={k("inp")} type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
      <Field label="Effective to" hint="Leave empty for open-ended. Two active policies cannot cover the same category on the same day."><input className={k("inp")} type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
      <Field label="Note"><input className={k("inp")} placeholder="Why this cadence, for whoever reads it next" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <label className={k("chk")}><input type="checkbox" checked={f.active} onChange={() => setF({ ...f, active: !f.active })} /> Active</label>
      {error && <div className={k("note danger mt3")} role="alert">{error}</div>}
    </Dialog>
  );
}
