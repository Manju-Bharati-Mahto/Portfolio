"use client";
import { useState } from "react";
import { Lock } from "lucide-react";
import { TIME_OPTIONS, blankRow, reportFor, saveRows } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../../session";
import { say } from "../../../main/store";
import { C, Dialog, Field, useData, useMe, useTeam } from "../bits";
import { change } from "../store";

/** Adds a finished entry with a colleague to today's draft report. */
export default function CollaborationDialog({ onClose }: { onClose: () => void }) {
  const me = useMe();
  const others = useTeam().filter((p) => p.id !== me.id);
  const data = useData((d) => d);
  const [f, setF] = useState({ who: "", type: "", sub: "", note: "", time: "" });
  const locked = !!reportFor(data, me.id, today())?.is_locked;
  const subs = data.categories.find((c) => c.name === f.type)?.sub_categories ?? [];
  function save() {
    const problem = !f.who ? "Select a colleague." : !f.type ? "Select a type of work." : !f.sub ? "Select a sub-category." : !f.note.trim() ? "Enter a work description." : !f.time ? "Select the time taken." : "";
    if (problem) return say(problem, true);
    change((d) => {
      const rows = (reportFor(d, me.id, today())?.rows ?? []).filter((r) => r.type_of_work || r.specific_work);
      return saveRows(d, me.id, today(), [...rows, { ...blankRow(uid(), 0), type_of_work: f.type, sub_category: f.sub, specific_work: f.note.trim(), time_taken: f.time, collaborative_colleagues: [f.who], stopwatch_status: "finished" }], uid);
    }, "Collaboration logged to today's draft report.");
    onClose();
  }
  return (
    <Dialog title="Log Collaboration" sub="Adds an entry to today's draft report." width="max-w-md" onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={C.plain}>Cancel</button><button type="button" onClick={save} disabled={locked} className={C.main}>Log Collaboration</button></>}>
      <div className="space-y-3">
        <Field label="Team member *"><select value={f.who} onChange={(e) => setF({ ...f, who: e.target.value })} className={C.input}><option value="">Select colleague…</option>{others.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>
        <Field label="Type of work *"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, sub: "" })} className={C.input}><option value="">Select type…</option>{data.categories.map((c) => <option key={c.id}>{c.name}</option>)}</select></Field>
        {f.type && <Field label="Sub-category *"><select value={f.sub} onChange={(e) => setF({ ...f, sub: e.target.value })} className={C.input}><option value="">Select sub-category…</option>{subs.map((s) => <option key={s.id}>{s.name}</option>)}</select></Field>}
        <Field label="Work description *"><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. Worked on the logo redesign together" className={C.input} /></Field>
        <Field label="Time taken *"><select value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={C.input}><option value="">Select duration…</option>{TIME_OPTIONS.map((t) => <option key={t}>{t}</option>)}</select></Field>
        {locked && <p className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800"><Lock className="h-3.5 w-3.5 shrink-0" /> Today&apos;s report is already submitted, so no new entries can be added.</p>}
      </div>
    </Dialog>
  );
}
