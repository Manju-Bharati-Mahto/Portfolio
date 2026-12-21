"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from "react";
import type { StoreApi, UseBoundStore } from "zustand";
import { demos, findAccount, type DemoAccount, type DemoId } from "@/config/demos";
import { cn } from "@/lib/cn";
import { useSize } from "@/lib/useSize";
import type { DemoState } from "./session";

/** What the browser gives a demo: where it is, and a way to move. */
export interface DemoProps {
  path: string;
  go: (path: string, replace?: boolean) => void;
}

export interface Theme {
  /** Buttons and highlights. White text must be readable on it unless `onAccent` says otherwise. */
  accent: string;
  onAccent?: string;
  soft: string;
  page: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  nav: string;
  navInk: string;
  navOn: string;
  navOnInk: string;
  radius: string;
  dark?: boolean;
}
const vars = (t: Theme) =>
  ({ "--a": t.accent, "--on": t.onAccent ?? "#fff", "--soft": t.soft, "--page": t.page, "--surface": t.surface, "--ink": t.ink, "--muted": t.muted, "--line": t.line, "--nav": t.nav, "--nav-ink": t.navInk, "--nav-on": t.navOn, "--nav-on-ink": t.navOnInk, "--r": t.radius, colorScheme: t.dark ? "dark" : "light" }) as CSSProperties;

/* ── Small parts ───────────────────────────────────────────────────────── */

const paths = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  film: "M4 5h16v14H4zM8 5v14M16 5v14M4 10h4M4 14h4M16 10h4M16 14h4",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  leave: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4",
  star: "M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z",
  chat: "M4 5h16v11H10l-4 4v-4H4z",
  chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  search: "M11 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM15.500 15.500L20 20",
  pen: "M4 20l1-4L16 5l3 3L8 19z",
  inbox: "M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5",
  send: "M4 12l16-8-5 16-4-6z",
  car: "M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2",
  plus: "M12 5v14M5 12h14",
  leaf: "M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l7-7",
  wallet: "M4 7h14v12H4zM4 7l11-3v3M14 13h4",
  bell: "M6 17V11a6 6 0 0 1 12 0v6zM4 17h16M10 20h4",
  target: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  out: "M10 5H5v14h5M14 8l4 4-4 4M18 12H9",
  back: "M14 6l-6 6 6 6",
} as const;
export type GlyphName = keyof typeof paths;
export const Glyph = ({ name, size = 18 }: { name: GlyphName; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
);

export function Btn({ kind = "plain", small, className, ...rest }: { kind?: "main" | "plain" | "quiet" | "danger"; small?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-[var(--r)] border font-medium transition-[filter,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
        small ? "min-h-7 px-2.5 text-[12px] max-md:min-h-9" : "min-h-9 px-3.5 text-[13px] max-md:min-h-11",
        kind === "main" && "border-transparent bg-[var(--a)] text-[var(--on)] hover:brightness-110",
        kind === "plain" && "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--soft)]",
        kind === "quiet" && "border-transparent text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--ink)]",
        kind === "danger" && "border-[var(--line)] bg-[var(--surface)] text-[#c62828] hover:bg-[#c62828]/10",
        className,
      )}
      {...rest}
    />
  );
}

/** One look for every input, select and textarea. 16px on phones, so iOS does not zoom in. */
export const inputCls = "min-h-9 w-full min-w-0 rounded-[var(--r)] border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] [cursor:var(--text)] placeholder:text-[var(--muted)] max-md:min-h-11 max-md:text-[16px]";
export const selectCls = `${inputCls} [cursor:var(--hand)]`;

export const Field = ({ label, children, className }: { label: string; children: ReactNode; className?: string }) => (
  <label className={cn("block [cursor:inherit]", className)}>
    <span className="mb-1 block text-[12px] font-medium text-[var(--muted)]">{label}</span>
    {children}
  </label>
);

const tones = { good: "#15803d", warn: "#b45309", bad: "#c62828", info: "#1d4ed8", off: "#64748b" };
const darkTones = { good: "#4ade80", warn: "#fbbf24", bad: "#f87171", info: "#7dd3fc", off: "#a3a3a3" };
export type Tone = keyof typeof tones;
export const Pill = ({ tone, children, dark }: { tone: Tone; children: ReactNode; dark?: boolean }) => {
  const color = (dark ? darkTones : tones)[tone];
  return <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11.500px] font-medium" style={{ color, background: `color-mix(in srgb, ${color} ${dark ? 18 : 12}%, transparent)` }}>{children}</span>;
};

export const Panel = ({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn("min-w-0 rounded-[var(--r)] border border-[var(--line)] bg-[var(--surface)] p-4", className)}>
    {(title || action) && <div className="mb-3 flex min-h-7 flex-wrap items-center justify-between gap-2"><h2 className="text-[14px] font-semibold">{title}</h2>{action}</div>}
    {children}
  </section>
);

