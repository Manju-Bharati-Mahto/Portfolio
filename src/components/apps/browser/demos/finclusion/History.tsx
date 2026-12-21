"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { dayMonth, pastMonths, short, type MonthSpend, type Share, type Transaction } from "@/lib/demos/finclusion";
import { useSize } from "@/lib/useSize";
import { today } from "../session";
import { Icon, type IconName } from "./parts";
import { useFin } from "./store";

type Tab = "trends" | "categories" | "details";
const PER_PAGE = 5;
const panel = "rounded-lg bg-neutral-900";

const Bar = ({ percent, color, className }: { percent: number; color: string; className: string }) => <div className={cn("w-full overflow-hidden rounded-full", className)}><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${percent}%`, backgroundColor: color }} /></div>;
const Empty = ({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) => <div className={cn(panel, "p-12 text-center")}><Icon name={icon} width={1.5} className="mx-auto mb-4 h-16 w-16 text-gray-600" /><h3 className="mb-2 text-xl font-medium text-white">{title}</h3><div className="text-gray-400">{children}</div></div>;

/** The six-month line. Pointing at a month reads it out, and choosing it opens that month's categories. */
function Trend({ months, onPick }: { months: MonthSpend[]; onPick: (i: number) => void }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const fill = useId();
  const [w, h] = [size?.w ?? 900, size?.h ?? 300];
  const [left, right, top, bottom] = [64, 24, 44, 34];
  const peak = Math.max(...months.map((m) => m.total), 1);
  const unit = 10 ** Math.floor(Math.log10(peak / 4));
  const tick = [1, 2, 2.5, 3, 4, 5, 10].map((m) => m * unit).find((s) => s * 4 >= peak)!;
  const x = (i: number) => left + (i / (months.length - 1)) * (w - left - right);
  const y = (v: number) => top + (1 - v / (tick * 4)) * (h - top - bottom);
  const pts = months.map((m, i) => [x(i), y(m.total)]);
  const line = pts.map(([px, py], i) => (i ? `C${(pts[i - 1][0] + px) / 2} ${pts[i - 1][1]} ${(pts[i - 1][0] + px) / 2} ${py} ${px} ${py}` : `M${px} ${py}`)).join("");
  const change = at ? (months[at].total / (months[at - 1].total || 1) - 1) * 100 : 0;
  return (
    <div ref={ref} className="relative mt-6 h-72 overflow-hidden rounded-2xl border border-white/5 bg-[#111]">
      <svg width={w} height={h} className="block" aria-hidden="true">
        <defs><linearGradient id={fill} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00BF63" stopOpacity=".5" /><stop offset=".6" stopColor="#00BF63" stopOpacity=".15" /><stop offset="1" stopColor="#00BF63" stopOpacity=".02" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><path d={`M${left} ${y(i * tick)}H${w - right}`} stroke="#fff" strokeOpacity=".05" /><text x={left - 10} y={y(i * tick) + 4} textAnchor="end" fontSize="12" fill="#aaa">₹{short(i * tick)}</text></g>)}
        {months.map((m, i) => <g key={m.month}><path d={`M${x(i)} ${top}V${h - bottom}`} stroke="#fff" strokeOpacity={at === i ? ".25" : ".05"} /><text x={x(i)} y={h - 12} textAnchor="middle" fontSize="12" fill="#aaa">{m.name}</text></g>)}
        <path d={`${line}L${x(months.length - 1)} ${y(0)}L${left} ${y(0)}Z`} fill={`url(#${fill})`} />
        <path d={line} fill="none" stroke="#00BF63" strokeWidth="2" />
        {pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={at === i ? 8 : i === pts.length - 1 ? 7 : 5} fill={at === i ? "#fff" : "#00BF63"} stroke={at === i ? "#00BF63" : i === pts.length - 1 ? "#fff" : "#111"} strokeWidth={at === i ? 3 : 2} />)}
      </svg>
      <div className="absolute inset-y-0 flex" style={{ left: left - (w - left - right) / (months.length - 1) / 2, right: right - (w - left - right) / (months.length - 1) / 2 }}>
        {months.map((m, i) => <button key={m.month} className="flex-1" aria-label={`${m.name}: ₹${m.total.toLocaleString("en-IN")}. Show its categories.`} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => onPick(i)} />)}
      </div>
      <div className="pointer-events-none absolute right-2 top-2 flex items-center rounded-md bg-black/40 px-2 py-1 text-xs text-gray-300"><span className="mr-1 h-2 w-2 rounded-full bg-emerald-500" />Monthly expense trend</div>
      {at !== null && (
        <div className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-[#333] bg-[#111]/90 p-3" style={{ top: 12, ...(x(at) > w / 2 ? { right: w - x(at) + 14 } : { left: x(at) + 14 }) }}>
          <p className="text-sm font-bold text-white">{months[at].name}</p>
          <p className="text-sm text-white">₹{short(months[at].total)}</p>
          {at > 0 && <p className={cn("text-xs", change >= 0 ? "text-[#f87171]" : "text-[#4ade80]")}>{change >= 0 ? "↑" : "↓"} {Math.abs(change).toFixed(1)}% from previous month</p>}
        </div>
      )}
    </div>
  );
}

