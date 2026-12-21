"use client";
import { useState } from "react";
import { CalendarDays, Check, Clock, FolderPlus, Users } from "lucide-react";
import { assignProject, isLead, roleName, type DesignProject } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../../session";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { C, Field, Pill, many, shortDay, useData, useMe, useNames, useTeam } from "../bits";
import { change } from "../store";
import WorkFields, { workProblem } from "../WorkFields";

export const ProjectPill = ({ status }: { status: DesignProject["status"] }) => <Pill tone={status === "on_hold" ? "warn" : status === "completed" ? "info" : "good"}>{{ active: "Active", on_hold: "On Hold", completed: "Completed" }[status]}</Pill>;
export function ProjectFacts({ project: p }: { project: DesignProject }) {
  const done = p.assignments.filter((a) => a.status === "completed").length;
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500">
      {p.deadline && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Due {shortDay(p.deadline)}</span>}<span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {p.assignments.length} assigned</span>
      {!!p.assignments.length && p.status !== "completed" && <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> {done}/{p.assignments.length} done</span>}<span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Created {shortDay(p.created_on)}</span>
    </p>
  );
}

function Column({ title, empty, items }: { title: string; empty: string; items: DesignProject[] }) {
  const { name } = useNames();
  return (
    <section className={cx(C.card, "min-w-0 p-4 @2xl:p-5")}>
      <h2 className="mb-3 text-sm font-bold text-(--bp-700)">{title} ({items.length})</h2>
      <div className="max-h-[640px] space-y-2.5 overflow-y-auto">
        {items.map((p) => (
          <article key={p.id} className="rounded-xl border border-gray-100 p-3">
            <div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold text-gray-800">{p.name}</h3><ProjectPill status={p.status} /></div>
            {p.type_of_work && <p className="mt-0.5 text-xs text-gray-600">{p.type_of_work}, {p.sub_category}: {p.specific_work}</p>}<ProjectFacts project={p} />
            <p className="mt-1.5 flex flex-wrap gap-1">{p.assignments.map((a) => <span key={a.user_id} className={cx("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px]", a.status === "completed" ? "bg-(--bp-50) text-(--bp-700)" : "bg-gray-100 text-gray-600")}>{a.status === "completed" && <Check className="h-2.5 w-2.5" aria-label="Done" />}{name(a.user_id)}</span>)}</p>
            {p.assigned_lead_id && <p className="mt-1 text-[11px] text-gray-600">Lead: {name(p.assigned_lead_id)}</p>}
          </article>
        ))}
        {!items.length && <p className={C.empty}>{empty}</p>}
      </div>
    </section>
  );
}

const EMPTY = { type: "", sub: "", specific: "" };
export default function Projects() {
  const me = useMe();
  const team = useTeam();
  const people = useData((d) => d.people);
  const projects = useData((d) => d.projects);
  const [name, setName] = useState("");
  const [work, setWork] = useState(EMPTY);
  const [deadline, setDeadline] = useState("");
  const [day, setDay] = useState(today());
  const [who, setWho] = useState<string[]>([]);
  const [lead, setLead] = useState("");
  function submit() {
    const problem = workProblem(name, work) || (!day ? "Work date is required." : !who.length ? "Select at least one designer to assign." : "");
    if (problem) return say(problem, true);
    change((d) => assignProject(d, { name, deadline, type_of_work: work.type, sub_category: work.sub, specific_work: work.specific, assignees: who, lead, by: me.id }, day, today(), uid), `Assigned to ${many(who.length, "member")}, added to their daily report.`);
    setName(""); setWork(EMPTY); setDeadline(""); setDay(today()); setWho([]); setLead("");
  }
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--dz-fill)"><FolderPlus className="h-5 w-5 text-(--nerve-on-primary)" /></span><div><h1 className="text-xl font-extrabold text-(--bp-700)">Assign Projects</h1><p className="text-sm text-gray-600">Create a project and assign it to your designers. It lands in their daily report.</p></div></div>
      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-2 @6xl:grid-cols-3">
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className={cx(C.card, "min-w-0 space-y-3 p-4 @2xl:p-5")}>
          <h2 className="text-sm font-bold text-(--bp-700)">New assignment</h2>
          <Field label="Project name *"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Convocation collateral" className={C.input} /></Field>
          <WorkFields value={work} onChange={setWork} />
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2"><Field label="Deadline"><input type="date" value={deadline} min={today()} onChange={(e) => setDeadline(e.target.value)} className={C.input} /></Field><Field label="Work date *"><input type="date" value={day} min={today()} onChange={(e) => setDay(e.target.value)} className={C.input} /></Field></div>
          <fieldset><legend className={C.label}>Assign to designers / leads *</legend>
            <div className="max-h-52 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-100">{team.map((p) => <label key={p.id} className="flex min-h-10 cursor-pointer items-center gap-3 px-3 hover:bg-gray-50"><input type="checkbox" checked={who.includes(p.id)} onChange={() => setWho(who.includes(p.id) ? who.filter((i) => i !== p.id) : [...who, p.id])} className="h-4 w-4 shrink-0 accent-(--dz-fill)" /><span className="truncate text-sm text-gray-700">{p.full_name}</span><span className="ml-auto shrink-0 text-[10px] uppercase tracking-wide text-gray-500">{p.role === "sub_admin" ? "Lead" : roleName(p.role)}</span></label>)}</div>
            <p className="mt-1 text-[11px] text-gray-500">Each person gets a row in their daily report on the work date, or the next working day if that report is already in.</p>
          </fieldset>
          <Field label="Assign lead (optional, oversees only, no report row)"><select value={lead} onChange={(e) => setLead(e.target.value)} className={C.input}><option value="">No supervising lead</option>{people.filter((p) => p.role === "admin" || isLead(p.role)).map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.role === "admin" ? "Head" : roleName(p.role)})</option>)}</select></Field>
          <button type="submit" className={cx(C.main, "w-full")}>Create &amp; Assign</button>
        </form>
        <Column title="Pending Projects" empty="No pending projects." items={projects.filter((p) => p.status !== "completed")} />
        <Column title="Completed Projects" empty="No completed projects yet." items={projects.filter((p) => p.status === "completed")} />
      </div>
    </div>
  );
}
