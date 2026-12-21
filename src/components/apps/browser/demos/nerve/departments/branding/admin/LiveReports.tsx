"use client";
import { Fragment, useState } from "react";
import { CalendarDays, ChevronDown, ChevronUp, Clock, Radio } from "lucide-react";
import { dayReport, rowHours, rowSeconds } from "@/lib/demos/nerve-dept-branding";
import { type DailyReport, elapsedToTimeTaken, type Person } from "@/lib/demos/nerve-dept-branding-types";
import { hoursNow } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { fmtHours, shortDay, useData, useNow } from "../host";
import { RowStatus } from "../shared/Bits";
import { CommentThread } from "../shared/Comments";
import { Avatar, CardHead, cx, DS, EmptyState, StatusPill, type Tone } from "../parts/admin";

/** What each person has in their report for a day, as they type it, with feedback on any row. */
const STATUS = (r: DailyReport | undefined): [string, Tone] => (!r || !r.rows.length ? ["Not started", "neutral"] : r.is_locked ? ["Submitted", "success"] : ["In progress", "warning"]);

export function LiveReports({ people }: { people: Person[] }) {
  const data = useData((d) => d);
  const now = useNow(15000);
  const [day, setDay] = useState(today);
  const [open, setOpen] = useState<string | null>(null);
  const reportOf = (id: string) => dayReport(data, id, day);
  const filed = people.filter((u) => reportOf(u.id)?.is_locked).length;
  const doing = (r: DailyReport | undefined) => {
    if (!r?.rows.length) return "No report for this date";
    const last = r.rows.find((x) => x.stopwatch_status === "running") ?? r.rows[r.rows.length - 1];
    return `${r.rows.length} ${r.rows.length === 1 ? "entry" : "entries"} · ${last.specific_work || last.type_of_work || "Untitled entry"}`;
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <label className="flex items-center gap-2 bg-(--nv-surface) border border-(--nv-border) rounded-[6px] px-3 h-10"><CalendarDays className="w-4 h-4 shrink-0 text-(--nv-faint)" /><span className="sr-only">Date</span>
          <input type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value || today())} className="text-sm font-semibold text-(--nv-ink) bg-transparent outline-hidden cursor-pointer" /></label>
        {day === today() && <span className="inline-flex items-center gap-2 text-[12px] font-semibold h-8 px-3 rounded-full bg-(--nv-ecfdf5) text-(--nv-047857)"><span className="w-2 h-2 rounded-full bg-(--nv-10b981)" />Live · changes show as they happen</span>}
      </div>
      {!people.length ? <div className={DS.card}><EmptyState icon={Radio} title="No members assigned to you yet." /></div> : (
        <div className={cx(DS.card, "p-4")}>
          <CardHead title="Team roster" subtitle={`Reports for ${shortDay(day)}`} action={<span className={DS.chip}>{people.length} {people.length === 1 ? "member" : "members"}</span>} className="mb-4" />
          <div className="overflow-x-auto">
            <table className={cx(DS.tableSoft, "table-fixed @2xl:min-w-[520px] @max-2xl:[&_td]:px-2 @max-2xl:[&_th]:px-2")}>
              <thead><tr><th className={DS.thSoft}>Colleague</th><th className={cx(DS.thSoft, "w-[40%] @max-2xl:hidden")}>Activity</th><th className={cx(DS.thSoft, "w-24 @max-2xl:w-16 text-center")}>Hours</th><th className={cx(DS.thSoft, "w-32 @max-2xl:w-[104px] text-right")}>Status</th></tr></thead>
              <tbody>
                {people.map((m) => {
                  const r = reportOf(m.id), [label, tone] = STATUS(r), on = open === m.id, hours = hoursNow(r, now);
                  return (
                    <Fragment key={m.id}>
                      <tr onClick={() => setOpen(on ? null : m.id)} className={cx(DS.trSoftEven, "cursor-pointer", on && "!bg-[var(--nerve-primary-soft)]")}>
                        <td className={DS.tdSoft}>
                          <button type="button" aria-expanded={on} className="flex items-center gap-2 max-w-full min-h-8 font-semibold text-left cursor-pointer"><Avatar url={m.avatar_url} name={m.full_name} size="xs" /><span className="truncate">{m.full_name}</span>{on ? <ChevronUp className="w-3.5 h-3.5 text-(--nv-faint) shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-(--nv-faint) shrink-0" />}</button>
                        </td>
                        <td className={cx(DS.tdSoft, "text-(--nv-sub) truncate @max-2xl:hidden")}>{doing(r)}</td>
                        <td className={cx(DS.tdSoft, "text-center font-semibold tabular-nums whitespace-nowrap")}>{hours > 0 ? fmtHours(hours) : "None"}</td>
                        <td className={cx(DS.tdSoft, "text-right whitespace-nowrap")}><StatusPill tone={tone}>{label}</StatusPill></td>
                      </tr>
                      {on && (
                        <tr><td colSpan={4} className="pt-0.5 pb-2">
                          {!r?.rows.length ? <div className={DS.card}><EmptyState compact icon={Clock} title="No entries for this date." /></div> : (
                            <div className={cx(DS.card, "overflow-x-auto")}>
                              <table className={cx(DS.table, "min-w-[720px]")}>
                                <thead className={DS.thead}><tr><th className={cx(DS.th, "w-8")}>#</th><th className={DS.th}>Type</th><th className={DS.th}>Specific work</th><th className={DS.th}>Status</th><th className={DS.th}>Today</th><th className={DS.th}>Comments</th></tr></thead>
                                <tbody className={DS.tbody}>
                                  {r.rows.map((row) => (
                                    <tr key={row.id}>
                                      <td className={cx(DS.td, "text-(--nv-faint) tabular-nums")}>{row.sr_no}</td>
                                      <td className={DS.td}><span className="font-semibold">{row.type_of_work || "Not chosen"}</span>{row.sub_category && <span className="text-[12px] text-(--nv-sub) block">{row.sub_category}</span>}</td>
                                      <td className={cx(DS.td, "text-(--nv-body)")}>{row.specific_work || "Not written yet"}</td>
                                      <td className={DS.td}><RowStatus status={row.stopwatch_status} lastPausedAt={row.last_paused_at} /></td>
                                      <td className={cx(DS.td, "font-semibold tabular-nums whitespace-nowrap")}>{elapsedToTimeTaken(rowSeconds(row, now) || Math.round(rowHours(row) * 3600))}</td>
                                      <td className={cx(DS.td, "min-w-[260px]")}><CommentThread rowId={row.id} /></td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td></tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 pt-2 border-t border-(--nv-border) text-[12px] text-(--nv-sub) text-center">{people.length} {people.length === 1 ? "member" : "members"} · {filed} submitted</p>
        </div>
      )}
    </div>
  );
}
