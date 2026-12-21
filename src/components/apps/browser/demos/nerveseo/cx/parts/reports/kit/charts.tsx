"use client";

import { useMemo } from "react";
import { AreaPlot } from "../../../charts/area-plot";
import { BarPlot } from "../../../charts/bar-plot";
import { PiePlot } from "../../../charts/pie-plot";
import { ChartLegend } from "../../../charts/parts";
import { series as seriesColor } from "../../../charts/theme";
import { compact } from "../../../base/format";
import { bucketLabel, dmy, drillFor, toPercent, type DrillMap, type Interval } from "../../../model/reports/model";
import { cn } from "@/lib/cn";
import { useReport, useSeriesToggle } from "./context";

export type KSeries = { key: string; label: string; color?: string };
export type XFormat = "day" | "week" | "month" | "raw";
type Row = Record<string, string | number | null>;

const colored = (s: KSeries[]) => s.map((x, i) => ({ ...x, color: x.color ?? seriesColor(i) }));
const xLabel = (v: unknown, f: XFormat) => (f === "raw" ? String(v ?? "") : f === "week" ? bucketLabel(String(v), "week") : dmy(String(v ?? "")));
const short = (s: string, n = 16) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function Tip({ active, payload, label, xFormat, percent, labels, colors }: { active?: boolean; payload?: { dataKey?: string | number; value?: unknown; color?: string; payload?: Row }[]; label?: unknown; xFormat: XFormat; percent?: boolean; labels: Record<string, string>; colors?: Record<string, string> }) {
  if (!active || !payload?.length) return null;
  const sum = payload.reduce((s, p) => s + (Number(p.value) || 0), 0);
  return (
    <div className="min-w-40 rounded-lg border border-border bg-surface px-3 py-2 text-[13px] shadow-pop">
      {label != null && label !== "" && <div className="mb-1.5 font-medium text-text">{xLabel(label, xFormat)}</div>}
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={String(p.dataKey)} className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors?.[String(p.dataKey)] ?? p.color }} aria-hidden />
            <span className="flex-1 text-text-2">{labels[String(p.dataKey)] ?? String(p.dataKey)}</span>
            <span className="tabular font-medium text-text">
              {percent ? `${Number(p.value ?? 0).toFixed(1)}%` : Number(p.value ?? 0).toLocaleString("en-US")}
              {!percent && payload.length > 1 && sum > 0 && <span className="ml-1 font-normal text-text-3">({Math.round(((Number(p.value) || 0) / sum) * 100)}%)</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[12px] text-text-3">Click to see the items</p>
    </div>
  );
}

function Hint({ show }: { show: boolean }) {
  return show ? <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13.5px] text-text-3">All series hidden. Click a legend item to show it.</p> : null;
}

export function LineChartK({
  data,
  series,
  drill,
  xFormat = "day",
  interval,
  height = 280,
  shared = true,
  yLabel,
  legend = true,
}: {
  data: Row[];
  series: KSeries[];
  drill: DrillMap;
  xFormat?: XFormat;
  interval?: Interval;
  height?: number;
  shared?: boolean;
  yLabel?: string;
  legend?: boolean;
}) {
  const { openDrill } = useReport();
  const { hidden, toggle } = useSeriesToggle(shared);
  const s = colored(series);
  const visible = s.filter((x) => !hidden.has(x.key));
  const labels = Object.fromEntries(s.map((x) => [x.key, x.label]));
  const fmt = interval === "week" ? "week" : interval === "month" ? "month" : xFormat;
  const open = (seriesKey: string | undefined, x: string) => {
    const name = seriesKey ? labels[seriesKey] : undefined;
    openDrill(drillFor(drill, { series: seriesKey, x, title: [name, xLabel(x, fmt)] }));
  };
  return (
    <div>
      <div className="relative" style={{ height }}>
        <AreaPlot
          data={data}
          xKey="key"
          series={visible}
          height={height}
          tickX={(v) => xLabel(v, fmt === "week" ? "day" : fmt)}
          tickY={compact}
          yWidth={yLabel ? 56 : 44}
          yLabel={yLabel}
          gap={20}
          tip={(row) => <Tip active label={row.key} payload={visible.map((x) => ({ dataKey: x.key, value: row[x.key], color: x.color }))} xFormat={fmt} labels={labels} />}
          onOpen={(key, row) => open(key ?? (visible.length === 1 ? visible[0].key : undefined), String(row.key))}
        />
        <Hint show={!visible.length} />
      </div>
      {legend && <ChartLegend className="mt-2 justify-end" items={s} hidden={hidden} onToggle={toggle} />}
    </div>
  );
}

