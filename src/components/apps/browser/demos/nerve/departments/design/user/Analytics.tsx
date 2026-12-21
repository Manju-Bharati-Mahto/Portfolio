"use client";
import { useState } from "react";
import { Info, Sparkles, TrendingUp, Users } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { analyse, inRange, insights, monthStart, round1 } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { cx } from "../../../main/ui";
import { Pond } from "../art";
import { C, Choice, FromTo, PIE_COLORS, useData, useMe, useNames } from "../bits";
import { Capsules, Ring } from "../charts";

type Period = "week" | "month" | "3months" | "custom";
const head = "mb-4 flex items-center gap-2 text-sm font-extrabold text-(--bp-700)";

export default function Analytics() {
  const me = useMe();
  const { name } = useNames();
  const reports = useData((d) => d.reports);
  const [period, setPeriod] = useState<Period>("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const now = today();
  const range = period === "week" ? [addDays(now, -6), now] : period === "month" ? [monthStart(now), now] : period === "3months" ? [addDays(now, -90), now] : [from, to];
  const ready = !!range[0] && !!range[1];
  const a = analyse(ready ? inRange(reports, range[0], range[1], me.id) : []);
  const pie = Object.entries(a.typeHours).filter(([, v]) => v > 0).map(([n, value]) => ({ name: n, value })).sort((x, y) => y.value - x.value);
  const mates = Object.entries(a.collaborators).sort((x, y) => y[1].hours - x[1].hours).slice(0, 8);
  return (
    <div className="space-y-5 animate-fade-in">
      <div><h1 className={C.h1}>Analytics</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)">Track your work hours and collaboration patterns.</p></div>
      <div className={cx(C.card, "flex flex-wrap items-center gap-2 p-4")}><Choice label="Period" value={period} onChange={setPeriod} options={[["week", "This Week"], ["month", "This Month"], ["3months", "Last 3 Months"], ["custom", "Custom"]]} />{period === "custom" && <FromTo from={from} to={to} setFrom={setFrom} setTo={setTo} />}</div>
      {!ready ? <p className={C.empty}>Pick a start and an end date to see your numbers.</p> : (
        <div className="grid grid-cols-1 gap-5 @5xl:grid-cols-2">
          <section className={cx(C.card, "p-5")}><h2 className={head}>Time Distribution</h2>{pie.length ? <Ring data={pie} colors={PIE_COLORS} /> : <p className={C.empty}>No data for this period.</p>}</section>
          <section className="relative overflow-hidden rounded-2xl border border-gray-100 p-5">
            <Pond /><div aria-hidden="true" className="absolute inset-0 bg-(--nv-surface)/50" />
            <div className="relative">
              <h2 className={head}><Users className="h-4 w-4" /> Collaboration Hours</h2>
              {mates.length ? <Capsules pill label="Hours with each colleague" unit="h" height={180} max={Math.ceil(Math.max(...mates.map(([, v]) => v.hours)))} bars={mates.map(([id, v], i) => ({ id, label: name(id).split(" ")[0], value: v.hours, color: PIE_COLORS[i % 8], rest: "transparent", text: `${name(id)}: ${round1(v.hours)} hours`, tip: <><span className="block font-bold text-(--bp-700)">{name(id)}</span><span className="font-semibold text-gray-600">{round1(v.hours)} hrs in {v.count} {v.count === 1 ? "entry" : "entries"}</span></> }))} /> : <p className={C.empty}>No collaboration data.</p>}
            </div>
          </section>
          {pie.length > 0 && (
            <section className={cx(C.card, "min-w-0 p-5 @5xl:col-span-2")}>
              <h2 className={head}><TrendingUp className="h-4 w-4" /> Category Breakdown</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead><tr className="border-b border-gray-100 text-xs text-(--bp-700)"><th className="pb-2 pr-4">Category</th><th className="pb-2 pr-4">Sub-category</th><th className="pb-2 pr-4 text-right">Hours</th><th className="pb-2 text-right">Finished work</th></tr></thead>
                  <tbody>
                    {pie.flatMap(({ name: cat }) => Object.entries(a.subCatHours[cat]).sort((x, y) => y[1] - x[1]).map(([sub, h], i) => (
                      <tr key={`${cat} ${sub}`} className="border-b border-gray-100 last:border-0"><td className="py-2 pr-4 text-gray-800">{i === 0 ? cat : <span className="sr-only">{cat}</span>}</td><td className="py-2 pr-4 text-gray-600">{sub || "Not set"}</td><td className="py-2 pr-4 text-right font-semibold tabular-nums text-green-800">{round1(h)}h</td><td className="py-2 text-right font-semibold tabular-nums text-(--bp-700)">{a.subCatProjects[cat]?.[sub] ?? 0}</td></tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          <section className={cx(C.card, "p-5 @5xl:col-span-2")}>
            <h2 className={head}><Sparkles className="h-4 w-4" /> AI-Based Insights</h2>
            <div className="space-y-2">{insights(a, period === "month").map((s) => <p key={s} className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-gray-700"><Info className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />{s}</p>)}</div>
            <p className="mt-3 text-xs text-gray-500">In this demo the insights come from simple rules over your reports, not from an AI service.</p>
          </section>
        </div>
      )}
    </div>
  );
}
