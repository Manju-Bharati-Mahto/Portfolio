"use client";
import { type ReactNode } from "react";
import { formatElapsed, type StopwatchStatus } from "@/lib/demos/nerve-dept-branding-types";
import { clock } from "../host";
import { Badge, CHART2, type Hue } from "../parts/member";

/** Small things several member pages share. */
export const DAILY_TARGET_HOURS = 8;
export const labelElapsed = (seconds: number) => formatElapsed(seconds).replace(/(\d+)h\b/, "$1hr");
export const TEXT_LINK = "text-[13px] font-medium text-(--nv-ink) hover:underline underline-offset-4 cursor-pointer";
export const CATEGORY_COLORS = [...CHART2.series, "#64748B", "#DC2626"];
export const CardTitle = ({ title, sub }: { title: ReactNode; sub?: ReactNode }) => (
  <span className="flex flex-col gap-0.5 min-w-0"><span>{title}</span>{sub && <span className="text-[12px] font-normal text-(--nv-sub) tracking-normal">{sub}</span>}</span>
);

const ROW_STATUS: Record<StopwatchStatus, [string, Hue]> = { idle: ["Not started", "grey"], running: ["Running", "amber"], paused: ["Paused", "blue"], finished: ["Finished", "green"] };
export function RowStatus({ status, lastPausedAt }: { status: StopwatchStatus; lastPausedAt?: string | null }) {
  const [label, hue] = ROW_STATUS[status];
  return (
    <div className="inline-flex flex-col items-start">
      <Badge hue={hue}>{label}</Badge>
      {lastPausedAt && (status === "paused" || status === "finished") && <span className="text-[11px] text-(--nv-sub) mt-0.5 whitespace-nowrap">at {clock(lastPausedAt)}</span>}
    </div>
  );
}
