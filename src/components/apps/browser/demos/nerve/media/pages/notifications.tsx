"use client";

import { clockNow } from "@/lib/demos/nerve-media-actions";
import { fmt, plural, rel, toMin } from "@/lib/demos/nerve-media";
import type { Notice } from "@/lib/demos/nerve-media-types";
import { Ic } from "../icons";
import { k, useM } from "../media-context";
import { B, Chip, Empty } from "../ui";

/** The short label and colour each kind of notice carries, from its icon. */
const kinds: Record<string, [string, string?]> = { eye: ["Review"], check: ["Approved"], undo: ["Changes requested"], umbrella: ["Leave"], camera: ["Equipment", "var(--warn)"], flag: ["Daily report", "var(--danger)"], file: ["Daily report"], video: ["Assignment"], layers: ["Assignment"], folder: ["Project"], wrench: ["Damage", "var(--danger)"], target: ["KRA"], send: ["Ready to dispatch"], inbox: ["Request"], users: ["Casting request"], clapper: ["Casting request"], megaphone: ["SMC assignment"], wallet: ["Payout"], trophy: ["Achievement"] };
export default function NotificationsPage() {
  const { d, me, go, change } = useM();
  const mine = d.notices.filter((n) => n.user === me.id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)), unread = mine.filter((n) => !n.read).length;
  const when = (n: Notice) => { if (n.date !== d.today) return rel(n.date, d.today) === "yesterday" ? `Yesterday, ${n.time}` : rel(n.date, d.today); const m = toMin(clockNow()) - toMin(n.time); return m < 1 ? "just now" : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`; };
  const open = (n: Notice) => { change((now) => ({ notices: now.notices.map((x) => (x.id === n.id ? { ...x, read: true } : x)) })); go(n.go); };
  return (
    <>
      <div className={k("page-head")}><div><div className={k("crumb")}>Notifications</div><h1 className={k("page-title")}>Notifications</h1><div className={k("page-sub")}>Work handed to you, reviews and reminders. Tap one to open it.</div></div><div className={k("page-actions")}><B disabled={!unread} onClick={() => change((now) => ({ notices: now.notices.map((x) => (x.user === me.id ? { ...x, read: true } : x)) }), `${plural(unread, "notification")} marked read`)}>Mark all read</B></div></div>
      <div className={k("card")}><div className={k("card-body flush")}>
        {mine.map((n) => { const kind = kinds[n.icon] ?? ["Notice"]; return <button key={n.id} type="button" className={k("list-row")} style={{ textAlign: "left", opacity: n.read ? 0.62 : 1 }} onClick={() => open(n)}><span className={k("nk-ico")} aria-hidden style={{ color: kind[1] ?? "var(--info)" }}><Ic n={n.icon} /></span><span className={k("lr-main")}><b>{n.title}</b><span>{n.body}</span><span className={k("xsmall mut3")} title={`${fmt(n.date)} ${n.time}`}>{when(n)}</span></span><Chip>{kind[0]}</Chip>{!n.read && <span aria-label="Unread" style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--brand-500)" }} />}</button>; })}
        {!mine.length && <Empty pad={40} icon="◔" title="Nothing new" />}
      </div></div>
    </>
  );
}
