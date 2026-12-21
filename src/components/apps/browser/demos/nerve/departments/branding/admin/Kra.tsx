"use client";
import { Fragment, useMemo, useState } from "react";
import { ArrowLeft, Download, Users } from "lucide-react";
import { kraReport, nameOf, submitters } from "@/lib/demos/nerve-dept-branding";
import { MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { saveCsv, useData } from "../host";
import { KraDetail, score } from "./KraDetail";
import { Avatar, Badge, BlockHeader, cx, DS, EmptyState, Modal, PeriodBar, Segmented } from "../parts/admin";
import { act } from "../store";

/** Monthly scores: self, peers and admin, then one final publish for each person. */
export default function Kra() {
  const data = useData((d) => d);
  const day = today(), thisYear = +day.slice(0, 4), thisMonth = +day.slice(5, 7);
  const [month, setMonth] = useState(thisMonth);
  const [year, setYear] = useState(thisYear);
  const [picked, setPicked] = useState<string | null>(null);
  const [marksOpen, setMarksOpen] = useState(false);
  const people = submitters(data);
  const reports = useMemo(() => people.map((u) => kraReport(data, u, month, year, day)), [data, people, month, year, day]);
  const chosen = reports.find((r) => r.user_id === picked);
  const period = `${MONTHS[month - 1]} ${year}`;
  const marks = data.peer.filter((p) => p.month === month && p.year === year);
  const detail = chosen && <KraDetail key={`${chosen.user_id}-${month}-${year}`} report={chosen} onPublished={() => setPicked(null)} />;
  const exportAll = () => saveCsv(`kra-${MONTHS[month - 1]}-${year}`, [["User", "Self Score", "Peer Score", "Admin Score", "Composite", "Missed Days", "Auto Penalty %", "Manual Penalty %", "Total Penalty %", "Final Score", "Status"],
    ...reports.map((r) => [r.user_name, score(r.self_appraisal?.scores), score(r.peer_average), score(r.admin_score?.scores), r.composite_score?.toFixed(1) ?? "", r.missed_report_days, r.penalty_percent, r.manual_penalty_percent, r.total_penalty_percent, r.composite_score_after_penalty?.toFixed(1) ?? "", r.is_final_pushed ? "Published" : "Pending"])]);
  return (
    <div className="space-y-4">
      <PeriodBar month={month} year={year} months={year === thisYear ? MONTHS.slice(0, thisMonth) : MONTHS} years={[thisYear - 2, thisYear - 1, thisYear]} onMonth={setMonth}
        onYear={(y) => { setYear(y); if (y === thisYear && month > thisMonth) setMonth(thisMonth); }}
        trailing={<>
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="text-[13px] font-semibold text-(--nv-ink)">Peer marking</span>
            <Segmented<"on" | "off"> className="!flex-nowrap" ariaLabel="Peer marking" value={data.peerOn ? "on" : "off"} options={[{ id: "on", label: "On" }, { id: "off", label: "Off" }]}
              onChange={(v) => act((d) => ({ ...d, peerOn: v === "on" }), v === "on" ? "Peer marking is on. Members can mark their colleagues." : "Peer marking is off.")} />
          </span>
          <button type="button" onClick={() => setMarksOpen(true)} className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}><Users className="w-3.5 h-3.5" /> View Peer Markings</button>
          <button type="button" onClick={exportAll} className={cx(DS.btn, DS.btnOutline, DS.btnSm)}><Download className="w-3.5 h-3.5" /> Export CSV</button>
        </>} />

      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4 items-start">
        <div className="min-w-0">
          <BlockHeader title="Team Members" subtitle="Pick a member to review and score" chip={`${reports.length} member${reports.length === 1 ? "" : "s"}`} />
          <div className="grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-1 @7xl:grid-cols-2 gap-3">
            {reports.map((r) => {
              const on = picked === r.user_id, before = r.composite_score, final = r.composite_score_after_penalty;
              return (
                <Fragment key={r.user_id}>
                  <button type="button" aria-pressed={on} onClick={() => setPicked(on ? null : r.user_id)}
                    className={cx("w-full flex items-center gap-3 p-3 rounded-[6px] border text-left transition-colors cursor-pointer", on ? "bg-[var(--nerve-primary-soft)] border-[var(--nerve-primary)]" : "bg-(--nv-surface) border-(--nv-border) hover:border-(--nv-faint)")}>
                    <Avatar url={data.users.find((u) => u.id === r.user_id)?.avatar_url} name={r.user_name} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><span className="text-[13px] font-semibold text-(--nv-ink) truncate">{r.user_name}</span><Badge tone={r.is_final_pushed ? "success" : "warning"}>{r.is_final_pushed ? "Published" : "Pending"}</Badge></span>
                      <span className="block mt-0.5 text-[12px] text-(--nv-sub)">
                        {final === null ? "No score" : <span className="font-semibold text-(--nv-ink) tabular-nums">{final !== before && <span className="line-through text-(--nv-faint) font-medium mr-1">{before}</span>}{final}<span className="text-(--nv-faint)">/5</span></span>}
                        {" · "}{r.self_appraisal ? "self done" : "no self"}{" · "}{r.peer_count} peer{r.peer_count === 1 ? "" : "s"}
                        {r.total_penalty_percent > 0 && <span className="text-(--nv-dc2626) font-semibold"> · −{r.total_penalty_percent}%</span>}
                      </span>
                    </span>
                  </button>
                  {on && (
                    <div className="@2xl:col-span-2 @5xl:hidden space-y-2">
                      <button type="button" onClick={() => setPicked(null)} className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}><ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} /> Close {r.user_name.split(" ")[0]}&rsquo;s scores</button>
                      {detail}
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>
        <div className="hidden @5xl:block min-w-0">
          {detail ?? <div className={cx(DS.card, "grid place-items-center min-h-[300px]")}><EmptyState icon={Users} title="Select a team member" body="Select a team member to view and edit their KRA" /></div>}
        </div>
      </div>

      {marksOpen && (
        <Modal title={`Peer Markings: ${period}`} onClose={() => setMarksOpen(false)} size="lg">
          {!marks.length ? <EmptyState icon={Users} title="No peer markings for this period." compact /> : (
            <div className={cx(DS.card, "overflow-x-auto")}>
              <table className={cx(DS.table, "min-w-[420px]")}>
                <thead className={DS.thead}><tr><th className={DS.th}>Reviewer</th><th className={DS.th}>Reviewee</th><th className={cx(DS.th, "!text-right")}>Avg Score</th></tr></thead>
                <tbody className={DS.tbody}>
                  {marks.map((m) => <tr key={m.id} className={DS.trHover}><td className={DS.td}>{nameOf(data, m.reviewer_id)}</td><td className={DS.td}>{nameOf(data, m.reviewee_id)}</td><td className={cx(DS.td, "text-right font-semibold tabular-nums")}>{score(m.scores)}</td></tr>)}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
