"use client";
import { useState } from "react";
import { AlignLeft, Aperture, Diamond, Grip, PieChart, Plus, Zap } from "lucide-react";
import { addProject, completePart, myPart, type DesignProject } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../../session";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { Hills } from "../art";
import { C, Dialog, Field, Pill, fullDay, useData, useMe, useNames } from "../bits";
import { Gauge, Key } from "../charts";
import { change } from "../store";
import WorkFields, { workProblem } from "../WorkFields";

const ICONS = [[AlignLeft, "#3B82F6"], [PieChart, "#10B981"], [Aperture, "#EC4899"], [Diamond, "#F59E0B"], [Grip, "#8B5CF6"], [Zap, "#06B6D4"]] as const;

function Row({ project: p, index, mine }: { project: DesignProject; index: number; mine: "pending" | "completed" }) {
  const me = useMe();
  const { name } = useNames();
  const [Icon, color] = ICONS[index % ICONS.length];
  return (
    <div className="flex items-start gap-3 rounded-xl p-2 hover:bg-gray-50">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)` }}><Icon className="h-5 w-5" style={{ color }} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-(--bp-700)">{p.name}</p>
        <p className={C.note}>{p.deadline ? `Due date: ${fullDay(p.deadline)}` : "No deadline set"}</p>
        {p.assignments.length > 0 && <p className="truncate text-[11px] text-gray-500">Designer: {p.assignments.map((a) => name(a.user_id)).join(", ")}</p>}
        {p.assigned_lead_id && <p className="truncate text-[11px] text-gray-500">Lead: {name(p.assigned_lead_id)}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {mine === "completed" ? <Pill tone="good">Completed</Pill> : <Pill tone={p.status === "on_hold" ? "warn" : "good"}>{p.status === "on_hold" ? "On Hold" : "Running"}</Pill>}
        {mine === "pending" && p.assignments.some((a) => a.user_id === me.id) && <button type="button" onClick={() => change((d) => completePart(d, p.id, me.id, today()), `Your part of ${p.name} is marked as completed.`)} className={cx(C.small, "!px-2 !py-1 !text-[11px]")}>Mark complete</button>}
      </div>
    </div>
  );
}

function NewProject({ onClose }: { onClose: () => void }) {
  const me = useMe();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [work, setWork] = useState({ type: "", sub: "", specific: "" });
  function save() {
    const problem = workProblem(name, work);
    if (problem) return say(problem, true);
    change((d) => addProject(d, { name, description, deadline, type_of_work: work.type, sub_category: work.sub, specific_work: work.specific, assignees: [me.id], lead: me.managed_by ?? undefined, by: me.id }, today(), uid), "Project created.");
    onClose();
  }
  return (
    <Dialog title="New Project" width="max-w-md" onClose={onClose} footer={<><button type="button" onClick={onClose} className={C.plain}>Cancel</button><button type="button" onClick={save} className={C.main}>Create Project</button></>}>
      <div className="space-y-3">
        <Field label="Project name *"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Brand Campaign Q2" className={C.input} /></Field>
        <WorkFields value={work} onChange={setWork} />
        <Field label="Description"><textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={C.input} /></Field>
        <Field label="Deadline"><input type="date" min={today()} value={deadline} onChange={(e) => setDeadline(e.target.value)} className={C.input} /></Field>
      </div>
    </Dialog>
  );
}

export default function ProjectCards() {
  const me = useMe();
  const projects = useData((d) => d.projects).filter((p) => p.assignments.some((a) => a.user_id === me.id) || p.assigned_lead_id === me.id);
  const [adding, setAdding] = useState(false);
  /** The gauge counts my own part, so it agrees with the Pending and Completed lists */
  const count = (s: string) => projects.filter((p) => (myPart(p, me.id) === "completed" ? "completed" : p.status === "completed" ? "active" : p.status) === s).length;
  return (
    <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-2">
      <section className={cx(C.card, "min-w-0 p-4 @2xl:p-5")}>
        <div className="mb-4 flex items-center justify-between"><h2 className={C.h3}>Project</h2><button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1.5 rounded-full border-2 border-(--bp-700) px-3.5 py-1.5 text-sm font-semibold text-(--bp-700) hover:bg-(--bp-50) @max-3xl:min-h-10"><Plus className="h-3.5 w-3.5" /> New</button></div>
        <div className="max-h-96 space-y-4 overflow-y-auto pr-1">
          {(["pending", "completed"] as const).map((part) => {
            const list = projects.filter((p) => myPart(p, me.id) === part);
            return (
              <div key={part}>
                <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-gray-500">{part === "pending" ? "Pending" : "Completed"} ({list.length})</h3>
                {list.map((p, i) => <Row key={p.id} project={p} index={i} mine={part} />)}
                {!list.length && <p className="px-2 py-1 text-xs text-gray-500">{part === "pending" ? "Nothing pending." : "Nothing completed yet."}</p>}
              </div>
            );
          })}
        </div>
      </section>
      <section className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-100 p-5">
        <Hills />
        <h2 className={cx(C.h3, "relative mb-2")}>Project Progress</h2>
        <div className="relative flex flex-1 items-center justify-center"><Gauge completed={count("completed")} active={count("active")} waiting={count("on_hold")} /></div>
        <div className="relative mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-medium text-gray-700"><Key color="var(--bp-400)">Completed {count("completed")}</Key><Key color="var(--bp-700)">In Progress {count("active")}</Key><Key>On Hold {count("on_hold")}</Key></div>
      </section>
      {adding && <NewProject onClose={() => setAdding(false)} />}
    </div>
  );
}
