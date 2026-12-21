"use client";
/** The line and bar charts of the outreach pages, drawn as SVG. Pages describe them the way they did for the chart library. */
import { Children, createContext, isValidElement, useContext, useState, type CSSProperties, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { useSize } from "@/lib/useSize";

type Row = object;
const at = (row: Row, key: string) => (row as Record<string, unknown>)[key];
interface AxisProps { dataKey?: string; yAxisId?: string; orientation?: "left" | "right"; type?: "number" | "category"; width?: number; tick?: object; tickLine?: boolean; axisLine?: boolean }
interface SeriesProps { dataKey: string; name?: string; yAxisId?: string; stroke?: string; fill?: string; strokeWidth?: number; dot?: boolean; type?: "monotone"; radius?: number[]; maxBarSize?: number }
interface ChartProps { data: Row[]; children: ReactNode; layout?: "vertical"; margin?: object; label?: string }

// These only carry settings. The chart below reads them and draws.
export const XAxis = (props: AxisProps) => { void props; return null; };
export const YAxis = (props: AxisProps) => { void props; return null; };
export const Line = (props: SeriesProps) => { void props; return null; };
export const Bar = (props: SeriesProps) => { void props; return null; };
export const CartesianGrid = (props: { strokeDasharray?: string; stroke?: string; vertical?: boolean; horizontal?: boolean }) => { void props; return null; };
export const Tooltip = (props: { contentStyle?: CSSProperties }) => { void props; return null; };
export const Legend = (props: { wrapperStyle?: CSSProperties }) => { void props; return null; };

const Height = createContext(200);
export const ResponsiveContainer = ({ height, children }: { width?: string; height: number; children: ReactNode }) => <Height value={height}>{children}</Height>;

const all = <P,>(children: ReactNode, kind: (props: P) => null) => Children.toArray(children).filter((c): c is ReactElement<P> => isValidElement(c) && c.type === kind).map((c) => c.props);
const short = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : `${+n.toFixed(2)}`);
const full = (v: unknown) => (typeof v === "number" ? v.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : `${v ?? ""}`);
/** The top of an axis with four even, round steps. */
function ceiling(peak: number, whole: boolean) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(peak, whole ? 4 : 0.04) / 4));
  return 4 * ([1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s * 4 >= peak && (!whole || Number.isInteger(s))) ?? unit * 10);
}

