"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, Download, Inbox, Lock } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { nameOf, reportHours, reportsFor, rowHours, submitters } from "@/lib/demos/nerve-dept-branding";
import { type DailyReport, elapsedToTimeTaken } from "@/lib/demos/nerve-dept-branding-types";
import { earlierSeconds } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { clock, fmtHours, saveCsv, shortDay, useData } from "../host";
import { RowStatus } from "../shared/Bits";
import { PersonCard, tallies, type Tally } from "./Drills";
import { Avatar, Badge, cx, DS, EmptyState, Modal } from "../parts/admin";

/** Every report, filtered by person, dates and work, as a card per person. */
interface Filters { userIds: string[]; dateFrom: string; dateTo: string; typeOfWork: string; subCategory: string }

export function AllReports({ person, onClose }: { person?: string; onClose: () => void }) {
  const data = useData((d) => d);
  const people = submitters(data);
  const [f, setF] = useState<Filters>(() => ({ userIds: [], dateFrom: addDays(today(), -7), dateTo: today(), typeOfWork: "", subCategory: "" }));
  const [pickOpen, setPickOpen] = useState(false);
  const [detail, setDetail] = useState<string | null>(person ?? null);
  const set = (patch: Partial<Filters>) => setF((p) => ({ ...p, ...patch }));
  const reports = reportsFor(data, { ...f, userIds: f.userIds.length ? f.userIds : people.map((u) => u.id), typeOfWork: f.typeOfWork || undefined, subCategory: f.subCategory || undefined }).sort((a, b) => b.report_date.localeCompare(a.report_date));
  const cards = tallies(f.userIds.length ? people.filter((u) => f.userIds.includes(u.id)) : people, reports);
  const subs = data.categories.find((c) => c.name === f.typeOfWork)?.sub_categories ?? [];
  const exportCsv = () => saveCsv("branding-reports", [["Date", "User", "Sr", "Type of Work", "Sub Category", "Specific Work", "Time Taken", "Collaborators"],
    ...reports.flatMap((r) => r.rows.map((x) => [r.report_date, r.user_name ?? "", x.sr_no, x.type_of_work, x.sub_category, x.specific_work, x.time_taken, x.collaborative_colleagues.map((id) => nameOf(data, id)).join("; ")]))]);
  const toggle = (id: string) => set({ userIds: f.userIds.includes(id) ? f.userIds.filter((x) => x !== id) : [...f.userIds, id] });
  const who = !f.userIds.length ? "All users" : f.userIds.length === 1 ? nameOf(data, f.userIds[0]) : `${f.userIds.length} selected`;
  const chosen = cards.find((c) => c.id === detail) ?? tallies(people.filter((u) => u.id === detail), reports)[0];
  return (
    <>
      <Modal size="2xl" onClose={onClose} title="All Reports" subtitle={`${cards.length} contributor${cards.length === 1 ? "" : "s"} match the filters. Pick a card for the full breakdown.`}
        footer={<>
          <button type="button" onClick={() => setF({ userIds: [], dateFrom: addDays(today(), -7), dateTo: today(), typeOfWork: "", subCategory: "" })} className={cx(DS.btn, DS.btnGhost, DS.btnSm)}>Reset filters</button>
          <button type="button" disabled={!reports.length} onClick={exportCsv} className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}><Download className="w-3.5 h-3.5" /> Export CSV</button>
        </>}>
        <div className={cx(DS.card, "bg-(--nv-canvas) p-4 mb-4 grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-5 gap-3")}>
          <div className="relative">
            <span className={DS.label}>Users</span>
            <button type="button" onClick={() => setPickOpen((o) => !o)} aria-expanded={pickOpen} className={cx(DS.select, "flex items-center text-left")}><span className="truncate">{who}</span></button>
            {pickOpen && (
              <div className="absolute z-40 top-full mt-1 left-0 w-full min-w-56 bg-(--nv-surface) border border-(--nv-border) rounded-[6px] shadow-lg py-1 max-h-60 overflow-y-auto">
                <label className="flex items-center gap-2 px-3 h-9 hover:bg-(--nv-canvas) cursor-pointer"><input type="checkbox" checked={!f.userIds.length} onChange={() => set({ userIds: [] })} className="w-4 h-4 accent-[var(--nerve-primary)]" /><span className="text-[13px] font-medium">All users</span></label>
                <div className={cx(DS.divider, "my-1")} />
                {people.map((u) => <label key={u.id} className="flex items-center gap-2 px-3 h-9 hover:bg-(--nv-canvas) cursor-pointer"><input type="checkbox" checked={f.userIds.includes(u.id)} onChange={() => toggle(u.id)} className="w-4 h-4 accent-[var(--nerve-primary)]" /><span className="text-[13px] truncate">{u.full_name}</span></label>)}
              </div>
            )}
          </div>
          <label className="block"><span className={DS.label}>From</span><input type="date" value={f.dateFrom} max={f.dateTo} onChange={(e) => set({ dateFrom: e.target.value })} className={DS.input} /></label>
          <label className="block"><span className={DS.label}>To</span><input type="date" value={f.dateTo} min={f.dateFrom} onChange={(e) => set({ dateTo: e.target.value })} className={DS.input} /></label>
          <label className="block"><span className={DS.label}>Type of Work</span>
            <select value={f.typeOfWork} onChange={(e) => set({ typeOfWork: e.target.value, subCategory: "" })} className={DS.select}><option value="">All types</option>{data.categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></label>
          <label className="block"><span className={DS.label}>Sub Category</span>
            <select value={f.subCategory} disabled={!f.typeOfWork} onChange={(e) => set({ subCategory: e.target.value })} className={DS.select}><option value="">All sub-categories</option>{subs.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}</select></label>
        </div>
        {!cards.length ? <EmptyState icon={Inbox} title="No reports match the current filters." /> : <div className="grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-4 gap-3">{cards.map((t) => <PersonCard key={t.id} t={t} onClick={() => setDetail(t.id)} />)}</div>}
      </Modal>
      {detail && chosen && <UserReports t={chosen} reports={reports.filter((r) => r.user_id === detail)} onClose={() => setDetail(null)} />}
    </>
  );
}

