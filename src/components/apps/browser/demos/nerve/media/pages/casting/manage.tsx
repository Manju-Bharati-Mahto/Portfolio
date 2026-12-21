"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { ageGroups, castActions, castAvail, castConsent, castReview, linkOpen, needsReview, openCasting, tagKinds, type CastAction, type CastStatus } from "@/lib/demos/nerve-media-casting";
import { fmt, hm, plural, reportFor, tasksOf, userOf } from "@/lib/demos/nerve-media";
import { SubmitReport, TaskForm } from "../../forms";
import { k, useM, useTab } from "../../media-context";
import { andList, B, Card, Chip, Denied, Dialog, Empty, IconB, Kpi, Live, matches, opens, PageHero, Pill, Switch, TableWrap, Tabs, Tag } from "../../ui";
import { CastDrawer, CastRequestDrawer, managesCasting } from "./drawers";
import { CastForm, CastLinkForm } from "./forms";

const tabs = ["records", "requests", "external", "tags", "collections", "activity", "work"] as const;
const views = [["all", "All"], ["active", "Active"], ["archived", "Archived"], ["consent", "Consent pending"], ["stale", "Needs review"]] as const;
type View = (typeof views)[number][0];

export default function CastingManagePage() {
  const { d, me, go, modal } = useM();
  const [tab, setTab] = useTab(tabs);
  const [view, setView] = useState<View>("all");
  const [coll, setColl] = useState(0);
  const [ask, setAsk] = useState<{ status: CastStatus | ""; link: number }>({ status: "", link: 0 });
  if (!managesCasting(me)) return <Denied>Casting Management is for the designated Casting Manager. You can browse the library from Casting Preview.</Denied>;
  const c = d.casting, active = c.records.filter((r) => !r.archived), consent = c.records.filter((r) => r.consent === "pending").length, stale = active.filter((r) => needsReview(r, d.today)).length;
  const waiting = c.requests.filter((r) => r.status === "new" || r.status === "under_review").length, open = c.links.filter((l) => linkOpen(l, d.today)).length, mine = c.events.filter((e) => e.date === d.today && e.by === me.id).length;
  const records = (v: View) => () => { setView(v); setColl(0); setTab("records"); }, requests = (status: CastStatus | "", link = 0) => { setAsk({ status, link }); setTab("requests"); };
  return (
    <>
      <PageHero icon="layers" group="Casting" title="Casting Management" tag="The people behind the frame" live={waiting ? <Live tone="warn">{plural(waiting, "request")} to review</Live> : <Live still>Every request reviewed</Live>}
        sub={<>Casting records, collections, tags and availability: {andList([<b key="a">{plural(active.length, "active record")}</b>, <><b>{consent}</b> waiting on consent</>, <><b>{stale}</b> due a review</>])}.</>}
        actions={<><B cls="primary" icon="plus" onClick={() => modal(<CastForm />, "wide")}>Add casting</B>{me.role === "admin" && <><B icon="sliders" onClick={() => go("/media/admin/lookups?m=casting_tags")}>Manage tags</B><B icon="layers" onClick={() => go("/media/admin/lookups?m=casting_collections")}>Manage categories</B><B icon="link" onClick={() => modal(<DriveInfo />)}>Google Drive · connected</B></>}</>}
        kpis={[
          <Kpi key="1" label="Total records" value={c.records.length} onClick={records("all")} />, <Kpi key="2" label="Active records" value={active.length} onClick={records("active")} />, <Kpi key="3" label="Consent pending" value={consent} tone={consent ? "alert" : ""} onClick={records("consent")} />, <Kpi key="4" label="Needs review" value={stale} tone={stale ? "alert" : ""} onClick={records("stale")} />,
          <Kpi key="5" label="Registration links" value={open} onClick={() => setTab("external")} />, <Kpi key="6" label="Pending review" value={openCasting(c).length} tone={waiting ? "alert" : ""} onClick={() => requests("")} />, <Kpi key="7" label="Approved requests" value={c.requests.filter((r) => r.status === "approved").length} onClick={() => requests("approved")} />, <Kpi key="8" label="My actions today" value={mine} onClick={() => setTab("work")} />]} />
      <Tabs on={tab} set={setTab} tabs={[{ key: "records", label: "Records", count: active.length }, { key: "requests", label: "Requests", count: openCasting(c).length }, { key: "external", label: "External registration", count: open }, { key: "tags", label: "Tags", count: c.tags.length }, { key: "collections", label: "Collections", count: c.colls.length }, { key: "activity", label: "Activity" }, { key: "work", label: "My casting work" }]} />
      {tab === "records" ? <Records {...{ view, setView, coll, setColl }} /> : tab === "requests" ? <Requests f={ask} setF={setAsk} /> : tab === "external" ? <Links show={(id) => requests("", id)} /> : tab === "tags" ? <TagList /> : tab === "collections" ? <Collections show={(id) => { setColl(id); setView("all"); setTab("records"); }} /> : tab === "activity" ? <Activity /> : <Work />}
    </>
  );
}
const DriveInfo = () => <Dialog plain title="Google Drive for casting photos" sub="Applicants upload a photo on the registration form; Nerve saves it to a folder in a Google Drive you connect, one sub-folder per request. Nerve keeps only the links."><div className={k("note ok mb3")}><b>Connected</b> as <span className={k("mono")}>media@riverside.example</span><br />Folder: <b>NERVE Casting Registrations</b></div><div className={k("note")}>This demo is not connected to Google, so there is nothing to change here.</div></Dialog>;

