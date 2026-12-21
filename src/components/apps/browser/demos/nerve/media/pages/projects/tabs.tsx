"use client";

import { useState } from "react";
import { dropBooking, tell } from "@/lib/demos/nerve-media-actions";
import { delivStatus } from "@/lib/demos/nerve-media-config";
import { canSubmit, dtypeOf, equipCategory, fmt, holderOf, plural, runsProject, stillOpen, userOf, weekday } from "@/lib/demos/nerve-media";
import type { Deliverable, DriveLink, Project } from "@/lib/demos/nerve-media-types";
import { Comments, DeliverableDrawer, ShootDrawer } from "../../drawers";
import { AddDeliverables, AssignWork, BookingForm, SubmitVersion } from "../../forms";
import { driveError } from "../../forms/daily";
import { k, useM } from "../../media-context";
import { typeLine } from "../../parts";
import { Av, AvStack, B, Card, Chip, Confirm, Dialog, Empty, Field, IconB, MenuB, opens, Pill, TableWrap, Tag } from "../../ui";

export function DeliverablesTab({ p, run }: { p: Project; run: boolean }) {
  const { d, me, change, drawer, modal } = useM();
  const list = d.deliverables.filter((x) => x.project === p.id), manage = run && me.role !== "employee";
  const save = (x: Deliverable, part: Partial<Deliverable>, text: string, also: Parameters<typeof change>[0] = () => ({})) => change((now) => ({ deliverables: now.deliverables.map((v) => (v.id === x.id ? { ...v, ...part } : v)), ...also(now) }), text, { kind: "other", what: `changed “${x.title}”`, project: p.id });
  return (
    <Card title="Deliverables" body="flush" actions={run && <B cls="sm primary" onClick={() => modal(<AddDeliverables project={p.id} />, "wide")}>＋ Add deliverable</B>} foot="Schedule a deliverable for a date to put it in its owner’s day.">
      <TableWrap cls="m-cards" label="Deliverables" head={<><th>Deliverable</th><th>Owner</th><th>Scheduled</th><th>Due</th><th className={k("num")}>Qty</th><th className={k("num")}>Versions</th><th>Status</th><th className={k("num")}>Actions</th></>}>
        {list.map((x) => { const open = stillOpen(x), late = open && x.due < d.today; return (
          <tr key={x.id} className={k("click")} {...opens(() => drawer(<DeliverableDrawer id={x.id} />))}>
            <td data-m="title"><div className={k("t-main")}>{dtypeOf(x.type).icon} {x.title}</div><div className={k("t-sub")}>{typeLine(x.title, x.type)}</div></td>
            <td data-m="meta">{manage && open ? <select className={k("inp sm")} aria-label={`Owner of ${x.title}`} value={x.owner} onChange={(e) => { const to = Number(e.target.value); save(x, { owner: to, team: x.team.filter((u) => u !== to) }, `Reassigned to ${userOf(d, to).name}`, (now) => tell(now, me.id, [to], { title: "New work for you", body: `${x.title}, ${p.name}`, icon: "layers", go: "/media/my-day" })); }}>{d.users.filter((u) => u.active && u.role !== "admin").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select> : <span className={k("f ac gap2")}><Av id={x.owner} cls="xs" /><span className={k("small")}>{userOf(d, x.owner).name}</span></span>}</td>
            <td data-m="hide" className={k("small nowrap")}>{open ? fmt(x.planned) : "—"}</td>
            <td data-m="meta" className={k("nowrap")}>{manage && open ? <input type="date" className={k("inp sm")} aria-label={`Due date of ${x.title}`} value={x.due} style={late ? { color: "var(--danger)" } : undefined} onChange={(e) => e.target.value && save(x, { due: e.target.value }, "Due date saved")} /> : <span className={k("small")}>{fmt(x.due)}</span>}</td>
            <td data-m="hide" className={k("num")}>1</td><td data-m="hide" className={k("num")}>{x.versions.length || "—"}</td><td data-m="aside"><Pill s={delivStatus[x.status]} /></td>
            <td data-m="actions" className={k("num")}><span className={k("f gap1 ac")} style={{ justifyContent: "flex-end" }}>{manage && open && <B cls="xs" onClick={() => modal(<Schedule x={x} save={(planned) => save(x, { planned }, `Scheduled for ${fmt(planned)}`)} />, "small")}>Schedule</B>}<MenuB cls="icon-btn" label={`More for ${x.title}`} rows={() => [{ label: "Open", icon: "eye", run: () => drawer(<DeliverableDrawer id={x.id} />) }, { label: "Submit a version", icon: "upload", off: !canSubmit(d, x, me), run: () => modal(<SubmitVersion id={x.id} />) }, { label: "Remove deliverable", icon: "trash", danger: true, off: !manage || x.versions.length > 0, run: () => modal(<Confirm title="Remove deliverable?" sub={x.title} yes="Remove" danger run={() => change((now) => ({ deliverables: now.deliverables.filter((v) => v.id !== x.id) }), "Deliverable removed", { kind: "other", what: `removed “${x.title}”`, project: p.id })}>It leaves the project and its owner’s day.</Confirm>) }]}>⋯</MenuB></span></td>
          </tr>); })}
      </TableWrap>
      {!list.length && <Empty title="No deliverables yet">Add what this project must hand over.</Empty>}
    </Card>
  );
}
function Schedule({ x, save }: { x: Deliverable; save: (day: string) => void }) {
  const { d, closeModal } = useM();
  const [day, setDay] = useState(x.planned < d.today ? d.today : x.planned);
  const note = weekday(day) === 0 ? "That is a Sunday." : day > x.due ? "That is after its due date." : "";
  return <Dialog title="Schedule" sub={x.title} foot={<B cls="primary" onClick={() => { save(day); closeModal(); }}>Schedule</B>}><Field label="Work on it on" need hint={`It shows in ${userOf(d, x.owner).name}’s day on that date.`}><input type="date" className={k("inp")} min={d.today} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} /></Field>{note && <div className={k("note warn")}>{note}</div>}</Dialog>;
}

