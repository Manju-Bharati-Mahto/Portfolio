"use client";
import { useMemo, useState } from "react";
import { BarChart2, Plus } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { dayReport } from "@/lib/demos/nerve-dept-branding";
import { activity, monthEnd, type Period, tenth } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { say } from "../../../main/store";
import { dayMonth, fmtHours, useData, useMe } from "../host";
import { Bars } from "../shared/Bars";
import { ReportDialog } from "../shared/ReportDialog";
import { Card, cx, EmptyState, L, Segmented } from "../parts/member";

const RANGES = [{ id: "week", label: "Week" }, { id: "month", label: "Month" }, { id: "year", label: "Year" }, { id: "custom", label: "Custom" }] satisfies { id: Period; label: string }[];
export function WorkActivity({ onOpen }: { onOpen: () => void }) {
  const { me } = useMe();
  const data = useData((d) => d);
  const day = today();
  const [period, setPeriod] = useState<Period>("week");
  const [custom, setCustom] = useState({ from: addDays(day, -13), to: day });
  const [report, setReport] = useState<string | null>(null);
  const bars = useMemo(() => activity(data, me.id, period, day, custom), [data, me.id, period, day, custom]);
  const total = bars.reduce((n, b) => n + b.hours, 0), worked = bars.filter((b) => b.hours > 0).length;
  const blank = !data.reports.some((r) => r.user_id === me.id && (r.is_locked || r.rows.length));
  const open = (date: string) => {
    if (period === "year") { setCustom({ from: date, to: monthEnd(date) < day ? monthEnd(date) : day }); if (date <= day) setPeriod("custom"); return; }
    const r = dayReport(data, me.id, date);
    if (r) setReport(r.id);
    else say(`No report for ${dayMonth(date)}.`);
  };
  return (
    <Card title="Work Activity" bodyClassName="flex flex-col flex-1" className="[&>div:first-child]:flex-wrap"
      action={<>
        <span className="hidden @6xl:inline-flex items-center h-8 px-3 rounded-[6px] text-[12px] font-medium whitespace-nowrap border border-(--nv-border) text-(--nv-body)">Avg {fmtHours(worked ? total / worked : 0)}</span>
        <Segmented<Period> className="flex-wrap" value={period} onChange={setPeriod} options={RANGES} />
      </>}>
      {blank ? (
        <EmptyState icon={BarChart2} title="Nothing logged yet" body="Add a report each day to log your presence. Every submitted day builds this chart, counts toward your monthly hours, and shows your team what you worked on."
          action={<button type="button" onClick={onOpen} className={cx(L.btn, L.btnPrimary, L.btnSm)}><Plus className="w-4 h-4" strokeWidth={1.75} /> Add today&rsquo;s report</button>} />
      ) : <>
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <span className={L.figure}>{tenth(total)}<span className="text-[16px] text-(--nv-sub) font-medium ml-1 tracking-normal">hr</span></span>
          <div className="flex items-center gap-4 text-[12px] text-(--nv-sub)">
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[var(--nerve-primary)]" /> Total hours</span>
            {period === "week" && <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-(--nv-raised) border border-(--nv-border)" /> Holiday</span>}
          </div>
        </div>
        {period === "custom" && (
          <div className="mt-3 flex items-center flex-wrap gap-2 rounded-[6px] border border-(--nv-border) bg-(--nv-canvas) p-2">
            <label className={cx(L.meta, "flex items-center gap-2")}>From<input type="date" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={cx(L.input, "h-8 !w-auto text-[12px]")} /></label>
            <label className={cx(L.meta, "flex items-center gap-2")}>To<input type="date" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={cx(L.input, "h-8 !w-auto text-[12px]")} /></label>
          </div>
        )}
        <div className="mt-10 flex-1">
          {bars.length ? <Bars items={bars.map((b) => ({ key: b.date, label: b.label, value: b.hours, off: b.holiday, tip: `${period === "year" ? b.label : dayMonth(b.date)}: ${b.holiday ? "Holiday" : `${b.hours} hr${b.filed ? ", filed" : ""}`}` }))} focus={(bars.find((b) => b.now && b.hours > 0) ?? bars.reduce((a, b) => (b.hours > a.hours ? b : a))).date} onPick={open} />
            : <p className="py-16 text-center text-[13px] text-(--nv-sub)">Choose a start and an end date.</p>}
        </div>
      </>}
      {report && <ReportDialog reportId={report} onClose={() => setReport(null)} />}
    </Card>
  );
}
