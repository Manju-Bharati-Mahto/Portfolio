"use client";

import { employeeToday, membersOf, userOf } from "@/lib/demos/nerve-media";
import { Ic } from "../../icons";
import { k, useM } from "../../media-context";
import { PersonDrawer, ReportDrawer } from "../../drawers";
import { LivePill } from "../../parts";
import { Av, MenuB, Ring } from "../../ui";
import { hm, projectOf } from "@/lib/demos/nerve-media";
import { AssignWork } from "../../forms";

const Stat = ({ label, value, tone = "", run }: { label: string; value: React.ReactNode; tone?: string; run: () => void }) => <button type="button" className={k(`ts-stat ${tone}`)} title={label} onClick={run}><span className={k("ts-v")}>{value}</span><span className={k("ts-l")}>{label}</span></button>;
function Head({ id, sub, big, children }: { id: number; sub: string; big?: boolean; children: React.ReactNode }) {
  const { d, go } = useM();
  return <div className={k("ts-top")}><button type="button" className={k("ts-who")} title={`Open ${userOf(d, id).name}'s dashboard`} onClick={() => go(`/media/team/${id}`)}><Av id={id} cls={big ? "lg sq" : "md"} live /><span className={k("ts-name")}><b>{userOf(d, id).name}</b><span>{sub}</span></span></button>{children}</div>;
}

/** Admin: one card per team lead. A lead: one card per person on their team. */
export function TeamStatus() {
  const { d, me } = useM();
  const admin = me.role === "admin", roster = admin ? [...new Set(d.teams.map((t) => t.lead))] : membersOf(d, me.id);
  if (!roster.length) return null;
  const attention = roster.filter((id) => (admin ? leadToday(d, id).issues > 0 : (({ expects, reported, blocked }) => (expects && !reported) || blocked.length > 0)(employeeToday(d, id)))).length;
  return (
    <div className={k("sec")}>
      <div className={k("sec-row")}><div><h2 className={k("sec-title")}>Today’s team status</h2><div className={k("sec-sub")}>{admin ? "One card per team lead. Open a card to see that lead’s team." : "Your direct reports, live. Every figure comes from My Day, the task log and daily reports."}</div></div>
        <div className={k("sec-row-acts")}><span className={k(`ts-att ${attention ? "" : "ok"}`)}><i />{attention ? `${attention} need${attention === 1 ? "s" : ""} attention` : "All clear"}</span><span className={k("ts-cnt")}>{roster.length} {admin ? "team lead" : "report"}{roster.length === 1 ? "" : "s"}</span></div></div>
      <div className={k(admin ? "ts-leads" : "ts-strip")}>{roster.map((id) => (admin ? <LeadCard key={id} id={id} /> : <PersonCard key={id} id={id} />))}</div>
    </div>
  );
}

