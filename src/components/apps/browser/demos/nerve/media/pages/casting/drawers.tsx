"use client";

import { castAvail, castConsent, castEvent, castReview, ageGroups, needsReview, reviewCast, type Cast, type CastStatus } from "@/lib/demos/nerve-media-casting";
import { clockNow } from "@/lib/demos/nerve-media-actions";
import { can, fmt, projectOf, userOf } from "@/lib/demos/nerve-media";
import { Ic } from "../../icons";
import { k, useM } from "../../media-context";
import { B, Chip, Confirm, DrawerFrame, Empty, opens, Pill, Tag } from "../../ui";
import { CastForm } from "./forms";

export const managesCasting = (me: Parameters<typeof can>[0]) => can(me, "casting.manage");

export function CastDrawer({ id }: { id: number }) {
  const { d, me, go, say, change, modal, closeDrawer } = useM();
  const c = d.casting, r = c.records.find((x) => x.id === id);
  if (!r) return <DrawerFrame title="Casting record not found"><Empty pad={20}>It may have been deleted.</Empty></DrawerFrame>;
  const manage = managesCasting(me);
  const patch = (part: Partial<Cast>, action: Parameters<typeof castEvent>[1], text: string) => change((now) => ({ casting: { ...now.casting, records: now.casting.records.map((x) => (x.id === id ? { ...x, ...part, updated: now.today } : x)), ...castEvent(now.casting, action, r.code, me.id, now.today, clockNow(), id) } }), text);
  return (
    <DrawerFrame top={<><Pill s={castAvail[r.avail]} /><Pill s={castConsent[r.consent]} />{needsReview(r, d.today) && <Tag tone="warn" mark="flag">Needs review</Tag>}</>} title={r.name} meta={<><span className={k("code")}>{r.code}</span><span>·</span><span>{r.category}</span>{r.profession && <><span>·</span><span>{r.profession}</span></>}</>}
      foot={<>{r.drive !== "none" ? <><B cls="primary" onClick={() => say("This demo does not open Drive.")}>⛁ Open Drive</B><B onClick={() => say("Link copied. This is a demo, so it points nowhere.")}>⧉ Copy Drive link</B></> : <span className={k("small mut3")} style={{ alignSelf: "center" }}>No Drive folder linked yet.</span>}
        {manage && <span className={k("ml-auto f gap2")}>{r.archived ? <B cls="ghost" onClick={() => patch({ archived: false, avail: "available" }, "restored", "Casting restored")}>Restore</B> : <B cls="ghost" onClick={() => modal(<Confirm title="Archive this person?" sub={r.name} yes="Archive" run={() => { patch({ archived: true, avail: "archived" }, "archived", "Casting archived"); closeDrawer(); }}>They leave Casting Preview. The record stays and can be restored.</Confirm>)}>Archive</B>}<B cls="ghost" onClick={() => modal(<CastForm id={id} />, "wide")}>✎ Edit</B></span>}</>}>
      <dl className={k("kv mb4")}>
        <dt>Age group</dt><dd>{ageGroups[r.age]}</dd>{r.gender && <><dt>Gender</dt><dd>{r.gender}</dd></>}
        <dt>Languages</dt><dd>{r.languages.map((l) => <span key={l}><Chip>{l}</Chip> </span>)}</dd><dt>Location</dt><dd>{r.place || r.campus}</dd><dt>Availability</dt><dd><Pill s={castAvail[r.avail]} /></dd>
        <dt>Consent</dt><dd><Pill s={castConsent[r.consent]} />{r.consentOn && <span className={k("mut3 small")}> since {fmt(r.consentOn)}</span>}</dd>
        {r.scope && <><dt>Usage scope</dt><dd>{r.scope}</dd></>}{r.review && <><dt>Review by</dt><dd>{fmt(r.review)}</dd></>}<dt>Added</dt><dd>{fmt(r.added)}</dd><dt>Updated</dt><dd>{fmt(r.updated)}</dd>
      </dl>
      {r.tags.length > 0 && <><h4 className={k("small b mb2")}>Casting tags</h4><div className={k("f wrap gap1 mb4")}>{r.tags.map((t) => <Chip key={t}>{c.tags.find((x) => x.id === t)?.name}</Chip>)}</div></>}
      {r.colls.length > 0 && <><h4 className={k("small b mb2")}>Collections</h4><div className={k("f wrap gap1 mb4")}>{r.colls.map((t) => <Chip key={t} cls="sel">{c.colls.find((x) => x.id === t)?.name}</Chip>)}</div></>}
      {r.projects.length > 0 && <><h4 className={k("small b mb2")}>Used on</h4><div className={k("card mb4")}><div className={k("card-body flush")}>{r.projects.map((x) => projectOf(d, x)).map((p) => p && <div key={p.id} className={k("list-row")} {...opens(() => go(`/media/projects/${p.id}`))}><span className={k("lr-main")}><b>{p.name}</b><span className={k("code")}>{p.code}</span></span></div>)}</div></div></>}
      {r.notes && <><h4 className={k("small b mb2")}>Production notes</h4><div className={k("note mb4")}>{r.notes}</div></>}
      {r.drive === "broken" && <div className={k("note warn")}><b>Drive link needs attention.</b> The folder did not respond when it was last checked.{manage && <div className={k("mt2")}><B cls="xs" onClick={() => patch({ drive: "ok" }, "drive", "Drive link checked. It responds again")}>Check Drive link</B></div>}</div>}
    </DrawerFrame>
  );
}