function Records({ view, setView, coll, setColl }: { view: View; setView: (v: View) => void; coll: number; setColl: (id: number) => void }) {
  const { d, drawer, modal, say } = useM();
  const [q, setQ] = useState("");
  const c = d.casting, tag = (id: number) => c.tags.find((t) => t.id === id)?.name, group = c.colls.find((x) => x.id === coll);
  const list = c.records.filter((r) => (view === "all" || (view === "active" && !r.archived) || (view === "archived" && r.archived) || (view === "consent" && r.consent === "pending") || (view === "stale" && !r.archived && needsReview(r, d.today))) && (!coll || r.colls.includes(coll)) && matches(q, r.name, r.code, r.profession, r.category, r.languages.join(" "), ...r.tags.map(tag), ...r.colls.map((x) => c.colls.find((y) => y.id === x)?.name)));
  return (
    <>
      <div className={k("cast-bar")}><div className={k("search-wrap cast-search")}><input type="search" className={k("inp")} aria-label="Search records" placeholder="Search name, CAST ID, profession, tag, collection…" value={q} onChange={(e) => setQ(e.target.value)} /></div><div className={k("f wrap gap1")}>{views.map(([key, label]) => <button key={key} type="button" aria-pressed={view === key} className={k(`chip ${view === key ? "sel" : ""}`)} onClick={() => setView(key)}>{label}</button>)}{group && <button type="button" className={k("chip sel")} onClick={() => setColl(0)}>{group.name} ✕</button>}</div></div>
      <Card body="flush">{list.length ? <TableWrap cls="m-cards" label="Casting records" head={<><th>CAST ID</th><th>Name</th><th>Category</th><th>Age</th><th>Availability</th><th>Consent</th><th>Tags</th><th>Drive</th><th>Updated</th><th aria-label="Actions" /></>}>{list.map((r) => (
        <tr key={r.id} className={k("click")} {...opens(() => drawer(<CastDrawer id={r.id} />))}><td data-m="meta" className={k("mono small nowrap")}>{r.code}</td><td data-m="title"><div className={k("t-main")}>{r.name}</div>{r.profession && <div className={k("t-sub")}>{r.profession}</div>}</td><td data-m="meta" className={k("small")}>{r.category}</td><td data-m="hide" className={k("small nowrap")}>{ageGroups[r.age]}</td><td data-m="aside"><Pill s={castAvail[r.avail]} /></td><td data-m="meta"><Pill s={castConsent[r.consent]} /></td><td data-m="hide" className={k("small")}>{r.tags.length}</td>
          <td data-m="hide">{r.drive === "none" ? <span className={k("mut3")}>—</span> : <button type="button" className={k(`chip ${r.drive === "broken" ? "warnchip" : ""}`)} title={r.drive === "broken" ? "Did not respond when last checked" : "Open the Drive folder"} onClick={() => say("This demo does not open Drive.")}>⛁</button>}</td><td data-m="hide" className={k("small nowrap")}>{fmt(r.updated)}</td><td data-m="actions" className={k("num")}><IconB icon="edit" label={`Edit ${r.name}`} onClick={() => modal(<CastForm id={r.id} />, "wide")} /></td></tr>))}</TableWrap>
        : <div className={k("empty")} style={{ padding: 34 }}><div className={k("e-ico")}>◎</div><h4>No casting records match</h4><p>Change the filters, or add someone to the library.</p><B cls="primary mt3" onClick={() => modal(<CastForm />, "wide")}>＋ Add casting</B></div>}</Card>
    </>
  );
}

