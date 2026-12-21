"use client";

import { useState } from "react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { askLeave, book } from "@/lib/demos/nerve-media-actions";
import { dayTypes, equipStatus, leaveTypes, type DayType, type Priority } from "@/lib/demos/nerve-media-config";
import { bookingClash, equipCategory, fmt, leaveClashes, leaveDays, leaveProblem, plural, projectOf, shortName, userOf } from "@/lib/demos/nerve-media";
import { k, useM } from "../media-context";
import { Av, B, Dialog, Field, Pill, priorityOptions, Row, Tag } from "../ui";

export function BookingForm({ item, shoot }: { item?: number; shoot?: number }) {
  const { d, me, change, say, closeModal } = useM();
  const s0 = d.shoots.find((s) => s.id === shoot);
  const [sid, setSid] = useState(shoot ?? 0);
  const [from, setFrom] = useState(s0?.date ?? d.today);
  const [to, setTo] = useState(addDays(s0?.date ?? d.today, 1));
  const [items, setItems] = useState<number[]>(item ? [item] : []);
  const problem = to < from ? "End must be on or after the start." : from < d.today ? "The first day is in the past." : daysBetween(from, to) > 30 ? "Bookings are limited to 30 days." : null;
  const gear = d.gear.filter((g) => g.verified && g.status !== "retired" && g.status !== "lost");
  const blocked = (id: number) => { const g = d.gear.find((x) => x.id === id)!; return g.status === "maintenance" || !!bookingClash(d, id, from, to); };
  const free = items.filter((id) => !blocked(id));
  const toggle = (id: number) => setItems(items.includes(id) ? items.filter((x) => x !== id) : [...items, id]);
  return (
    <Dialog title="Book equipment" sub="Conflicts are detected before you submit, so two people can never hold one item on the same day."
      foot={<B cls="primary" onClick={() => { if (problem) return say(problem, true); if (!free.length) return say("Select at least one item", true); change((now) => book(now, free, { user: me.id, from, to, project: d.shoots.find((s) => s.id === sid)?.project ?? null, shoot: sid || null }), `${plural(free.length, "item")} booked.`, { kind: "checkout", what: `booked ${plural(free.length, "item")} for ${fmt(from)}` }); closeModal(); }}>Book{free.length ? ` ${plural(free.length, "item")}` : ""}</B>}>
      <Field label="Link to shoot (optional)" hint="Return date defaults to shoot end + 1 day."><select className={k("inp")} value={sid} onChange={(e) => { const s = d.shoots.find((x) => x.id === Number(e.target.value)); setSid(s?.id ?? 0); if (s) { setFrom(s.date); setTo(addDays(s.date, 1)); } }}><option value={0}>— not linked —</option>{d.shoots.filter((s) => s.date >= d.today && s.status === "planned").map((s) => <option key={s.id} value={s.id}>{fmt(s.date)} — {s.title}</option>)}</select></Field>
      <Row><Field label="From" need><input className={k("inp")} type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field><Field label="To" need><input className={k("inp")} type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field></Row>
      {problem && <div className={k("err-msg")} role="alert">⚠ {problem}</div>}
      <div className={k("field")}><span className={k("lbl")}>Items <span className={k("req")}>*</span></span>
        <div style={{ maxHeight: 240, overflowY: "auto", border: "1px solid var(--border)", borderRadius: "var(--r)" }}>{gear.map((g) => { const clash = bookingClash(d, g.id, from, to), off = blocked(g.id); return <label key={g.id} className={k("list-row")} style={{ opacity: off ? 0.5 : 1 }}><input type="checkbox" disabled={off} checked={items.includes(g.id) && !off} onChange={() => toggle(g.id)} /><span>{equipCategory(g.category).icon}</span><span className={k("lr-main")}><b>{g.make} {g.model}</b><span className={k("code")}>{g.tag}</span></span>{clash ? <Tag tone="danger" mark="✕">Booked by {shortName(userOf(d, clash.user).name)}</Tag> : off ? <Pill s={equipStatus[g.status]} /> : <Tag tone="success" mark="✓">Free</Tag>}</label>; })}</div></div>
      <div className={k("field")}><span className={k("lbl")}>Or pick a kit</span><div className={k("f wrap gap2")}>{d.kits.map((x) => <button key={x.id} type="button" className={k("chip")} onClick={() => { setItems(x.items); say(`${x.name}: ${plural(x.items.filter((id) => !blocked(id)).length, "item")} free on these days`); }}>{x.name} ({x.items.length})</button>)}</div></div>
    </Dialog>
  );
}