export const Stat = ({ label, value, note }: { label: string; value: string; note?: ReactNode }) => (
  <div className="min-w-0 rounded-[var(--r)] border border-[var(--line)] bg-[var(--surface)] p-3.5">
    <p className="text-[12px] text-[var(--muted)]">{label}</p>
    <p className="mt-1 text-[24px] font-semibold leading-none tracking-[-0.02em]">{value}</p>
    {note && <p className="mt-2 text-[12px] text-[var(--muted)]">{note}</p>}
  </div>
);

export const Title = ({ children, sub, action }: { children: ReactNode; sub?: string; action?: ReactNode }) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0"><h1 className="text-[21px] font-semibold leading-tight tracking-[-0.01em]">{children}</h1>{sub && <p className="mt-1 text-[13px] text-[var(--muted)]">{sub}</p>}</div>
    {action}
  </div>
);

export const Nothing = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-[13px] text-[var(--muted)]">{children}</p>;

export const Meter = ({ value, label, color = "var(--a)" }: { value: number; label: string; color?: string }) => (
  <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${color} 18%, transparent)` }}>
    <div className="h-full origin-left rounded-full transition-transform duration-300 ease-out" style={{ background: color, transform: `scaleX(${Math.max(0, Math.min(100, value)) / 100})` }} />
  </div>
);

/** A dialog inside the demo's own page. Escape or the backdrop closes it, and focus goes back where it was. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (box.current?.querySelector<HTMLElement>("input, select, textarea") ?? box.current)?.focus();
    return () => before?.focus();
  }, []);
  return (
    <div className="absolute inset-0 z-20 grid place-items-center overflow-auto bg-black/45 p-4" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className="w-full max-w-[420px] rounded-[calc(var(--r)+4px)] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.3)] outline-none"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key !== "Tab") return;
          const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input, select, textarea")];
          const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
          if (document.activeElement !== edge && document.activeElement !== e.currentTarget) return;
          e.preventDefault();
          (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
        }}
      >
        <h2 id={id} className="mb-4 text-[16px] font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/* ── Line chart: one series, with a crosshair ──────────────────────────── */

export function LineChart({ points, label, format, color = "var(--a)" }: { points: { name: string; value: number }[]; label: string; format: (n: number) => string; color?: string }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const w = size?.w ?? 480;
  const h = 190;
  const [left, right, top, bottom] = [52, 14, 12, 24];
  const peak = Math.max(...points.map((p) => p.value), 1);
  const unit = 10 ** Math.floor(Math.log10(peak / 4));
  const tick = [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s * 4 >= peak)!;
  const x = (i: number) => left + (points.length < 2 ? 0 : (i / (points.length - 1)) * (w - left - right));
  const y = (v: number) => top + (1 - v / (tick * 4)) * (h - top - bottom);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const shown = at === null ? null : points[at];
  const last = points.length - 1;
  return (
    <div
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={`${label}. Use the left and right arrow keys to read each point.`}
      className="relative touch-pan-y"
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - b.left - left) / (w - left - right)) * last))));
      }}
      onPointerLeave={() => setAt(null)}
      onBlur={() => setAt(null)}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        setAt(Math.max(0, Math.min(last, (at ?? (e.key === "ArrowLeft" ? last + 1 : -1)) + (e.key === "ArrowLeft" ? -1 : 1))));
      }}
    >
      <svg width={w} height={h} className="block" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path d={`M${left} ${y(i * tick)}H${w - right}`} stroke="var(--line)" />
            <text x={left - 8} y={y(i * tick) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" style={{ fontVariantNumeric: "tabular-nums" }}>{format(i * tick)}</text>
          </g>
        ))}
        {points.map((p, i) => (last - i) % Math.ceil(points.length / Math.max(2, Math.floor((w - left) / 64))) === 0 && <text key={i} x={x(i)} y={h - 6} textAnchor={i === last ? "end" : i ? "middle" : "start"} fontSize="11" fill="var(--muted)">{p.name}</text>)}
        <path d={`${line}L${x(last)} ${y(0)}L${left} ${y(0)}Z`} fill={color} fillOpacity=".1" />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {at !== null && <path d={`M${x(at)} ${top}V${h - bottom}`} stroke="var(--muted)" />}
        <circle cx={x(at ?? last)} cy={y(points[at ?? last].value)} r="5" fill={color} stroke="var(--surface)" strokeWidth="2" />
      </svg>
      {shown && (
        <div className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-[6px] border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 shadow-[0_4px_14px_rgba(0,0,0,0.18)]" style={x(at!) > w / 2 ? { right: w - x(at!) + 10 } : { left: x(at!) + 10 }}>
          <p className="text-[13px] font-semibold">{format(shown.value)}</p>
          <p className="text-[11px] text-[var(--muted)]">{shown.name}</p>
        </div>
      )}
      <table className="sr-only"><caption>{label}</caption><tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.name}</th><td>{format(p.value)}</td></tr>)}</tbody></table>
    </div>
  );
}

/* ── The frame around every demo ───────────────────────────────────────── */

/** What a demo's sign-in screen needs. The fields are controlled, so clicking a demo login can fill them in. */
export interface SignIn {
  email: string;
  password: string;
  error: string;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  submit: (e: FormEvent) => void;
}
/** Email and password inputs. "new-password" keeps browsers from offering the visitor's own saved passwords. */
export const emailProps = (s: SignIn) => ({ type: "email", required: true, autoComplete: "off", value: s.email, onChange: (e: ChangeEvent<HTMLInputElement>) => s.setEmail(e.target.value) }) as const;
export const passwordProps = (s: SignIn) => ({ type: "password", required: true, autoComplete: "new-password", value: s.password, onChange: (e: ChangeEvent<HTMLInputElement>) => s.setPassword(e.target.value) }) as const;

/** The list of demo logins. Clicking one fills the form in. */
export const DemoLogins = ({ demo, form }: { demo: DemoId; form: SignIn }) => (
  <div className="mt-5 text-left">
    <p className="mb-2 text-[12px] font-medium opacity-80">Demo logins. Click one to fill it in.</p>
    <ul className="space-y-2">
      {demos[demo].accounts.map((a) => (
        <li key={a.email}>
          <button type="button" className="w-full rounded-[var(--r)] border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-left text-[var(--ink)] hover:border-[var(--a)]" onClick={() => { form.setEmail(a.email); form.setPassword(a.password); }}>
            <span className="flex flex-wrap justify-between gap-x-3 text-[13px]"><span className="font-semibold">{a.role}</span><span className="font-mono text-[11.500px] text-[var(--muted)]">{a.email} / {a.password}</span></span>
            <span className="mt-0.5 block text-[12px] text-[var(--muted)]">{a.shows}</span>
          </button>
        </li>
      ))}
    </ul>
  </div>
);

export const PlainLogin = ({ demo, brand, blurb, form }: { demo: DemoId; brand: ReactNode; blurb: string; form: SignIn }) => (
  <div className="scroll grid min-h-0 flex-1 place-items-center p-5">
    <div className="w-full max-w-[380px]">
      <div className="mb-1">{brand}</div>
      <p className="mb-5 text-[13.500px] leading-relaxed text-[var(--muted)]">{blurb}</p>
      <form onSubmit={form.submit} className="space-y-3.5 rounded-[calc(var(--r)+4px)] border border-[var(--line)] bg-[var(--surface)] p-5">
        <Field label="Email"><input className={inputCls} {...emailProps(form)} /></Field>
        <Field label="Password"><input className={inputCls} {...passwordProps(form)} /></Field>
        {form.error && <p role="alert" className="text-[12.500px]" style={{ color: "color-mix(in srgb, #ef4444 75%, var(--ink))" }}>{form.error}</p>}
        <Btn type="submit" kind="main" className="w-full">Sign in</Btn>
      </form>
      <DemoLogins demo={demo} form={form} />
    </div>
  </div>
);

/** The latest message from a store, at the bottom of the demo. Demos with their own message style draw their own. */
export function Toasts<T>({ use }: { use: UseBoundStore<StoreApi<DemoState<T>>> }) {
  const toasts = use((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-[var(--toast,16px)] z-30 flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => <p key={t.id} className="blink-in max-w-[440px] rounded-[8px] px-3.5 py-2 text-[13px] text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)]" style={{ background: t.bad ? "#b3261e" : "#1f2937" }}>{t.text}</p>)}
    </div>
  );
}

/** What each signed-in app gets. */
export interface AppProps extends DemoProps {
  account: DemoAccount;
  signOut: () => void;
}

interface FrameProps<T> extends DemoProps {
  demo: DemoId;
  use: UseBoundStore<StoreApi<DemoState<T>>>;
  theme: Theme;
  brand?: ReactNode;
  blurb?: string;
  /** Draws the app's own sign-in screen. Without it, a plain form is shown. */
  login?: (form: SignIn) => ReactNode;
  /** Other stores that "Reset demo" must also clear */
  also?: { getState: () => { reset: () => void } }[];
  /** The app shows messages its own way */
  ownToasts?: boolean;
  children: (account: DemoAccount, signOut: () => void) => ReactNode;
}
/** Sign-in and the "this is a demo" bar. Whatever is inside only renders once someone is signed in. */
export function DemoFrame<T>({ demo, use, theme, brand, blurb = "", login, also = [], ownToasts, path, go, children }: FrameProps<T>) {
  const user = use((s) => s.user);
  const { signIn, signOut, reset } = use.getState();
  const account = demos[demo].accounts.find((a) => a.name === user);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const form: SignIn = {
    email, password, error,
    setEmail: (v) => { setEmail(v); setError(""); },
    setPassword: (v) => { setPassword(v); setError(""); },
    submit: (e) => {
      e.preventDefault();
      const found = findAccount(demo, email, password);
      if (!found) return setError("That email and password don't match a demo login. Pick one of the demo logins to fill it in.");
      signIn(found.name);
      setPassword("");
      // A deep address is kept; the front door goes to this person's first page
      if (["/", "/login", "/signin"].includes(path)) go(found.start, true);
    },
  };
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 border-b border-[#c9b458] bg-[#fffbd6] px-3 py-1 text-[12px] text-[#4a4214]">
        <p className="min-w-0 flex-1">
          <span className="md:hidden">Demo with invented data</span>
          <span className="max-md:hidden">This is a demo. The people and data are invented, and these logins only work here. Refreshing the website starts it over.</span>
        </p>
        <button className="link shrink-0 underline max-md:min-h-8" onClick={() => { also.forEach((s) => s.getState().reset()); reset(); }}>Reset demo</button>
      </div>
      <div style={vars(theme)} className="@container relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--page)] font-[system-ui,sans-serif] text-[13px] text-[var(--ink)] [&_:focus-visible]:![outline:2px_solid_var(--a)] [&_:focus-visible]:!outline-offset-1">
        {account ? children(account, () => { signOut(); go("/login"); }) : login ? login(form) : <PlainLogin demo={demo} brand={brand} blurb={blurb} form={form} />}
        {!ownToasts && <Toasts use={use} />}
      </div>
    </div>
  );
}

export interface NavItem {
  path: string;
  label: string;
  icon: GlyphName;
  badge?: number;
}
/** Sidebar when the window is wide, a row of tabs when it is narrow. */
export function Shell({ brand, nav, path, go, user, role, onSignOut, children }: DemoProps & { brand: ReactNode; nav: NavItem[]; user: string; role: string; onSignOut: () => void; children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  // Braces matter: scrollTo returns a promise in newer browsers, and an effect may only return a cleanup.
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [path]);
  return (
    <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
      <div className="flex shrink-0 flex-col border-[var(--line)] bg-[var(--nav)] text-[var(--nav-ink)] @max-3xl:border-b @3xl:w-[204px] @3xl:border-r">
        <div className="flex items-center justify-between px-4 pb-1 pt-3 @3xl:pb-3 @3xl:pt-4">{brand}<button className="p-2 @3xl:hidden" aria-label="Sign out" title="Sign out" onClick={onSignOut}><Glyph name="out" /></button></div>
        <nav aria-label="Demo pages" className="flex min-h-0 gap-0.5 overflow-auto px-2 pb-2 @3xl:flex-1 @3xl:flex-col">
          {nav.map((n) => (
            <button key={n.path} aria-current={n.path === path ? "page" : undefined} className="flex min-h-9 shrink-0 items-center gap-2.5 rounded-[var(--r)] px-2.5 text-left text-[13px] hover:bg-[var(--nav-on)] aria-[current]:bg-[var(--nav-on)] aria-[current]:font-medium aria-[current]:text-[var(--nav-on-ink)]" onClick={() => go(n.path)}>
              <Glyph name={n.icon} size={17} /><span className="flex-1">{n.label}</span>
              {!!n.badge && <span className="rounded-full bg-[var(--a)] px-1.5 text-[11px] font-semibold text-[var(--on)]">{n.badge}</span>}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2 border-t border-[var(--line)] px-4 py-3 @max-3xl:hidden">
          <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-medium">{user}</span><span className="block text-[11.500px] opacity-75">{role}</span></span>
          <button className="p-1.5 opacity-80 hover:opacity-100" aria-label="Sign out" title="Sign out" onClick={onSignOut}><Glyph name="out" size={17} /></button>
        </div>
      </div>
      <main ref={main} className="scroll min-h-0 min-w-0 flex-1 p-4 @3xl:p-6">{children}</main>
    </div>
  );
}

/** Wide tables scroll inside their own box, never the page. When narrow, the last column (the buttons) stays in view. */
export const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="-mx-4 overflow-x-auto px-4">
    <table className="w-full border-collapse text-left text-[13px] [&_td]:border-t [&_td]:border-[var(--line)] [&_td]:py-2 [&_td]:pr-3 [&_th]:whitespace-nowrap [&_th]:pb-2 [&_th]:pr-3 [&_th]:text-[12px] [&_th]:font-medium [&_th]:text-[var(--muted)] @max-3xl:[&_td:last-child]:sticky @max-3xl:[&_td:last-child]:right-0 @max-3xl:[&_td:last-child]:bg-[var(--surface)] @max-3xl:[&_td:last-child]:pl-2">
      <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
