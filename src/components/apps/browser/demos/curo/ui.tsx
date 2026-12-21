import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { initials, type User } from "@/lib/demos/curo";
import { ratingOf } from "@/lib/demos/curo-rules";
import { useApp, useData } from "./app";
import s from "./curo.module.css";
import { Icon, type IconName } from "./icons";
import { scrolls, useCuro } from "./store";

export const C = { primary: "#f59e0b", dark: "#92400e", light: "#fcd34d", accent: "#4a2c0f", soft: "#b45309", good: "#4d7c0f", bg: "#fffbeb", bad: "#b91c1c", warn: "#ea580c", ink: "#3e2723", muted: "#78716c", line: "#f1e5c0", pink: "#e91e63" } as const;
export const mix = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/* ── Buttons ───────────────────────────────────────────────────────────── */

type Press = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: IconName; small?: boolean; red?: boolean };
const shape = (small?: boolean) => cn(s.press, "inline-flex items-center justify-center gap-2 rounded-[12px] disabled:bg-[#1d1b20]/12 disabled:text-[#1d1b20]/38 disabled:border-transparent", small ? "min-h-9 px-4 text-[14px]" : "min-h-[52px] w-full px-6 text-[16px]");
export const Spinner = ({ size = 22, color = "currentColor" }: { size?: number; color?: string }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={s.turn} aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" /></svg>
);
export function Filled({ icon, small, red, busy, className, children, ...rest }: Press & { busy?: boolean }) {
  return <button type="button" className={cn(shape(small), "font-bold", red ? "bg-[#b91c1c] text-white" : "bg-[#f59e0b] text-[#3e2723]", className)} {...rest} disabled={rest.disabled || busy}>{busy ? <Spinner /> : icon && <Icon name={icon} size={small ? 18 : 20} />}{children}</button>;
}
export function Outlined({ icon, small, red, className, children, ...rest }: Press) {
  return <button type="button" className={cn(shape(small), "border font-semibold", red ? "border-[#b91c1c]/40 text-[#b91c1c]" : "border-[#4a2c0f] text-[#4a2c0f]", className)} {...rest}>{icon && <Icon name={icon} size={small ? 18 : 20} />}{children}</button>;
}
export function Plain({ icon, red, className, children, ...rest }: Omit<Press, "small">) {
  return <button type="button" className={cn(s.press, "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-3 text-[14px] font-medium disabled:opacity-40", red ? "text-[#b91c1c]" : "text-[#4a2c0f]", className)} {...rest}>{icon && <Icon name={icon} size={18} />}{children}</button>;
}
export function IconButton({ icon, label, tonal, size = 24, color, badge, className, ...rest }: { icon: IconName; label: string; tonal?: boolean; size?: number; color?: string; badge?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={badge ? `${label}, ${badge} unread` : label} title={label} className={cn(s.press, "relative grid size-10 shrink-0 place-items-center rounded-full disabled:opacity-40", tonal && "size-12 bg-[#fbdebc] text-[#4a2c0f]", className)} style={{ color }} {...rest}>
      <Icon name={icon} size={size} />
      {!!badge && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#ba1a1a] px-1 text-[11px] font-medium leading-none text-white">{badge}</span>}
    </button>
  );
}

/* ── Page ──────────────────────────────────────────────────────────────── */

interface PageProps {
  title: ReactNode;
  /** Shows the back arrow. Tabs have none. */
  back?: boolean;
  onBack?: () => void;
  actions?: ReactNode;
  /** Under the title bar and above what scrolls, such as tabs */
  under?: ReactNode;
  children: ReactNode;
  /** Pinned under what scrolls */
  foot?: ReactNode;
  /** The page lays itself out, for maps and chats */
  fixed?: boolean;
  /** Remember the scroll position under this name */
  keep?: string;
  className?: string;
}
export function Page({ title, back, onBack, actions, under, children, foot, fixed, keep, className }: PageProps) {
  const app = useApp();
  const body = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useLayoutEffect(() => {
    if (keep && body.current) body.current.scrollTop = scrolls.get(keep) ?? 0;
  }, [keep]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 text-[#3e2723] transition-colors" style={{ background: scrolled ? "#fef8ee" : "#fff" }}>
        <div className={cn("flex min-h-14 items-center gap-1 pr-1", back ? "pl-1" : "pl-4")}>
          {back && <IconButton icon="back" label="Back" onClick={onBack ?? app.back} />}
          <h1 className={cn("min-w-0 flex-1 truncate text-[18px] font-semibold leading-tight", back && "pl-2")}>{title}</h1>
          {actions}
        </div>
        {under}
      </header>
      <div
        ref={body}
        className={cn("min-h-0 flex-1", fixed ? "relative flex flex-col overflow-hidden" : cn("overflow-y-auto overflow-x-hidden", s.body), className)}
        onScroll={fixed ? undefined : (e) => { if (e.target !== e.currentTarget) return; setScrolled(e.currentTarget.scrollTop > 0); if (keep) scrolls.set(keep, e.currentTarget.scrollTop); }}
      >
        {children}
      </div>
      {foot}
    </div>
  );
}
/** The app pulls fresh data from its server. Here everything is already up to date, so it spins once and says so. */
export function Refresh() {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => { setBusy(false); useCuro.getState().say("Up to date."); }, 700);
    return () => clearTimeout(t);
  }, [busy]);
  return busy ? <span className="grid size-10 place-items-center text-[#f59e0b]" role="status" aria-label="Refreshing"><Spinner size={20} /></span> : <IconButton icon="refresh" label="Refresh" onClick={() => setBusy(true)} />;
}
export const SectionHead = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="px-4 pb-2 pt-4 text-[#3e2723]"><h2 className="text-[16px] font-bold">{title}</h2>{sub && <p className="mt-0.5 text-[13px] text-[#78716c]">{sub}</p>}</div>
);
export const Empty = ({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center p-8 text-center text-[#3e2723]">
    <span className="rounded-full bg-[#fffbeb] p-5 text-[#f59e0b]"><Icon name={icon} size={48} /></span>
    <p className="mt-4 text-[18px] font-semibold">{title}</p>
    {text && <p className="mt-2 text-[14px] text-[#78716c]">{text}</p>}
    {action && <div className="mt-5 w-full">{action}</div>}
  </div>
);
export const card = "rounded-[16px] border border-[#f1e5c0] bg-white";
export const Note = ({ icon = "info", children, color = C.muted, className }: { icon?: IconName; children: ReactNode; color?: string; className?: string }) => (
  <p className={cn("flex items-center gap-1.5 text-[12px]", className)} style={{ color }}><Icon name={icon} size={14} /><span className="min-w-0">{children}</span></p>
);
export const Chip = ({ icon, children, color, tint }: { icon: IconName; children: ReactNode; color?: string; tint?: string }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#f1e5c0] px-2.5 py-[5px] text-[12px] font-semibold leading-[1.3]" style={{ color: color ?? C.ink, background: tint ?? C.bg }}><Icon name={icon} size={14} />{children}</span>
);
export const Dot = ({ color, size = 10 }: { color: string; size?: number }) => <span className="block shrink-0 rounded-full" style={{ width: size, height: size, background: color }} />;

/* ── People ────────────────────────────────────────────────────────────── */

const tints = ["#f59e0b", "#4d7c0f", "#b45309", "#0f766e", "#9d174d"];
/** Initials on a drawn disc, in place of a photo. */
export const Avatar = ({ user, name, size = 40, plain }: { user?: User; name?: string; size?: number; plain?: boolean }) => {
  const color = plain || !user ? C.primary : tints[user.photo % tints.length];
  return <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full font-bold leading-none" style={{ width: size, height: size, fontSize: size * 0.35, color: color === C.primary ? C.soft : color, background: mix(color, 18) }}>{initials(user?.name ?? name ?? "")}</span>;
};
export function RatingBadge({ driver, onOpen, small }: { driver: User; onOpen: () => void; small?: boolean }) {
  const d = useData();
  const r = ratingOf(d, driver.id);
  return (
    <button type="button" aria-label={r ? `Rated ${r.average.toFixed(1)} from ${r.count} reviews. Read them` : "No reviews yet"} className={cn(s.press, "relative z-[1] inline-flex items-center gap-0.5 rounded-full border border-[#f59e0b]/40 bg-[#fdebcd] font-extrabold text-[#3e2723]", small ? "px-2 py-[3px] text-[11px]" : "px-2.5 py-[5px] text-[12px]")} onClick={onOpen}>
      <Icon name="star" size={small ? 14 : 16} color={C.primary} />{r ? r.average.toFixed(1) : "New"}{r && <span className="ml-1 text-[0.92em] font-semibold text-[#78716c]">· {r.count}</span>}
    </button>
  );
}

/* ── Over the page ─────────────────────────────────────────────────────── */

const stops = "button:not(:disabled), input, select, textarea, [tabindex='0']";
/** Keeps focus inside, closes on Escape, and puts focus back afterwards. */
function Over({ onClose, label, low, children, className, style }: { onClose: () => void; label: string; low?: boolean; children: ReactNode; className?: string; style?: CSSProperties }) {
  const { layer } = useApp();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (box.current?.querySelector<HTMLElement>("[data-first]") ?? box.current)?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);
  if (!layer) return null;
  return createPortal(
    <div className={cn("pointer-events-auto absolute inset-0 z-20 flex justify-center bg-black/50", s.shade, low ? "items-end" : "items-center p-6")} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn("outline-none", className)}
        style={style}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") return onClose();
          if (e.key !== "Tab") return;
          const all = [...e.currentTarget.querySelectorAll<HTMLElement>(stops)];
          const edge = e.shiftKey ? all[0] : all[all.length - 1];
          if (document.activeElement !== edge && document.activeElement !== e.currentTarget) return;
          e.preventDefault();
          (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
        }}
      >
        {children}
      </div>
    </div>,
    layer,
  );
}
export const Sheet = ({ label, onClose, children, bare, tall }: { label: string; onClose: () => void; children: ReactNode; bare?: boolean; tall?: boolean }) => (
  <Over low label={label} onClose={onClose} className={cn(s.rise, s.body, "max-h-[92%] w-full overflow-y-auto rounded-t-[22px] bg-white", tall && "h-[92%]", !bare && "px-5 pb-5")}>
    <div className={cn("sticky top-0 z-[2] bg-inherit pb-3 pt-2.5", !bare && "-mx-5")}><span className="mx-auto block h-1 w-10 rounded-full bg-[#f1e5c0]" /></div>
    {children}
  </Over>
);
export const Dialog = ({ title, onClose, children, actions }: { title: string; onClose: () => void; children?: ReactNode; actions: ReactNode }) => (
  <Over label={title} onClose={onClose} className={cn(s.pop, s.body, "max-h-full w-full max-w-[340px] overflow-y-auto rounded-[28px] bg-[#f3e6da] p-6")}>
    <h2 className="text-[24px] leading-[1.33] tracking-normal text-[#1d1b20]">{title}</h2>
    <div className="mt-4 text-[14px] text-[#504539]">{children}</div>
    <div className="mt-6 flex flex-col items-end gap-2">{actions}</div>
  </Over>
);
export const Raw = Over;