function UserReports({ t, reports, onClose }: { t: Tally; reports: DailyReport[]; onClose: () => void }) {
  const data = useData((d) => d);
  const [open, setOpen] = useState<string[]>(reports.slice(0, 1).map((r) => r.id));
  return (
    <Modal size="xl" onClose={onClose} title={<span className="flex items-center gap-3 min-w-0"><Avatar url={t.avatar_url} name={t.name} size="lg" /><span className="truncate">{t.name}</span></span>}
      subtitle={`${reports.length} report${reports.length === 1 ? "" : "s"} · ${fmtHours(t.hours)} · ${t.email}`}>
      <div className="space-y-2">
        {!reports.length ? <EmptyState icon={Inbox} title="No reports for this person under the current filters." /> : reports.map((r) => {
          const on = open.includes(r.id);
          return (
            <div key={r.id} className={cx(DS.card, "overflow-hidden")}>
              <button type="button" aria-expanded={on} onClick={() => setOpen((p) => (on ? p.filter((x) => x !== r.id) : [...p, r.id]))} className={cx("w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer", DS.trHover)}>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-semibold text-(--nv-ink)">{shortDay(r.report_date)}</p>
                  <p className="text-[12px] text-(--nv-sub)">{r.rows.length} row{r.rows.length === 1 ? "" : "s"} · {fmtHours(reportHours(r))}{r.submitted_at && ` · submitted ${clock(r.submitted_at)}`}</p>
                </div>
                {r.is_locked ? <Badge tone="success"><Lock className="w-3 h-3" />Submitted</Badge> : <Badge tone="warning">Draft</Badge>}
                {on ? <ChevronUp className="w-4 h-4 text-(--nv-faint)" /> : <ChevronDown className="w-4 h-4 text-(--nv-faint)" />}
              </button>
              {on && (
                <div className="overflow-x-auto border-t border-(--nv-border)">
                  <table className={cx(DS.table, "min-w-[640px]")}>
                    <thead className={DS.thead}><tr>{["Sr", "Type", "Sub", "Work", "Status", "Time that day", "Collaborators"].map((h) => <th key={h} className={DS.th}>{h}</th>)}</tr></thead>
                    <tbody className={DS.tbody}>
                      {r.rows.map((row) => {
                        const before = row.carried_over_from_row_id ? earlierSeconds(data, r.user_id, row) : 0, secs = Math.round(rowHours(row) * 3600);
                        return (
                          <tr key={row.id} className={DS.trHover}>
                            <td className={cx(DS.td, "text-(--nv-faint)")}>{row.sr_no}</td>
                            <td className={DS.td}>{row.type_of_work}</td>
                            <td className={cx(DS.td, "text-(--nv-sub)")}>{row.sub_category || "None"}</td>
                            <td className={DS.td}><span className="font-medium">{row.specific_work}</span>{before > 0 && <span className="block text-[11px] text-(--nv-sub) mt-0.5">Continued from a previous day</span>}</td>
                            <td className={DS.td}><RowStatus status={row.stopwatch_status} lastPausedAt={row.last_paused_at} /></td>
                            <td className={cx(DS.td, "font-semibold whitespace-nowrap")}>{secs ? elapsedToTimeTaken(secs) : <span className="text-(--nv-sub) font-normal">{before ? "No new work" : "Not timed"}</span>}{before > 0 && <span className="block text-[11px] text-(--nv-sub) font-normal">{elapsedToTimeTaken(before + secs)} in all</span>}</td>
                            <td className={cx(DS.td, "text-(--nv-sub)")}>{row.collaborative_colleagues.map((id) => nameOf(data, id)).join(", ") || "None"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
