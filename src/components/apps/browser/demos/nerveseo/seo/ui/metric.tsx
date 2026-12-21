import { Link } from "../router";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { InfoTip } from "./tooltip";

export function Metric({
  label,
  value,
  delta,
  deltaLabel,
  upIsGood = true,
  sub,
  href,
  info,
  size = "md",
  className,
  children,
}: {
  label: ReactNode;
  value: ReactNode;
  delta?: number | null;
  deltaLabel?: string;
  upIsGood?: boolean;
  sub?: ReactNode;
  href?: string;
  info?: string;
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
  children?: ReactNode;
}) {
  const valueCls = { sm: "text-[18px]", md: "text-[23px]", lg: "text-[29px]", hero: "text-[41px] leading-none" }[size];
  const good = delta == null ? null : delta === 0 ? null : delta > 0 === upIsGood;
  const content = (
    <span className={cn("font-semibold tracking-tight text-(--n-text)", href && "text-(--n-link) hover:underline", valueCls)}>{value}</span>
  );
  return (
    <div data-ui="metric" className={cn("min-w-0", className)}>
      <div className="flex items-center gap-1 text-[13.5px] text-(--n-text-2)">
        <span className="truncate">{label}</span>
        {info && <InfoTip text={info} />}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        {href ? <Link href={href}>{content}</Link> : content}
        {delta != null && (
          <span className={cn("inline-flex items-center text-[13px] font-medium", good === null ? "text-(--n-text-3)" : good ? "text-(--n-good-ink)" : "text-(--n-critical-ink)")}>
            {delta > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : delta < 0 ? <ArrowDownRight className="h-3.5 w-3.5" /> : null}
            {delta > 0 ? "+" : ""}
            {delta.toFixed(Math.abs(delta) < 10 ? 1 : 0)}%{deltaLabel && <span className="ml-1 font-normal text-(--n-text-3)">{deltaLabel}</span>}
          </span>
        )}
      </div>
      {sub && <div className="mt-0.5 text-[13px] text-(--n-text-3)">{sub}</div>}
      {children}
    </div>
  );
}

export function MetricStrip({ children, className }: { children: ReactNode; className?: string }) {
  return <div data-ui="metric-strip" className={cn("grid divide-y divide-(--n-border) @2xl:grid-flow-col @2xl:auto-cols-fr @2xl:divide-x @2xl:divide-y-0 [&>*]:px-4 [&>*]:py-3", className)}>{children}</div>;
}