export function LeaveForm({ edit }: { edit?: number }) {
  const { d, me, change, closeModal } = useM();
  const was = d.leaves.find((l) => l.id === edit);
  const [f, setF] = useState(() => ({ type: was?.type ?? 1, from: was?.from ?? addDays(d.today, 3), to: was?.to ?? addDays(d.today, 4), day: was?.day ?? ("full" as DayType), reason: was?.reason ?? "", cover: was?.cover ?? 0, project: was?.project ?? 0 }));
  const [tried, setTried] = useState(false);
  const set = (part: Partial<typeof f>) => setF((x) => ({ ...x, ...part }));
  const to = f.day === "full" ? f.to : f.from;
  const ask = { user: me.id, from: f.from, to, reason: f.reason };
  const others = { ...d, leaves: d.leaves.filter((l) => l.id !== edit) };
  const dates = leaveProblem(others, { ...ask, reason: "x" }), clash = leaveClashes(d, ask);
  const save = () => {
    setTried(true);
    if (leaveProblem(others, ask)) return;
    change((now) => askLeave(now, me, { type: f.type, from: f.from, to, day: f.day, reason: f.reason.trim(), cover: f.cover || null, project: f.project || null }, edit), edit ? "Request updated. Your approver has been told." : "Leave requested. Your approver has been told.", { kind: "other", what: `asked for ${plural(leaveDays({ from: f.from, to, day: f.day }), "day")} of leave` });
    closeModal();
  };
  return (
    <Dialog title={edit ? "Edit leave request" : "Request leave"} sub="Your approver sees your shoots and deadlines inside the window before deciding." foot={<B cls="primary" onClick={save}>{edit ? "Save changes" : "Submit request"}</B>}>
      <Field label="Type" need><select className={k("inp")} value={f.type} onChange={(e) => set({ type: Number(e.target.value) })}>{leaveTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      <Row><Field label="From" need><input className={k("inp")} type="date" value={f.from} onChange={(e) => set({ from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></Field><Field label="To" need><input className={k("inp")} type="date" value={to} disabled={f.day !== "full"} onChange={(e) => set({ to: e.target.value })} /></Field></Row>
      <Field label="Duration" need><select className={k("inp")} value={f.day} onChange={(e) => set({ day: e.target.value as DayType })}>{(Object.keys(dayTypes) as DayType[]).map((x) => <option key={x} value={x}>{dayTypes[x]}</option>)}</select></Field>
      <div role="status">
        {dates ? <div className={k("note danger mb3")}><b>{dates}.</b></div>
          : clash.shoots.length || clash.due.length || clash.away.length ? <div className={k("note warn mb3")}><b>In this window:</b>{clash.shoots.map((s) => <div key={s.id} className={k("small")}>◉ {s.title}, {fmt(s.date)}</div>)}{clash.due.map((x) => <div key={x.id} className={k("small")}>◆ {x.title} is due {fmt(x.due)}</div>)}{clash.away.map((l) => <div key={l.id} className={k("small")}>☂ {userOf(d, l.user).name} is already away</div>)}</div>
            : <div className={k("note mb3")}>{plural(leaveDays({ from: f.from, to, day: f.day }), "day")}. No shoots or deadlines of yours in this window.</div>}
      </div>
      <Field label="Reason" need error={tried && !f.reason.trim() ? "Add a short reason." : null}><textarea className={k("inp")} placeholder="Brief reason, visible only to approvers and Admin" value={f.reason} onChange={(e) => set({ reason: e.target.value })} /></Field>
      <Row><Field label="Replacement person"><select className={k("inp")} value={f.cover} onChange={(e) => set({ cover: Number(e.target.value) })}><option value={0}>— Optional</option>{d.users.filter((u) => u.active && u.id !== me.id).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field><Field label="Affected project"><select className={k("inp")} value={f.project} onChange={(e) => set({ project: Number(e.target.value) })}><option value={0}>— Optional</option>{d.projects.filter((p) => !["completed", "archived", "cancelled"].includes(p.status)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field></Row>
    </Dialog>
  );
}

export function NewCardForm({ board, column, edit }: { board?: number; column?: number; edit?: number }) {
  const { d, change, closeModal } = useM();
  const was = d.cards.find((c) => c.id === edit);
  const b = d.boards.find((x) => (was ? x.columns.some((c) => c.id === was.column) : x.id === board)) ?? d.boards[0];
  const [f, setF] = useState(() => ({ title: was?.title ?? "", column: was?.column ?? column ?? b.columns[0].id, priority: was?.priority ?? ("normal" as Priority), about: was?.about ?? "", link: was?.deliverable ?? 0, due: was?.due ?? "", people: was?.people ?? [] }));
  const [tried, setTried] = useState(false);
  const set = (part: Partial<typeof f>) => setF((x) => ({ ...x, ...part }));
  const save = () => {
    setTried(true);
    if (!f.title.trim()) return;
    const part = { column: f.column, title: f.title.trim(), about: f.about.trim(), priority: f.priority, due: f.due || null, people: f.people, deliverable: f.link || null };
    change((now) => (edit ? { cards: now.cards.map((c) => (c.id === edit ? { ...c, ...part } : c)) } : { cards: [...now.cards, { ...part, id: now.next, labels: [], checks: [], archived: false }], next: now.next + 1 }), edit ? "Card saved." : "Card created.", { kind: "create", what: `${edit ? "edited" : "added"} the card “${part.title}”` });
    closeModal();
  };
  return (
    <Dialog title={edit ? "Edit card" : "New card"} sub={b.name} foot={<B cls="primary" onClick={save}>{edit ? "Save card" : "Create card"}</B>}>
      <Field label="Title" need error={tried && !f.title.trim() ? "A card needs a title." : null}><input className={k("inp")} value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Row><Field label="Column"><select className={k("inp")} value={f.column} onChange={(e) => set({ column: Number(e.target.value) })}>{b.columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Priority"><select className={k("inp")} value={f.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>{priorityOptions}</select></Field><Field label="Due"><input className={k("inp")} type="date" value={f.due} onChange={(e) => set({ due: e.target.value })} /></Field></Row>
      <Field label="Description"><textarea className={k("inp")} value={f.about} onChange={(e) => set({ about: e.target.value })} /></Field>
      <Field label="Link to a deliverable (keeps the board honest)"><select className={k("inp")} value={f.link} onChange={(e) => set({ link: Number(e.target.value) })}><option value={0}>— free-standing card —</option>{d.deliverables.map((x) => <option key={x.id} value={x.id}>◆ {projectOf(d, x.project)?.name}: {x.title}</option>)}</select></Field>
      <div className={k("field")}><span className={k("lbl")}>Assignees</span><div className={k("f wrap gap2")} role="group" aria-label="Assignees">{d.users.filter((u) => u.active).map((u) => { const on = f.people.includes(u.id); return <button key={u.id} type="button" aria-pressed={on} className={k(`chip ${on ? "sel" : ""}`)} onClick={() => set({ people: on ? f.people.filter((x) => x !== u.id) : [...f.people, u.id] })}><Av id={u.id} cls="xs" /> {u.name}</button>; })}</div></div>
    </Dialog>
  );
}

/** The export dialog. The demo counts the rows and says so; no file leaves it. */
export function ExportForm({ what, rows }: { what: string; rows: number }) {
  const { change, closeModal } = useM();
  const [kind, setKind] = useState("XLSX");
  return (
    <Dialog title="Export" sub="Exports honour the current filters. Every export of personal data is itself audited." foot={<B cls="primary" onClick={() => { change(() => ({}), `${kind} of ${plural(rows, "row")} prepared. The demo does not save a file.`, { kind: "other", what: `exported ${plural(rows, "row")} from ${what}` }); closeModal(); }}>⇩ Generate</B>}>
      <div className={k("field")}><span className={k("lbl")}>Format</span><div className={k("seg")} role="group" aria-label="Format">{["XLSX", "CSV", "PDF (branded)"].map((x) => <button key={x} type="button" aria-pressed={kind === x} className={k(kind === x ? "on" : "")} onClick={() => setKind(x)}>{x}</button>)}</div><div className={k("hint")}>PDF is presentation-grade, with university branding.</div></div>
      {["Include Drive links", "Include metric definitions sheet", "Include raw rows for audit"].map((x, i) => <div key={x} className={k("field")}><label className={k("chk")}><input type="checkbox" defaultChecked={i < 2} /> {x}</label></div>)}
      <div className={k("note")}><b>{plural(rows, "row")}</b> in scope from <b>{what}</b>.</div>
    </Dialog>
  );
}
