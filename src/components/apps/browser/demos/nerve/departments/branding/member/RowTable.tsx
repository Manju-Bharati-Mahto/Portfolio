"use client";
import { Fragment, useMemo } from "react";
import { Trash2, X } from "lucide-react";
import { nameOf, removeRow, typeInRow } from "@/lib/demos/nerve-dept-branding";
import { type BoardStatus, type BrandingProject, type DailyReport, type DailyReportRow } from "@/lib/demos/nerve-dept-branding-types";
import { ask } from "../../../main/host";
import { useData } from "../host";
import { CommentList } from "../shared/Comments";
import { RowTimer } from "./RowTimer";
import { Badge, cx, type Hue, L } from "../parts/member";
import { act } from "../store";
import { Colleagues } from "./Colleagues";

const SELECT = "w-full h-8 bg-(--nv-surface) text-[13px] px-2 pr-7 rounded-[6px] border border-(--nv-border) appearance-none select-chevron text-(--nv-ink) hover:border-(--nv-faint) focus:border-(--nv-faint) focus:outline-hidden focus:ring-2 focus:ring-(--nv-ink)/5 transition-colors cursor-pointer truncate";
const INPUT = "w-full h-8 bg-(--nv-surface) text-[13px] px-2 rounded-[6px] border border-(--nv-border) text-(--nv-ink) hover:border-(--nv-faint) focus:border-(--nv-faint) focus:outline-hidden focus:ring-2 focus:ring-(--nv-ink)/5 transition-colors placeholder:text-(--nv-faint)";
export const BOARD_LABEL: Record<BoardStatus, [string, Hue]> = { notstarted: ["Not started", "grey"], inprogress: ["In progress", "blue"], review: ["Waiting for approval", "amber"], changes: ["Changes received", "red"], approved: ["Approved", "violet"], delivered: ["Delivered", "green"] };

