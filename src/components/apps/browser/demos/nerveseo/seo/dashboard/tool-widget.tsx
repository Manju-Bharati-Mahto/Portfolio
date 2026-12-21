import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Wrench } from "lucide-react";
import { Link } from "../router";
import { timeAgo } from "@/lib/demos/nerveseo-format";
import type { ToolSummary } from "@/lib/demos/nerveseo-projects-summary-types";
import { cn } from "@/lib/cn";
import { toolByHref } from "../shell/nav";
import { Sparkline } from "../shared/badges";
import { Spinner } from "../ui/feedback";

export function widgetTool(s: Pick<ToolSummary, "href" | "label">) {
  const t = toolByHref(s.href.split("?")[0]);
  return { icon: t?.icon ?? Wrench, description: t?.description ?? "", label: s.label || t?.label || "Tool" };
}

export function WidgetDelta({ delta, upIsGood = true, className }: { delta: number | null | undefined; upIsGood?: boolean; className?: string }) {
  if (delta == null || Number.isNaN(delta)) return null;
  if (delta === 0) return <span className={cn("text-[13px] text-(--n-text-3)", className)}>±0</span>;
  const good = delta > 0 === upIsGood;
  const v = Math.abs(delta);
  return (
    <span className={cn("tabular-nums inline-flex items-center text-[13px] font-medium", good ? "text-(--n-good-ink)" : "text-(--n-critical-ink)", className)}>
      {delta > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {v >= 100 ? Math.round(v).toLocaleString("en-US") : v.toFixed(v % 1 ? 1 : 0)}
    </span>
  );
}

export function ToolWidget({ summary: s, className }: { summary: ToolSummary; className?: string }) {
  const meta = widgetTool(s);
  const Icon = meta.icon;
  const broken = s.href === "#" || !s.href;
  return (
    <div className={cn("flex flex-col rounded-lg border @2xl:min-h-[132px] border-(--n-border) bg-(--n-surface) p-3.5", s.state === "empty" && "border-dashed bg-(--n-surface-2)", className)}>
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-(--n-brand-soft) text-(--n-brand-ink)">
          <Icon className="h-3.5 w-3.5" />
        </span>
        {broken ? (
          <span className="truncate text-[14px] font-semibold text-(--n-text)">{meta.label}</span>
        ) : (
          <Link href={s.href} className="truncate text-[14px] font-semibold text-(--n-text) hover:text-(--n-link)">
            {meta.label}
          </Link>
        )}
        {s.state === "ready" && s.updatedAt && <span className="ml-auto shrink-0 text-[12px] text-(--n-text-3)">{timeAgo(s.updatedAt)}</span>}
      </div>

      {s.state === "ready" && (
        <>
          <div className="mt-2.5 flex items-end justify-between gap-2">
            <div className="min-w-0">
              {s.headline && <div className="truncate text-[12.5px] text-(--n-text-3)">{s.headline.label}</div>}
              <div className="flex flex-wrap items-baseline gap-x-1.5">
                <Link href={s.href} className="text-[23px] leading-tight font-semibold tracking-tight text-(--n-text) hover:text-(--n-link)">
                  {s.headline?.value ?? "Ready"}
                </Link>
                <WidgetDelta delta={s.headline?.delta} upIsGood={s.headline?.upIsGood} />
              </div>
            </div>
            {s.spark && s.spark.length > 1 && <Sparkline values={s.spark} width={76} height={28} />}
          </div>
          {s.stats && s.stats.length > 0 && (
            <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-(--n-border) pt-2 text-[12.5px]">
              {s.stats.slice(0, 3).map((st) => (
                <div key={st.label} className="min-w-0">
                  <dt className="truncate text-(--n-text-3)">{st.label}</dt>
                  <dd className="tabular-nums truncate font-medium text-(--n-text)">{st.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {s.note && !s.stats?.length && <p className="mt-auto pt-2 text-[13px] text-(--n-text-3)">{s.note}</p>}
        </>
      )}

      {s.state === "empty" && (
        <>
          <p className="mt-2 line-clamp-2 text-[13px] text-(--n-text-3)">{s.note || meta.description}</p>
          <div className="mt-auto pt-2.5">
            <Link href={s.href} className="inline-flex items-center gap-1 text-[13.5px] font-medium text-(--n-link) hover:underline">
              {s.cta || "Set up"} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </>
      )}

      {s.state === "running" && (
        <div className="mt-3 flex flex-1 flex-col justify-center gap-1.5">
          <div className="flex items-center gap-2 text-[14px] font-medium text-(--n-text)">
            <Spinner className="h-3.5 w-3.5" /> Running…
          </div>
          <p className="line-clamp-2 text-[13px] text-(--n-text-3)">{s.note || "Results will appear here when the job finishes."}</p>
        </div>
      )}

      {s.state === "error" && (
        <div className="mt-2.5 flex flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-1.5 text-[13.5px] font-medium text-(--n-critical-ink)">
            <AlertTriangle className="h-3.5 w-3.5" /> Could not load
          </div>
          <p className="line-clamp-3 text-[13px] break-words text-(--n-text-3)">{s.note || "The tool reported an error."}</p>
        </div>
      )}
    </div>
  );
}

export function ToolCell({ summary: s }: { summary: ToolSummary | undefined }) {
  if (!s) return <span className="text-(--n-text-3)">n/a</span>;
  if (s.state === "empty")
    return (
      <Link href={s.href} className="inline-flex items-center gap-0.5 text-[13.5px] text-(--n-link) hover:underline" title={s.cta || "Set up"}>
        Set up
      </Link>
    );
  if (s.state === "running")
    return (
      <span className="inline-flex items-center gap-1.5 text-[13.5px] text-(--n-text-2)">
        <Spinner className="h-3 w-3" /> Running
      </span>
    );
  if (s.state === "error")
    return (
      <span className="inline-flex items-center gap-1 text-[13.5px] text-(--n-critical-ink)" title={s.note}>
        <AlertTriangle className="h-3.5 w-3.5" /> Error
      </span>
    );
  return (
    <Link href={s.href} className="group inline-flex flex-col items-end leading-tight" title={s.headline?.label}>
      <span className="inline-flex items-center gap-1">
        <span className="font-semibold text-(--n-text) group-hover:text-(--n-link)">{s.headline?.value ?? "Ready"}</span>
        <WidgetDelta delta={s.headline?.delta} upIsGood={s.headline?.upIsGood} />
      </span>
      {s.headline?.label && <span className="text-[12px] text-(--n-text-3)">{s.headline.label}</span>}
    </Link>
  );
}