/** The app's dark message bar. `lift` keeps it clear of whatever sits at the bottom of the page. */
export function Snacks({ lift }: { lift: number }) {
  const toasts = useCuro((x) => x.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-[15px] z-30" style={{ bottom: lift + 10 }}>
      {toasts.map((t) => <p key={t.id} className={cn(s.pop, "rounded-[10px] bg-[#3e2723] px-4 py-3.5 text-[14px] text-white shadow-[0_6px_14px_rgba(0,0,0,0.3)]")}>{t.text}</p>)}
    </div>
  );
}

/* ── Form parts ────────────────────────────────────────────────────────── */

interface TextProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon?: IconName;
  hint?: string;
  help?: ReactNode;
  bad?: string | null;
  lines?: number;
  type?: string;
  end?: ReactNode;
  before?: string;
  max?: number;
  first?: boolean;
  disabled?: boolean;
  behind?: string;
  numeric?: boolean;
}
export function TextBox({ label, value, onChange, icon, hint, help, bad, lines = 1, type = "text", end, before, max, first, disabled, behind, numeric }: TextProps) {
  const id = useId();
  const [focus, setFocus] = useState(false);
  const common = {
    id,
    value,
    maxLength: max,
    disabled,
    "data-first": first || undefined,
    "aria-describedby": help || bad ? `${id}h` : undefined,
    "aria-invalid": !!bad || undefined,
    placeholder: focus ? hint : undefined,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    className: "min-w-0 flex-1 resize-none bg-transparent py-[13px] text-[16px] leading-[1.4] text-[#1d1b20] placeholder:text-[#78716c] disabled:opacity-50",
  } as const;
  return (
    <div className="w-full">
      <div className={s.box} data-up={!!value || !!before} data-icon={!!icon} data-tall={lines > 1} data-bad={!!bad} style={{ "--behind": behind } as CSSProperties}>
        {icon && <span className={cn("grid w-12 shrink-0 place-items-center text-[#504539]", lines > 1 && "self-start pt-3")}><Icon name={icon} /></span>}
        <label htmlFor={id} className={s.name}>{label}</label>
        <span className={cn("flex min-w-0 flex-1", !icon && "pl-4", !end && "pr-4")}>
          {before && <span className="py-[13px] pr-1 text-[16px] leading-[1.4] text-[#504539]">{before}</span>}
          {lines > 1 ? <textarea rows={lines} {...common} onChange={(e) => onChange(e.target.value)} /> : <input type={type} inputMode={numeric ? "numeric" : undefined} autoComplete="off" {...common} onChange={(e) => onChange(e.target.value)} />}
        </span>
        {end}
      </div>
      {(help || bad || max) && <p id={`${id}h`} className="mt-1 flex justify-between gap-3 px-4 text-[12px]" style={{ color: bad ? C.bad : "#504539" }}><span>{bad || help}</span>{max && <span className="shrink-0">{value.length}/{max}</span>}</p>}
    </div>
  );
}
/** Looks like a field, opens something: a date, a time, a place. */
export const Opener = ({ label, value, icon, onClick, end, open, behind, ...rest }: { label: string; value?: string; icon?: IconName; onClick: () => void; end?: IconName; open?: boolean; behind?: string } & Pick<ButtonHTMLAttributes<HTMLButtonElement>, "aria-haspopup" | "aria-expanded">) => (
  <button type="button" className={cn(s.box, "!cursor-[var(--hand)]")} data-up={!!value} data-icon={!!icon} data-open={open} style={{ "--behind": behind } as CSSProperties} aria-label={`${label}: ${value || "not set"}`} onClick={onClick} {...rest}>
    {icon && <span className="grid w-12 shrink-0 place-items-center text-[#504539]"><Icon name={icon} /></span>}
    <span className={s.name}>{label}</span>
    <span className={cn("min-w-0 flex-1", (value?.length ?? 0) > 22 ? "py-[6px] text-[14px] leading-[17px]" : "truncate py-[13px] text-[16px] leading-[1.4]", !icon && "pl-4", !end && "pr-3")}>{value}</span>
    {end && <span className="grid w-11 shrink-0 place-items-center text-[#504539]"><Icon name={end} /></span>}
  </button>
);
export interface Choice<T extends string> {
  value: T;
  name: string;
}
/** A dropdown field with Material's floating menu. Arrow keys, Enter and Escape work. */
export function Select<T extends string>({ label, value, choices, onChange, icon, behind }: { label: string; value: T | null; choices: readonly Choice<T>[]; onChange: (v: T) => void; icon?: IconName; behind?: string }) {
  const { layer } = useApp();
  const at = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<CSSProperties | null>(null);
  const shown = choices.find((c) => c.value === value)?.name;
  const open = () => {
    if (!layer || !at.current) return;
    const [a, b] = [at.current.getBoundingClientRect(), layer.getBoundingClientRect()];
    const scale = b.width / layer.offsetWidth || 1;
    const [top, height] = [(a.top - b.top) / scale, a.height / scale];
    const below = layer.offsetHeight - top - height - 12;
    const wide = { left: (a.left - b.left) / scale, width: a.width / scale };
    setSpot(below > Math.min(choices.length * 48 + 16, 200) || below > top ? { ...wide, top: top + height + 2, maxHeight: below } : { ...wide, bottom: layer.offsetHeight - top + 2, maxHeight: top - 12 });
  };
  const close = () => {
    setSpot(null);
    at.current?.querySelector("button")?.focus();
  };
  useEffect(() => {
    if (!spot) return;
    const item = list.current?.querySelector<HTMLElement>("[aria-selected='true']") ?? list.current?.querySelector<HTMLElement>("button");
    item?.focus();
    item?.scrollIntoView({ block: "nearest" });
  }, [spot]);
  return (
    <div ref={at} className="min-w-0 flex-1">
      <Opener label={label} value={shown} icon={icon} end={spot ? "up" : "down"} open={!!spot} behind={behind} aria-haspopup="listbox" aria-expanded={!!spot} onClick={open} />
      {spot && layer && createPortal(
        <div className="pointer-events-auto absolute inset-0 z-[25]" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div
            ref={list}
            role="listbox"
            aria-label={label}
            className={cn(s.pop, s.body, "absolute overflow-y-auto rounded-[4px] bg-[#f9ecdf] py-2 shadow-[0_2px_6px_rgba(0,0,0,0.3)]")}
            style={spot}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); return close(); }
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              e.preventDefault();
              const to = e.key === "ArrowDown" ? document.activeElement?.nextElementSibling : document.activeElement?.previousElementSibling;
              (to as HTMLElement | null)?.focus();
            }}
          >
            {choices.map((c) => <button key={c.value} type="button" role="option" aria-selected={c.value === value} className={cn(s.press, "flex min-h-12 w-full items-center px-4 text-left text-[14px] font-medium text-[#1d1b20]", c.value === value && "bg-[#1d1b20]/8")} onClick={() => { onChange(c.value); close(); }}>{c.name}</button>)}
          </div>
        </div>,
        layer,
      )}
    </div>
  );
}
export const Switch = ({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="grid h-12 shrink-0 place-items-center rounded-full disabled:opacity-40" onClick={() => onChange(!on)}><span className={s.track}><span className={s.knob} /></span></button>
);
/** A whole row that flips a switch. */
export const SwitchRow = ({ on, onChange, title, sub, icon, color }: { on: boolean; onChange: (v: boolean) => void; title: string; sub?: string; icon?: IconName; color?: string }) => (
  <button type="button" role="switch" aria-checked={on} className={cn(s.press, "flex min-h-14 w-full items-center gap-4 py-2 pl-4 pr-6 text-left")} onClick={() => onChange(!on)}>
    {icon && <Icon name={icon} color={color ?? "#504539"} />}
    <span className="min-w-0 flex-1"><span className="block text-[16px] leading-6">{title}</span>{sub && <span className="block text-[14px] text-[#504539]">{sub}</span>}</span>
    <span className={s.track}><span className={s.knob} /></span>
  </button>
);
export const Tile = ({ icon, title, sub, end, onClick, color, iconColor }: { icon?: IconName; title: ReactNode; sub?: ReactNode; end?: ReactNode; onClick?: () => void; color?: string; iconColor?: string }) => {
  const inside = (
    <>
      {icon && <Icon name={icon} color={iconColor ?? "#504539"} />}
      <span className="min-w-0 flex-1"><span className="block text-[16px] leading-6" style={{ color }}>{title}</span>{sub && <span className="block text-[14px] text-[#504539]">{sub}</span>}</span>
      {end}
    </>
  );
  const look = "flex min-h-14 w-full items-center gap-4 py-2 pl-4 pr-6 text-left";
  return onClick ? <button type="button" className={cn(s.press, look)} onClick={onClick}>{inside}</button> : <div className={look}>{inside}</div>;
};
/** A round-ended chip you can switch on. */
export const PickChip = ({ on, onClick, children, icon }: { on: boolean; onClick: () => void; children: ReactNode; icon?: IconName }) => (
  <button type="button" aria-pressed={on} className={cn(s.press, "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-[14px] font-medium", on ? "border-transparent bg-[#fbdebc] text-[#4a2c0f]" : "border-[#f1e5c0] bg-[#fffbeb] text-[#504539]")} onClick={onClick}>{on ? <Icon name="check" size={18} /> : icon && <Icon name={icon} size={18} />}{children}</button>
);