export function ShootsTab({ p, run }: { p: Project; run: boolean }) {
  const { d, me, change, drawer, modal } = useM();
  const list = d.shoots.filter((s) => s.project === p.id).sort((a, b) => b.date.localeCompare(a.date)), manage = run && me.role !== "employee";
  return (
    <Card title="Shoots" body="flush" actions={manage && <B cls="sm primary" onClick={() => modal(<AssignWork project={p.id} shoot />, "wide")}>＋ Schedule shoot</B>}>
      <TableWrap cls="m-cards" label="Shoots" head={<><th>Shoot</th><th>Date</th><th>Call</th><th>Location</th><th>Crew</th><th>Equipment</th><th>Status</th><th aria-label="Actions" /></>}>{list.map((s) => (
        <tr key={s.id} className={k("click")} {...opens(() => drawer(<ShootDrawer id={s.id} />))}><td data-m="title"><div className={k("t-main")}>◉ {s.title}</div></td><td data-m="meta" className={k("small nowrap")}>{fmt(s.date)}</td><td data-m="meta" className={k("small nowrap")}>{s.call} – {s.end}</td><td data-m="meta" className={k("small")}>{s.place}</td><td data-m="hide"><AvStack ids={s.crew} /></td><td data-m="hide" className={k("small")}>{s.gear.length ? plural(s.gear.length, "item") : "—"}</td><td data-m="aside"><Chip>{s.status}</Chip></td>
          <td data-m="actions" className={k("num")}>{manage && s.status === "planned" && <><B cls="xs" onClick={() => drawer(<ShootDrawer id={s.id} />)}>Edit</B> <IconB icon="trash" label={`Cancel ${s.title}`} onClick={() => modal(<Confirm title="Cancel shoot?" sub={s.title} yes="Cancel shoot" danger run={() => change((now) => ({ shoots: now.shoots.map((x) => (x.id === s.id ? { ...x, status: "cancelled" as const } : x)), bookings: now.bookings.map((b) => (b.shoot === s.id && b.status === "reserved" ? { ...b, status: "cancelled" as const } : b)), ...tell(now, me.id, s.crew, { title: "Shoot cancelled", body: `${s.title}, ${fmt(s.date)}`, icon: "video", go: "/media/calendar" }) }), "Shoot cancelled. The crew has been told", { kind: "other", what: `cancelled the shoot “${s.title}”`, project: p.id })}>The crew is told and its equipment bookings are released.</Confirm>)} /></>}</td></tr>))}</TableWrap>
      {!list.length && <Empty title="No shoots yet">Schedule one and the crew sees it in their day.</Empty>}
    </Card>
  );
}

