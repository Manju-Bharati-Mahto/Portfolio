"use client";
/** One person's month: their three scores, what was taken off, and the final push that locks it. */
import { useState } from "react";
import { AlertTriangle, Check, Edit3, Lock } from "lucide-react";
import { MONTHS, average, mark, type AdminScore, type KraReport, type Person } from "@/lib/demos/nerve-dept-design";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { Avatar, C, Dialog, Field, Pill, fullDay, many, shortDay, useData, useNames } from "../bits";
import ScoreForm from "../ScoreForm";
import { change } from "../store";

type Props = { person: Person; k: KraReport; month: number; year: number };
const shown = (n: number | null) => n?.toFixed(1) ?? "None";
const percent = (text: string) => { const n = Number(text); return text.trim() && n >= 0 && n <= 100 ? n : null; };

function Penalty({ person, k, month, year, total, onClose }: Props & { total: boolean; onClose: () => void }) {
  const [on, setOn] = useState(k.override !== null);
  const [text, setText] = useState(String(total ? k.total : k.manual));
  const [reason, setReason] = useState((total ? k.admin?.total_penalty_override_reason : k.admin?.manual_penalty_reason) ?? "");
  const off = total && !on;
  function save() {
    const n = percent(text);
    if (!off && n === null) return say("The penalty must be between 0 and 100.", true);
    const patch: Partial<AdminScore> = total ? { total_penalty_override: off ? null : n, total_penalty_override_reason: off ? "" : reason.trim() } : { manual_penalty_percent: n ?? 0, manual_penalty_reason: n ? reason.trim() : "" };
    change((d) => mark(d, person.id, month, year, patch), off ? "Override removed. Back to automatic plus manual." : total ? `Total penalty set to ${n}%.` : n ? `Penalty of ${n}% applied.` : "Penalty cleared.");
    onClose();
  }
  return (
    <Dialog width="max-w-md" onClose={onClose} title={total ? "Modify Total Penalty" : "Manual Penalty"} sub={person.full_name} icon={total ? <Edit3 className="h-4 w-4 text-amber-700" /> : <AlertTriangle className="h-4 w-4 text-red-600" />}
      footer={<><button type="button" onClick={onClose} className={C.plain}>Cancel</button><button type="button" onClick={save} className={total ? C.main : C.danger}>{!total ? "Apply Penalty" : on ? "Save Override" : "Clear Override"}</button></>}>
      <div className="space-y-4">
        <p className="text-xs text-gray-600">{total ? "Replaces the automatic and manual penalties with one total you choose." : "Added to the automatic penalty for missed reports. Set it to 0 to clear it."} Final score = composite x (1 - total %).</p>
        {total && <>
          <dl className="space-y-1 rounded-lg bg-gray-50 p-3 text-xs text-gray-700">{[["Automatic (missed reports)", k.auto], ["Manual", k.manual], ["Current total", k.total]].map(([label, n]) => <div key={label} className="flex justify-between last:font-bold"><dt>{label}</dt><dd className="text-red-700">-{n}%</dd></div>)}</dl>
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm text-gray-800"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-4 w-4 accent-(--dz-fill)" /> Override total penalty</label>
        </>}
        <Field label={total ? "Total penalty (%)" : "Penalty (%)"}><input type="number" min={0} max={100} step={0.5} value={text} disabled={off} onChange={(e) => setText(e.target.value)} className={C.input} /></Field>
        <Field label="Reason (optional)"><textarea rows={3} value={reason} disabled={off} onChange={(e) => setReason(e.target.value)} placeholder={total ? "e.g. Allowing for campus event duty on missed days" : "e.g. Missed the print deadline for the prospectus"} className={C.input} /></Field>
      </div>
    </Dialog>
  );
}

