"use client";
import { type CSSProperties, useMemo, useState } from "react";
import { CalendarOff, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { leaveEnd, leavesFor } from "@/lib/demos/nerve-dept-branding";
import { type BrandingLeave, MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { monthEnd, monthStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { dayMonth, longDay, useData } from "../host";
import { Avatar, Badge, CardHead, cx, DS, EmptyState, StatusPill, toneForStatus } from "../parts/admin";

/** Everyone's leave on one month, a strip for each request. */
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STRIPS = ["#1D4ED8", "#6D28D9", "#BE123C", "#B45309", "#0F766E", "#A21CAF", "#4D7C0F", "#334155"];
interface Strip { leave: BrandingLeave; color: string; col: number; span: number; lane: number; first: string; starts: boolean; ends: boolean }

/** The month in weeks. Requests that share a day go on separate lines. */
function weeksOf(month: string, leaves: BrandingLeave[]) {
  const people = [...new Set(leaves.map((l) => l.user_id))].sort();
  const start = new Date(`${month}T00:00:00`).getDay(), days = daysBetween(month, monthEnd(month)) + 1;
  const cells = Array.from({ length: Math.ceil((start + days) / 7) * 7 }, (_, i) => (i < start || i >= start + days ? null : addDays(month, i - start)));
  return Array.from({ length: cells.length / 7 }, (_, w) => {
    const week = cells.slice(w * 7, w * 7 + 7), busyUntil: number[] = [];
    const strips = leaves.filter((l) => l.status !== "rejected").flatMap((leave) => {
      const end = leaveEnd(leave), cols = week.flatMap((day, col) => (day && day >= leave.leave_date && day <= end ? [col] : []));
      if (!cols.length) return [];
      return [{ leave, color: STRIPS[people.indexOf(leave.user_id) % STRIPS.length], col: cols[0], span: cols.length, first: week[cols[0]]!, starts: week[cols[0]] === leave.leave_date, ends: week[cols[cols.length - 1]] === end }];
    }).sort((a, b) => a.col - b.col || b.span - a.span).map((s): Strip => {
      let lane = busyUntil.findIndex((until) => s.col > until);
      if (lane < 0) lane = busyUntil.length;
      busyUntil[lane] = s.col + s.span - 1;
      return { ...s, lane };
    });
    return { days: week, strips, lanes: busyUntil.length };
  });
}
const initials = (name: string) => name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default function LeaveCalendar() {
  const data = useData((d) => d);
  const [month, setMonth] = useState(() => monthStart(today()));
  const [picked, setPicked] = useState<string | null>(null);
  const leaves = useMemo(() => leavesFor(data), [data]);
  const weeks = useMemo(() => weeksOf(month, leaves), [month, leaves]);
  const inMonth = leaves.filter((l) => l.leave_date <= monthEnd(month) && leaveEnd(l) >= month);
  const dayLeaves = picked ? leaves.filter((l) => l.leave_date <= picked && leaveEnd(l) >= picked) : [];
  const approved = (list: BrandingLeave[]) => list.filter((l) => l.status === "approved").length;
  const turn = (by: -1 | 1) => { setMonth(by < 0 ? monthStart(addDays(month, -1)) : addDays(monthEnd(month), 1)); setPicked(null); };
  const pick = (day: string) => setPicked(day === picked ? null : day);
  return (
    <div className="space-y-4">
      <div className={cx(DS.card, "p-3 @2xl:p-4")}>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="min-w-0"><p className={cx(DS.eyebrow, "mb-1")}>Month</p><h2 className="text-[16px] font-semibold text-(--nv-ink) tracking-[-0.01em]">{MONTHS[+month.slice(5, 7) - 1]} {month.slice(0, 4)}</h2></div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Badge tone="info" dot className="!h-8 !px-3">{inMonth.length} submitted</Badge>
              <Badge tone="success" dot className="!h-8 !px-3">{approved(inMonth)} approved</Badge>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => turn(-1)} className={DS.iconBtnSm} aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
              <button type="button" onClick={() => { setMonth(monthStart(today())); setPicked(null); }} className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}>Today</button>
              <button type="button" onClick={() => turn(1)} className={DS.iconBtnSm} aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 @2xl:gap-1.5 mb-1.5">
          {WEEKDAYS.map((d, i) => <div key={d} className={cx("text-[11px] font-medium text-center py-1", i ? "text-(--nv-sub)" : "text-(--nv-faint)")}>{d}</div>)}
        </div>
        <div className="space-y-1 @2xl:space-y-1.5">
          {weeks.map((week, w) => (
            <div key={w} className="relative grid grid-cols-7 gap-1 @2xl:gap-1.5 min-h-[max(44px,var(--strip-h))] @2xl:min-h-[max(84px,var(--strip-h))]" style={{ "--strip-h": `${30 + week.lanes * 22}px` } as CSSProperties}>
              {week.days.map((day, i) => day ? (
                <button key={day} type="button" onClick={() => pick(day)} aria-label={longDay(day)} aria-pressed={day === picked}
                  className={cx("rounded-[6px] border p-1 @2xl:p-1.5 flex flex-col items-start transition-colors cursor-pointer", day === picked ? "bg-[var(--nerve-primary-soft)] border-[var(--nerve-primary)]" : cx("bg-(--nv-surface) border-(--nv-border) hover:bg-(--nv-canvas) hover:border-(--nv-faint)", day === today() && "ring-2 ring-[var(--nerve-primary-soft-border)]"))}>
                  <span className={cx("text-[11px] font-semibold", day === today() ? "text-[var(--nerve-primary-text)]" : "text-(--nv-sub)")}>{+day.slice(8)}</span>
                </button>
              ) : <span key={i} />)}
              {week.strips.length > 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-[24px] grid grid-cols-7 gap-x-1 @2xl:gap-x-1.5 gap-y-0.5 auto-rows-[20px]">
                  {week.strips.map((s) => {
                    const name = s.leave.user_name ?? "Former member", end = leaveEnd(s.leave), pending = s.leave.status === "pending";
                    const when = end === s.leave.leave_date ? dayMonth(end) : `${dayMonth(s.leave.leave_date)} to ${dayMonth(end)}`;
                    return (
                      <button key={`${s.leave.id}-${s.first}`} type="button" onClick={() => pick(s.first)} title={`${name} · ${when} · ${s.leave.status} · ${s.leave.reason}`} aria-label={`${name}, leave ${when}, ${s.leave.status}`}
                        style={{ gridColumn: `${s.col + 1} / span ${s.span}`, gridRow: s.lane + 1, borderColor: s.color, ...(pending ? { backgroundColor: `color-mix(in srgb, ${s.color} 12%, white)`, color: s.color } : { backgroundColor: s.color, color: "#fff" }) }}
                        className={cx("pointer-events-auto h-5 min-w-0 flex items-center px-1 @2xl:px-1.5 border text-[11px] font-medium cursor-pointer hover:opacity-90", pending && "border-dashed", s.starts ? "ml-1 rounded-l-[5px]" : "border-l-0", s.ends ? "mr-1 rounded-r-[5px]" : "border-r-0")}>
                        <span className="truncate">
                          <span className="hidden @2xl:inline">{name}{s.leave.is_half_day && " · ½ day"}</span>
                          <span className="@2xl:hidden">{s.span === 1 ? initials(name) : name.split(" ")[0]}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-x-4 gap-y-1.5 flex-wrap text-[12px] text-(--nv-sub)">
          <span className="inline-flex items-center gap-1.5"><span className="w-5 h-3 rounded-[3px] bg-(--nv-sub)" aria-hidden="true" /> Approved</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-5 h-3 rounded-[3px] border border-dashed border-(--nv-sub) bg-(--nv-sub)/10" aria-hidden="true" /> Pending</span>
          <span>Each person keeps one colour. Pick a strip or a day for details.</span>
        </div>
      </div>
      {picked && (
        <div className={cx(DS.card, DS.cardPad, "space-y-4")}>
          <CardHead title={longDay(picked)} subtitle={`${dayLeaves.length} submitted, ${approved(dayLeaves)} approved`} />
          {!dayLeaves.length ? <EmptyState icon={CalendarOff} title="No leave requests on this day." compact /> : (
            <ul className="divide-y divide-(--nv-border)">
              {dayLeaves.map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar name={l.user_name} email={l.user_email} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-(--nv-ink) truncate">{l.user_name}</p>
                    <p className="text-[13px] text-(--nv-sub) break-words">{l.is_half_day ? "Half day" : "Full day"}{l.reason && `: ${l.reason}`}</p>
                  </div>
                  <StatusPill tone={toneForStatus(l.status)} className="capitalize shrink-0">{l.status}</StatusPill>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
