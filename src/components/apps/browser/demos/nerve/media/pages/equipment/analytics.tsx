"use client";

import { DAYS, equipCategory, plural, rupees, weekday } from "@/lib/demos/nerve-media";
import { lastSeen, loanDays, verifyOf } from "@/lib/demos/nerve-media-gear";
import { daysBetween } from "@/lib/demos/dates";
import { equipCategories } from "@/lib/demos/nerve-media-config";
import { BarChart } from "../../charts";
import { k, useM } from "../../media-context";
import { Bar, Card, Chip, Empty, Kpi, Num, opens, TableWrap } from "../../ui";
import { gearName } from "./tabs";

const avg = (list: number[]) => (list.length ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10 : null);
/** `from` limits it to a period; the Analytics page passes one, the Equipment tab shows everything. */
export function GearAnalytics({ from = "" }: { from?: string }) {
  const { d, go } = useM();
  const outs = d.moves.filter((m) => m.action === "check_out" && m.at >= from), repairs = d.repairs.filter((r) => r.opened >= from), loans = loanDays(d, from), fixed = repairs.filter((r) => r.resolved), booked = d.bookings.filter((b) => b.from >= from), kept = booked.filter((b) => b.status === "active" || b.status === "completed").length;
  const per = d.gear.map((g) => ({ g, n: outs.filter((m) => m.item === g.id).length, fixes: repairs.filter((r) => r.item === g.id) })).sort((a, b) => b.n - a.n), busiest = Math.max(1, ...per.map((x) => x.n)), total = d.gear.length, loan = avg(loans), fix = avg(fixed.map((r) => daysBetween(r.opened, r.resolved!))), worst = per.filter((x) => x.fixes.length).sort((a, b) => b.fixes.length - a.fixes.length).slice(0, 5);
  const item = (g: (typeof d.gear)[number]) => <td><div className={k("t-main small")}>{gearName(g)}</div><div className={k("t-sub code")}>{g.tag}</div></td>, open = (tag: string) => opens(() => go(`/media/equipment/${tag}`));
  const missing: [string, number][] = [["Without an internal code", 0], ["Without a QR label", d.gear.filter((g) => !g.verified).length], ["Awaiting verification", d.gear.filter((g) => verifyOf(d.gearing, g) !== "active").length], ["Never physically inspected", d.gear.filter((g) => !lastSeen(d.gearing, g.id)).length]];
  return (
    <>
      <div className={k("grid g4 sec")}><Kpi label="Average loan" value={loan === null ? "—" : <Num n={loan} u=" days" />} meta={`${loans.length} closed · ${d.gear.filter((g) => g.status === "checked_out").length} still out`} /><Kpi label="Average repair" value={fix === null ? "—" : <Num n={fix} u=" days" />} meta={`${fixed.length} resolved · ${repairs.length - fixed.length} open`} /><Kpi label="Reservations kept" value={booked.length ? `${Math.round((kept / booked.length) * 100)}%` : "—"} meta={`${kept} of ${booked.length} became a checkout`} /><Kpi label="In an inventory" value="100%" meta="0 still unassigned" /></div>
      <div className={k("grid g2 sec")}>
        <Card title="Most repaired" body="flush" actions={<span className={k("small mut3")}>{from ? "Repairs started in this period" : "All-time repair counts"}</span>}>{worst.length ? <TableWrap label="Most repaired" head={<><th>Item</th><th className={k("num")}>Repairs</th><th className={k("num")}>Cost</th></>}>{worst.map(({ g, fixes }) => <tr key={g.id} className={k("click")} {...open(g.tag)}>{item(g)}<td className={k("num")}>{fixes.length}</td><td className={k("num small")}>{rupees(fixes.reduce((n, r) => n + r.cost, 0))}</td></tr>)}</TableWrap> : <Empty pad={24}>No item has been repaired in this period.</Empty>}</Card>
        <Card title="What the records are missing">{missing.map(([label, n]) => <div key={label} className={k("between")} style={{ padding: "5px 0" }}><span className={k("small")}>{label}</span><b className={k("small")}>{n} of {total}</b></div>)}<div className={k("note mt3")}>A count, not a queue. Printing the labels and booking the inspections happens on the Physical tab, which is where the work is.</div></Card>
      </div>
      <div className={k("grid g2 sec")}>
        <Card title="Checkouts by category">{outs.length ? <BarChart label="Checkouts by category" height={190} data={equipCategories.map((c) => ({ label: c.name, value: outs.filter((m) => d.gear.find((g) => g.id === m.item)?.category === c.id).length })).filter((x) => x.value)} /> : <Empty pad={24}>No checkouts recorded yet.</Empty>}</Card>
        <Card title="Demand heatmap by weekday"><BarChart label="Bookings and checkouts by weekday" height={190} data={DAYS.map((label, i) => ({ label, value: outs.filter((m) => weekday(m.at) === i).length + booked.filter((b) => weekday(b.from) === i).length }))} /></Card>
      </div>
      <Card title="Checkout activity" body="flush" actions={<span className={k("small mut3")}>Checkout counts, not utilisation: available days are not recorded.</span>} foot={plural(total, "asset")}><TableWrap label="Checkout activity" head={<><th>Item</th><th>Category</th><th className={k("num")}>Checkouts</th><th style={{ width: 180 }}>Relative activity</th><th className={k("num")}>Purchase cost</th><th className={k("num")}>Maintenance</th><th>Condition</th></>}>{per.map(({ g, n, fixes }) => <tr key={g.id} className={k("click")} {...open(g.tag)}>{item(g)}<td className={k("small")}>{equipCategory(g.category).name}</td><td className={k("num")}>{n}</td><td><div className={k("f ac gap2")}><Bar pct={(n / busiest) * 100} cls={n ? "" : "warn"} /><span className={k("xsmall nowrap")}>{n ? `${n}×` : "never out"}</span></div></td><td className={k("num small")}>{rupees(g.cost)}</td><td className={k("num small")}>{rupees(fixes.reduce((a, r) => a + r.cost, 0))}</td><td><Chip>{g.condition}</Chip></td></tr>)}</TableWrap></Card>
    </>
  );
}