function MonthCard({ month, before }: { month: MonthSpend; before?: MonthSpend }) {
  const [all, setAll] = useState(false);
  const up = before && month.total >= before.total;
  const more = "w-full rounded py-1.5 text-center text-xs text-gray-400 transition-colors hover:bg-neutral-800";
  return (
    <div className={cn(panel, "p-5")}>
      <div className="mb-4 flex items-center justify-between">
        <h4 className="text-lg font-medium text-white">{month.name}</h4>
        <div className="flex flex-col items-end"><span className="text-xl font-bold text-emerald-500">₹{short(month.total)}</span>{before && before.total > 0 && <span className={cn("text-xs", up ? "text-red-400" : "text-emerald-400")}>{((month.total / before.total - 1) * 100).toFixed(1)}%{up ? " ↑" : " ↓"}</span>}</div>
      </div>
      <div className="mt-3 space-y-3">
        {month.shares.slice(0, all ? undefined : 3).map((s) => (
          <div key={s.name}>
            <div className="mb-1 flex items-center justify-between"><div className="flex items-center"><span className="mr-2 h-3 w-3 rounded-sm" style={{ backgroundColor: s.color }} /><span className="text-sm capitalize text-gray-300">{s.name}</span></div><span className="text-sm font-medium text-white">{s.percent}%</span></div>
            <Bar percent={s.percent} color={s.color} className="h-2.5 bg-neutral-800" />
          </div>
        ))}
        {month.shares.length > 3 && <button className={more} onClick={() => setAll(!all)}>{all ? "Show less" : `+ ${month.shares.length - 3} more categories`}</button>}
        <div className="mt-4 border-t border-neutral-800 pt-3">
          <p className="mb-2 text-xs text-gray-400">Category Breakdown</p>
          <div className="flex h-3 w-full overflow-hidden rounded-md">{month.shares.map((s) => <span key={s.name} title={`${s.name}: ${s.percent}%`} className="h-full" style={{ backgroundColor: s.color, flexGrow: s.amount }} />)}</div>
        </div>
      </div>
    </div>
  );
}