export function EquipmentTab({ p }: { p: Project }) {
  const { d, me, go, change, modal } = useM();
  const rows = d.bookings.filter((b) => b.project === p.id), out = rows.filter((b) => b.status === "active"), next = rows.filter((b) => b.status === "reserved"), old = rows.filter((b) => b.status === "completed" || b.status === "cancelled");
  const part = (title: string, list: typeof rows, empty: string, cancel = false) => (
    <div className={k("sec")}><div className={k("sec-head")}><span className={k("sec-title")}>{title}</span><span className={k("small mut3")}>{list.length}</span></div>
      {list.length ? <TableWrap label={title} head={<><th>Equipment</th><th>Status</th><th>Dates</th><th>Custody</th><th aria-label="Actions" /></>}>{list.map((b) => { const g = d.gear.find((x) => x.id === b.item); if (!g) return null; const m = holderOf(d, g.id); return <tr key={b.id}><td><div className={k("t-main")}>{equipCategory(g.category).icon} {g.make} {g.model}</div><div className={k("t-sub code")}>{g.tag}</div></td><td><Chip>{b.status}</Chip></td><td className={k("small nowrap")}>{fmt(b.from)} → {fmt(b.to)}</td><td className={k("small")}>{b.status === "active" && m ? `With ${userOf(d, m.user).name}` : `Booked by ${userOf(d, b.user).name}`}</td><td className={k("num")}><B cls="xs" onClick={() => go(`/media/equipment/${g.tag}`)}>View asset</B>{cancel && (b.user === me.id || runsProject(d, p, me)) && <> <B cls="xs ghost" onClick={() => change((now) => dropBooking(now, b.id), "Booking cancelled", { kind: "other", what: `cancelled the booking of ${g.tag}`, project: p.id })}>Cancel</B></>}</td></tr>; })}</TableWrap> : <Empty pad={18}>{empty}</Empty>}</div>
  );
  return <Card title="Project equipment" actions={<B cls="sm primary" onClick={() => modal(<BookingForm />, "wide")}>＋ Add equipment</B>}><div className={k("note mb4")}>Project dates: <b>{fmt(p.start)} → {fmt(p.end)}</b>. Booked gear is kept for this project on its dates; custody starts when it is checked out.</div>{part("Out now", out, "Nothing is out for this project.")}{part("Upcoming", next, "No bookings ahead.", true)}{part("History", old, "No past bookings.")}</Card>;
}