const missing = <span className={k("mut3")}>Not provided</span>;
export function CastRequestDrawer({ id }: { id: number }) {
  const { d, me, change, modal, drawer } = useM();
  const c = d.casting, q = c.requests.find((x) => x.id === id);
  if (!q) return <DrawerFrame title="Request not found"><Empty pad={20}>Nothing here.</Empty></DrawerFrame>;
  const link = c.links.find((l) => l.id === q.link), rec = c.records.find((r) => r.id === q.record), manage = managesCasting(me);
  const to = (status: CastStatus, text: string, note = "") => change((now) => ({ casting: reviewCast(now.casting, id, status, me.id, now.today, clockNow(), note) }), text, { kind: status === "approved" ? "approve" : "other", what: `set casting request ${q.code} to ${castReview[status].l.toLowerCase()}` });
  const ask = (status: CastStatus, title: string, yes: string, text: string) => modal(<Confirm title={title} sub={q.title} yes={yes} danger={status === "rejected"} ask="Internal review note" run={(note) => to(status, text, note)}>Internal only, not shown to the applicant.</Confirm>);
  return (
    <DrawerFrame top={<><Pill s={castReview[q.status]} /><Chip>{q.outside ? "External registration" : "Internal request"}</Chip></>} title={q.title} meta={<><span className={k("code")}>{q.code}</span>{link && <><span>·</span><span>{link.name}</span></>}<span>·</span><span>submitted {fmt(q.on)}</span></>}
      foot={manage && q.status !== "archived" ? <>
        {q.status === "new" && <B cls="primary" onClick={() => to("under_review", "Review started")}>Start review</B>}
        {(q.status === "under_review" || q.status === "clarification") && <><B cls="primary" onClick={() => to("approved", q.outside && !q.record ? "Approved. A casting record was created" : "Request approved")}>Approve</B><B onClick={() => ask("clarification", "Ask for clarification", "Save", "Marked as needing clarification")}>Clarification</B><B cls="danger" onClick={() => ask("rejected", "Reject this request?", "Reject", "Request rejected")}>Reject</B></>}
        {(q.status === "approved" || q.status === "rejected") && <B cls="ghost ml-auto" onClick={() => to("archived", "Request archived")}>Archive</B>}
      </> : undefined}>
      {q.outside && <><h4 className={k("small b mb2")}>Applicant</h4><dl className={k("kv mb4")}><dt>Name</dt><dd>{q.title}</dd><dt>University email</dt><dd className={k("mono")}>{q.title.toLowerCase().replace(/^prof\. /, "").replace(/[^a-z]+/g, ".")}@riverside.example</dd><dt>Mobile</dt><dd>{missing}</dd><dt>Type</dt><dd>{q.kind}</dd><dt>Department</dt><dd>{q.unit}</dd><dt>Designation / course</dt><dd>{q.job}</dd><dt>Enrolment number</dt><dd>{missing}</dd></dl>
        <h4 className={k("small b mb2")}>Photo &amp; profile</h4><dl className={k("kv mb4")}><dt>Photo in Drive</dt><dd>{missing}</dd><dt>Instagram</dt><dd>{missing}</dd></dl></>}
      <h4 className={k("small b mb2")}>Casting information</h4>
      <dl className={k("kv mb4")}><dt>Category</dt><dd>{q.category}</dd><dt>Age group</dt><dd>{ageGroups[q.age]}</dd><dt>Languages</dt><dd>{q.languages.map((x) => <span key={x}><Chip>{x}</Chip> </span>)}</dd><dt>Suitable roles</dt><dd>{q.roles.map((x) => <span key={x}><Chip>{x}</Chip> </span>)}</dd><dt>Availability</dt><dd>{q.avail || "—"}</dd><dt>Location</dt><dd>{q.place}</dd>{q.due && <><dt>Needed by</dt><dd>{fmt(q.due)}</dd></>}{q.project && <><dt>Project</dt><dd>{projectOf(d, q.project)?.name}</dd></>}{q.by && <><dt>Requested by</dt><dd>{userOf(d, q.by).name}</dd></>}</dl>
      {q.intro && <><h4 className={k("small b mb2")}>{q.outside ? "Introduction" : "Notes"}</h4><div className={k("note mb4")}>{q.intro}</div></>}
      {q.outside && <><h4 className={k("small b mb2")}>Submission</h4><dl className={k("kv mb4")}><dt>Campaign</dt><dd>{link?.name ?? "—"}</dd><dt>Consent</dt><dd><Tag tone="success" mark="check">Given {fmt(q.on)}</Tag></dd></dl></>}
      {rec && <div className={k("note ok mb4")}><b>Approved.</b> Casting record <span className={k("code")}>{rec.code}</span> was created from this request. <B cls="xs mt2" onClick={() => drawer(<CastDrawer id={rec.id} />)}>Open record</B></div>}
      {q.note && <><h4 className={k("small b mb2")}>Internal review notes</h4><div className={k("note warn mb4")}>{q.note}<div className={k("xsmall mut3 mt2")}>Internal only, not shown to the applicant.</div></div></>}
      {q.status === "new" && <div className={k("small mut3")}><Ic n="clock" /> Nobody has answered this yet.</div>}
    </DrawerFrame>
  );
}