const sorts = { newest: "Newest first", oldest: "Oldest first", status: "By status", applicant: "By applicant", due: "By needed-by date" };
const KV = ({ l, children }: { l: string; children: React.ReactNode }) => <div className={k("dc-kv")}><span className={k("dc-k")}>{l}</span><span className={k("dc-v")}>{children}</span></div>;
function Requests({ f, setF }: { f: { status: CastStatus | ""; link: number }; setF: (f: { status: CastStatus | ""; link: number }) => void }) {
  const { d, drawer } = useM();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<keyof typeof sorts>("newest");
  const [kind, setKind] = useState("");
  const c = d.casting, rec = (id?: number) => c.records.find((r) => r.id === id);
  const list = c.requests.filter((r) => (f.status ? r.status === f.status : r.status !== "archived") && (!f.link || r.link === f.link) && (!kind || r.kind === kind) && matches(q, r.code, r.title, r.unit, c.links.find((l) => l.id === r.link)?.name, rec(r.record)?.code))
    .sort((a, b) => sort === "newest" ? b.on.localeCompare(a.on) : sort === "oldest" ? a.on.localeCompare(b.on) : sort === "status" ? a.status.localeCompare(b.status) : sort === "applicant" ? a.title.localeCompare(b.title) : (a.due ?? "9").localeCompare(b.due ?? "9"));
  const chip = (key: string, on: boolean, label: string, run: () => void, n?: number) => <button key={key} type="button" aria-pressed={on} className={k(`chip ${on ? "sel" : ""}`)} onClick={run}>{label}{n !== undefined && <span className={k("mut3")}> {n}</span>}</button>;
  return (
    <>
      <div className={k("cast-bar")}><div className={k("search-wrap cast-search")}><input type="search" className={k("inp")} aria-label="Search requests" placeholder="Search request ID, applicant, department, campaign, CAST ID…" value={q} onChange={(e) => setQ(e.target.value)} /></div><select className={k("inp")} aria-label="Sort" style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)}>{Object.entries(sorts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
      <div className={k("f wrap gap1 mb3")}>{chip("all", !f.status, "All", () => setF({ ...f, status: "" }))}{(Object.keys(castReview) as CastStatus[]).map((s) => chip(s, f.status === s, castReview[s].l, () => setF({ ...f, status: f.status === s ? "" : s }), c.requests.filter((r) => r.status === s).length))}{c.links.map((l) => chip(`l${l.id}`, f.link === l.id, l.name, () => setF({ ...f, link: f.link === l.id ? 0 : l.id }), c.requests.filter((r) => r.link === l.id).length))}{["Student", "Faculty", "Alumni"].map((t) => chip(t, kind === t, t, () => setKind(kind === t ? "" : t)))}</div>
      <Card body="flush">{list.map((r) => { const open = () => drawer(<CastRequestDrawer id={r.id} />); return (
        <div key={r.id} className={k("dc")} style={{ cursor: "pointer" }} {...opens(open)}><div className={k("dc-head")}><span className={k("code")}>{r.code}</span><b className={k("dc-title")}>{r.title}</b><Pill s={castReview[r.status]} /></div>
          <div className={k("dc-grid")}><KV l={r.outside ? "Applicant" : "Requested by"}>{r.outside ? r.kind : userOf(d, r.by!).name}</KV><KV l="Department">{r.unit}</KV><KV l="Languages">{r.languages.join(", ") || "—"}</KV><KV l="Campaign">{c.links.find((l) => l.id === r.link)?.name ?? "Internal request"}</KV><KV l="Submitted">{fmt(r.on)}</KV><KV l="Casting record">{rec(r.record) ? <span className={k("code")}>{rec(r.record)!.code}</span> : "—"}</KV></div>
          <div className={k("dc-foot")}><Chip>{r.outside ? "External registration" : "Internal"}</Chip><div className={k("dc-acts")}><button type="button" className={k("dc-btn")} title="Open request" aria-label={`Open ${r.code}`} onClick={open}><span>↗</span></button></div></div></div>); })}
        {!list.length && <Empty icon="◎" title="No casting requests match those filters" pad={30}>External submissions arrive here automatically.</Empty>}</Card>
    </>
  );
}

