import { Link } from "../router";
import { cn } from "@/lib/cn";

export function Bar({ value, color = "var(--n-series-1)", className, track = true, max = 100 }: { value: number; color?: string; className?: string; track?: boolean; max?: number }) {
  const w = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full", track && "bg-(--n-surface-3)", className)} role="meter" aria-valuenow={Math.round(w)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full" style={{ width: `${w}%`, background: color }} />
    </div>
  );
}

export function ScoreRing({
  value,
  size = 96,
  stroke = 9,
  color,
  label,
  sub,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  sub?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const auto = v >= 80 ? "var(--n-good)" : v >= 60 ? "var(--n-warning)" : v >= 40 ? "var(--n-serious)" : "var(--n-critical)";
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--n-surface-3)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color ?? auto} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-semibold text-(--n-text)" style={{ fontSize: size * 0.26 }}>
          {label ?? `${Math.round(v)}%`}
        </span>
        {sub && <span className="text-[12px] text-(--n-text-3)">{sub}</span>}
      </div>
    </div>
  );
}

export function Gauge({ value, color, size = 140, label, sub }: { value: number; color: string; size?: number; label?: string; sub?: string }) {
  const stroke = size * 0.1;
  const r = (size - stroke) / 2;
  const half = Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const h = size / 2 + stroke / 2;
  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`}>
        <path d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`} fill="none" stroke="var(--n-surface-3)" strokeWidth={stroke} strokeLinecap="round" />
        <path d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(v / 100) * half} ${half}`} />
      </svg>
      <div className="absolute bottom-0 flex flex-col items-center">
        <span className="leading-none font-semibold text-(--n-text)" style={{ fontSize: size * 0.2 }}>
          {label ?? Math.round(v)}
        </span>
        {sub && <span className="mt-0.5 text-[12.5px] text-(--n-text-3)">{sub}</span>}
      </div>
    </div>
  );
}

export function DistributionBar({
  segments,
  className,
  showLegend = true,
  format = (_value: number, share: number) => `${share.toFixed(1)}%`,
}: {
  segments: { label: string; value: number; color: string; href?: string }[];
  className?: string;
  showLegend?: boolean;
  format?: (value: number, share: number) => string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div className={className}>
      <div className="flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <div key={s.label} title={`${s.label}: ${format(s.value, (s.value / total) * 100)}`} style={{ width: `${(s.value / total) * 100}%`, background: s.color }} className="h-full first:rounded-l-full last:rounded-r-full" />
          ))}
      </div>
      {showLegend && (
        <ul className="mt-2.5 grid gap-1.5 text-[13.5px]">
          {segments.map((s) => (
            <li key={s.label}>
              {(() => {
                const row = (
                  <>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: s.color }} aria-hidden />
                    <span className={s.href ? "flex-1 truncate text-(--n-link) group-hover:underline" : "flex-1 truncate text-(--n-text-2)"}>{s.label}</span>
                    <span className="tabular-nums font-medium text-(--n-text)">{format(s.value, (s.value / total) * 100)}</span>
                  </>
                );
                return s.href ? <Link href={s.href} scroll={false} className="group -mx-1 flex items-center gap-2 rounded px-1 hover:bg-(--n-surface-2)">{row}</Link> : <div className="flex items-center gap-2">{row}</div>;
              })()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
