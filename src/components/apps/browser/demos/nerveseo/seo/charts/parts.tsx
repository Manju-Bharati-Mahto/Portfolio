import { cn } from "@/lib/cn";

/** The card that follows the pointer on every chart. */
export function ChartTooltip({ label, rows }: { label?: string; rows: { label: string; color: string; value: string }[] }) {
  return (
    <div className="w-max max-w-64 min-w-40 rounded-lg border border-(--n-border) bg-(--n-surface) px-3 py-2 text-[13px] shadow-(--n-shadow-md)">
      {label && <div className="mb-1.5 font-medium text-(--n-text)">{label}</div>}
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
            <span className="flex-1 text-(--n-text-2)">{r.label}</span>
            <span className="font-medium tabular-nums text-(--n-text)">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The same numbers as a table, for screen readers. */
export const ChartTable = ({ head, rows }: { head: string[]; rows: string[][] }) => (
  <table className="sr-only top-0 left-0">
    <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h || "Point"}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j ? <td key={j}>{c}</td> : <th key={j} scope="row">{c}</th>))}</tr>)}</tbody>
  </table>
);

/** Clicking an item hides or shows its series. */
export function ChartLegend({ items, hidden, onToggle, className }: { items: { key: string; label: string; color: string; dashed?: boolean }[]; hidden?: Set<string>; onToggle?: (key: string) => void; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]", className)}>
      {items.map((it) => {
        const off = hidden?.has(it.key);
        return (
          <li key={it.key}>
            <button type="button" data-ui="chart-legend-item" onClick={() => onToggle?.(it.key)} disabled={!onToggle} className={cn("inline-flex items-center gap-1.5 text-(--n-text-2) transition-opacity", onToggle && "hover:text-(--n-text)", off && "opacity-40")} aria-pressed={!off}>
              {it.dashed ? <span className="h-0 w-3.5 border-t-2 border-dashed" style={{ borderColor: it.color }} aria-hidden /> : <span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} aria-hidden />}
              {it.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
