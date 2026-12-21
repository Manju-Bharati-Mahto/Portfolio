import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { useSize } from "@/lib/useSize";
import { dateLabel, dayLabel } from "@/lib/demos/nerveseo-format";
import { BANDS, bandFor, GOOGLE_UPDATES } from "@/lib/demos/nerveseo-sensor-bands";
import { ChartLegend, ChartTable, ChartTooltip } from "../charts/parts";
import { smooth } from "../charts/scale";
import { Segmented } from "../ui/tabs";

type Point = { date: string; score: number | null; personal: number | null };
type Range = { id: string; label: string; points: number };
const [LEFT, RIGHT, TOP, BOTTOM] = [34, 8, 16, 24];
const PERSONAL = "var(--n-series-7)";

/** Columns for the market, a line for your own keywords, and a shade where Google rolled out an update. */
export function SensorChart({ data, height, personalLabel, ranges }: { data: Point[]; height: number; personalLabel: string; ranges: Range[] }) {
  const [ref, box] = useSize<HTMLDivElement>();
  const [range, setRange] = useState(ranges[0].id);
  const [at, setAt] = useState<number | null>(null);
  const rows = data.slice(-(ranges.find((r) => r.id === range)?.points ?? 30));
  const w = box?.w ?? 480;
  const last = rows.length - 1;
  const slot = (w - LEFT - RIGHT) / Math.max(1, rows.length);
  const x = (i: number) => LEFT + slot * (i + 0.5);
  const y = (v: number) => TOP + (1 - v / 10) * (height - TOP - BOTTOM);
  const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((w - LEFT) / 62))));
  const hasPersonal = rows.some((p) => p.personal != null);
  const legend = [...BANDS.map((b) => ({ key: b.id, label: `${b.label} (${b.min}–${b.max})`, color: b.color })), ...(hasPersonal ? [{ key: "personal", label: personalLabel, color: PERSONAL }] : [])];
  const updates = GOOGLE_UPDATES.flatMap((u) => {
    const inside = rows.flatMap((r, i) => (r.date >= u.start && r.date <= u.end ? [i] : []));
    return inside.length ? [{ name: u.name, from: inside[0], to: inside[inside.length - 1] }] : [];
  });
  const runs: [number, number][][] = [[]];
  rows.forEach((r, i) => (r.personal == null ? runs.push([]) : runs[runs.length - 1].push([x(i), y(r.personal)])));
  const spot = at !== null && at <= last ? at : null;
  const point = spot === null ? null : rows[spot];

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.floor((e.clientX - b.left - LEFT) / slot))));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = e.key === "ArrowLeft" ? -1 : 1;
    setAt(Math.max(0, Math.min(last, (at ?? (step < 0 ? last + 1 : -1)) + step)));
  };
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <ChartLegend items={legend} />
        <Segmented options={ranges.map((r) => ({ value: r.id, label: r.label }))} value={range} onChange={setRange} />
      </div>
      <div ref={ref} tabIndex={0} role="group" aria-label="Volatility per day. Use the left and right arrow keys to read each day." className="relative touch-pan-y" style={{ height }} onPointerMove={onMove} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={onKey}>
        <svg width={w} height={height} className="block" aria-hidden>
          {updates.map((u) => <rect key={u.name} x={x(u.from) - slot / 2} y={TOP} width={slot * (u.to - u.from + 1)} height={height - TOP - BOTTOM} fill="var(--n-text-3)" opacity={0.09} />)}
          {[0, 2, 5, 8, 10].map((t) => (
            <g key={t}>
              <path d={`M${LEFT} ${y(t)}H${w - RIGHT}`} stroke="var(--n-chart-grid)" strokeDasharray={t ? "4 7" : undefined} />
              <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--n-chart-text)">{t}</text>
            </g>
          ))}
          {spot !== null && <rect x={x(spot) - slot / 2} y={TOP} width={slot} height={height - TOP - BOTTOM} fill="var(--n-surface-3)" opacity={0.7} />}
          {rows.map((r, i) => r.score != null && <rect key={r.date} x={x(i) - Math.min(18, slot * 0.82) / 2} y={y(r.score)} width={Math.min(18, slot * 0.82)} height={y(0) - y(r.score)} rx={2} fill={bandFor(r.score).color} opacity={0.85} />)}
          {runs.filter((r) => r.length).map((r, i) => <path key={i} d={smooth(r)} fill="none" stroke={PERSONAL} strokeWidth={2} />)}
          {rows.map((r, i) => (last - i) % every === 0 && <text key={r.date} x={Math.min(x(i), w - 4)} y={height - 5} textAnchor={i === last ? "end" : "middle"} fontSize="12" fill="var(--n-chart-text)">{dayLabel(r.date)}</text>)}
        </svg>
        {point && spot !== null && (
          <div className="pointer-events-none absolute top-1 z-10" style={x(spot) > w / 2 ? { right: w - x(spot) + 12 } : { left: x(spot) + 12 }}>
            <ChartTooltip
              label={dateLabel(point.date)}
              rows={[
                ...(point.score != null ? [{ label: "Market volatility", color: bandFor(point.score).color, value: `${point.score.toFixed(1)} · ${bandFor(point.score).label}` }] : []),
                ...(point.personal != null ? [{ label: "Personal score", color: PERSONAL, value: point.personal.toFixed(1) }] : []),
              ]}
            />
          </div>
        )}
        <ChartTable head={["Day", "Market volatility", "Personal score"]} rows={rows.map((r) => [dateLabel(r.date), r.score?.toFixed(1) ?? "n/a", r.personal?.toFixed(1) ?? "n/a"])} />
      </div>
      {updates.length > 0 && <p className="mt-1.5 text-[12.5px] text-(--n-text-3)">Shaded periods: Google updates from the reference list ({updates.map((u) => u.name).join(", ")}).</p>}
    </div>
  );
}