function status(row: DailyReportRow, card: BrandingProject | undefined) {
  if (!row.specific_work.trim()) return null;
  // A lead owns these three columns. The timer says the rest.
  const col = card && ["changes", "approved", "delivered"].includes(card.board_status) ? card.board_status : row.stopwatch_status === "running" ? "inprogress" : row.stopwatch_status === "finished" ? "review" : "notstarted";
  return BOARD_LABEL[col];
}
/** The rows of one report: a table on a wide window, cards on a narrow one. */
export function RowTable({ report, rows, empty }: { report: DailyReport; rows: DailyReportRow[]; empty: string }) {
  const projects = useData((d) => d.projects);
  const comments = useData((d) => d.comments);
  const cards = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const locked = report.is_locked;
  const remove = async (row: DailyReportRow) => {
    if (row.specific_work.trim() && !(await ask(`Delete row ${row.sr_no}, ${row.specific_work}?`))) return;
    act((d) => removeRow(d, report.id, row.id), "Row deleted.");
  };
  const bin = (row: DailyReportRow) => !locked && row.stopwatch_status !== "finished" && (
    <button type="button" onClick={() => void remove(row)} aria-label={`Delete row ${row.sr_no}`} title="Delete this row" className="grid place-items-center w-8 h-8 rounded-[5px] text-(--nv-faint) hover:text-(--nv-dc2626) hover:bg-(--nv-fef2f2) transition-colors cursor-pointer"><Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} /></button>
  );
  const said = (row: DailyReportRow) => { const st = status(row, cards.get(row.project_id ?? "")); return st && <Badge hue={st[1]} dot>{st[0]}</Badge>; };
  const about = (row: DailyReportRow) => comments.filter((c) => c.row_id === row.id);
  return (
    <>
      <div className="hidden @5xl:block overflow-x-auto">
        <table className={cx(L.table, "border-collapse min-w-[940px]")}>
          <colgroup><col className="w-12" /><col className="w-[15%]" /><col className="w-[13%]" /><col className="w-[21%]" /><col className="w-[13%]" /><col /><col className="w-[15%]" />{!locked && <col className="w-10" />}</colgroup>
          <thead className={L.thead}>
            <tr>
              {[["Sr."], ["Type of Work", 1], ["Sub Category", 1], ["Specific Work", 1], ["Collaborative Work"], ["Time Tracker", 1], ["Status"]].map(([label, must]) => <th key={label} className={cx(L.th, "uppercase tracking-[0.06em] !text-[11px] !px-3 first:text-center")}>{label}{must && <span className="text-(--nv-dc2626) ml-0.5" title="Required">*</span>}</th>)}
              {!locked && <th className="w-10"><span className="sr-only">Delete</span></th>}
            </tr>
          </thead>
          <tbody>
            {!rows.length && <tr><td colSpan={8} className="text-center text-[13px] text-(--nv-sub) py-10 px-4 border-t border-(--nv-border)">{empty}</td></tr>}
            {rows.map((row) => {
              const f = fields(report, row), cell = "px-1.5 py-2 align-middle border-t border-(--nv-border)", said_about = about(row), running = row.stopwatch_status === "running";
              return (
                <Fragment key={row.id}>
                  <tr className={cx("transition-colors", running ? "bg-[var(--nerve-primary-soft)] shadow-[inset_3px_0_0_0_var(--nerve-primary)]" : L.trHover)}>
                    <td className={cx(cell, "text-[12px] text-(--nv-sub) text-center tabular-nums")}>{row.sr_no}</td>
                    {[f.type, f.sub, f.work, f.people].map((x, i) => <td key={i} className={cx(cell, "!px-3 [&:has(select,input,button)]:!px-1.5")}>{x}</td>)}
                    <td className={cx(cell, "min-w-[236px]")}>{f.time}</td>
                    <td className={cx(cell, "whitespace-nowrap")}>{said(row) ?? <span className="text-[12px] text-(--nv-sub)">New row</span>}</td>
                    {!locked && <td className={cx(cell, "!px-1")}>{bin(row)}</td>}
                  </tr>
                  {said_about.length > 0 && <tr className={cx(running && "bg-[var(--nerve-primary-soft)]")}><td colSpan={8} className="px-3 pb-3 pt-0"><div className="ml-12 border-l-2 border-(--nv-border) pl-3"><CommentList comments={said_about} /></div></td></tr>}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="@5xl:hidden divide-y divide-(--nv-border) border-t border-(--nv-border)">
        {!rows.length && <p className="text-center text-[13px] text-(--nv-sub) py-10 px-4">{empty}</p>}
        {rows.map((row) => {
          const f = fields(report, row), said_about = about(row);
          return (
            <div key={row.id} className={cx("p-4 space-y-3", row.stopwatch_status === "running" && "bg-[var(--nerve-primary-soft)]")}>
              <div className="flex items-center justify-between min-h-8"><span className="flex items-center gap-2"><span className={L.eyebrow}>Row {row.sr_no}</span>{said(row)}</span>{bin(row)}</div>
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
                {([["Type of Work *", f.type], ["Sub Category *", f.sub], ["Specific Work *", f.work], ["Collaborative Work", f.people], ["Time Tracker *", f.time]] as const).map(([label, control]) => <div key={label}><p className={cx(L.eyebrow, "mb-1")}>{label}</p>{control}</div>)}
              </div>
              {said_about.length > 0 && <CommentList comments={said_about} />}
            </div>
          );
        })}
      </div>
    </>
  );
}
function fields(report: DailyReport, row: DailyReportRow) {
  const shut = report.is_locked || row.stopwatch_status === "finished";
  const type = (patch: Partial<DailyReportRow>) => act((d) => typeInRow(d, report.id, row.id, patch));
  const plain = (text: string) => <span className="text-[13px] text-(--nv-ink) break-words">{text || <span className="text-(--nv-sub)">None</span>}</span>;
  return {
    type: shut ? plain(row.type_of_work) : <TypeSelect row={row} onChange={(v) => type({ type_of_work: v })} />,
    sub: shut ? plain(row.sub_category) : <SubSelect row={row} onChange={(v) => type({ sub_category: v })} />,
    work: shut ? plain(row.specific_work) : <input value={row.specific_work} onChange={(e) => type({ specific_work: e.target.value })} placeholder="Describe the work done…" aria-label={`Specific work, row ${row.sr_no}`} title={row.specific_work || undefined} className={INPUT} />,
    people: shut ? <People ids={row.collaborative_colleagues} /> : <Colleagues value={row.collaborative_colleagues} onChange={(v) => type({ collaborative_colleagues: v })} />,
    time: <RowTimer reportId={report.id} row={row} disabled={report.is_locked} />,
  };
}
const People = ({ ids }: { ids: string[] }) => { const data = useData((d) => d); return <span className="text-[13px] text-(--nv-sub)">{ids.length ? ids.map((id) => nameOf(data, id)).join(", ") : "None"}</span>; };
function TypeSelect({ row, onChange }: { row: DailyReportRow; onChange: (v: string) => void }) {
  const cats = useData((d) => d.categories);
  return (
    <select value={row.type_of_work} onChange={(e) => onChange(e.target.value)} aria-label={`Type of work, row ${row.sr_no}`} className={SELECT}>
      <option value="">Select…</option>
      {row.type_of_work && !cats.some((c) => c.name === row.type_of_work) && <option>{row.type_of_work}</option>}
      {cats.map((c) => <option key={c.id}>{c.name}</option>)}
    </select>
  );
}
/** "Others" turns into a box to type in. */
function SubSelect({ row, onChange }: { row: DailyReportRow; onChange: (v: string) => void }) {
  const subs = useData((d) => d.categories).find((c) => c.name === row.type_of_work)?.sub_categories ?? [];
  const others = subs.find((s) => s.is_others)?.name ?? "";
  const typed = row.sub_category !== "" && (row.sub_category === others || !subs.some((s) => s.name === row.sub_category));
  const label = `Sub category, row ${row.sr_no}`;
  if (typed) return (
    <div className="flex items-center gap-1">
      <input value={row.sub_category === others ? "" : row.sub_category} onChange={(e) => onChange(e.target.value || others || "")} placeholder="Type sub category…" aria-label={label} className={INPUT} />
      {subs.length > 0 && <button type="button" onClick={() => onChange("")} aria-label="Back to the list" title="Back to the list" className="grid place-items-center w-8 h-8 shrink-0 text-(--nv-sub) hover:text-(--nv-ink)"><X className="w-3.5 h-3.5" /></button>}
    </div>
  );
  return (
    <select value={row.sub_category} onChange={(e) => onChange(e.target.value)} aria-label={label} disabled={!subs.length} className={SELECT}>
      <option value="">{row.type_of_work ? "Select…" : "Pick a type first"}</option>
      {subs.map((s) => <option key={s.id}>{s.name}</option>)}
    </select>
  );
}
