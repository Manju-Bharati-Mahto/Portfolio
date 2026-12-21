"use client";
/** What the Design pages share: who is signed in, people's names and pictures, cards and dialogs. */
import { createContext, useContext, useEffect, useId, useMemo, useState, type ElementType, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, X } from "lucide-react";
import { MONTHS, round1, type DesignData, type Person, type Span, type StopwatchStatus } from "@/lib/demos/nerve-dept-design";
import { Overlay } from "../../main/host";
import { cx } from "../../main/ui";
import { useDesign } from "./store";

export const MeContext = createContext("");
export function useMe(): Person {
  const id = useContext(MeContext);
  const people = useDesign((s) => s.data.people);
  return people.find((p) => p.id === id) ?? people[0];
}
export const useData = <T,>(pick: (data: DesignData) => T) => useDesign((s) => pick(s.data));
/** Everyone who sends in daily reports. The admin does not. */
export function useTeam() {
  const people = useDesign((s) => s.data.people);
  return useMemo(() => people.filter((p) => p.role !== "admin"), [people]);
}
export function useNames() {
  const people = useDesign((s) => s.data.people);
  return useMemo(() => {
    const map = new Map(people.map((p) => [p.id, p]));
    return { person: (id: string) => map.get(id), name: (id: string | null) => (id && map.get(id)?.full_name) || "Former member" };
  }, [people]);
}

/* ── Looks ─────────────────────────────────────────────────────────────── */

export const C = {
  card: "rounded-2xl border border-gray-100 bg-(--nv-surface)",
  head: "text-(--bp-700)",
  sub: "text-(--bp-600)",
  h1: "text-2xl font-extrabold text-(--bp-700) @2xl:text-3xl",
  h3: "text-lg font-bold text-(--bp-700)",
  note: "text-xs font-semibold text-(--bp-600)",
  main: "inline-flex items-center justify-center gap-2 rounded-xl bg-(--dz-fill) px-4 py-2 text-sm font-semibold text-(--nerve-on-primary) hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 @max-3xl:min-h-10",
  plain: "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-(--nv-surface) px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 @max-3xl:min-h-10",
  danger: "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 @max-3xl:min-h-10",
  small: "inline-flex items-center justify-center gap-1.5 rounded-lg bg-(--dz-fill) px-3 py-1.5 text-xs font-semibold text-(--nerve-on-primary) hover:brightness-110 disabled:opacity-50 @max-3xl:min-h-10",
  smallPlain: "inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-(--nv-surface) px-3 py-1.5 text-xs font-semibold text-(--bp-700) hover:bg-gray-50 disabled:opacity-50 @max-3xl:min-h-10",
  input: "w-full min-w-0 rounded-lg border border-gray-200 bg-(--nv-surface) px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-(--bp-600) focus:outline-hidden focus:ring-2 focus:ring-(--bp-200) disabled:opacity-60 @max-3xl:min-h-10",
  label: "mb-1 block text-xs font-semibold text-gray-600",
  icon: "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30 @max-3xl:h-10 @max-3xl:w-10",
  empty: "py-10 text-center text-sm text-gray-400",
} as const;
export const HATCH = "repeating-linear-gradient(45deg, var(--bp-200) 0 2px, var(--bp-50) 2px 7px)";
export const HATCH_LATER = "repeating-linear-gradient(45deg, var(--nv-line) 0 2px, transparent 2px 7px)";
export const TEAM_COLORS = ["#013F37", "#015D52", "#017A6A", "#009B82", "#0BB196", "#3FC8AC", "#7DD8C1", "#B9E7D6"];
export const PIE_COLORS = ["#00827F", "#1B6CA8", "#2E8B57", "#7B3F9E", "#C8A951", "#00B4C8", "#2D5A8E", "#3D9970"];

/* ── Words ─────────────────────────────────────────────────────────────── */

