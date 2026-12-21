"use client";
import { useMemo, useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { reportHours, reportsFor } from "@/lib/demos/nerve-dept-branding";
import { type DailyReport, MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { mainWork } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { dayMonthYear, fmtHours, useData, useMe } from "../host";
import { TEXT_LINK } from "../shared/Bits";
import { ReportDialog } from "../shared/ReportDialog";
import { Badge, cx, L, SearchField, Th } from "../parts/member";

const PAGE = 10;
/** Reports of the last six months, with search and filters. */
export function ReportHistory({ onEdit }: { onEdit: () => void }) {
  const { me } = useMe();
  const data = useData((d) => d);
  const day = today();
  const [f, setF] = useState({ q: "", status: "all", month: "all" });
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const change = (patch: Partial<typeof f>) => { setF({ ...f, ...patch }); setShown(PAGE); };
  const all = useMemo(() => reportsFor(data, { userIds: [me.id], dateFrom: addDays(day, -180), dateTo: day }).sort((a, b) => b.report_date.localeCompare(a.report_date)), [data, me.id, day]);
  const months = [...new Set(all.map((r) => r.report_date.slice(0, 7)))];
  const q = f.q.trim().toLowerCase();
  const found = all.filter((r) => (f.status === "all" || (f.status === "submitted") === r.is_locked) && (f.month === "all" || r.report_date.startsWith(f.month))
    && (!q || [dayMonthYear(r.report_date), ...r.rows.flatMap((x) => [x.type_of_work, x.sub_category, x.specific_work])].join(" ").toLowerCase().includes(q)));
  const list = found.slice(0, shown);
  const summary = (r: DailyReport) => { const texts = [...new Set(r.rows.map((x) => (x.specific_work || x.sub_category).trim()).filter(Boolean))]; return texts.slice(0, 2).join(" · ") + (texts.length > 2 ? ` · ${texts.length - 2} more` : ""); };
  const state = (r: DailyReport) => <Badge hue={r.is_locked ? "green" : "amber"} className="shrink-0">{r.is_locked ? "Submitted" : "Draft"}</Badge>;
  const action = (r: DailyReport) => { const edit = r.report_date === day && !r.is_locked; return <button type="button" onClick={() => (edit ? onEdit() : setOpen(r.id))} aria-label={`${edit ? "Edit" : "View"} ${dayMonthYear(r.report_date)}`} className={cx(TEXT_LINK, "min-h-8 px-1")}>{edit ? "Edit" : "View"}</button>; };
  return (
    <div>
      <h3 className="text-[14px] font-semibold text-(--nv-ink)">Report history</h3>
      <p className={L.meta}>Search and review earlier entries</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SearchField value={f.q} onChange={(v) => change({ q: v })} placeholder="Search reports or projects" className="flex-1 min-w-[200px] @2xl:max-w-xs" />
        <select aria-label="Status" value={f.status} onChange={(e) => change({ status: e.target.value })} className={cx(L.select, "!w-auto")}><option value="all">All statuses</option><option value="submitted">Submitted</option><option value="draft">Draft</option></select>
        <select aria-label="Month" value={f.month} onChange={(e) => change({ month: e.target.value })} className={cx(L.select, "!w-auto")}><option value="all">All months</option>{months.map((m) => <option key={m} value={m}>{MONTHS[+m.slice(5) - 1]} {m.slice(0, 4)}</option>)}</select>
        <span className={cx(L.meta, "ml-auto tabular-nums")}>{found.length} {found.length === 1 ? "report" : "reports"}</span>
      </div>
      <div className={cx(L.card, "mt-3 overflow-hidden")}>
        {!found.length ? <p className="text-[13px] text-(--nv-sub) py-14 text-center">{all.length ? "No reports match these filters." : "No reports filed in the last six months."}</p> : <>
          <table className={cx(L.table, "hidden @4xl:table")}>
            <thead className={L.thead}><tr>{["Date", "Work summary", "Hours", "Status", "Action"].map((h) => <Th key={h} className="uppercase tracking-[0.06em] !text-[11px]">{h}</Th>)}</tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className={L.trHover}>
                  <td className={cx(L.td, "whitespace-nowrap font-semibold tabular-nums")}>{dayMonthYear(r.report_date)}</td>
                  <td className={L.td}><p className="font-semibold text-(--nv-ink)">{mainWork(r)}</p><p className="text-[12px] text-(--nv-sub) mt-0.5">{summary(r)}</p></td>
                  <td className={cx(L.td, "whitespace-nowrap tabular-nums")}>{fmtHours(reportHours(r))}</td>
                  <td className={L.td}>{state(r)}</td>
                  <td className={L.td}>{action(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="@4xl:hidden divide-y divide-(--nv-border)">
            {list.map((r) => (
              <li key={r.id} className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="text-[12px] text-(--nv-sub) tabular-nums">{dayMonthYear(r.report_date)}</p><p className="text-[13px] font-semibold text-(--nv-ink) mt-1">{mainWork(r)}</p><p className="text-[12px] text-(--nv-sub) mt-0.5">{summary(r)}</p></div>
                  {state(r)}
                </div>
                <div className="mt-2 flex items-center justify-between"><span className="text-[13px] text-(--nv-ink) tabular-nums">{fmtHours(reportHours(r))}</span>{action(r)}</div>
              </li>
            ))}
          </ul>
          {found.length > list.length && (
            <div className="border-t border-(--nv-border) px-4 py-3 text-center">
              <button type="button" onClick={() => setShown(shown + PAGE)} className={cx(TEXT_LINK, "min-h-8")}>Show {Math.min(PAGE, found.length - list.length)} more <span className="text-(--nv-sub) font-normal">· {list.length} of {found.length}</span></button>
            </div>
          )}
        </>}
      </div>
      {open && <ReportDialog reportId={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
