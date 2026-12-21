"use client";
import { type ElementType, useState } from "react";
import { AlertCircle, Award, Calendar, Check, Download, Info, Lock, Users } from "lucide-react";
import { filesReports, kraReport, nameOf, savePeer, saveSelf } from "@/lib/demos/nerve-dept-branding";
import { MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { saveCsv, useData, useMe } from "../host";
import { KraForm } from "../shared/KraForm";
import { Badge, cx, L } from "../parts/member";
import { act } from "../store";

const SECTIONS = [["self", Award, "Self Appraisal", "Evaluate your own KRA performance"], ["peer", Users, "Staff KRA Marking", "Anonymously mark your colleagues"], ["download", Download, "KRA Report", "View and download your final KRA"]] as const;
const NOTE = "p-3.5 bg-[var(--nerve-primary-soft)] border border-[var(--nerve-primary-soft-border)] rounded-[6px] text-[12px] text-[var(--nerve-primary-text)]";
interface Month { month: number; year: number }
const Off = ({ icon: Icon, title, text }: { icon: ElementType; title: string; text: string }) => (
  <div className="flex items-start gap-3 p-4 bg-(--nv-canvas) border border-(--nv-border) rounded-[6px]"><Icon className="w-4 h-4 text-(--nv-faint) shrink-0 mt-0.5" strokeWidth={1.75} /><div><p className="text-[13px] font-semibold text-(--nv-ink)">{title}</p><p className="text-[13px] text-(--nv-sub)">{text}</p></div></div>
);
export default function SelfAppraisalPage() {
  const { me } = useMe();
  const data = useData((d) => d);
  const now = new Date(), thisYear = now.getFullYear();
  const [when, setWhen] = useState<Month>({ month: now.getMonth() + 1, year: thisYear });
  const [section, setSection] = useState<(typeof SECTIONS)[number][0]>("self");
  const filed = data.self.some((x) => x.user_id === me.id && x.month === when.month && x.year === when.year);
  const key = `${when.year}-${when.month}`, Part = { self: SelfPart, peer: PeerPart, download: ReportPart }[section];
  const ahead = when.year === thisYear && when.month > now.getMonth() + 1;
  return (
    <div className="space-y-4">
      <div className={cx(L.card, L.cardPad, "flex items-center gap-3 flex-wrap")}>
        <Calendar className="w-4 h-4 text-(--nv-sub) shrink-0" strokeWidth={1.75} /><span className="text-[13px] font-semibold text-(--nv-ink)">Period:</span>
        <select aria-label="Month" value={when.month} onChange={(e) => setWhen({ ...when, month: +e.target.value })} className={cx(L.select, "!w-auto")}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
        <select aria-label="Year" value={when.year} onChange={(e) => setWhen({ ...when, year: +e.target.value })} className={cx(L.select, "!w-auto")}>{[thisYear - 1, thisYear].map((y) => <option key={y}>{y}</option>)}</select>
        {filed && <Badge hue="green" className="@2xl:ml-auto"><Check className="w-3 h-3" strokeWidth={2} /> Submitted for {MONTHS[when.month - 1]}</Badge>}
      </div>
      <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4" role="tablist" aria-label="KRA">
        {SECTIONS.map(([id, Icon, label, text]) => (
          <button key={id} type="button" role="tab" aria-selected={section === id} onClick={() => setSection(id)} className={cx("rounded-[6px] p-4 text-left border transition-colors cursor-pointer bg-(--nv-surface)", section === id ? "border-[var(--nerve-primary)] ring-1 ring-[var(--nerve-primary)]" : "border-(--nv-border) hover:border-(--nv-faint)")}>
            <span className="flex items-center gap-2 mb-1"><Icon className={cx("w-4 h-4", section === id ? "text-(--nv-ink)" : "text-(--nv-sub)")} strokeWidth={1.75} /><span className="text-[13px] font-semibold text-(--nv-ink)">{label}</span></span>
            <span className="block text-[12px] text-(--nv-sub)">{text}</span>
          </button>
        ))}
      </div>
      <div className={cx(L.card, "p-4 space-y-4")}>
        {ahead ? <Off icon={Calendar} title={`${MONTHS[when.month - 1]} has not started yet`} text="Pick this month or an earlier one." /> : <Part key={key} {...when} />}
      </div>
    </div>
  );
}
function SelfPart({ month, year }: Month) {
  const { me } = useMe();
  const data = useData((d) => d);
  const had = data.self.find((x) => x.user_id === me.id && x.month === month && x.year === year);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [sure, setSure] = useState(false);
  const name = `${MONTHS[month - 1]} ${year}`, given = data.parameters.filter((p) => scores[p.id]).length;
  return (
    <>
      <div className="flex items-center justify-between gap-3 flex-wrap"><h2 className={L.cardTitle}>Self Appraisal: {name}</h2>{had ? <Badge hue="green"><Lock className="w-3 h-3" strokeWidth={2} /> Submitted and locked</Badge> : <Badge hue="grey">{given} of {data.parameters.length} scored</Badge>}</div>
      <p className={cx(NOTE, "flex items-start gap-2")}><Info className="w-4 h-4 text-[var(--nerve-primary)] shrink-0 mt-0.5" strokeWidth={1.75} /><span>Self appraisal can only be submitted <strong>once per month</strong>. Once submitted, it cannot be edited.</span></p>
      <KraForm params={data.parameters} scores={had?.scores ?? scores} onChange={had ? undefined : (s) => { setScores(s); setSure(false); }} />
      {!had && !sure && <button type="button" onClick={() => setSure(true)} disabled={given < data.parameters.length} className={cx(L.btn, L.btnPrimary, "w-full")}>{given < data.parameters.length ? "Score every parameter to submit" : "Submit self appraisal"}</button>}
      {!had && sure && (
        <div className="p-4 bg-(--nv-fffbeb) border border-(--nv-fef3c7) rounded-[6px] space-y-3">
          <p className="text-[13px] text-(--nv-b45309)">You are about to submit your self appraisal for {name}.<strong className="block mt-1">This cannot be undone. Are you sure?</strong></p>
          <div className="flex gap-2"><button type="button" onClick={() => act((d, now) => saveSelf(d, me.id, month, year, scores, now), "Self appraisal submitted.")} className={cx(L.btn, L.btnPrimary, "flex-1")}>Yes, submit now</button><button type="button" onClick={() => setSure(false)} className={cx(L.btn, L.btnSecondary)}>Cancel</button></div>
        </div>
      )}
    </>
  );
}
function PeerPart({ month, year }: Month) {
  const { me } = useMe();
  const data = useData((d) => d);
  const [who, setWho] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const done = data.peer.filter((x) => x.reviewer_id === me.id && x.month === month && x.year === year).map((x) => x.reviewee_id);
  const left = data.users.filter((u) => u.id !== me.id && filesReports(u) && !done.includes(u.id));
  const send = () => { if (act((d, now) => savePeer(d, me.id, who, month, year, scores, now), "Peer marking submitted. It stays anonymous.")) { setWho(""); setScores({}); } };
  return (
    <>
      <h2 className={L.cardTitle}>Staff KRA Marking: {MONTHS[month - 1]} {year}</h2>
      {!data.peerOn ? <Off icon={AlertCircle} title="Staff marking is switched off" text="The branding admin can switch it on under KRA Management." /> : <>
        {left.length > 0 && (
          <div>
            <label htmlFor="peer-who" className={L.label}>Select colleague</label>
            <select id="peer-who" value={who} onChange={(e) => { setWho(e.target.value); setScores({}); }} className={cx(L.select, "max-w-xs")}><option value="">Select a colleague…</option>{left.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select>
            {done.length > 0 && <p className={L.hint}>Already marked: {done.map((id) => nameOf(data, id)).join(", ")}</p>}
          </div>
        )}
        {who && <>
          <p className={NOTE}>Your name is not shown to anyone. Once submitted, this marking is locked.</p>
          <KraForm params={data.parameters} scores={scores} onChange={setScores} />
          <button type="button" onClick={send} className={cx(L.btn, L.btnPrimary, "w-full")}>Submit peer marking</button>
        </>}
        {!left.length && <p className="flex items-center gap-2 p-3.5 bg-(--nv-ecfdf5) border border-(--nv-d1fae5) rounded-[6px] text-[13px] text-(--nv-047857)"><Check className="w-4 h-4 text-(--nv-16a34a)" strokeWidth={1.75} /> You have marked all your colleagues for this period.</p>}
      </>}
    </>
  );
}
function ReportPart({ month, year }: Month) {
  const { me } = useMe();
  const data = useData((d) => d);
  const r = kraReport(data, me, month, year, today()), name = `${MONTHS[month - 1]} ${year}`;
  const mean = (s: Record<string, number> | undefined) => { const v = Object.values(s ?? {}); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : "None"; };
  const figures = [["Self score", mean(r.self_appraisal?.scores)], ["Peer average", mean(r.peer_average)], ["Admin score", mean(r.admin_score?.scores)], ["Final score", r.composite_score_after_penalty?.toFixed(1) ?? "None"]];
  const save = () => {
    const rows = data.parameters.map((p) => [p.name, r.self_appraisal?.scores[p.id], r.peer_average[p.id], r.admin_score?.scores[p.id]].map((x) => x ?? "None"));
    saveCsv(`kra-${me.full_name.toLowerCase().replace(/\s+/g, "-")}-${year}-${String(month).padStart(2, "0")}`, [["Parameter", "Self", "Peer average", "Admin"], ...rows, [], ["Days filed", `${r.submitted_report_days} of ${r.expected_report_days}`], ["Penalty", `${r.total_penalty_percent}%`], ["Final score out of 5", r.composite_score_after_penalty ?? "None"]]);
  };
  return (
    <>
      <h2 className={L.cardTitle}>KRA Report: {name}</h2>
      {!r.is_final_pushed ? <Off icon={Lock} title="Report not available yet" text="Your KRA is waiting for the admin's review. You will be notified when it is published." /> : <>
        <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
          {figures.map(([label, value], i) => <div key={label} className={cx("p-4 rounded-[6px] border", i === 3 ? "bg-[var(--nerve-primary-soft)] border-[var(--nerve-primary-soft-border)]" : "bg-(--nv-canvas) border-(--nv-border)")}><p className={L.eyebrow}>{label}</p><p className={cx(value === "None" ? "text-[15px] text-(--nv-sub)" : L.figure, "mt-2")}>{value}{value !== "None" && <span className="text-[13px] font-normal text-(--nv-sub) ml-1">/ 5</span>}</p></div>)}
        </div>
        <p className="text-[13px] text-(--nv-sub)">Filed {r.submitted_report_days} of {r.expected_report_days} reports. {r.total_penalty_percent > 0 ? `A ${r.total_penalty_percent}% deduction brings ${r.composite_score?.toFixed(1)} to ${r.composite_score_after_penalty?.toFixed(1)}.` : "No deduction this month."}</p>
        <h3 className={L.cardTitle}>Parameter breakdown, admin&rsquo;s score</h3>
        <KraForm params={data.parameters} scores={r.admin_score?.scores ?? {}} />
        <button type="button" onClick={save} className={cx(L.btn, L.btnPrimary)}><Download className="w-4 h-4" strokeWidth={1.75} /> Download report</button>
      </>}
    </>
  );
}
