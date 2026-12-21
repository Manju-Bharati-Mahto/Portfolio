"use client";
import { useState } from "react";
import { AlertCircle, Award, Calendar, Check, Download, Info, Lock, Users } from "lucide-react";
import { MAX_SCORE, MONTHS, average, csv, inPeriod, kraReport, type Scores } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../../session";
import { saveFile } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { C, Field, useData, useMe, useNames, useTeam } from "../bits";
import ScoreForm from "../ScoreForm";
import { change } from "../store";

type Part = "self" | "peer" | "report";
const PARTS = [["self", Award, "Self Appraisal", "Evaluate your own KRA performance"], ["peer", Users, "Staff KRA Marking", "Anonymously mark your colleagues"], ["report", Download, "KRA Report", "View and download your final KRA"]] as const;
const h2 = "text-base font-extrabold text-(--bp-700)";

/** Month and year, never later than now. */
export function PeriodPicker({ month, year, onChange }: { month: number; year: number; onChange: (month: number, year: number) => void }) {
  const [nowYear, nowMonth] = today().split("-").map(Number);
  const look = cx(C.input, "!w-auto !py-1.5");
  return (
    <>
      <select aria-label="Month" value={month} onChange={(e) => onChange(Number(e.target.value), year)} className={look}>{MONTHS.map((m, i) => <option key={m} value={i + 1} disabled={year === nowYear && i + 1 > nowMonth}>{m}</option>)}</select>
      <select aria-label="Year" value={year} onChange={(e) => { const y = Number(e.target.value); onChange(y === nowYear ? Math.min(month, nowMonth) : month, y); }} className={look}>{[nowYear - 1, nowYear].map((y) => <option key={y}>{y}</option>)}</select>
    </>
  );
}