export function ColumnChartK({
  data,
  series,
  drill,
  xKey = "key",
  xFormat = "raw",
  catLabels,
  mode = "stacked",
  horizontal,
  height = 280,
  shared = true,
  yLabel,
  legend = true,
  interval,
}: {
  data: Row[];
  series: KSeries[];
  drill: DrillMap;
  xKey?: string;
  xFormat?: XFormat;

  catLabels?: Record<string, string>;
  mode?: "stacked" | "grouped" | "percent";
  horizontal?: boolean;
  height?: number;
  shared?: boolean;
  yLabel?: string;
  legend?: boolean;
  interval?: Interval;
}) {
  const { openDrill } = useReport();
  const { hidden, toggle } = useSeriesToggle(shared);
  const s = colored(series);
  const visible = s.filter((x) => !hidden.has(x.key));
  const labels = Object.fromEntries(s.map((x) => [x.key, x.label]));
  const rows = useMemo(() => (mode === "percent" ? toPercent(data, visible.map((x) => x.key)) : data), [data, mode, visible]);
  const fmt = interval === "week" ? "week" : interval === "month" ? "month" : xFormat;
  const cat = (v: unknown) => catLabels?.[String(v)] ?? xLabel(v, fmt === "week" ? "day" : fmt);
  const many = data.length > 4;
  const percent = mode === "percent";
  return (
    <div>
      <div className="relative" style={{ height }}>
        <BarPlot
          data={rows}
          xKey={xKey}
          series={visible}
          pal={s}
          height={height}
          horizontal={horizontal}
          stacked={mode !== "grouped"}
          tickX={(v) => short(cat(v), horizontal ? 18 : 14)}
          tickY={(v) => (percent ? `${v}` : compact(v))}
          domain={percent ? [0, 100] : undefined}
          yWidth={yLabel ? 56 : 44}
          catWidth={110}
          catGap={data.length <= 2 ? 0.3 : 0.18}
          maxBar={horizontal ? 56 : 64}
          radius={3}
          yLabel={yLabel}
          slant={many}
          tip={(row) => <Tip active label={cat(row[xKey])} payload={visible.map((x) => ({ dataKey: x.key, value: row[x.key], color: x.color }))} xFormat="raw" percent={percent} labels={labels} />}
          onOpen={(key, row) => {
            const xv = String(row[xKey] ?? "");
            openDrill(drillFor(drill, { series: key, x: xv, title: [labels[key], cat(xv)] }));
          }}
        />
        <Hint show={!visible.length} />
      </div>
      {legend && s.length > 1 && <ChartLegend className="mt-2 justify-end" items={s} hidden={hidden} onToggle={toggle} />}
    </div>
  );
}

export function PieChartK({
  slices,
  drill,
  donut,
  centerLabel,
  height = 260,
  shared = true,
  legend = true,
  labels = true,
}: {
  slices: { key: string; label: string; value: number; color?: string; dim?: string }[];
  drill: DrillMap;
  donut?: boolean;
  centerLabel?: string;
  height?: number;
  shared?: boolean;
  legend?: boolean;
  labels?: boolean;
}) {
  const { openDrill } = useReport();
  const { hidden, toggle } = useSeriesToggle(shared);
  const all = slices.map((x, i) => ({ ...x, color: x.color ?? seriesColor(i) }));
  const visible = all.filter((x) => !hidden.has(x.key) && x.value > 0);
  const total = visible.reduce((s, x) => s + x.value, 0);
  const pct = (v: number) => (total ? `${((v / total) * 100).toFixed(2)}%` : "0%");
  return (
    <div>
      <div className="relative" style={{ height }}>
        {total > 0 ? (
          <PiePlot
            slices={visible}
            height={height}
            inner={donut ? 0.58 : 0}
            outer={0.78}
            labels={labels ? (x) => `${short(x.label, 18)}: ${pct(x.value)} (${compact(x.value)})` : undefined}
            onOpen={(x) => openDrill(drillFor(drill, { series: visible.find((v) => v.key === x.key)?.dim ?? x.key, title: [x.label] }))}
            tip={(x) => (
              <div className="rounded-lg border border-border bg-surface px-3 py-2 text-[13px] shadow-pop">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: x.color }} />
                  <span className="text-text-2">{x.label}</span>
                  <span className="tabular font-medium text-text">{x.value.toLocaleString("en-US")} ({pct(x.value)})</span>
                </div>
                <p className="mt-1 text-[12px] text-text-3">Click to see the items</p>
              </div>
            )}
          />
        ) : null}
        {total > 0 && donut && centerLabel != null && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[23px] leading-7 font-semibold text-text tabular">{total.toLocaleString("en-US")}</span>
            <span className="text-[12px] text-text-3">{centerLabel}</span>
          </div>
        )}
        {total > 0 ? null : (
          <p className="flex h-full items-center justify-center text-[13.5px] text-text-3">{all.some((x) => x.value > 0) ? "All slices hidden. Click a legend item to show it." : "Nothing to show for this period."}</p>
        )}
      </div>
      {legend && all.length > 1 && <ChartLegend className={cn("mt-2 justify-center")} items={all} hidden={hidden} onToggle={toggle} />}
    </div>
  );
}