function Chart({ data, children, layout, label = "Chart", bars }: ChartProps & { bars: boolean }) {
  const height = useContext(Height);
  const [ref, size] = useSize<HTMLDivElement>();
  const [on, setOn] = useState<number | null>(null);
  const series = all(children, bars ? Bar : Line);
  const xAxes = all(children, XAxis);
  const yAxes = all(children, YAxis);
  const flat = layout === "vertical";
  const legend = all(children, Legend).length > 0;
  const names = (flat ? yAxes[0]?.dataKey : xAxes[0]?.dataKey) ?? "name";
  const w = size?.w ?? 480;
  const h = height - (legend ? 24 : 0);
  const n = data.length;
  const side = (s: SeriesProps) => yAxes.find((a) => a.yAxisId === s.yAxisId) ?? yAxes[0];
  const top = (axis: AxisProps | undefined) => {
    const values = series.filter((s) => flat || side(s) === axis).flatMap((s) => data.map((d) => Number(at(d, s.dataKey)) || 0));
    return ceiling(Math.max(0, ...values), values.every(Number.isInteger));
  };
  const leftAxis = yAxes.find((a) => a.orientation !== "right");
  const rightAxis = flat ? undefined : yAxes.find((a) => a.orientation === "right");
  const box = { l: flat ? 76 : Math.max(38, leftAxis?.width ?? 38), r: rightAxis ? Math.max(34, rightAxis.width ?? 34) : 14, t: 10, b: 24 };
  const iw = Math.max(1, w - box.l - box.r);
  const ih = h - box.t - box.b;
  const y = (v: number, axis?: AxisProps) => box.t + ih * (1 - v / top(axis));
  const band = (flat ? ih : iw) / Math.max(1, n);
  const centre = (i: number) => (bars ? (flat ? box.t : box.l) + band * (i + 0.5) : box.l + (n < 2 ? iw / 2 : (i / (n - 1)) * iw));
  const clamp = (i: number) => Math.max(0, Math.min(n - 1, i));
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / (bars ? 76 : 52)))));
  const tick = { fontSize: 10, fill: "var(--c-muted-foreground)", style: { fontVariantNumeric: "tabular-nums" } } as const;
  const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  const shown = on === null ? null : data[on];
  const pointX = on === null ? 0 : flat ? box.l + iw * 0.5 : centre(on);

  function keys(e: KeyboardEvent) {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!move || !n) return;
    e.preventDefault();
    setOn(on === null ? (move > 0 ? 0 : n - 1) : clamp(on + move));
  }
  const barWidth = Math.min(flat ? 20 : 36, (band * 0.8) / series.length);
  return (
    <div ref={ref} tabIndex={0} role="group" aria-label={`${label}. Use the arrow keys to read each value.`} className="relative w-full touch-pan-y" style={{ height }} onKeyDown={keys} onBlur={() => setOn(null)} onPointerLeave={() => setOn(null)}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        const pos = flat ? (e.clientY - b.top - box.t) / ih : (e.clientX - b.left - box.l) / iw;
        if (n) setOn(clamp(bars ? Math.floor(pos * n) : Math.round(pos * (n - 1))));
      }}>
      <svg width={w} height={h} className="block" aria-hidden="true">
        {on !== null && bars && (flat ? <rect x={box.l} y={box.t + band * on} width={iw} height={band} fill="var(--c-muted)" /> : <rect x={box.l + band * on} y={box.t} width={band} height={ih} fill="var(--c-muted)" />)}
        {[0, 1, 2, 3, 4].map((i) => (flat ? (
          <g key={i}><path d={`M${box.l + (iw * i) / 4} ${box.t}v${ih}`} stroke="var(--c-border)" strokeDasharray="3 3" /><text x={box.l + (iw * i) / 4} y={h - 8} textAnchor="middle" {...tick}>{short((top(undefined) * i) / 4)}</text></g>
        ) : (
          <g key={i}>
            <path d={`M${box.l} ${box.t + ih * (1 - i / 4)}h${iw}`} stroke="var(--c-border)" strokeDasharray="3 3" />
            <text x={box.l - 8} y={box.t + ih * (1 - i / 4) + 3} textAnchor="end" {...tick}>{short((top(leftAxis) * i) / 4)}</text>
            {rightAxis && <text x={w - box.r + 8} y={box.t + ih * (1 - i / 4) + 3} {...tick}>{short((top(rightAxis) * i) / 4)}</text>}
          </g>
        )))}
        {data.map((d, i) => (flat
          ? <text key={i} x={box.l - 8} y={centre(i) + 3} textAnchor="end" {...tick}>{clip(full(at(d, names)), 12)}</text>
          : i % every === 0 && <text key={i} x={centre(i)} y={h - 8} textAnchor={!bars && i === 0 ? "start" : !bars && i === n - 1 ? "end" : "middle"} {...tick}>{clip(full(at(d, names)), Math.max(6, Math.floor((bars ? band * every : 60) / 6)))}</text>))}
        {bars ? series.map((s, k) => data.map((d, i) => {
          const v = Number(at(d, s.dataKey)) || 0;
          const start = centre(i) + (k - series.length / 2) * barWidth + 1;
          const long = flat ? (iw * v) / top(undefined) : box.t + ih - y(v, side(s));
          if (long <= 0) return null;
          const r = Math.min(4, long, barWidth / 2 - 1);
          const thick = barWidth - 2;
          return <path key={`${k}-${i}`} fill={s.fill} d={flat
            ? `M${box.l} ${start}h${long - r}q${r} 0 ${r} ${r}v${thick - 2 * r}q0 ${r} ${-r} ${r}h${r - long}z`
            : `M${start} ${box.t + ih}v${r - long}q0 ${-r} ${r} ${-r}h${thick - 2 * r}q${r} 0 ${r} ${r}v${long - r}z`} />;
        })) : series.map((s) => <path key={s.dataKey} d={data.map((d, i) => `${i ? "L" : "M"}${centre(i).toFixed(1)} ${y(Number(at(d, s.dataKey)) || 0, side(s)).toFixed(1)}`).join("")} fill="none" stroke={s.stroke} strokeWidth={s.strokeWidth ?? 2} strokeLinejoin="round" strokeLinecap="round" />)}
        {on !== null && !bars && <path d={`M${centre(on)} ${box.t}v${ih}`} stroke="var(--c-muted-foreground)" strokeOpacity=".5" />}
        {on !== null && !bars && shown && series.map((s) => <circle key={s.dataKey} cx={centre(on)} cy={y(Number(at(shown, s.dataKey)) || 0, side(s))} r="4" fill={s.stroke} stroke="var(--c-card)" strokeWidth="2" />)}
      </svg>
      {legend && <ul className="flex h-6 flex-wrap items-center justify-center gap-x-4 text-[11px] text-(--c-muted-foreground)">{series.map((s) => <li key={s.dataKey} className="flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px]" style={{ background: s.fill ?? s.stroke }} />{s.name ?? s.dataKey}</li>)}</ul>}
      {shown && (
        <div className="pointer-events-none absolute z-10 max-w-[70%] rounded-[8px] border border-(--c-border) bg-(--c-card) px-2.5 py-2 text-[12px] shadow-md" style={{ top: flat ? Math.min(centre(on!) + 10, h - 60) : 4, ...(pointX > w / 2 ? { right: w - pointX + 10 } : { left: pointX + 10 }) }}>
          <p className="truncate font-medium">{full(at(shown, names))}</p>
          {series.map((s) => <p key={s.dataKey} className="flex items-center gap-1.5 whitespace-nowrap tabular-nums"><span className="h-2 w-2 rounded-full" style={{ background: s.fill ?? s.stroke }} />{s.name ?? s.dataKey}: {full(at(shown, s.dataKey))}</p>)}
        </div>
      )}
      <table className="sr-only"><caption>{label}</caption><thead><tr><th scope="col">{names}</th>{series.map((s) => <th key={s.dataKey} scope="col">{s.name ?? s.dataKey}</th>)}</tr></thead><tbody>{data.map((d, i) => <tr key={i}><th scope="row">{full(at(d, names))}</th>{series.map((s) => <td key={s.dataKey}>{full(at(d, s.dataKey))}</td>)}</tr>)}</tbody></table>
    </div>
  );
}
export const LineChart = (props: ChartProps) => <Chart {...props} bars={false} />;
export const BarChart = (props: ChartProps) => <Chart {...props} bars />;