const local = (day: string) => new Date(`${day}T00:00:00`);
export const shortDay = (day: string) => local(day).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const weekDay = (day: string) => local(day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const longDay = (day: string) => local(day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fullDay = (day: string) => local(day).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const clock = (stamp: string) => new Date(stamp).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
export const monthName = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;
export const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export const hrs = (n: number) => `${round1(n)}h`;

/* ── Parts ─────────────────────────────────────────────────────────────── */

export function Avatar({ person, size = 36, tone = "bg-green-100 text-green-800", ring }: { person?: Person; size?: number; tone?: string; ring?: boolean }) {
  const name = person?.full_name ?? "?";
  const look = cx("shrink-0 rounded-full", ring && "ring-2 ring-(--nv-surface)");
  // eslint-disable-next-line @next/next/no-img-element -- a picture the visitor picked, held in memory
  if (person?.avatar_url) return <img src={person.avatar_url} alt={name} width={size} height={size} className={cx(look, "object-cover")} style={{ width: size, height: size }} />;
  return <span aria-hidden="true" className={cx(look, tone, "flex items-center justify-center font-bold")} style={{ width: size, height: size, fontSize: size * 0.33 }}>{name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}</span>;
}

export function StatCard({ title, value, sub, badge, dark, onClick }: { title: string; value: ReactNode; sub?: string; badge?: number; dark?: boolean; onClick?: () => void }) {
  const Box: ElementType = onClick ? "button" : "div";
  const soft = dark ? "text-white/85" : "text-gray-500";
  return (
    <Box {...(onClick ? { type: "button", onClick } : {})} className={cx("relative flex min-h-[110px] min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-4 text-left @2xl:min-h-[130px] @2xl:p-5", dark ? "text-white" : "border border-gray-100 bg-(--nv-surface)")}
      style={dark ? { background: "radial-gradient(ellipse at 80% 20%, rgba(255,255,255,.1), transparent 65%), linear-gradient(135deg, var(--dz-from) 0%, var(--dz-mid) 45%, #2f7355 100%)" } : undefined}>
      <span className="flex items-start justify-between gap-2">
        <span className={cx("text-sm font-medium", soft)}>{title}</span>
        {onClick && <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border", dark ? "border-white/40 bg-white/10" : "border-gray-200")}><ArrowUpRight className={cx("h-3.5 w-3.5", dark ? "text-white" : "text-gray-400")} /></span>}
      </span>
      <span>
        <span className={cx("block text-3xl font-bold leading-none tabular-nums @2xl:text-4xl", !dark && "text-gray-800")}>{value}</span>
        <span className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          {badge !== undefined && <span className={cx("inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold", dark ? "bg-white/15 text-white" : "bg-green-100 text-green-700")}>{badge}<ArrowUpRight className="h-3 w-3" /></span>}
          {sub && <span className={cx("text-xs", soft)}>{sub}</span>}
        </span>
      </span>
    </Box>
  );
}

const STATUS: Record<StopwatchStatus, [string, string]> = { idle: ["Not started", "bg-gray-100 text-gray-600"], running: ["Running", "bg-amber-100 text-amber-700"], paused: ["Paused", "bg-orange-100 text-orange-700"], finished: ["Finished", "bg-green-100 text-green-700"] };
export const StatusBadge = ({ status, at }: { status: StopwatchStatus; at?: string | null }) => (
  <span className="inline-flex flex-col items-start">
    <span className={cx("whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide", STATUS[status][1])}>{STATUS[status][0]}</span>
    {at && (status === "paused" || status === "finished") && <span className="mt-0.5 whitespace-nowrap text-[10px] text-gray-500">at {clock(at)}</span>}
  </span>
);
export const Pill = ({ tone, children }: { tone: "good" | "warn" | "bad" | "info" | "off"; children: ReactNode }) => (
  <span className={cx("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold", { good: "bg-green-100 text-green-700", warn: "bg-amber-100 text-amber-800", bad: "bg-red-50 text-red-700", info: "bg-blue-50 text-blue-700", off: "bg-gray-100 text-gray-600" }[tone])}>{children}</span>
);

/** The white rounded dialog of the Design pages, with its heading fixed above the part that scrolls. */
export function Dialog({ title, sub, icon, actions, onClose, width = "max-w-xl", footer, children }: { title: ReactNode; sub?: ReactNode; icon?: ReactNode; actions?: ReactNode; onClose: () => void; width?: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <Overlay onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }} className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 p-3 outline-hidden nerve-overlay-in @2xl:p-4">
      <div className={cx("flex max-h-[calc(100cqh-1.5rem)] w-full flex-col overflow-hidden rounded-2xl bg-(--nv-surface) shadow-2xl animate-scale-in", width)}>
        <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-4 py-3.5 @2xl:px-6">
          {icon}
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold text-(--bp-700)">{title}</h2>
            {sub && <p className={cx(C.note, "mt-0.5")}>{sub}</p>}
          </div>
          {actions}
          <button type="button" onClick={onClose} aria-label="Close" className={cx(C.icon, "-mr-2")}><X className="h-5 w-5" /></button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 @2xl:px-6">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-gray-100 px-4 py-3 @2xl:px-6">{footer}</div>}
      </div>
    </Overlay>
  );
}