export default function KraPanel(props: Props) {
  const { person, k, month, year } = props;
  const params = useData((d) => d.params);
  const { name } = useNames();
  const saved = k.admin?.scores;
  const [draft, setDraft] = useState(() => saved ?? Object.fromEntries(params.map((p) => [p.id, 5])));
  const [tab, setTab] = useState<"admin" | "self" | "peer">("admin");
  const [dialog, setDialog] = useState<"manual" | "total" | null>(null);
  const [push, setPush] = useState(0);
  const unsaved = !saved || params.some((p) => saved[p.id] !== draft[p.id]);
  const self = average(k.self?.scores, params), peer = average(k.peerAverage, params), admin = average(saved, params);
  function save() { change((d) => mark(d, person.id, month, year, { scores: draft }), "Admin score saved."); }
  function start() {
    if (unsaved) { setTab("admin"); return say("Save your admin score first, so it counts in the final result.", true); }
    setPush(1);
  }
  return (
    <section className={cx(C.card, "min-w-0 space-y-5 p-4 @2xl:p-5")} aria-label={`KRA of ${person.full_name}`}>
      <div className="flex items-center gap-3"><Avatar person={person} size={48} /><div className="min-w-0 flex-1"><h2 className="text-xl font-extrabold text-(--bp-700)">{person.full_name}</h2><p className="text-[11px] font-semibold text-(--bp-600)">Member since {fullDay(person.joined)}</p></div>{k.published && <Pill tone="good"><Lock className="h-3 w-3" /> Final Published</Pill>}</div>
      <div className="grid grid-cols-2 gap-2 @xl:grid-cols-4">{([["Self Score", self, "bg-green-50 text-green-800"], ["Peer Score", peer, "bg-blue-50 text-blue-700"], ["Admin Score", admin, "bg-purple-50 text-purple-700"], ["Composite", k.composite, "bg-green-50 text-green-800"]] as const).map(([label, n, look]) => <div key={label} className={cx("rounded-xl p-3 text-center", look)}><p className="text-xs font-medium">{label}</p><p className="mt-0.5 text-2xl tabular-nums">{n === null ? <span className="text-base">None</span> : <>{n.toFixed(1)}<span className="text-xs">/5</span></>}</p></div>)}</div>
      <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="font-bold">Daily Report Attendance</span><span>Submitted <b>{k.submitted}</b> of <b>{k.expected}</b> expected{!k.windowStart.endsWith("-01") && ` (from joining on ${shortDay(k.windowStart)})`}</span><span>Missed: <b>{k.missed}</b></span>
          <span className="font-semibold text-red-700">Auto: -{k.auto}%</span>{k.manual > 0 && <span className="font-semibold text-red-700">Manual: -{k.manual}%</span>}<span className="font-bold text-red-700">Total: -{k.total}%</span>{k.override !== null && <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">Admin override</span>}<span className="font-bold text-green-800">Final: {shown(k.final)}/5</span></p>
        {k.admin?.manual_penalty_reason && <p>Manual penalty reason: {k.admin.manual_penalty_reason}</p>}{k.override !== null && k.admin?.total_penalty_override_reason && <p>Override reason: {k.admin.total_penalty_override_reason}</p>}
      </div>
      <div role="tablist" aria-label="Scores" className="flex w-fit max-w-full gap-1 rounded-lg bg-gray-50 p-1">{([["admin", "Admin Score"], ["self", "Self Score"], ["peer", `Peer Scores (${k.peers.length})`]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cx("rounded-md px-2.5 py-1.5 text-xs font-bold text-(--bp-700) @max-3xl:min-h-10", tab === id ? "bg-(--nv-surface) shadow-sm" : "opacity-75 hover:opacity-100")}>{label}</button>)}</div>
      {tab === "admin" && (k.published ? <><ScoreForm params={params} scores={saved ?? {}} tone="#9333ea" /><p className="text-center text-xs text-gray-600">This KRA is published. Admin scores are locked.</p></> : (
        <div className="space-y-2">
          <ScoreForm params={params} scores={draft} onChange={setDraft} />
          <button type="button" onClick={save} className="mt-3 w-full rounded-lg bg-purple-600 py-2 text-sm font-medium text-white hover:bg-purple-700 @max-3xl:min-h-10">Save Admin Score</button>
          <button type="button" onClick={() => setDialog("manual")} className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-300 py-2 text-sm font-medium text-red-700 hover:bg-red-50 @max-3xl:min-h-10"><AlertTriangle className="h-4 w-4" /> {k.manual ? `Edit Penalty (now -${k.manual}%)` : "Add Penalty"}</button>
          <button type="button" onClick={() => setDialog("total")} className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-300 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50 @max-3xl:min-h-10"><Edit3 className="h-4 w-4" /> Modify Penalty{k.total > 0 && <span className="text-[11px] font-normal">({k.override !== null ? "override" : "total"}: -{k.total}%)</span>}</button>
        </div>
      ))}
      {tab === "self" && (k.self ? <><ScoreForm params={params} scores={k.self.scores} tone="#16a34a" /><p className="text-[11px] text-gray-500">Submitted on {fullDay(k.self.submitted_at.slice(0, 10))}</p></> : <p className={C.empty}>{person.full_name.split(" ")[0]} has not submitted a self appraisal yet.</p>)}
      {tab === "peer" && (k.peers.length ? <div className="space-y-4">{k.peers.map((m) => <div key={m.id} className="rounded-xl border border-gray-100 p-3"><p className="mb-3 text-xs font-semibold text-gray-800">From: {name(m.reviewer_id)} <span className="font-normal text-gray-500">(average {shown(average(m.scores, params))})</span></p><ScoreForm params={params} scores={m.scores} tone="#3b82f6" /></div>)}<p className="text-[11px] text-gray-500">The peer score above is the average of {many(k.peers.length, "reviewer")}.</p></div> : <p className={C.empty}>No peer markings for this period.</p>)}
      {!k.published && (
        <div className="border-t border-gray-100 pt-4">
          {push === 0 && <button type="button" onClick={start} className={cx(C.main, "w-full")}><Check className="h-4 w-4" /> Proceed to Final Push</button>}
          {push === 1 && <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-sm font-semibold text-amber-800">Review all scores before proceeding</p><p className="text-xs text-amber-800">Self: {shown(self)}, Peer: {shown(peer)}, Admin: {shown(admin)}, Composite: {shown(k.composite)}, Final: {shown(k.final)}</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setPush(2)} className={cx(C.main, "flex-1")}>Continue</button><button type="button" onClick={() => setPush(0)} className={C.plain}>Cancel</button></div></div>}
          {push === 2 && <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4"><p className="flex items-center gap-2 text-sm font-semibold text-red-700"><AlertTriangle className="h-5 w-5 shrink-0" /> Final confirmation: this can&apos;t be undone</p><p className="text-xs text-red-700">The KRA for <strong>{person.full_name}</strong> ({MONTHS[month - 1]} {year}) will be locked and shown to them. No further edits are possible.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => change((d) => mark(d, person.id, month, year, { is_final_pushed: true }), `KRA published. ${person.full_name.split(" ")[0]} can now download the report.`)} className={cx(C.danger, "flex-1")}>Yes, I have reviewed and approve this KRA</button><button type="button" onClick={() => setPush(0)} className={C.plain}>Cancel</button></div></div>}
        </div>
      )}
      {dialog && <Penalty {...props} total={dialog === "total"} onClose={() => setDialog(null)} />}
    </section>
  );
}