const linkLook = { ok: <Tag tone="success" mark="check">Reachable</Tag>, broken: <Tag tone="danger" mark="alert">Not reachable</Tag>, pending: <Tag tone="warn" mark="clock">Checking</Tag> };
export function FilesTab({ p, run }: { p: Project; run: boolean }) {
  const { d, me, change, modal, say } = useM();
  const list = d.links.filter((l) => l.project === p.id);
  return (
    <>
      <div className={k("note mb4")}>Media files stay in Drive. Nerve keeps the links, checks that they open and shows who added them.</div>
      <Card title="Drive links" body="flush" actions={<B cls="sm primary" onClick={() => modal(<LinkForm project={p.id} />)}>＋ Add link</B>}>
        <TableWrap cls="m-cards" label="Drive links" head={<><th>Label</th><th>Attached to</th><th>URL</th><th>Added by</th><th>Validation</th><th aria-label="Actions" /></>}>{list.map((l) => <tr key={l.id}><td data-m="title" className={k("t-main")}>{l.label}</td><td data-m="meta" className={k("small")}>{d.deliverables.find((x) => x.id === l.deliverable)?.title ?? "Project"}</td><td data-m="hide" className={k("small mono trunc")} style={{ maxWidth: 220 }}>{l.url}</td><td data-m="meta" className={k("small")}>{userOf(d, l.by).name} · {fmt(l.on)}</td><td data-m="aside">{linkLook[l.status]}</td><td data-m="actions" className={k("num nowrap")}><B cls="xs" onClick={() => say("Link copied. This is a demo, so it points nowhere.")}>⧉ Copy</B>{(run || l.by === me.id) && <> <IconB icon="trash" label={`Remove ${l.label}`} onClick={() => change((now) => ({ links: now.links.filter((x) => x.id !== l.id) }), "Link removed")} /></>}</td></tr>)}</TableWrap>
        {!list.length && <Empty title="No links yet">Add the Drive folder where this project’s media lives.</Empty>}
      </Card>
    </>
  );
}
export function LinkForm({ project }: { project: number }) {
  const { d, me, change, closeModal } = useM();
  const [f, setF] = useState({ label: "", url: "", deliverable: 0 });
  const [tried, setTried] = useState(false);
  const bad = driveError(f.url), noName = !f.label.trim() ? "Give the link a label" : null;
  const save = () => { setTried(true); if (bad || noName) return; change((now) => ({ links: [...now.links, { id: now.next, project, deliverable: f.deliverable || null, label: f.label.trim(), url: f.url.trim(), by: me.id, on: now.today, status: "ok" } satisfies DriveLink], next: now.next + 1 }), "Link added", { kind: "upload", what: `added the link “${f.label.trim()}”`, project }); closeModal(); };
  return (
    <Dialog title="Add Drive link" sub="Nerve keeps the link. The files stay in Drive." foot={<B cls="primary" onClick={save}>Add link</B>}>
      <Field label="Label" need error={tried ? noName : null}><input className={k("inp")} placeholder="Raw footage, day 1" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></Field>
      <Field label="Google Drive link" need error={tried ? bad : null}><input className={k("inp")} placeholder="https://drive.google.com/…" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
      <Field label="Attach to"><select className={k("inp")} value={f.deliverable} onChange={(e) => setF({ ...f, deliverable: Number(e.target.value) })}><option value={0}>The whole project</option>{d.deliverables.filter((x) => x.project === project).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
    </Dialog>
  );
}

export function ActivityTab({ p }: { p: Project }) {
  const { d } = useM();
  const list = d.log.filter((l) => l.project === p.id);
  const tone = { approve: "ok", complete: "ok", damage: "bad", status: "warn", upload: "", checkout: "", report: "", create: "ok", other: "" };
  return <Card title="Activity" sub="Every change, newest first"><div className={k("tl")}>{list.map((l) => <div key={l.id} className={k("tl-item")}><span className={k(`tl-dot ${tone[l.kind]}`)} /><div className={k("tl-head")}><b>{userOf(d, l.user).name}</b> <span className={k("small")}>{l.what}</span><span className={k("tl-time")} style={{ marginLeft: "auto" }}>{fmt(l.date)} {l.time}</span></div>{l.before && <div className={k("tl-body")}><span className={k("chip")}>{l.before}</span> → <span className={k("chip")}>{l.after}</span></div>}</div>)}</div>{!list.length && <Empty>Nothing has happened yet.</Empty>}</Card>;
}
export const CommentsTab = ({ p }: { p: Project }) => <div className={k("grid g21")}><Card title="Comments"><Comments on="project" target={p.id} /></Card><div className={k("note")}>Everyone on the project can read and reply here. Mention someone with @ and their name so they know it is for them.</div></div>;