export const Field = ({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) => <label className={cx("block min-w-0", className)}><span className={C.label}>{label}</span>{children}</label>;

/** Ticks several people. The list opens under its button, inside the page, so nothing cuts it off. */
export function PeoplePicker({ people, value, onChange, label, none, all }: { people: Person[]; value: string[]; onChange: (ids: string[]) => void; label: string; none: string; all?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const text = !value.length ? none : value.length < 3 ? people.filter((p) => value.includes(p.id)).map((p) => p.full_name).join(", ") : `${value.length} selected`;
  return (
    <div className="min-w-0" onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); } }}>
      <span id={id} className={C.label}>{label}</span>
      <button type="button" aria-expanded={open} aria-labelledby={`${id} ${id}v`} onClick={() => setOpen(!open)} className={cx(C.input, "flex items-center justify-between gap-2 text-left")}>
        <span id={`${id}v`} className={cx("truncate", !value.length && "text-gray-500")}>{text}</span><ChevronDown className={cx("h-4 w-4 shrink-0 text-gray-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="mt-1 max-h-52 overflow-y-auto rounded-lg border border-gray-200 bg-(--nv-surface) py-1">
          {all && <Tick label={all} on={!value.length} onChange={() => onChange([])} />}
          {people.map((p) => <Tick key={p.id} label={p.full_name} on={value.includes(p.id)} onChange={() => onChange(value.includes(p.id) ? value.filter((v) => v !== p.id) : [...value, p.id])} />)}
          {!people.length && <p className="px-3 py-2 text-xs text-gray-400">No other members</p>}
        </div>
      )}
    </div>
  );
}
export const Tick = ({ label, on, onChange }: { label: ReactNode; on: boolean; onChange: () => void }) => (
  <label className="flex min-h-9 cursor-pointer items-center gap-2.5 px-3 hover:bg-green-50 @max-3xl:min-h-10"><input type="checkbox" checked={on} onChange={onChange} className="h-4 w-4 shrink-0 accent-(--dz-fill)" /><span className="min-w-0 truncate text-sm text-gray-800">{label}</span></label>
);

/** Buttons where one is chosen, such as the period of a chart. */
export function Choice<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, ReactNode][]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {options.map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={cx("rounded-lg px-3 py-1 text-xs font-semibold @max-3xl:min-h-10", value === id ? "bg-(--dz-fill) text-(--nerve-on-primary)" : "bg-gray-100 text-gray-600 hover:bg-gray-200")}>{text}</button>)}
    </div>
  );
}
export const SPANS: [Span, string][] = [["week", "1 Week"], ["month", "1 Month"], ["6months", "6 Months"], ["custom", "Custom"]];
export const DateInput = ({ label, value, onChange, min, max, className }: { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string; className?: string }) => (
  <input type="date" aria-label={label} value={value} min={min} max={max} onChange={(e) => onChange(e.target.value)} className={cx("min-w-0 rounded-lg border border-gray-200 bg-(--nv-surface) px-2 py-1 text-xs text-gray-800 @max-3xl:min-h-10", className)} />
);
export const FromTo = ({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (v: string) => void; setTo: (v: string) => void }) => (
  <span className="flex flex-wrap items-center gap-1.5"><DateInput label="From" value={from} onChange={setFrom} max={to || undefined} /><span className="text-xs text-gray-500">to</span><DateInput label="To" value={to} onChange={setTo} min={from || undefined} /></span>
);
export const PageHead = ({ title, sub, children }: { title: ReactNode; sub: ReactNode; children?: ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0"><h1 className="text-[24px] font-semibold leading-tight tracking-[-0.01em] text-(--nv-ink)">{title}</h1><p className="mt-1 text-[13px] text-(--nv-sub)">{sub}</p></div>
    {children}
  </div>
);

/** The current time, kept fresh for running timers and countdowns. */
export function useNow(every = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