function Links({ show }: { show: (id: number) => void }) {
  const { d, me, change, modal, say } = useM();
  const c = d.casting, patch = (id: number, part: Partial<(typeof c.links)[number]>, text: string) => change((now) => ({ casting: { ...now.casting, links: now.casting.links.map((l) => (l.id === id ? { ...l, ...part } : l)) } }), text);
  return (
    <Card title="Casting registration links" body="flush" actions={<><Chip>{c.links.filter((l) => linkOpen(l, d.today)).length} open</Chip><B cls="sm primary" onClick={() => modal(<CastLinkForm />, "wide")}>＋ Create registration link</B></>}>{c.links.map((l) => { const subs = c.requests.filter((r) => r.link === l.id), last = subs.map((r) => r.on).sort().at(-1); return (
      <div key={l.id} className={k("dc")}><div className={k("dc-head")}><span className={k("dc-ico")}>◆</span><b className={k("dc-title")}>{l.name}</b>{linkOpen(l, d.today) ? <Tag tone="success" mark="●">Active</Tag> : <Tag tone="neutral" mark="○">{!l.active ? "Deactivated" : l.expires && l.expires < d.today ? "Expired" : "Not open yet"}</Tag>}</div>
        <div className={k("dc-grid")}><KV l="Submissions"><B cls="xs" onClick={() => show(l.id)}>{subs.length}</B></KV><KV l="Created">{fmt(l.on)} · {userOf(d, l.by).name}</KV><KV l="Last submission">{fmt(last)}</KV><KV l="Allowed domain">{l.check ? `@${l.domain}` : "Any email"}</KV><KV l="OTP verification"><span className={k("f gap2 ac")}><Switch on={l.check} label={`Verification for ${l.name}`} set={(check) => me.role === "admin" || check ? patch(l.id, { check }, check ? "Verification on" : "Verification off") : say("Only an Admin can turn verification off", true)} /><span className={k("small")}>{l.check ? "Required" : "Off"}</span></span></KV><KV l="Expires">{l.expires ? fmt(l.expires) : "no expiry"}</KV></div>
        {l.about && <div className={k("dc-grid")}><KV l="About">{l.about}</KV></div>}
        <div className={k("dc-foot")}><Chip>{subs.filter((r) => r.status === "approved").length} approved</Chip><div className={k("dc-acts")}><button type="button" className={k("dc-btn")} title="Copy link" aria-label={`Copy link to ${l.name}`} onClick={() => say("Link copied. This is a demo, so it points nowhere.")}><span>⧉</span></button><button type="button" className={k("dc-btn")} title={l.active ? "Deactivate" : "Reactivate"} aria-label={`${l.active ? "Deactivate" : "Reactivate"} ${l.name}`} onClick={() => patch(l.id, { active: !l.active }, l.active ? "Link deactivated" : "Link is open again")}><span>{l.active ? "⏸" : "▶"}</span></button></div></div></div>); })}</Card>
  );
}
function TagList() {
  const { d, me, go } = useM();
  const c = d.casting;
  return <Card title="Casting tags" actions={me.role === "admin" && <B cls="xs" onClick={() => go("/media/admin/lookups?m=casting_tags")}>Manage in Settings</B>}><div className={k("note mb3")}>Tags are shared master data, maintained in Settings like every other lookup. A tag already on a record is archived, never deleted.</div>{Object.entries(tagKinds).map(([key, name]) => { const list = c.tags.filter((t) => t.kind === key); return list.length > 0 && <div key={key} className={k("mb4")}><div className={k("between mb2")}><b className={k("small")}>{name}</b><Chip>{list.length}</Chip></div><div className={k("f wrap gap1")}>{list.map((t) => <Chip key={t.id}>{t.name} <span className={k("mut3")}>{c.records.filter((r) => r.tags.includes(t.id)).length}</span></Chip>)}</div></div>; })}</Card>;
}
function Collections({ show }: { show: (id: number) => void }) {
  const { d, me, go } = useM();
  return <Card title="Collections" body="flush" actions={me.role === "admin" && <B cls="xs" onClick={() => go("/media/admin/lookups?m=casting_collections")}>Manage in Settings</B>}>{d.casting.colls.map((c) => <div key={c.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("lr-main")}><b>{c.name}</b><span>{c.about}</span></span><Chip>{plural(d.casting.records.filter((r) => r.colls.includes(c.id)).length, "record")}</Chip><B cls="xs" onClick={() => show(c.id)}>View</B></div>)}</Card>;
}
function Activity() {
  const { d, drawer } = useM();
  const list = d.casting.events, when = (day: string, time: string) => day === d.today ? `today ${time}` : day === addDays(d.today, -1) ? `yesterday ${time}` : fmt(day);
  return <Card title="Activity timeline" body="flush" actions={<Chip>{list.filter((e) => e.date === d.today).length} today</Chip>} foot="Written automatically as you work. These entries are system audit history and cannot be edited.">{list.slice(0, 40).map((e) => <div key={e.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("tl-dot")} /><span className={k("lr-main")}><b>{castActions[e.action]}</b><span><span className={k("code")}>{e.ref}</span> {userOf(d, e.by).name}</span></span>{e.record && <B cls="xs" onClick={() => drawer(<CastDrawer id={e.record!} />)}>Open</B>}<Chip>{when(e.date, e.time)}</Chip></div>)}</Card>;
}
function Work() {
  const { d, me, modal } = useM();
  const today = d.casting.events.filter((e) => e.date === d.today && e.by === me.id), n = (...a: CastAction[]) => today.filter((e) => a.includes(e.action)).length, report = reportFor(d, me.id, d.today);
  const rows = ([["Casting records added", n("created")], ["Casting records updated", n("updated", "tagged")], ["Consent reviews", n("consent")], ["Drive links added or checked", n("drive")], ["Records archived", n("archived")], ["Casting requests processed", n("request", "answered")]] as const).filter(([, v]) => v), manual = report ? tasksOf(d, report.id).filter((t) => /^casting/i.test(t.text)) : [];
  return (
    <div className={k("grid g21")}>
      <Card title="Today’s casting work" body="flush" actions={<Chip>{plural(today.length, "action")}</Chip>} foot="System entries are immutable. They are the audit trail. Use a manual log for anything else.">{rows.map(([l, v]) => <div key={l} className={k("list-row")} style={{ cursor: "default" }}><span className={k("lr-main")}><b>{l}</b></span><Chip cls="sel">{v}</Chip></div>)}{!rows.length && <Empty pad={24}>Nothing logged yet today. Anything you do in Casting Management appears here automatically.</Empty>}{today.slice(0, 12).map((e) => <div key={e.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("tl-dot")} /><span className={k("lr-main")}><b>{castActions[e.action]}</b><span><span className={k("code")}>{e.ref}</span> · {e.time}</span></span><Chip cls="mut">system</Chip></div>)}</Card>
      <Card title="Manual log" body="flush" actions={<B cls="xs primary" onClick={() => modal(<TaskForm />, "wide")}>＋ Add manual log</B>} foot={<B cls="sm block" onClick={() => modal(<SubmitReport />)}>Review &amp; submit today’s report</B>}>{manual.map((t) => <div key={t.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("lr-main")}><b>{t.text}</b><span>{hm(t.minutes)}</span></span><B cls="xs" onClick={() => modal(<TaskForm task={t} />, "wide")}>✎</B></div>)}{!manual.length && <Empty pad={24}>For work the system cannot see: a casting meeting, a call with a participant, a location recce. Start the line with “Casting” and it shows here.</Empty>}</Card>
    </div>
  );
}
