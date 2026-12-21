"use client";
/** What opens from the overview: who sent a report in, who didn't, and who works on which project. */
import { ArrowRight, Briefcase } from "lucide-react";
import { canOpen, hoursOf, inRange, isProjectRow, leaveDays, round1, rowHours, type Bucket, type DailyReport, type Person } from "@/lib/demos/nerve-dept-design";
import { useNavigate } from "../../../main/host";
import { cx } from "../../../main/ui";
import { Avatar, C, Dialog, Pill, clock, hrs, longDay, many, monthName, shortDay, useData, useMe, useNames } from "../bits";
import { ProjectPill } from "./Projects";

type Drill = { team: Person[]; at: Bucket; onClose: () => void };
const when = (b: Bucket) => (b.from === b.to ? longDay(b.from) : monthName(b.from));

export function SubmittedDialog({ team, at, onClose }: Drill) {
  const reports = inRange(useData((d) => d.reports), at.from, at.to).filter((r) => r.is_locked);
  const list = team.map((person) => ({ person, mine: reports.filter((r) => r.user_id === person.id) })).filter((x) => x.mine.length).map((x) => ({ ...x, hours: x.mine.reduce((s, r) => s + hoursOf(r.rows), 0) })).sort((a, b) => b.hours - a.hours);
  return (
    <Dialog title={`Submissions, ${when(at)}`} sub={`${many(list.length, "submitter")}, ${round1(list.reduce((s, x) => s + x.hours, 0))} hrs total`} onClose={onClose}>
      <div className="space-y-2">{list.map(({ person, mine, hours }) => (
        <div key={person.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3"><Avatar person={person} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-(--bp-700)">{person.full_name}</p><p className="text-[11px] text-(--bp-600)">{at.from !== at.to ? many(mine.length, "report") : `${many(mine[0].rows.length, "entry", "entries")}${mine[0].submitted_at ? `, submitted ${clock(mine[0].submitted_at)}` : ""}`}</p></div><p className="text-lg font-bold text-(--bp-700)">{hrs(hours)}</p></div>
      ))}</div>
    </Dialog>
  );
}

export function MissingDialog({ team, at, onClose }: Drill) {
  const data = useData((d) => d);
  const sent = new Set(inRange(data.reports, at.from, at.to).filter((r) => r.is_locked).map((r) => r.user_id));
  const list = team.filter((p) => !sent.has(p.id));
  const away = (p: Person) => at.from === at.to && data.leaves.some((l) => l.user_id === p.id && l.status === "approved" && leaveDays(l).includes(at.from));
  return (
    <Dialog title={`Did not submit, ${when(at)}`} sub={`${many(list.length, "team member")} without a report`} onClose={onClose}>
      <div className="space-y-2">{list.map((p) => <div key={p.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3"><Avatar person={p} tone="bg-amber-100 text-amber-800" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-(--bp-700)">{p.full_name}</p><p className="truncate text-[11px] text-gray-500">{p.email}</p></div>{away(p) ? <Pill tone="info">On leave</Pill> : p.joined > at.to ? <Pill tone="off">Not joined yet</Pill> : <Pill tone="warn">No report</Pill>}</div>)}</div>
      {!list.length && <p className={C.empty}>Everyone submitted.</p>}
    </Dialog>
  );
}

export function ProjectsDialog({ month, onClose }: { month: DailyReport[]; onClose: () => void }) {
  const me = useMe();
  const go = useNavigate();
  const { person, name } = useNames();
  const projects = useData((d) => d.projects);
  const list = projects.map((project) => {
    const logs = month.flatMap((r) => r.rows.filter((row) => isProjectRow(project, row)).map((row) => ({ who: r.user_id, day: r.report_date, hours: rowHours(row) })));
    const who = project.assignments.length ? project.assignments.map((a) => a.user_id) : [...new Set(logs.map((l) => l.who))];
    const members = who.map((id) => { const mine = logs.filter((l) => l.who === id && l.hours); return { id, hours: mine.reduce((s, l) => s + l.hours, 0), last: mine.map((l) => l.day).sort().at(-1) }; });
    return { project, members, hours: members.reduce((s, m) => s + m.hours, 0) };
  }).sort((a, b) => Number(b.project.status === "active") - Number(a.project.status === "active") || b.hours - a.hours || a.project.name.localeCompare(b.project.name));
  return (
    <Dialog width="max-w-4xl" onClose={onClose} icon={<Briefcase className="h-5 w-5 shrink-0 text-(--bp-700)" />} title={`Total Projects (${projects.length})`} sub="Who's assigned to what, and the hours logged on each project this month"
      footer={canOpen(me, "/design/team") ? <button type="button" onClick={() => go("/design/team?tab=projects")} className={C.main}>Manage projects <ArrowRight className="h-4 w-4" /></button> : undefined}>
      <div className="space-y-3">{list.map(({ project: p, members, hours }) => (
        <article key={p.id} className="rounded-2xl border border-gray-100 p-4">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-extrabold text-(--bp-700)">{p.name}</h3><ProjectPill status={p.status} />{p.deadline && <span className="text-[11px] font-semibold text-gray-500">Due {shortDay(p.deadline)}</span>}</div><p className="mt-1 text-xs text-gray-600">{p.description}</p></div>
            <p className="shrink-0 text-right text-xl font-extrabold leading-none text-(--bp-700)">{round1(hours)} <span className="text-xs font-semibold text-gray-500">hrs</span><span className="mt-1 block text-[10px] font-semibold text-(--bp-600)">this month</span></p>
          </div>
          <div className="grid grid-cols-1 gap-2 @2xl:grid-cols-2">{members.map((m) => <div key={m.id} className="flex items-center gap-2 rounded-xl bg-(--bp-50) px-3 py-2"><Avatar person={person(m.id)} size={32} /><div className="min-w-0"><p className="truncate text-xs font-bold text-(--bp-700)">{name(m.id)}</p><p className={cx("text-[11px]", m.hours ? "text-(--bp-600)" : "text-gray-500")}>{m.hours ? `${hrs(m.hours)} logged, last ${shortDay(m.last!)}` : "No time logged this month"}</p></div></div>)}</div>
          {!members.length && <p className="text-xs italic text-gray-500">No one assigned yet.</p>}
        </article>
      ))}</div>
      {!list.length && <p className={C.empty}>No projects yet.</p>}
    </Dialog>
  );
}
