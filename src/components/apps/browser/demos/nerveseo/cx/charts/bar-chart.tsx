"use client";

import { useRouter } from "../shim/nav";
import { useState } from "react";
import { BarPlot } from "./bar-plot";
import { type AxisFormat, type ValueFormat, formatAxis, formatValue } from "./format";
import { ChartLegend, ChartTooltip } from "./parts";
import { series as seriesColor } from "./theme";

export type BarSeries = { key: string; label: string; color?: string };

export function BarChart({
  data,
  xKey,
  series,
  layout = "columns",
  stacked,
  height = 240,
  yFormat = "compact",
  xFormat = "raw",
  showLegend,
  valueLabels,
  categoryWidth = 120,
  highlight,
  yDomain,
  className,
  patterned = true,
  hrefKey,
  seriesParam,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  series: BarSeries[];
  layout?: "columns" | "bars";
  stacked?: boolean;
  height?: number;
  yFormat?: ValueFormat;
  xFormat?: AxisFormat;
  showLegend?: boolean;

  valueLabels?: boolean;

  categoryWidth?: number;

  highlight?: string;

  yDomain?: [number | "auto" | "dataMin" | "dataMax", number | "auto" | "dataMin" | "dataMax"];
  className?: string;
  patterned?: boolean;

  hrefKey?: string;

  seriesParam?: string;
}) {
  const router = useRouter();
  const go = (idx: number, seriesKey?: string) => {
    let h = hrefKey ? (data[idx]?.[hrefKey] as string | undefined) : undefined;
    if (!h) return;
    if (seriesParam && seriesKey) h += `${h.includes("?") ? "&" : "?"}${seriesParam}=${encodeURIComponent(seriesKey)}`;
    router.push(h, { scroll: false });
  };
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const colored = series.map((s, i) => ({ ...s, color: s.color ?? seriesColor(i) }));
  const labels = Object.fromEntries(colored.map((s) => [s.key, s.label]));
  const colors = Object.fromEntries(colored.map((s) => [s.key, s.color]));
  const legend = showLegend ?? series.length > 1;
  const horizontal = layout === "bars";
  const toggle = (k: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(k)) next.delete(k);
      else if (next.size < series.length - 1) next.add(k);
      return next;
    });
  const visibleSeries = colored.filter((s) => !hidden.has(s.key));
  return (
    <div className={className}>
      {legend && <ChartLegend items={colored} hidden={hidden} onToggle={toggle} className="mb-2" />}
      <div style={{ height }}>
        <BarPlot
          data={data}
          xKey={xKey}
          series={visibleSeries}
          pal={colored}
          height={height}
          horizontal={horizontal}
          stacked={stacked}
          tickX={(v) => formatAxis(v, xFormat)}
          tickY={(v) => formatValue(v, yFormat)}
          domain={yDomain}
          patterned={patterned}
          catWidth={categoryWidth}
          valueLabels={valueLabels ? (v) => formatValue(v, yFormat) : undefined}
          highlight={highlight}
          onOpen={hrefKey ? (key, row) => go(data.indexOf(row), key) : undefined}
          tip={(row) => <ChartTooltip active label={row[xKey]} payload={visibleSeries.map((s) => ({ dataKey: s.key, value: row[s.key], color: s.color }))} xFormat={xFormat === "monthShort" ? "month" : xFormat} yFormat={yFormat} labels={labels} colors={colors} />}
        />
      </div>
    </div>
  );
}
