"use client";

import { useState } from "react";
import { plural } from "@/lib/demos/nerve-media";
import { can } from "@/lib/demos/nerve-media";
import { instituteName, institutes, memberRecord, missed, needsAttention, smcCounts, smcLevels, smcStatus, toggleMember, type SmcJob } from "@/lib/demos/nerve-media-smc";
import { k, useM, useTab } from "../../media-context";
import { andList, B, Card, Chip, Denied, Kpi, Live, matches, opens, PageHero, TableWrap, Tabs } from "../../ui";
import { AssignmentForm, EscalateForm, hours, InstituteDetail, JobDetail, JobMain, MemberDetail, MemberForm, ReassignForm, ReviewForm, SmcChip, SmcEmpty, stamp, useSmc } from "./forms";

const tabs = [["overview", "Overview"], ["members", "Members"], ["institutes", "Institutes"], ["assignments", "Assignments"], ["submissions", "Submissions"], ["coverage", "Coverage"], ["activity", "Activity"]] as const;
export default function SmcPage() {
  const { d, me, modal, go, say } = useM();
  const [tab, set] = useTab(tabs.map((t) => t[0]));
  if (!can(me, "smc.manage")) return <Denied>You don’t have permission to view SMC Management.</Denied>;
  const n = smcCounts(d.smc, d.today), to = (t: string, status?: string) => () => go(`/media/smc?tab=${t}${status ? `&status=${status}` : ""}`);
  return (
    <>
      <PageHero icon="megaphone" group="SMC Network" title="SMC Management" tag="Every institute, covered" live={n.unaccepted ? <Live tone="bad">{n.unaccepted} not yet accepted</Live> : n.today ? <Live>{plural(n.today, "assignment")} today</Live> : <Live tone="neutral" still>Nothing scheduled today</Live>}
        sub={<>Manage institute coverage, members, assignments and submissions: {andList([<span key="a"><b>{plural(n.members, "member")}</b> covering <b>{plural(n.covered, "institute")}</b></span>, <span key="b"><b>{n.today}</b> on today</span>, <span key="c"><b>{n.submitted}</b> waiting for review</span>])}.</>}
        actions={<><B icon="refresh" onClick={() => say("Everything here is up to date")}>Refresh</B><B cls="primary" icon="plus" onClick={() => modal(<AssignmentForm />, "wide")}>New assignment</B></>}
        kpis={[<Kpi key="a" label="Total members" value={n.members} onClick={to("members")} />, <Kpi key="b" label="Active" value={n.active} onClick={to("members")} />, <Kpi key="c" label="Institutes covered" value={n.covered} onClick={to("institutes")} />, <Kpi key="d" label="Today’s assignments" value={n.today} onClick={to("coverage")} />, <Kpi key="e" label="Unaccepted" value={n.unaccepted} tone={n.unaccepted ? "alert" : ""} onClick={to("assignments", "assigned")} />, <Kpi key="f" label="In progress" value={n.running} onClick={to("assignments", "in_progress")} />, <Kpi key="g" label="Submitted" value={n.submitted} tone={n.submitted ? "warn" : ""} onClick={to("submissions", "submitted")} />, <Kpi key="h" label="Revision required" value={n.revision} tone={n.revision ? "alert" : ""} onClick={to("submissions", "revision_required")} />, <Kpi key="i" label="Missed" value={n.missed} tone={n.missed ? "alert" : ""} onClick={to("assignments", "missed")} />]} />
      <Tabs on={tab} set={set} tabs={tabs.map(([key, label]) => ({ key, label }))} />
      {{ overview: <Overview />, members: <Members />, institutes: <Institutes />, assignments: <Assignments />, submissions: <Submissions />, coverage: <Coverage />, activity: <Activity /> }[tab]}
    </>
  );
}
const JobRow = ({ j, acts }: { j: SmcJob; acts?: boolean }) => {
  const { modal } = useM();
  return <div className={k("list-row wraps")} role="button" {...opens(() => modal(<JobDetail id={j.id} />, "wide"))}><JobMain j={j} /><SmcChip s={j.status} />{acts && <span className={k("lr-acts")} data-stop><B cls="xs" disabled={j.status === "reviewed" || j.status === "cancelled"} onClick={() => modal(<ReassignForm id={j.id} />)}>Reassign</B><B cls="xs" disabled={!!j.escalated || j.status === "cancelled"} onClick={() => modal(<EscalateForm id={j.id} />)}>Escalate</B></span>}</div>;
};
function Overview() {
  const { d } = useM();
  const gaps = needsAttention(d.smc, d.today), now = d.smc.jobs.filter((j) => j.date === d.today && j.status !== "cancelled");
  return (
    <div className={k("grid g2")}>
      <Card title="What needs attention" body="flush" actions={<Chip cls={gaps.length ? "bad" : ""}>{gaps.length}</Chip>}>{gaps.slice(0, 10).map((j) => <JobRow key={j.id} j={j} />)}{!gaps.length && <SmcEmpty sm>Nothing outstanding. All coverage is on track.</SmcEmpty>}</Card>
      <Card title="Today’s coverage" body="flush" actions={<Chip>{now.length}</Chip>}>{now.map((j) => <JobRow key={j.id} j={j} />)}{!now.length && <SmcEmpty sm>No institute coverage scheduled today.</SmcEmpty>}</Card>
    </div>
  );
}
function Members() {
  const { d, modal } = useM();
  const save = useSmc(), [q, setQ] = useState(""), rows = d.smc.members.filter((m) => matches(q, m.name, m.email, instituteName(m.unit)));
  return (
    <Card title="SMC members" body="flush" actions={<><input className={k("inp sm")} aria-label="Search SMC members" placeholder="Search name, email, institute" style={{ maxWidth: 260 }} value={q} onChange={(e) => setQ(e.target.value)} /><B cls="sm primary" icon="plus" onClick={() => modal(<MemberForm />, "wide")}>Add SMC member</B></>}>
      <TableWrap label="SMC members" head={<><th>Name</th><th>Institute</th><th>Email</th><th>Status</th><th className={k("num")}>Assignments</th><th className={k("num")}>Reviewed</th><th className={k("num")}>Revision</th><th /></>}>
        {rows.map((m) => { const r = memberRecord(d.smc, m.id, d.today); return (
          <tr key={m.id} className={k("click")} {...opens(() => modal(<MemberDetail id={m.id} />, "wide"))}><td><b>{m.name}</b><div className={k("xsmall mut3")}>{m.title}</div></td><td>{instituteName(m.unit)}</td><td className={k("mono xsmall")}>{m.email}</td><td><Chip cls={m.active ? "ok" : "mut"}>{m.active ? "Active" : "Inactive"}</Chip></td><td className={k("num")}>{r.total}</td><td className={k("num")}>{r.reviewed}</td><td className={k("num")}>{r.revision ? <Chip cls="bad">{r.revision}</Chip> : 0}</td>
            <td className={k("nowrap")}><B cls="xs" onClick={() => modal(<MemberForm id={m.id} />, "wide")}>Edit</B> <B cls="xs" onClick={() => save((s, by, on) => toggleMember(s, by, on, m.id), m.active ? "Member deactivated" : "Member activated")}>{m.active ? "Deactivate" : "Activate"}</B></td></tr>
        ); })}
        {!rows.length && <tr><td colSpan={8} className={k("tbl-empty")}>No member matches “{q}”.</td></tr>}
      </TableWrap>
    </Card>
  );
}
function Institutes() {
  const { d, modal } = useM();
  return (
    <Card title="Institutes" body="flush" actions={<Chip>{institutes.length}</Chip>} foot="Institutes come from the university’s academic units. SMC does not keep its own list.">
      <TableWrap label="Institutes" head={<><th>Institute</th><th className={k("num")}>Active SMC members</th><th className={k("num")}>Today</th><th className={k("num")}>Total coverage</th><th>Status</th></>}>
        {institutes.map((i) => { const jobs = d.smc.jobs.filter((j) => j.unit === i.id), n = d.smc.members.filter((m) => m.active && m.unit === i.id).length; return <tr key={i.id} className={k("click")} {...opens(() => modal(<InstituteDetail id={i.id} />, "wide"))}><td><b>{i.name}</b></td><td className={k("num")}>{n || <span className={k("mut3")}>0</span>}</td><td className={k("num")}>{jobs.filter((j) => j.date === d.today).length}</td><td className={k("num")}>{jobs.length}</td><td><Chip cls={i.active ? "ok" : "mut"}>{i.active ? "Active" : "Inactive"}</Chip></td></tr>; })}
      </TableWrap>
    </Card>
  );
}
function Assignments() {
  const { d } = useM();
  const [status, setStatus] = useTab(["", ...Object.keys(smcStatus), "missed"], "", "status"), [f, setF] = useState({ q: "", unit: "", member: "", level: "" });
  const rows = d.smc.jobs.filter((j) => (!status || (status === "missed" ? missed(j, d.today) : j.status === status)) && (!f.unit || j.unit === Number(f.unit)) && (!f.member || j.member === Number(f.member)) && (!f.level || j.level === f.level) && matches(f.q, j.event, instituteName(j.unit), d.smc.members.find((m) => m.id === j.member)?.name));
  const pick = (key: "unit" | "member" | "level", all: string, options: [string | number, string][]) => <select className={k("inp sm")} aria-label={all} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}><option value="">{all}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  return (
    <div className={k("card")}>
      <div className={k("card-head")}><h3>Assignments</h3><div className={k("ca")}><Chip>{rows.length}</Chip></div></div>
      <div className={k("card-body")}><div className={k("smc-filters")}>
        <input className={k("inp sm")} aria-label="Search assignments" placeholder="Search event, institute, member" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select className={k("inp sm")} aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(smcStatus).map(([key, s]) => <option key={key} value={key}>{s.l}</option>)}<option value="missed">Missed</option></select>
        {pick("unit", "All institutes", institutes.map((i) => [i.id, i.name]))}{pick("member", "All members", d.smc.members.map((m) => [m.id, m.name]))}{pick("level", "All levels", Object.entries(smcLevels))}
        {(status || Object.values(f).some(Boolean)) && <B cls="sm" onClick={() => { setF({ q: "", unit: "", member: "", level: "" }); setStatus(""); }}>Clear</B>}
      </div></div>
      <div className={k("card-body flush")}>{rows.map((j) => <JobRow key={j.id} j={j} acts />)}{!rows.length && <SmcEmpty sm>No assignments match these filters.</SmcEmpty>}</div>
    </div>
  );
}
function Submissions() {
  const { d, modal } = useM();
  const [on, set] = useTab(["submitted", "revision_required", "reviewed", "all"] as const, "submitted", "status");
  const rows = d.smc.jobs.filter((j) => j.work && (on === "all" || j.status === on));
  return (
    <Card title="Submissions" body="flush" actions={([["submitted", "Awaiting review"], ["revision_required", "Revision required"], ["reviewed", "Reviewed"], ["all", "All"]] as const).map(([key, l]) => <B key={key} cls={`xs ${on === key ? "primary" : ""}`} aria-pressed={on === key} onClick={() => set(key)}>{l}</B>)}>
      {rows.map((j) => <div key={j.id} className={k("list-row wraps")} role="button" {...opens(() => modal(<ReviewForm id={j.id} />, "wide"))}><span className={k("lr-main")}><b>{j.event}</b><span>{instituteName(j.unit)} · {d.smc.members.find((m) => m.id === j.member)?.name} · submitted {stamp(j.work!.on)} · attempt {j.work!.attempt}</span></span><SmcChip s={j.status} /><B cls="xs primary" onClick={() => modal(<ReviewForm id={j.id} />, "wide")}>Review</B></div>)}
      {!rows.length && <SmcEmpty sm>No submissions here.</SmcEmpty>}
    </Card>
  );
}
function Coverage() {
  const { d, modal } = useM();
  const rows = d.smc.jobs.filter((j) => j.date === d.today && j.status !== "cancelled").sort((a, b) => a.start.localeCompare(b.start));
  return (
    <Card title="Today’s coverage" body="flush" actions={<Chip>{rows.length}</Chip>}>
      {rows.length ? <TableWrap label="Today’s coverage" head={<><th>Time</th><th>Institute</th><th>Event</th><th>SMC member</th><th>Venue</th><th>Status</th></>}>{rows.map((j) => <tr key={j.id} className={k("click")} {...opens(() => modal(<JobDetail id={j.id} />, "wide"))}><td className={k("mono nowrap")}>{hours(j)}</td><td>{instituteName(j.unit)}</td><td><b>{j.event}</b></td><td>{d.smc.members.find((m) => m.id === j.member)?.name ?? "—"}</td><td>{j.venue}</td><td><SmcChip s={j.status} /> {j.escalated && <Chip cls="warn">Escalated</Chip>}</td></tr>)}</TableWrap>
        : <SmcEmpty icon="☀" title="No coverage scheduled today.">Institute events assigned to SMC will appear here.</SmcEmpty>}
    </Card>
  );
}
function Activity() {
  const { d } = useM();
  return <Card title="Recent SMC activity" body="flush" foot="Written automatically to the shared audit trail. SMC keeps no separate log.">{d.smc.activity.slice(0, 40).map((a) => <div key={a.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("tl-dot")} /><span className={k("lr-main")}><b>{a.what}</b><span>{a.by} · {a.about}</span></span><Chip>{stamp(a.on)}</Chip></div>)}</Card>;
}
