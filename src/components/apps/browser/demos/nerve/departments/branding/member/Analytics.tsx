"use client";
import { Fragment, useMemo, useState } from "react";
import { BarChart2, ChevronDown, TrendingUp } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { analyticsFor } from "@/lib/demos/nerve-dept-branding";
import { monthStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { fmtHours, useData, useMe } from "../host";
import { CATEGORY_COLORS, TEXT_LINK } from "../shared/Bits";
import { Waffle } from "../shared/Waffle";
import { Card, cx, EmptyState, L, Segmented, Th } from "../parts/member";
import { Collaboration } from "./Collaboration";

type Span = "week" | "month" | "3months" | "custom";
export default function Analytics() {
  const { me } = useMe();
  const data = useData((d) => d);
  const day = today();
  const [span, setSpan] = useState<Span>("month");
  const [custom, setCustom] = useState({ from: monthStart(day), to: day });
  const [open, setOpen] = useState<string[]>([]);
  const from = span === "week" ? addDays(day, -6) : span === "month" ? monthStart(day) : span === "3months" ? addDays(day, -91) : custom.from, to = span === "custom" ? custom.to : day;
  const a = useMemo(() => analyticsFor(data, me.id, from, to), [data, me.id, from, to]);
  const pie = Object.entries(a.typeHours).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  const groups = Object.entries(a.subCatHours).map(([cat, subs]) => ({ cat, hours: a.typeHours[cat] ?? 0, projects: a.typeProjects[cat] ?? 0, subs: Object.entries(subs).map(([sub, hours]) => ({ sub, hours, projects: a.subCatProjects[cat]?.[sub] ?? 0 })).sort((x, y) => y.hours - x.hours) })).sort((x, y) => y.hours - x.hours);
  const total = groups.reduce((n, g) => n + g.hours, 0);
  const toggle = (cat: string) => setOpen(open.includes(cat) ? open.filter((c) => c !== cat) : [...open, cat]);
  return (
    <div className="space-y-4">
      <div className={cx(L.card, L.cardPad, "flex items-center gap-3 flex-wrap")}>
        <Segmented<Span> className="flex-wrap" value={span} onChange={setSpan} options={[{ id: "week", label: "This Week" }, { id: "month", label: "This Month" }, { id: "3months", label: "Last 3 Months" }, { id: "custom", label: "Custom" }]} />
        {span === "custom" && (
          <div className="flex items-center gap-2 flex-wrap">
            <input type="date" aria-label="From" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={cx(L.input, "h-8 !w-auto text-[12px]")} /><span className={L.meta}>to</span>
            <input type="date" aria-label="To" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={cx(L.input, "h-8 !w-auto text-[12px]")} />
          </div>
        )}
        <span className={cx(L.meta, "@3xl:ml-auto tabular-nums")}>{fmtHours(total)} in {a.totalReports} {a.totalReports === 1 ? "report" : "reports"}</span>
      </div>
      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4">
        <div className={cx(L.card, L.cardPad)}>{pie.length ? <Waffle data={pie} /> : <><h3 className={L.cardTitle}>Time Distribution</h3><EmptyState icon={BarChart2} title="No hours logged in this period" body="Submit daily reports and each work type will claim its share of these squares." /></>}</div>
        <div className={cx(L.card, L.cardPad)}><Collaboration /></div>
        <Card className="@5xl:col-span-2" padded={false} icon={TrendingUp} title="Category Breakdown"
          action={groups.length > 0 && <button type="button" onClick={() => setOpen(open.length === groups.length ? [] : groups.map((g) => g.cat))} className={cx(TEXT_LINK, "min-h-8")}>{open.length === groups.length ? "Collapse all" : "Expand all"}</button>}>
          {!groups.length ? <EmptyState icon={TrendingUp} title="No categories to break down yet" body="Your reports are grouped here by type of work and sub-category once you start logging." /> : (
            <div className="overflow-x-auto">
              <table className={cx(L.table, "min-w-[560px]")}>
                <thead className={L.thead}><tr><Th>Category</Th><Th align="right" className="w-24">Hours</Th><Th align="right" className="w-44">Share</Th><Th align="right" className="w-24">Finished</Th></tr></thead>
                <tbody>
                  {groups.map((g, i) => {
                    const colour = CATEGORY_COLORS[i % CATEGORY_COLORS.length], share = total ? (g.hours / total) * 100 : 0, isOpen = open.includes(g.cat);
                    return (
                      <Fragment key={g.cat}>
                        <tr className={L.trHover}>
                          <td className={L.td}>
                            <button type="button" aria-expanded={isOpen} onClick={() => toggle(g.cat)} className="flex items-center gap-2 min-w-0 w-full text-left cursor-pointer">
                              <ChevronDown className={cx("w-3.5 h-3.5 shrink-0 text-(--nv-faint) transition-transform duration-200", !isOpen && "-rotate-90")} strokeWidth={1.75} /><span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: colour }} />
                              <span className="font-semibold text-(--nv-ink) truncate">{g.cat}</span><span className="text-[11px] font-medium text-(--nv-sub) shrink-0 tabular-nums">{g.subs.length}</span>
                            </button>
                          </td>
                          <td className={cx(L.td, "text-right font-semibold tabular-nums")}>{fmtHours(g.hours)}</td>
                          <td className={L.td}><span className="flex items-center justify-end gap-2"><span className="h-1.5 w-20 rounded-full bg-(--nv-raised) overflow-hidden shrink-0"><span className="block h-full rounded-full" style={{ width: `${Math.max(share, 2)}%`, background: colour }} /></span><span className="text-[12px] font-medium text-(--nv-sub) tabular-nums w-9 text-right">{Math.round(share)}%</span></span></td>
                          <td className={cx(L.td, "text-right font-semibold tabular-nums")}>{g.projects}</td>
                        </tr>
                        {isOpen && g.subs.map((s) => (
                          <tr key={s.sub} className={cx(L.trHover, "bg-(--nv-canvas)/60")}>
                            <td className={cx(L.td, "!py-2 !pl-[34px]")}><span className="block border-l border-(--nv-border) pl-3 text-(--nv-body) truncate">{s.sub}</span></td>
                            <td className={cx(L.td, "!py-2 text-right !text-(--nv-body) tabular-nums")}>{fmtHours(s.hours)}</td>
                            <td className={cx(L.td, "!py-2 text-right text-[12px] !text-(--nv-sub) tabular-nums")}>{g.hours ? Math.round((s.hours / g.hours) * 100) : 0}% of {g.cat}</td>
                            <td className={cx(L.td, "!py-2 text-right !text-(--nv-sub) tabular-nums")}>{s.projects}</td>
                          </tr>
                        ))}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
