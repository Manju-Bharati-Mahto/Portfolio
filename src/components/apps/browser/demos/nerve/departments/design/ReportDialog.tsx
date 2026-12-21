"use client";
/** One day's report, as its owner and the admin both see it. */
import { AlertCircle, Lock } from "lucide-react";
import { elapsedToTimeTaken, hoursOf, round1, type DailyReport, type Person, type ReportRow } from "@/lib/demos/nerve-dept-design";
import { C, Dialog, StatusBadge, clock, longDay, shortDay, useNames } from "./bits";

/** Someone who typed a duration instead of using the timer has no tracked seconds. */
export const rowTime = (row: ReportRow) => (row.elapsed_seconds ? elapsedToTimeTaken(row.elapsed_seconds) : row.time_taken || (row.carried_over_from_row_id ? "No new work" : "0s"));

export function ReportTable({ rows }: { rows: ReportRow[] }) {
  const { name } = useNames();
  if (!rows.length) return <p className={C.empty}>No entries in this report.</p>;
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead><tr className="border-b border-gray-100 text-xs text-(--bp-700)">{["Sr", "Type of work", "Project", "Status", "Time that day", "Collaborators"].map((h) => <th key={h} className="pb-2 pr-3 font-bold">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-gray-100 align-top last:border-0">
              <td className="py-2.5 pr-3 text-gray-500">{row.sr_no}</td>
              <td className="py-2.5 pr-3 text-gray-700">{row.type_of_work}<span className="block text-xs text-gray-500">{row.sub_category}</span></td>
              <td className="py-2.5 pr-3 text-gray-700">{row.specific_work}{row.carried_over_from_row_id && <span className="block text-[11px] text-gray-500">Continued from a previous day</span>}</td>
              <td className="py-2.5 pr-3"><StatusBadge status={row.stopwatch_status} at={row.last_paused_at} /></td>
              <td className="whitespace-nowrap py-2.5 pr-3 font-semibold text-(--bp-700)">{rowTime(row)}</td>
              <td className="py-2.5 text-xs text-gray-600">{row.collaborative_colleagues.map((id) => name(id)).join(", ") || "None"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ReportDialog({ report, who, onClose }: { report: DailyReport; who?: Person; onClose: () => void }) {
  return (
    <Dialog width="max-w-3xl" onClose={onClose} title={`${who ? `${who.full_name}, ` : "Report, "}${longDay(report.report_date)}`}
      sub={<span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">{report.is_locked
        ? <span className="inline-flex items-center gap-1 text-green-700"><Lock className="h-3 w-3" /> Submitted{report.submitted_at && ` on ${shortDay(report.report_date)} at ${clock(report.submitted_at)}`}</span>
        : <span className="inline-flex items-center gap-1 text-amber-700"><AlertCircle className="h-3 w-3" /> Draft</span>}<span>{round1(hoursOf(report.rows))} hrs that day</span></span>}>
      <ReportTable rows={report.rows} />
    </Dialog>
  );
}
