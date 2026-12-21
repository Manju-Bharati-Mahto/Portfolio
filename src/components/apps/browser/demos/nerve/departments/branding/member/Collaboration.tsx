"use client";
import { useMemo, useState } from "react";
import { Users } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { analyticsFor } from "@/lib/demos/nerve-dept-branding";
import { monthStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { fmtHours, useData, useMe } from "../host";
import { Bars } from "../shared/Bars";
import { cx, L, Segmented } from "../parts/member";

type Range = "day" | "week" | "month" | "custom";
const RANGES = [{ id: "day", label: "Day" }, { id: "week", label: "Week" }, { id: "month", label: "Month" }, { id: "custom", label: "Custom" }] satisfies { id: Range; label: string }[];
/** Who shared the work, and for how long. */
export function Collaboration() {
  const { me } = useMe();
  const data = useData((d) => d);
  const day = today();
  const [range, setRange] = useState<Range>("month");
  const [custom, setCustom] = useState({ from: addDays(day, -30), to: day });
  const from = range === "day" ? day : range === "week" ? addDays(day, -6) : range === "month" ? monthStart(day) : custom.from, to = range === "custom" ? custom.to : day;
  const rows = useMemo(() => Object.entries(analyticsFor(data, me.id, from, to).collaboratorMap).map(([name, v]) => ({ name, ...v })).filter((r) => r.hours > 0).sort((a, b) => b.hours - a.hours), [data, me.id, from, to]);
  const total = rows.reduce((n, r) => n + r.hours, 0), period = { day: "today", week: "in the last 7 days", month: "this month", custom: "in this range" }[range];
  return (
    <div className="h-full flex flex-col">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <h3 className={L.cardTitle}><Users className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} /> Collaboration</h3>
        <Segmented<Range> className="flex-wrap" value={range} onChange={setRange} options={RANGES} />
      </div>
      {range === "custom" && (
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <input type="date" aria-label="From" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={cx(L.input, "h-8 !w-auto text-[12px]")} /><span className={L.meta}>to</span>
          <input type="date" aria-label="To" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={cx(L.input, "h-8 !w-auto text-[12px]")} />
        </div>
      )}
      <p className={cx(L.meta, "mt-1 mb-4")}><b className="font-semibold text-(--nv-ink)">{fmtHours(total)}</b> of shared work {period}{rows.length > 0 && ` · ${rows.length} ${rows.length === 1 ? "colleague" : "colleagues"}`}</p>
      {!rows.length ? <p className="flex-1 grid place-items-center text-[13px] text-(--nv-sub) py-10">No collaboration {period}.</p>
        : <div className="mt-auto"><Bars top height={230} items={rows.slice(0, 8).map((r) => ({ key: r.name, label: r.name, value: r.hours, tip: `${r.name}: ${fmtHours(r.hours)}, ${r.count} ${r.count === 1 ? "entry" : "entries"}, ${Math.max(1, Math.round((r.hours / total) * 100))}% of shared work` }))} format={fmtHours} /></div>}
    </div>
  );
}
