"use client";
import { AlertCircle, FileText, Lock } from "lucide-react";
import { nameOf, rowHours, rowSeconds } from "@/lib/demos/nerve-dept-branding";
import { elapsedToTimeTaken } from "@/lib/demos/nerve-dept-branding-types";
import { earlierSeconds, hoursNow } from "@/lib/demos/nerve-dept-branding-views";
import { dayClock, fmtHours, longDay, useData, useMe, useNow } from "../host";
import { cx, EmptyState, L, Modal, StatusText, Th } from "../parts/member";
import { RowStatus } from "./Bits";

/** One day's report, to read. */
export function ReportDialog({ reportId, onClose }: { reportId: string; onClose: () => void }) {
  const data = useData((d) => d);
  const { me } = useMe();
  const now = useNow(1000);
  const r = data.reports.find((x) => x.id === reportId);
  if (!r) return null;
  return (
    <Modal size="lg" onClose={onClose} title={<>{r.user_id === me.id ? "Report" : nameOf(data, r.user_id)}: {longDay(r.report_date)}</>}
      subtitle={<span className="inline-flex items-center gap-1.5 flex-wrap">
        <StatusText icon={r.is_locked ? Lock : AlertCircle} hue={r.is_locked ? "green" : "amber"} className="!text-[12px]">{r.is_locked ? "Submitted" : "Draft"}</StatusText>
        {r.submitted_at && <><span className="text-(--nv-line-strong)">·</span><span>on {dayClock(r.submitted_at)}</span></>}
        <span className="text-(--nv-line-strong)">·</span>Total: <span className="font-semibold text-(--nv-ink)">{fmtHours(hoursNow(r, now))}</span>
      </span>}>
      {!r.rows.length ? <EmptyState compact icon={FileText} title="No entries in this report." /> : (
        <div className="overflow-x-auto -mx-5">
          <table className={cx(L.table, "min-w-[560px]")}>
            <thead className={L.thead}><tr><th className={cx(L.th, "w-8 !px-5")}>#</th><Th>Type of work</Th><Th>Specific work</Th><Th>Status</Th><Th className="!pr-5">Time</Th></tr></thead>
            <tbody>
              {r.rows.map((row) => {
                const before = row.carried_over_from_row_id ? earlierSeconds(data, r.user_id, row) : 0, seconds = rowSeconds(row, now) || Math.round(rowHours(row) * 3600);
                return (
                  <tr key={row.id} className={L.trHover}>
                    <td className={cx(L.td, "!px-5 !text-(--nv-faint) !align-top")}>{row.sr_no}</td>
                    <td className={cx(L.td, "!align-top")}>{row.type_of_work || "Not chosen"}{row.sub_category && <span className="block text-[12px] text-(--nv-sub)">{row.sub_category}</span>}</td>
                    <td className={cx(L.td, "!text-(--nv-body) !align-top")}>{row.specific_work}{row.collaborative_colleagues.length > 0 && <span className="block text-[12px] text-(--nv-sub)">with {row.collaborative_colleagues.map((id) => nameOf(data, id)).join(", ")}</span>}</td>
                    <td className={cx(L.td, "!align-top")}><RowStatus status={row.stopwatch_status} lastPausedAt={row.last_paused_at} />{row.carried_over_from_row_id && <div className="text-[11px] text-(--nv-sub) mt-0.5">Continued from a previous day</div>}</td>
                    <td className={cx(L.td, "!pr-5 font-medium whitespace-nowrap !align-top tabular-nums")}>
                      {seconds ? elapsedToTimeTaken(seconds) : <span className="text-[12px] font-normal text-(--nv-sub)">{before ? "No new work this day" : "Not timed"}</span>}
                      {before > 0 && <span className="block text-[11px] text-(--nv-sub) font-normal">{elapsedToTimeTaken(before + seconds)} in all</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
