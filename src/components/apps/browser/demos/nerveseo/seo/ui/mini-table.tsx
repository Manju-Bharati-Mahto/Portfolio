import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function MiniTable({
  columns,
  rows,
  className,
  empty = "No data",
}: {
  columns: { header: ReactNode; align?: "left" | "right" | "center"; className?: string }[];
  rows: ReactNode[][];
  className?: string;
  empty?: ReactNode;
}) {
  return (
    <div className={cn("scroll-thin overflow-x-auto", className)}>
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr className="text-left text-[12.5px] text-(--n-text-3)">
            {columns.map((c, i) => (
              <th key={i} className={cn("border-b border-(--n-border) px-2 py-1.5 font-medium whitespace-nowrap first:pl-0 last:pr-0", c.align === "right" && "text-right", c.align === "center" && "text-center", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="py-6 text-center text-(--n-text-3)">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-(--n-border) last:border-0">
              {r.map((cell, j) => (
                <td key={j} className={cn("px-2 py-2 align-middle first:pl-0 last:pr-0", columns[j]?.align === "right" && "tabular-nums text-right whitespace-nowrap", columns[j]?.align === "center" && "text-center", columns[j]?.className)}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
