import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { compact } from "@/lib/demos/nerveseo-format";
import type { SlimFacts } from "@/lib/demos/nerveseo-reports-build";
import { AsBadge, DomainLink } from "../shared/badges";
import { Badge } from "../ui/badge";
import { MiniTable } from "../ui/mini-table";

function Section({ n, title, description, children, className }: { n: number; title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("report-section mt-8 first:mt-0", className)}>
      <div className="mb-3 flex items-baseline gap-2.5 border-b border-(--n-border) pb-2">
        <span className="tabular-nums text-[13px] font-semibold text-(--n-text-3)">{String(n).padStart(2, "0")}</span>
        <h2 className="text-[18px] font-semibold tracking-tight text-(--n-text)">{title}</h2>
        <span className="ml-auto h-1 w-10 rounded-full" style={{ background: "var(--report-accent)" }} aria-hidden />
      </div>
      {description && <p className="-mt-1 mb-3 text-[13.5px] text-(--n-text-3)">{description}</p>}
      {children}
    </section>
  );
}

export const Sub = ({ children }: { children: ReactNode }) => <div className="mb-2 text-[13.5px] font-semibold text-(--n-text-2)">{children}</div>;
export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("rounded-lg border border-(--n-border) p-3.5", className)}>{children}</div>;
export const last12 = <T,>(a: T[]) => a.slice(-12);

export type ReportBlocks = Record<string, { title: string; description?: string; body: ReactNode }>;
/** The chosen sections, in the order of the builder, with their numbers. */
export function Blocks({ blocks, sections }: { blocks: ReportBlocks; sections: string[] }) {
  const list = sections.filter((s) => blocks[s]);
  return (
    <>
      {list.map((id, i) => (
        <Section key={id} n={i + 1} title={blocks[id].title} description={blocks[id].description}>
          {blocks[id].body}
        </Section>
      ))}
    </>
  );
}

export function ComparisonTable({ rows, db, highlight }: { rows: SlimFacts[]; db: string; highlight?: string }) {
  return (
    <MiniTable
      columns={[{ header: "Domain" }, { header: "AS", align: "right" }, { header: "Organic traffic", align: "right" }, { header: "Change", align: "right" }, { header: "Keywords", align: "right" }, { header: "Paid traffic", align: "right" }, { header: "Ref. domains", align: "right" }]}
      rows={rows.map((r) => [
        <span key="d" className="inline-flex items-center gap-1.5">
          <DomainLink domain={r.domain} db={db} className={r.domain === highlight ? "font-semibold" : ""} />
          {r.domain === highlight && <Badge tone="brand" className="h-4 px-1 text-[11px]">You</Badge>}
        </span>,
        <AsBadge key="a" score={r.authorityScore} />,
        compact(r.organicTraffic),
        <span key="c" className={r.trafficChangePct > 0 ? "text-(--n-good-ink)" : r.trafficChangePct < 0 ? "text-(--n-critical-ink)" : "text-(--n-text-3)"}>
          {r.trafficChangePct > 0 ? "+" : ""}
          {r.trafficChangePct.toFixed(1)}%
        </span>,
        compact(r.organicKeywords),
        compact(r.paidTraffic),
        compact(r.referringDomains),
      ])}
    />
  );
}

/** One row per month, with a column for each domain. */
export function trendByDomain(rows: SlimFacts[], key: keyof SlimFacts["history"][number]) {
  const months = last12(rows[0]?.history ?? []).map((h) => h.month);
  return months.map((m) => {
    const point: Record<string, string | number> = { month: m };
    rows.forEach((r, i) => {
      const h = r.history.find((x) => x.month === m);
      point[`d${i}`] = h ? Number(h[key]) : 0;
    });
    return point;
  });
}

