import { ScrollSegmented } from "./table-tools";
import { useMemo, useState } from "react";
import type { VelocityPoint } from "@/lib/demos/nerveseo-backlinks-types";
import { compact } from "@/lib/demos/nerveseo-format";
import { BarChart } from "../charts/bar-chart";

export function VelocityChart({ data, height = 230 }: { data: VelocityPoint[]; height?: number }) {
  const [metric, setMetric] = useState<"rd" | "bl">("rd");
  const [days, setDays] = useState<"30" | "90">("30");
  const rows = useMemo(
    () =>
      data.slice(-Number(days)).map((p) => ({
        date: p.date,
        new: metric === "rd" ? p.newReferringDomains : p.newBacklinks,
        lost: -(metric === "rd" ? p.lostReferringDomains : p.lostBacklinks),
      })),
    [data, metric, days],
  );
  const totals = rows.reduce((a, r) => ({ new: a.new + r.new, lost: a.lost - r.lost }), { new: 0, lost: 0 });
  const net = totals.new - totals.lost;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <ScrollSegmented<"rd" | "bl">
          value={metric}
          onChange={setMetric}
          options={[
            { value: "rd", label: "Referring domains" },
            { value: "bl", label: "Backlinks" },
          ]}
        />
        <ScrollSegmented<"30" | "90">
          value={days}
          onChange={setDays}
          options={[
            { value: "30", label: "30 days" },
            { value: "90", label: "90 days" },
          ]}
        />
      </div>
      <div className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px]">
        <span className="text-(--n-text-2)">
          New <span className="tabular-nums font-semibold text-(--n-good-ink)">+{compact(totals.new)}</span>
        </span>
        <span className="text-(--n-text-2)">
          Lost <span className="tabular-nums font-semibold text-(--n-critical-ink)">−{compact(totals.lost)}</span>
        </span>
        <span className="text-(--n-text-2)">
          Net{" "}
          <span className="tabular-nums font-semibold text-(--n-text)">
            {net >= 0 ? "+" : "−"}
            {compact(Math.abs(net))}
          </span>
        </span>
      </div>
      <BarChart
        data={rows}
        xKey="date"
        xFormat="day"
        series={[
          { key: "new", label: "New", color: "var(--n-good)" },
          { key: "lost", label: "Lost", color: "var(--n-critical)" },
        ]}
        height={height}
      />
    </div>
  );
}