function Trends({ months, onPick }: { months: MonthSpend[]; onPick: (i: number) => void }) {
  const total = months.reduce((n, m) => n + m.total, 0);
  const peak = months.reduce((a, b) => (b.total > a.total ? b : a));
  const [before, last] = months.slice(-2);
  const up = last.total > before.total;
  const tiles: [string, string, string, string, IconName][] = [
    ["Monthly Average", `₹${short(total / months.length)}`, "6-month calculation", "text-emerald-400", "check"],
    ["Highest Month", `₹${short(peak.total)}`, "Peak spending", "text-yellow-400", "up"],
    ["Top Category", peak.shares[0]?.name ?? "-", "Most frequent", "text-blue-400", "tag"],
  ];
  return (
    <>
      <div className={cn(panel, "mb-6 p-6")}>
        <div className="flex flex-col justify-between gap-4 @3xl:flex-row">
          <div><h3 className="mb-1 text-xl font-medium text-emerald-500">6-Month Overview</h3><p className="text-gray-400">Your spending patterns from {months[0].name} to {last.name}</p><p className="mt-2 text-xs italic text-gray-400">Click on any data point to view detailed breakdown for that month</p></div>
          <div className="flex flex-col @3xl:items-end"><span className="text-3xl font-bold text-white">₹{short(total)}</span><span className="text-sm text-gray-400">Total Spend</span><span className={cn("mt-2 flex items-center text-xs", up ? "text-red-400" : "text-emerald-400")}><Icon name={up ? "up" : "down"} className="mr-1 h-3 w-3" />Trending {up ? "up" : "down"} from last month</span></div>
        </div>
        <Trend months={months} onPick={onPick} />
      </div>
      <div className="mb-6 grid grid-cols-1 gap-6 @2xl:grid-cols-3">
        {tiles.map(([label, value, note, tone, icon]) => <div key={label} className={cn(panel, "p-5 transition-colors hover:bg-neutral-800")}><p className="mb-1 text-sm text-gray-400">{label}</p><p className="text-2xl font-medium capitalize text-white">{value}</p><p className={cn("mt-2 flex items-center text-xs", tone)}><Icon name={icon} className="mr-1 h-3 w-3" />{note}</p></div>)}
      </div>
      <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2">{months.map((m, i) => <MonthCard key={m.month} month={m} before={months[i - 1]} />)}</div>
    </>
  );
}