function leadToday(d: Parameters<typeof employeeToday>[0], lead: number) {
  const list = membersOf(d, lead).map((id) => employeeToday(d, id)), sum = (f: (s: (typeof list)[number]) => number) => list.reduce((n, s) => n + f(s), 0);
  const expecting = list.filter((s) => s.expects).length, reports = list.filter((s) => s.reported).length, review = sum((s) => s.inReview), changes = sum((s) => s.changes), blocked = sum((s) => s.blocked.length);
  const pending = list.filter((s) => s.report && (s.report.status === "flagged" || s.report.status === "returned" || s.report.edited)).length;
  return { members: list.length, present: list.filter((s) => s.status !== "leave").length, reports, expecting, review, changes, blocked, pending, left: sum((s) => s.left.length), done: sum((s) => s.tasks.length), hours: list.length ? sum((s) => s.mins) / 60 / list.length : 0, issues: pending + review + changes + blocked + Math.max(0, expecting - reports) };
}
function LeadCard({ id }: { id: number }) {
  const { d, go, modal } = useM();
  const s = leadToday(d, id), team = d.teams.find((t) => t.lead === id);
  const member = () => go(`/media/team/${id}`), queue = () => go("/media/reports?tab=queue"), line = () => go(`/media/pipeline?team=${team?.id ?? 0}`), stats = () => go("/media/analytics?tab=individual");
  return (
    <div className={k("ts-card ts-lead")}>
      <Head id={id} sub={team?.name ?? "Media Crew"} big><span className={k(`ts-open ${s.issues === 0 ? "ok" : s.issues <= 3 ? "warn" : ""}`)} title="Everything on this team that wants a person today">{s.issues ? <><i />{s.issues} open</> : <><Ic n="check" />All clear</>}</span></Head>
      <div className={k("ts-mini")}><Stat label="Avg h" value={s.hours.toFixed(1)} run={stats} /><Stat label="Members" value={s.members} run={member} /><Stat label="Present" value={s.present} tone={s.present < s.members ? "warn" : ""} run={member} /><Stat label="Reports" value={`${s.reports}/${s.expecting}`} tone={s.reports < s.expecting ? "warn" : ""} run={() => go("/media/reports?tab=team")} /></div>
      <div className={k("ts-grid")}><Stat label="Active today" value={s.left} run={member} /><Stat label="Done today" value={s.done} run={member} /><Stat label="Pending reviews" value={s.pending} tone={s.pending ? "warn" : ""} run={queue} /><Stat label="Awaiting approval" value={s.review} tone={s.review ? "warn" : ""} run={line} /><Stat label="Changes requested" value={s.changes} tone={s.changes ? "warn" : ""} run={line} /><Stat label="Blocked tasks" value={s.blocked} tone={s.blocked ? "bad" : ""} run={queue} /></div>
      <div className={k("ts-foot")}><button type="button" className={k("ts-rep na")} title="Open analytics for this team" onClick={stats}><Ic n="clock" /> {s.hours.toFixed(1)}h average logged</button><MenuB cls="icon-btn" label="More actions" rows={() => [{ label: "Open team", icon: "users", run: member }, { label: "Daily reports", icon: "file", run: queue }, { label: "Pipeline for this team", icon: "flow", run: line }, { label: "Assign work", icon: "plus", run: () => modal(<AssignWork />, "wide") }]}><Ic n="dots" /></MenuB></div>
    </div>
  );
}
function PersonCard({ id }: { id: number }) {
  const { d, go, drawer, modal } = useM();
  const s = employeeToday(d, id), open = () => drawer(<PersonDrawer id={id} />), report = () => (s.report ? drawer(<ReportDrawer id={s.report.id} />) : open());
  const at = s.tasks.at(-1) ?? null, now = at ? projectOf(d, at.project) : s.left[0] ? projectOf(d, s.left[0].project) : undefined;
  return (
    <div className={k("ts-card")}>
      <Head id={id} sub={userOf(d, id).job}><LivePill s={s.status} /></Head>
      <div className={k("ts-row")}><Ring pct={(s.mins / 480) * 100} size="sm" value={(s.mins / 60).toFixed(1)} label="of 8h" title={`${hm(s.mins)} logged of an 8h day`} /><div className={k("ts-assign")}><Stat label="Assigned" value={s.list.length} run={open} /><Stat label="Logged" value={s.tasks.length} run={open} /><Stat label="Remaining" value={s.left.length} tone={s.left.length && !s.tasks.length ? "warn" : ""} run={open} /></div></div>
      <button type="button" className={k("ts-work")} onClick={() => (now ? go(`/media/projects/${now.id}`) : open())}><span className={k("ts-k")}>Now</span><span className={k("ts-work-t")}>{at?.text ?? s.left[0]?.title ?? "Nothing scheduled"}</span></button>
      <div className={k("ts-deliv")}><span className={k("ts-k")}>Deliverables</span><span className={k("f gap1 wrap")}><span className={k(`chip ${s.inReview ? "" : "mut"}`)}>◎ {s.inReview} in review</span><span className={k(`chip ${s.changes ? "warnchip" : ""}`)}>↩ {s.changes}</span><span className={k("chip")}>✔ {s.approved}</span></span></div>
      <div className={k("ts-foot")}><button type="button" className={k(`ts-rep ${s.reported ? "ok" : s.expects ? "due" : "na"}`)} onClick={report}>{!s.expects ? "◐ On leave" : s.reported ? "✓ Report submitted" : "◔ Report pending"}</button><MenuB cls="icon-btn" label="More actions" rows={() => [{ label: "Open dashboard", icon: "user", run: () => go(`/media/team/${id}`) }, { label: "Today’s work", icon: "clipboard", run: open }, { label: "Assign work", icon: "plus", run: () => modal(<AssignWork />, "wide") }]}><Ic n="dots" /></MenuB></div>
      {s.blocked.length ? <button type="button" className={k("ts-block")} onClick={report}>{s.blocked.slice(0, 2).map((b) => <span key={b.id}>⚠ {b.blocker ?? b.text}</span>)}</button> : <div className={k("ts-noblock")}>No blockers.</div>}
    </div>
  );
}