function SelfPart({ month, year }: { month: number; year: number }) {
  const me = useMe();
  const params = useData((d) => d.params);
  const done = useData((d) => d.selfs).find((s) => s.user_id === me.id && inPeriod(month, year)(s));
  const [scores, setScores] = useState<Scores>(() => Object.fromEntries(params.map((p) => [p.id, 3])));
  const [sure, setSure] = useState(false);
  const period = `${MONTHS[month - 1]} ${year}`;
  return (
    <section className={cx(C.card, "space-y-5 p-4 @2xl:p-6")}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className={h2}>Self Appraisal, {period}</h2>{done && <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700"><Lock className="h-3 w-3" /> Submitted and locked</span>}</div>
      {!done && <p className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs text-amber-800"><Info className="h-4 w-4 shrink-0" /><span>You can submit a self appraisal <strong>once per month</strong>. After that it cannot be edited.</span></p>}
      <ScoreForm params={params} scores={done?.scores ?? scores} onChange={done ? undefined : setScores} />
      {!done && !sure && <button type="button" onClick={() => setSure(true)} className={cx(C.main, "w-full !py-2.5")}>Submit Self Appraisal</button>}
      {!done && sure && (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-800">You are about to submit your self appraisal for {period}.<strong className="mt-1 block">This cannot be undone. Are you sure?</strong></p>
          <div className="flex gap-3">
            <button type="button" onClick={() => { change((d) => ({ ...d, selfs: [...d.selfs, { user_id: me.id, month, year, scores, submitted_at: new Date().toISOString() }] }), "Self appraisal submitted."); setSure(false); }} className={cx(C.main, "flex-1")}>Yes, submit now</button>
            <button type="button" onClick={() => setSure(false)} className={C.plain}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}

function PeerPart({ month, year }: { month: number; year: number }) {
  const me = useMe();
  const { name } = useNames();
  const others = useTeam().filter((p) => p.id !== me.id);
  const params = useData((d) => d.params);
  const open = useData((d) => d.peerOpen);
  const done = useData((d) => d.peers).filter((p) => p.reviewer_id === me.id && inPeriod(month, year)(p)).map((p) => p.reviewee_id);
  const left = others.filter((p) => !done.includes(p.id));
  const start = () => Object.fromEntries(params.map((p) => [p.id, 3]));
  const [who, setWho] = useState("");
  const [scores, setScores] = useState<Scores>(start);
  return (
    <section className={cx(C.card, "space-y-5 p-4 @2xl:p-6")}>
      <h2 className={h2}>Staff KRA Marking, {MONTHS[month - 1]} {year}</h2>
      {!open ? <p className="flex items-start gap-3 rounded-xl bg-gray-50 p-4 text-sm text-gray-600"><AlertCircle className="h-5 w-5 shrink-0 text-gray-400" /> Peer marking is turned off at the moment. Your admin can turn it on in KRA Management.</p> : (
        <>
          {left.length > 0 && <Field label="Select colleague" className="max-w-xs"><select value={who} onChange={(e) => { setWho(e.target.value); setScores(start()); }} className={C.input}><option value="">Select a colleague…</option>{left.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>}
          {done.length > 0 && <p className="text-xs text-gray-500">Already marked: {done.map((id) => name(id)).join(", ")}</p>}
          {who && left.some((p) => p.id === who) && (
            <>
              <p className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-700">Your colleague never sees who marked them. Once submitted, this marking is locked.</p>
              <ScoreForm params={params} scores={scores} onChange={setScores} />
              <button type="button" onClick={() => { change((d) => ({ ...d, peers: [...d.peers, { id: uid(), reviewer_id: me.id, reviewee_id: who, month, year, scores }] }), "Peer marking submitted."); setWho(""); }} className={cx(C.main, "w-full !py-2.5")}>Submit Peer Marking</button>
            </>
          )}
          {!left.length && <p className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-800"><Check className="h-4 w-4" /> You have marked all your colleagues for this period.</p>}
        </>
      )}
    </section>
  );
}

function ReportPart({ month, year }: { month: number; year: number }) {
  const me = useMe();
  const data = useData((d) => d);
  const k = kraReport(data, me.id, month, year, today());
  const period = `${MONTHS[month - 1]} ${year}`;
  const peers = average(k.peerAverage, data.params);
  const cards: [string, number | null, string][] = [["Self score", average(k.self?.scores, data.params), "bg-green-50 text-green-800"], ["Peer average", peers, "bg-blue-50 text-blue-700"], ["Admin score", average(k.admin?.scores, data.params), "bg-gray-50 text-gray-800"], ["Final score", k.final, "bg-amber-50 text-amber-800"]];
  function download() {
    const show = (v: number | undefined) => (v === undefined ? "" : Math.round(v * 10) / 10);
    saveFile(`kra-${me.full_name.toLowerCase().replace(/\s+/g, "-")}-${year}-${String(month).padStart(2, "0")}.csv`, csv([["KRA report", me.full_name, period], ["Parameter", "Self", "Peer average", "Admin"], ...data.params.map((p) => [p.name, show(k.self?.scores[p.id]), show(k.peerAverage[p.id]), show(k.admin?.scores?.[p.id])]), ["Score before penalty", k.composite ?? "", "", ""], ["Penalty %", k.total, "", ""], ["Final score", k.final ?? "", "", ""]]), "text/csv");
    say("KRA report downloaded.");
  }
  return (
    <section className={cx(C.card, "space-y-5 p-4 @2xl:p-6")}>
      <h2 className={h2}>KRA Report, {period}</h2>
      {!k.published ? <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4"><Lock className="h-5 w-5 shrink-0 text-gray-400" /><div><p className="text-sm font-bold text-(--bp-700)">Report not available yet</p><p className="text-sm text-gray-600">Your KRA for {period} is waiting for the admin to review and publish it.</p></div></div> : (
        <>
          <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">{cards.map(([label, value, look]) => <div key={label} className={cx("rounded-2xl p-4", look)}><p className="text-xs font-semibold">{label}</p><p className="mt-1 text-3xl font-bold tabular-nums">{value === null ? "None" : value.toFixed(1)}{value !== null && <span className="text-sm font-normal">/{MAX_SCORE}</span>}</p></div>)}</div>
          <p className="text-sm text-gray-600">{k.total ? `The score before penalties was ${k.composite}. ${k.override !== null ? `The admin set the penalty to ${k.override}%.` : `${k.auto}% was taken off for ${k.missed} missed working day${k.missed === 1 ? "" : "s"}${k.manual ? `, and ${k.manual}% for: ${k.admin?.manual_penalty_reason}` : ""}.`}` : "No penalty was taken off this month."}</p>
          <h3 className="text-sm font-extrabold text-(--bp-700)">Parameter Breakdown</h3>
          <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><thead><tr className="border-b border-gray-100 text-xs text-(--bp-700)">{["Parameter", "Self", "Peers", "Admin"].map((h) => <th key={h} className="pb-2 pr-3">{h}</th>)}</tr></thead><tbody>{data.params.map((p) => <tr key={p.id} className="border-b border-gray-100 last:border-0"><td className="py-2 pr-3 text-gray-800">{p.name}</td>{[k.self?.scores[p.id], k.peerAverage[p.id], k.admin?.scores?.[p.id]].map((v, i) => <td key={i} className="py-2 pr-3 tabular-nums text-gray-600">{v === undefined ? "None" : v.toFixed(1)}</td>)}</tr>)}</tbody></table></div>
          <button type="button" onClick={download} className={C.main}><Download className="h-4 w-4" /> Download Report</button>
        </>
      )}
    </section>
  );
}

export default function Appraisal() {
  const me = useMe();
  const [part, setPart] = useState<Part>("self");
  const [[month, year], setPeriod] = useState(() => { const [y, m] = today().split("-").map(Number); return [m, y]; });
  const sent = useData((d) => d.selfs).some((s) => s.user_id === me.id && inPeriod(month, year)(s));
  const at = `${month} ${year}`;
  return (
    <div className="space-y-5 animate-fade-in">
      <div><h1 className={C.h1}>Self Appraisal</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)">Submit your monthly KRA self evaluation. One submission per month.</p></div>
      <div className={cx(C.card, "flex flex-wrap items-center gap-3 p-4")}>
        <Calendar className="h-4 w-4 shrink-0 text-(--bp-700)" /><span className="text-sm font-bold text-(--bp-700)">Period</span>
        <PeriodPicker month={month} year={year} onChange={(m, y) => setPeriod([m, y])} />
        {sent && <span className="ml-auto flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700"><Check className="h-3 w-3" /> Submitted for {MONTHS[month - 1]}</span>}
      </div>
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-3">
        {PARTS.map(([key, Icon, label, text]) => (
          <button key={key} type="button" aria-pressed={part === key} onClick={() => setPart(key)} className={cx("rounded-2xl border p-4 text-left", part === key ? "border-(--bp-700) bg-(--bp-50)" : "border-gray-100 bg-(--nv-surface) hover:border-(--bp-300)")}>
            <span className="mb-1 flex items-center gap-2 text-sm font-bold text-(--bp-700)"><Icon className="h-5 w-5" />{label}</span><span className={C.note}>{text}</span>
          </button>
        ))}
      </div>
      {part === "self" && <SelfPart key={at} month={month} year={year} />}
      {part === "peer" && <PeerPart key={at} month={month} year={year} />}
      {part === "report" && <ReportPart month={month} year={year} />}
    </div>
  );
}