function Categories({ months, at, chosen, onMonth, onCategory }: { months: MonthSpend[]; at: number | null; chosen: string | null; onMonth: (i: number) => void; onCategory: (name: string) => void }) {
  const month = at === null ? null : months[at];
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3 @max-3xl:flex-col @max-3xl:items-start">
        <h3 className="text-xl font-medium text-white">Category Analysis</h3>
        <div className="inline-flex rounded-md shadow-sm">{months.map((m, i) => <button key={m.month} aria-pressed={i === at} onClick={() => onMonth(i)} className={cn("border border-neutral-700 px-4 py-2 text-sm font-medium first:rounded-l-md last:rounded-r-md @max-3xl:px-2.5", i === at ? "bg-emerald-600 text-white" : "bg-neutral-900 text-gray-300 hover:bg-neutral-800")}>{m.name}</button>)}</div>
      </div>
      {!month && <Empty icon="calendar" title="Select a Month">Choose a month from the tabs above to view category breakdown.</Empty>}
      {month && (
        <div className={cn(panel, "p-6")}>
          <div className="mb-6 flex items-center justify-between"><h4 className="text-lg font-medium text-white">{month.name} Category Breakdown</h4><span className="text-xl font-bold text-emerald-500">₹{short(month.total)}</span></div>
          <h4 className="mb-2 text-sm text-gray-400">Category Distribution by Percentage</h4>
          <div className="mb-6 flex h-64 flex-col rounded-lg bg-neutral-800 p-3">
            {month.shares.map((s) => <div key={s.name} className="flex min-h-0 flex-1 items-center text-[13px] text-[#aaa]"><span className="w-24 shrink-0 pr-2 text-right capitalize">{s.name}</span><span className="flex h-full flex-1 items-center bg-[linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[length:20%_100%]" title={`${s.name}: ${s.percent}%`}><span className="h-[80%] rounded-r" style={{ width: `${s.percent}%`, backgroundColor: s.color }} /></span></div>)}
            <div className="ml-24 flex justify-between pt-1 text-[12px] text-[#aaa]">{[0, 20, 40, 60, 80, 100].map((n) => <span key={n} className="w-0"><span className="inline-block -translate-x-1/2">{n}%</span></span>)}</div>
          </div>
          <div className="space-y-4">
            {month.shares.map((s) => (
              <button key={s.name} className={cn("block w-full rounded-lg p-4 text-left transition-colors", s.name === chosen ? "border-l-4 border-emerald-500 bg-neutral-800" : "hover:bg-neutral-800")} onClick={() => onCategory(s.name)}>
                <span className="mb-2 flex items-center justify-between"><span className="flex items-center"><span className="mr-3 h-4 w-4 rounded-sm" style={{ backgroundColor: s.color }} /><span className="text-base font-medium capitalize text-white">{s.name}</span></span><span className="text-base font-medium text-emerald-500">₹{short(s.amount)}</span></span>
                <Bar percent={s.percent} color={s.color} className="h-2 bg-neutral-700" />
                <span className="mt-2 flex justify-between text-xs"><span className="text-gray-400">{s.count} {s.count === 1 ? "transaction" : "transactions"}</span><span className="font-medium text-gray-300">{s.percent}% of total</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function Details({ month, share, rows, onBack }: { month: MonthSpend; share: Share; rows: Transaction[]; onBack: () => void }) {
  const [page, setPage] = useState(1);
  const pages = Math.ceil(rows.length / PER_PAGE);
  const shown = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const amounts = rows.map((t) => t.amount);
  const peak = Math.max(...amounts);
  const round = "rounded p-2 hover:bg-neutral-700 disabled:opacity-50";
  return (
    <div className={cn(panel, "p-6")}>
      <button onClick={onBack} className="mb-2 flex items-center text-gray-400 hover:text-white"><Icon name="left" className="mr-1 h-5 w-5" />Back to Categories</button>
      <div className="mb-6 flex flex-col justify-between gap-4 @3xl:flex-row">
        <div><h3 className="mb-1 text-xl font-medium text-white"><span className="capitalize">{share.name}</span> in {month.name}</h3><p className="text-gray-400">Detailed breakdown of your spending in this category</p></div>
        <div className="flex flex-col @3xl:items-end"><span className="text-3xl font-bold text-emerald-500">₹{short(share.amount)}</span><span className="text-sm text-gray-400">{rows.length} {rows.length === 1 ? "transaction" : "transactions"} • Avg: ₹{short(share.amount / rows.length)}</span></div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full divide-y divide-gray-800">
          <thead><tr>{["Date", "Name", "Description", "Amount"].map((h) => <th key={h} className={cn("px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-400", h === "Amount" ? "text-right" : "text-left")}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-800">{shown.map((t) => <tr key={t.id} className="transition-colors hover:bg-neutral-800"><td className="whitespace-nowrap px-4 py-3 text-sm text-gray-300">{dayMonth(t.date)}</td><td className="px-4 py-3 text-sm font-medium text-white">{t.name}</td><td className="px-4 py-3 text-sm text-gray-400">{t.description || "-"}</td><td className="px-4 py-3 text-right text-base font-medium text-emerald-500">₹{short(t.amount)}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="mt-6 rounded-lg bg-neutral-800 p-4">
        <p className="mb-3 text-xs uppercase tracking-wider text-gray-400">Transaction Distribution</p>
        <div className="space-y-2">{shown.map((t) => <div key={t.id}><div className="mb-1 flex items-center justify-between text-xs"><span className="truncate text-gray-300">{t.name}</span><span className="text-sm text-emerald-500">₹{short(t.amount)}</span></div><Bar percent={(t.amount / peak) * 100} color="#10b981" className="h-1.5 bg-neutral-900" /></div>)}</div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 @2xl:grid-cols-3">
        {[["Highest Transaction", `₹${short(peak)}`], ["Lowest Transaction", `₹${short(Math.min(...amounts))}`], ["% of Monthly Total", `${((share.amount / month.total) * 100).toFixed(1)}%`]].map(([label, value]) => <div key={label} className="rounded-lg bg-neutral-800 p-4"><p className="mb-1 text-xs uppercase tracking-wider text-gray-400">{label}</p><p className="text-lg font-medium text-white">{value}</p></div>)}
      </div>
      {pages > 1 && (
        <div className="mt-4 flex flex-col items-center justify-between rounded-lg bg-neutral-800 p-3 @2xl:flex-row">
          <p className="text-sm text-gray-400">Showing {(page - 1) * PER_PAGE + 1}-{Math.min(page * PER_PAGE, rows.length)} of {rows.length} transactions</p>
          <div className="flex items-center space-x-1">
            <button aria-label="Previous page" className={round} disabled={page === 1} onClick={() => setPage(page - 1)}><Icon name="left" className="h-5 w-5 text-gray-400" /></button>
            {Array.from({ length: pages }, (_, i) => <button key={i} aria-current={page === i + 1 ? "page" : undefined} onClick={() => setPage(i + 1)} className={cn("h-8 w-8 rounded-full text-sm font-medium", page === i + 1 ? "bg-emerald-600 text-white" : "text-gray-400 hover:bg-neutral-700")}>{i + 1}</button>)}
            <button aria-label="Next page" className={round} disabled={page === pages} onClick={() => setPage(page + 1)}><Icon name="right" className="h-5 w-5 text-gray-400" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

export function HistoryPopup({ onClose }: { onClose: () => void }) {
  const data = useFin((s) => s.data);
  const months = pastMonths(data, today(), 6);
  const [tab, setTab] = useState<Tab>("trends");
  const [at, setAt] = useState<number | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [low, setLow] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);
  const show = (next: Tab) => {
    setTab(next);
    body.current?.scrollTo(0, 0);
    // The button just pressed may be gone, and Escape only works while focus is in here
    box.current?.focus({ preventScroll: true });
  };
  const month = at === null ? null : months[at];
  const share = month?.shares.find((s) => s.name === category);
  const tabs: [Tab, string][] = [["trends", "Spending Trends"], ["categories", "Category Breakdown"], ["details", "Transaction Details"]];
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-label="6-Month Expense History" tabIndex={-1} onKeyDown={(e) => e.key === "Escape" && onClose()} className="relative flex h-[90%] w-11/12 max-w-7xl flex-col rounded-2xl border border-neutral-800 bg-black shadow-2xl !outline-none">
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-800 p-6"><h2 className="text-2xl font-bold text-white">6-Month Expense History</h2><button aria-label="Close" onClick={onClose} className="rounded-full p-2 text-gray-400 transition-colors hover:bg-neutral-800"><Icon name="close" className="h-6 w-6" /></button></div>
        <div role="tablist" className="flex shrink-0 overflow-x-auto border-b border-neutral-800">
          {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => show(id)} className={cn("flex shrink-0 items-center border-b-2 px-6 py-4 text-base font-medium transition-colors @max-3xl:px-3", tab === id ? "border-emerald-500 text-emerald-500" : "border-transparent text-gray-400 hover:text-white")}>{label}{id === "details" && share && <span className="ml-2 h-2 w-2 rounded-full bg-emerald-500" />}</button>)}
        </div>
        <div ref={body} className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-6" onScroll={(e) => setLow(e.currentTarget.scrollTop > 300)}>
          {tab === "trends" && <Trends months={months} onPick={(i) => { setAt(i); show("categories"); }} />}
          {tab === "categories" && <Categories months={months} at={at} chosen={category} onMonth={(i) => { setAt(i); setCategory(null); }} onCategory={(name) => { setCategory(name); show("details"); }} />}
          {tab === "details" && (month && share
            ? <Details key={`${month.month} ${share.name}`} month={month} share={share} rows={data.transactions.filter((t) => !t.isIncoming && t.category === share.name && t.date.startsWith(month.month))} onBack={() => show("categories")} />
            : <Empty icon="tray" title="No Category Selected"><p>Select a category from the Categories tab to view detailed transactions.</p><button onClick={() => show("categories")} className="mt-4 rounded-md bg-emerald-600 px-4 py-2 text-white transition-colors hover:bg-emerald-700">Go to Categories</button></Empty>)}
        </div>
        {low && <button aria-label="Back to top" onClick={() => body.current?.scrollTo({ top: 0, behavior: "smooth" })} className="absolute bottom-6 right-6 z-10 rounded-full bg-emerald-600 p-3 text-white shadow-lg transition-colors hover:bg-emerald-700"><Icon name="top" className="h-5 w-5" /></button>}
      </div>
    </div>
  );
}
