"use client";
import { Check, Pause, Play, Repeat, Square } from "lucide-react";
import { rowSeconds, stepTimer, type TimerStep } from "@/lib/demos/nerve-dept-branding";
import { type DailyReportRow, timeToHours } from "@/lib/demos/nerve-dept-branding-types";
import { useNow } from "../host";
import { labelElapsed } from "../shared/Bits";
import { Badge, cx, L } from "../parts/member";
import { act } from "../store";

/** Start, pause, resume and finish one row's timer. Everything the buttons do is kept straight away. */
export function RowTimer({ reportId, row, disabled }: { reportId: string; row: DailyReportRow; disabled?: boolean }) {
  const running = row.stopwatch_status === "running", done = row.stopwatch_status === "finished";
  const now = useNow(running ? 1000 : 0);
  const seconds = rowSeconds(row, now);
  const text = labelElapsed(seconds || Math.round(timeToHours(row.time_taken) * 3600));
  if (disabled) return <span className="text-[13px] text-(--nv-ink) tabular-nums">{text}</span>;
  const ready = !!(row.type_of_work && row.sub_category && row.specific_work.trim());
  const step = (s: TimerStep) => act((d, at) => stepTimer(d, reportId, row.id, s, at), s === "finish" ? "Finished. The row moved down to Completed." : undefined);
  const btn = cx(L.btn, L.btnSm, "gap-1");
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span title={row.carried_over_from_row_id ? "Carried over from a previous day" : undefined}
        className={cx("inline-flex items-center h-8 px-2 rounded-[6px] text-[12px] font-mono tabular-nums border shrink-0", running ? "bg-[var(--nerve-primary-soft)] text-[var(--nerve-primary-text)] border-[var(--nerve-primary-soft-border)]" : done ? "bg-(--nv-canvas) text-(--nv-sub) border-(--nv-border)" : "bg-(--nv-surface) text-(--nv-body) border-(--nv-border)")}>
        {running && <span className="w-1.5 h-1.5 rounded-full bg-[var(--nerve-primary)] mr-1.5 animate-pulse shrink-0" />}
        {text}
        {row.carried_over_from_row_id && <Repeat className="inline-block w-3 h-3 ml-1 opacity-60" />}
      </span>
      {row.stopwatch_status === "idle" && <button type="button" onClick={() => step("start")} disabled={!ready} title={ready ? "Start tracking" : "Fill in type, sub-category and description first"} className={cx(btn, L.btnPrimary)}><Play className="w-3 h-3" /> Start</button>}
      {running && <button type="button" onClick={() => step("pause")} className={cx(btn, L.btnSecondary)}><Pause className="w-3 h-3" /> Pause</button>}
      {row.stopwatch_status === "paused" && <button type="button" onClick={() => step("start")} disabled={!ready} className={cx(btn, L.btnPrimary)}><Play className="w-3 h-3" /> Resume</button>}
      {(running || row.stopwatch_status === "paused") && <button type="button" onClick={() => step("finish")} title="Finish and lock this duration" className={cx(btn, L.btnSecondary)}><Square className="w-3 h-3" /> Finish</button>}
      {done && <Badge hue="green" className="!h-8"><Check className="w-3 h-3" /> Done</Badge>}
    </div>
  );
}
