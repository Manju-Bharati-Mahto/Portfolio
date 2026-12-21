"use client";
import { useState } from "react";
import { Lock } from "lucide-react";
import { addRow, dayReport, openReport, syncCards } from "@/lib/demos/nerve-dept-branding";
import { elapsedToTimeTaken, timeToHours } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { useData, useMe } from "../host";
import { cx, L, Modal } from "../parts/member";
import { act } from "../store";

const TIMES = ["30 min", ...Array.from({ length: 8 }, (_, i) => `${i + 1} hr${i ? "s" : ""}`)];
/** Adds finished work done together to today's draft. */
export function LogCollaboration({ onClose }: { onClose: () => void }) {
  const { me } = useMe();
  const data = useData((d) => d);
  const [f, setF] = useState({ who: "", type: "", sub: "", note: "", time: "" });
  const subs = data.categories.find((c) => c.name === f.type)?.sub_categories ?? [];
  const locked = dayReport(data, me.id, today())?.is_locked;
  const save = () => {
    const ok = act((d, now) => {
      if (!f.who) throw new Error("Select a colleague.");
      if (!f.type) throw new Error("Select the type of work.");
      if (subs.length && !f.sub) throw new Error("Select a sub-category.");
      if (!f.note.trim()) throw new Error("Enter a work description.");
      if (!f.time) throw new Error("Select the time taken.");
      const opened = openReport(d, me.id, today(), now), r = dayReport(opened, me.id, today())!;
      const seconds = timeToHours(f.time) * 3600;
      return syncCards(addRow(opened, r.id, now, { type_of_work: f.type, sub_category: f.sub, specific_work: f.note.trim(), time_taken: elapsedToTimeTaken(seconds), elapsed_seconds: seconds, collaborative_colleagues: [f.who], stopwatch_status: "finished" }), r.id, now);
    }, "Collaboration logged to today's draft report.");
    if (ok) onClose();
  };
  const pick = (id: keyof typeof f, label: string, options: { value: string; label: string }[], first: string) => (
    <div>
      <label htmlFor={`lc-${id}`} className={L.label}>{label} <span className="text-(--nv-dc2626)">*</span></label>
      <select id={`lc-${id}`} value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value, ...(id === "type" ? { sub: "" } : {}) })} className={L.select}>
        <option value="">{first}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
  const same = (list: string[]) => list.map((x) => ({ value: x, label: x }));
  return (
    <Modal size="sm" title="Log collaboration" subtitle="Adds an entry to today's draft report." onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={cx(L.btn, L.btnSecondary)}>Cancel</button><button type="button" onClick={save} disabled={locked} className={cx(L.btn, L.btnPrimary)}>Log collaboration</button></>}>
      <div className="space-y-3">
        {pick("who", "Team member", data.users.filter((u) => u.id !== me.id).map((u) => ({ value: u.id, label: u.full_name })), "Select colleague…")}
        {pick("type", "Type of work", same(data.categories.map((c) => c.name)), "Select type…")}
        {subs.length > 0 && pick("sub", "Sub category", same(subs.map((s) => s.name)), "Select sub-category…")}
        <div><label htmlFor="lc-note" className={L.label}>Work description <span className="text-(--nv-dc2626)">*</span></label><input id="lc-note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="For example, worked on the logo redesign together" className={L.input} /></div>
        {pick("time", "Time taken", same(TIMES), "Select duration…")}
        {locked && <p className="flex items-center gap-2 p-3 rounded-[6px] border border-(--nv-fef3c7) bg-(--nv-fffbeb) text-[12px] text-(--nv-b45309)"><Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} /> Today&rsquo;s report is already submitted, so no new entries can be added.</p>}
      </div>
    </Modal>
  );
}
