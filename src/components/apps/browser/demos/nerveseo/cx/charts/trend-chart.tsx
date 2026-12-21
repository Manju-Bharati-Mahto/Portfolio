"use client";

import { useMemo, useState } from "react";
import { AreaPlot } from "./area-plot";
import { Segmented } from "../ui/tabs";
import { type AxisFormat, type ValueFormat, formatAxis, formatValue } from "./format";
import { ChartLegend, ChartTooltip } from "./parts";
import { series as seriesColor } from "./theme";

export type TrendSeries = { key: string; label: string; color?: string; dashed?: boolean };
type Range = { id: string; label: string; points: number };

export function TrendChart({
  data,
  xKey,
  series,
  height = 240,
  type = "line",
  yFormat = "compact",
  xFormat = "monthShort",
  ranges,
  defaultRange,
  reversed,
  yDomain,
  showLegend,
  markers,
  className,
  appearance = "soft",
}: {
  data: Record<string, unknown>[];
  xKey: string;
  series: TrendSeries[];
  height?: number;
  type?: "line" | "area" | "stacked";
  yFormat?: ValueFormat;
  xFormat?: AxisFormat;

  ranges?: Range[];
  defaultRange?: string;

  reversed?: boolean;
  yDomain?: [number | "auto" | "dataMin" | "dataMax", number | "auto" | "dataMin" | "dataMax"];
  showLegend?: boolean;

  markers?: { x: string; label: string }[];
  className?: string;

  appearance?: "default" | "soft";
}) {
  const soft = appearance === "soft";
  const [range, setRange] = useState(defaultRange ?? ranges?.[ranges.length - 1]?.id);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const colored = series.map((s, i) => ({ ...s, color: s.color ?? seriesColor(i) }));
  const points = ranges?.find((r) => r.id === range)?.points;
  const visible = useMemo(() => (points ? data.slice(-points) : data), [data, points]);
  const labels = Object.fromEntries(colored.map((s) => [s.key, s.label]));
  const colors = Object.fromEntries(colored.map((s) => [s.key, s.color]));
  const legend = showLegend ?? series.length > 1;
  const toggle = (k: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(k)) next.delete(k);
      else if (next.size < series.length - 1) next.add(k);
      return next;
    });

  return (
    <div className={className}>
      {(legend || ranges) && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          {legend ? <ChartLegend items={colored} hidden={hidden} onToggle={toggle} /> : <span />}
          {ranges && <Segmented options={ranges.map((r) => ({ value: r.id, label: r.label }))} value={range ?? ""} onChange={setRange} />}
        </div>
      )}
      <div style={{ height }}>
        <AreaPlot
          data={visible}
          xKey={xKey}
          series={colored.filter((s) => !hidden.has(s.key))}
          height={height}
          tickX={(v) => formatAxis(v, xFormat)}
          tickY={(v) => formatValue(v, yFormat === "position" ? "raw" : yFormat)}
          domain={yDomain}
          reversed={reversed}
          stacked={type === "stacked"}
          soft={soft}
          fill={type === "line" && !soft ? 0 : type === "stacked" ? 0.35 : 0.1}
          dots={visible.length <= (soft ? 40 : 14)}
          markers={markers}
          tip={(row) => <ChartTooltip active label={row[xKey]} payload={colored.filter((s) => !hidden.has(s.key)).map((s) => ({ dataKey: s.key, value: row[s.key], color: s.color }))} xFormat={xFormat === "monthShort" ? "month" : xFormat} yFormat={yFormat} labels={labels} colors={colors} />}
        />
      </div>
    </div>
  );
}
