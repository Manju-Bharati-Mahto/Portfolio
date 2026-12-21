"use client";

import { useEffect, useId, useState, type ButtonHTMLAttributes, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { DAYS_LONG, MONTHS_LONG, isHoliday, presence, presenceLook, shortName, userOf } from "@/lib/demos/nerve-media";
import { priorities, type Look, type Priority } from "@/lib/demos/nerve-media-config";
import type { User } from "@/lib/demos/nerve-media-types";
import { Ic, isIcon } from "./icons";
import { k, useM, type MenuRow } from "./media-context";

/* ── Small parts ───────────────────────────────────────────────────────── */

/** A lookup's mark: one of the app's icons, or the plain character an Admin chose. */
export const Mark = ({ of }: { of: string }) => (isIcon(of) ? <Ic n={of} /> : <>{of}</>);

type BtnProps = { cls?: string; icon?: string } & ButtonHTMLAttributes<HTMLButtonElement>;
/** The app's button. cls: "primary", "sm", "xs", "ghost", "danger", "brand-outline", "block" */
export const B = ({ cls = "", icon, children, ...rest }: BtnProps) => (
  <button type="button" {...rest} className={k(`btn ${cls}`)}>{icon && <Ic n={icon} />}{icon && children ? " " : ""}{children}</button>
);
export const IconB = ({ icon, label, cls = "", ...rest }: { icon: string; label: string; cls?: string } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" title={label} aria-label={label} {...rest} className={k(`icon-btn ${cls}`)}><Ic n={icon} /></button>
);
/** A button that opens a menu under itself. */
export function MenuB({ rows, cls = "btn", children, label, style }: { rows: () => MenuRow[]; cls?: string; children: ReactNode; label?: string; style?: CSSProperties }) {
  const { menu } = useM();
  return <button type="button" className={k(cls)} style={style} aria-label={label} title={label} aria-haspopup="menu" onClick={(e: MouseEvent<HTMLButtonElement>) => { e.stopPropagation(); menu(e.currentTarget, rows()); }}>{children}</button>;
}
export const Pill = ({ s, extra }: { s: Look; extra?: string }) => <span className={k(`status ${s.c}`)}><span className={k("si")}><Ic n={s.ico} /></span>{s.l}{extra}</span>;
/** A status with its own words: tone is success, info, warn, danger, brand or neutral. */
export const Tag = ({ tone, mark, children }: { tone: string; mark: string; children: ReactNode }) => <span className={k(`status st-${tone}`)}><span className={k("si")}><Mark of={mark} /></span>{children}</span>;
export const Chip = ({ children, cls = "", title, style }: { children: ReactNode; cls?: string; title?: string; style?: CSSProperties }) => <span className={k(`chip ${cls}`)} title={title} style={style}>{children}</span>;
export const Dot = ({ c }: { c: string }) => <span className={k("dot")} style={{ background: c }} />;
export const Bar = ({ pct, cls = "" }: { pct: number; cls?: string }) => <span className={k("bar")}><i className={k(cls)} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></span>;
export const Age = ({ days }: { days: number }) => <span className={k(`age ${days >= 7 ? "hot" : days >= 3 ? "warm" : ""}`)}>{days}d</span>;
const priLook: Record<Priority, [string, string]> = { urgent: ["flag", "Urgent"], high: ["up", "High"], normal: ["dot", "Normal"], low: ["down", "Low"] };
export const Pri = ({ p }: { p: Priority }) => <span className={k(`pri pri-${p}`)}><Ic n={priLook[p][0]} />{priLook[p][1]}</span>;
export const priorityOptions = priorities.map((p) => <option key={p} value={p}>{priLook[p][1]}</option>);
export const priorityName = (p: Priority) => priLook[p][1];

/** Nothing to show. `pad` matches the real page's spacing for small cards. */
export const Empty = ({ icon = "dot", title, children, pad }: { icon?: string; title?: string; children?: ReactNode; pad?: number }) => (
  <div className={k("empty")} style={pad === undefined ? undefined : { padding: pad }}><div className={k("e-ico")}><Mark of={icon} /></div>{title && <h4>{title}</h4>}{children && <p>{children}</p>}</div>
);

interface CardProps { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; foot?: ReactNode; body?: string; children: ReactNode; cls?: string; style?: CSSProperties; bodyStyle?: CSSProperties }
/** A card with its head, body and foot. body: "flush" (tables and lists), "pad", "tight" or "". */
export const Card = ({ title, sub, actions, foot, body = "", children, cls = "", style, bodyStyle }: CardProps) => (
  <div className={k(`card ${cls}`)} style={style}>
    {(title || actions) && <div className={k("card-head")}>{title && <h3>{title}{sub && <span className={k("sub")}>{sub}</span>}</h3>}{actions && <div className={k("ca")}>{actions}</div>}</div>}
    <div className={k(`card-body ${body}`)} style={bodyStyle}>{children}</div>
    {foot && <div className={k("card-foot")}>{foot}</div>}
  </div>
);
export const TableWrap = ({ head, children, cls = "", label }: { head: ReactNode; children: ReactNode; cls?: string; label?: string }) => (
  <div className={k("tbl-wrap")} tabIndex={0} role="region" aria-label={label ?? "Table"}><table className={k(`tbl ${cls}`)}><thead><tr>{head}</tr></thead><tbody>{children}</tbody></table></div>
);
/** Click and keyboard for a table row or card that opens something. Controls inside keep their own clicks. */
export const opens = (run: () => void) => ({
  tabIndex: 0,
  onClick: (e: MouseEvent<HTMLElement>) => { if (!(e.target as HTMLElement).closest("button, a, input, select, label, [data-stop]") || (e.target as HTMLElement).closest("button, a, input, select, label, [data-stop]") === e.currentTarget) run(); },
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" && e.target === e.currentTarget) run(); },
});
export const Tabs = <T extends string>({ tabs, on, set }: { tabs: readonly { key: T; label: string; count?: number }[]; on: T; set: (key: T) => void }) => (
  <div className={k("tabs")} role="tablist">{tabs.map((t) => <button key={t.key} type="button" role="tab" aria-selected={on === t.key} className={k(on === t.key ? "on" : "")} onClick={() => set(t.key)}>{t.label}{!!t.count && <span className={k("cnt")}>{t.count}</span>}</button>)}</div>
);
/** Joined buttons where one is on. */
export const Group = <T extends string>({ options, on, set, label }: { options: readonly { key: T; label: string; icon?: string }[]; on: T; set: (key: T) => void; label: string }) => (
  <div className={k("btn-group")} role="group" aria-label={label}>{options.map((o) => <button key={o.key} type="button" aria-pressed={on === o.key} title={o.label} className={k(on === o.key ? "on" : "")} onClick={() => set(o.key)}>{o.icon && <Ic n={o.icon} />}{o.icon ? <span className={k("hide-sm")}> {o.label}</span> : o.label}</button>)}</div>
);
/** Label above a control. Pass one input, select or textarea. */
export const Field = ({ label, hint, error, need, children }: { label: string; hint?: ReactNode; error?: string | null; need?: boolean; children: ReactNode }) => (
  <label className={k("field")} style={{ display: "block" }}><span className={k("lbl")}>{label}{need && <span className={k("req")}> *</span>}</span>{children}{hint && <span className={k("hint")} style={{ display: "block" }}>{hint}</span>}{error && <span className={k("field-err")} role="alert">{error}</span>}</label>
);
/** Two or more fields side by side. */
export const Row = ({ children }: { children: ReactNode }) => <div className={k("row")}>{children}</div>;
export const Switch = ({ on, set, label }: { on: boolean; set: (on: boolean) => void; label: string }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className={k(`switch ${on ? "on" : ""}`)} onClick={() => set(!on)} />;

/* ── People ────────────────────────────────────────────────────────────── */

const SKIN = ["#F2CCA8", "#E8B68D", "#D9A176", "#C48A5F", "#AC7049"], HAIR = ["#171210", "#241A14", "#33241A", "#0E0B09", "#4A3524"];
const SHIRT = ["#31506B", "#3C5C4B", "#57466B", "#6B4A3E", "#3B4B57", "#4E5D6B", "#6B4548", "#40566B", "#5B5340", "#334B4B"];
const faces = new Map<string, string>();
/** The app's own drawn portraits: the same person always gets the same face. No photos of anyone. */
export function portrait(i: number, woman = false): string {
  const key = `${i}${woman}`, kept = faces.get(key);
  if (kept) return kept;
  const sk = SKIN[i % 5], hc = HAIR[(i * 3) % 5], sh = SHIRT[(i * 7) % 10];
  const top = ["#E9F0EC", "#EAEFF5", "#F2ECEA", "#ECF1EA", "#F0EDF4", "#E9F1F2"][i % 6], low = ["#D6E3DB", "#D8E2EF", "#E7DAD5", "#DDE7D8", "#E3DCEE", "#D6E7E8"][i % 6];
  const hair = woman
    ? `<path d="M27 47c0-16 9-25 23-25s23 9 23 25c0 4-1 8-2 11 1-9-2-16-6-19-5 4-13 5-21 3-6-1-10-3-12-6-3 4-4 10-3 22-1-3-2-7-2-11z" fill="${hc}"/>${i % 2 ? `<circle cx="50" cy="22" r="8" fill="${hc}"/>` : `<path d="M26 46c-4 12-5 26-4 38h10c-4-13-4-27-2-38zM74 46c4 12 5 26 4 38H68c4-13 4-27 2-38z" fill="${hc}"/>`}`
    : `<path d="M28 46c0-15 9-24 22-24s22 9 22 24c-2-6-3-10-5-13-6 4-16 5-25 3-6-1-10-3-12-6-1 3-2 8-2 16z" fill="${hc}"/>`;
  const beard = !woman && [2, 8, 12, 16].includes(i) ? `<path d="M31 44c-.5 8 .5 14 3 18 3.5 5.500 9 8.500 16 8.500s12.500-3 16-8.500c2.500-4 3.500-10 3-18-1.500 6.500-3.500 10-6 11.500-4 2-22 2-26 0-2.500-1.500-4.500-5-6-11.500z" fill="${hc}"/>` : "";
  const glass = [1, 7, 11, 15].includes(i) ? '<g stroke="#3A4A55" stroke-width="1.8" fill="none"><circle cx="43.5" cy="44" r="6.4"/><circle cx="56.5" cy="44" r="6.4"/></g>' : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs><rect width="100" height="100" fill="url(#b)"/><path d="M50 66c-16 0-29 9-32 22-1 4-1 8-1 12h66c0-4 0-8-1-12-3-13-16-22-32-22z" fill="${sh}"/><path d="M44 55h12v14c0 3-3 5-6 5s-6-2-6-5z" fill="${sk}"/><ellipse cx="50" cy="42" rx="${19 + (i % 3)}" ry="${22 + (i % 4) * 0.8}" fill="${sk}"/>${hair}<path d="M40 38c2-1.400 5-1.400 7 0M53 38c2-1.400 5-1.400 7 0" stroke="${hc}" stroke-width="1.9" fill="none" stroke-linecap="round"/><ellipse cx="43.500" cy="44" rx="2" ry="2.400" fill="#2A2320"/><ellipse cx="56.500" cy="44" rx="2" ry="2.400" fill="#2A2320"/><path d="M46 53c2.500 1.800 5.500 1.800 8 0" stroke="rgba(120,60,45,.65)" stroke-width="2" fill="none" stroke-linecap="round"/>${beard}${glass}</svg>`;
  const url = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  faces.set(key, url);
  return url;
}
export const faceOf = (u: User) => portrait(u.id, u.woman);
/** A person's picture. cls sizes it: "xs", "sm", "md", "lg", "sm sq". `live` adds the dot for where they are today. */
export function Av({ id, cls = "sm", live }: { id: number; cls?: string; live?: boolean }) {
  const { d } = useM();
  const u = userOf(d, id), p = presenceLook[presence(d, id)];
  const text = `${u.name} · ${u.job}${live ? ` — ${p.l}` : ""}`;
  return <span className={k(`av ${cls}`)} style={{ backgroundImage: faceOf(u) }} title={text} role="img" aria-label={text}>{live && <i className={k(`av-status ${p.c}`)} />}</span>;
}
/** The same drawn portrait for someone outside the crew: an SMC member or a creator. */
export const Face = ({ id, name, woman, cls = "sm" }: { id: number; name: string; woman?: boolean; cls?: string }) => <span className={k(`av ${cls}`)} style={{ backgroundImage: portrait(id, woman) }} title={name} role="img" aria-label={name} />;
export const AvStack = ({ ids, max = 4, cls = "sm" }: { ids: number[]; max?: number; cls?: string }) => (
  <span className={k("av-stack")}>{ids.slice(0, max).map((id) => <Av key={id} id={id} cls={cls} />)}{ids.length > max && <span className={k(`av ${cls} av-more`)}>+{ids.length - max}</span>}</span>
);
export const useName = () => { const { d } = useM(); return (id: number) => shortName(userOf(d, id).name); };

/* ── The page's summary card ───────────────────────────────────────────── */

const clock = (n: Date) => `${n.getHours() % 12 || 12}:${String(n.getMinutes()).padStart(2, "0")}:${String(n.getSeconds()).padStart(2, "0")} ${n.getHours() < 12 ? "AM" : "PM"}`;
export function useNow(every = 1000) {
  const [now, set] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => set(new Date()), every); return () => clearInterval(t); }, [every]);
  return now;
}
/** Only this ticks each second, not the page around it. */
export function Clock() {
  const now = useNow();
  return <span className={k("hero-clock")} title="Local time"><Ic n="clock" /><b data-clock="" data-time={clock(now)} /></span>;
}
export const dayLong = (n: Date) => `${DAYS_LONG[n.getDay()]}, ${n.getDate()} ${MONTHS_LONG[n.getMonth()]} ${n.getFullYear()}`;
export const Live = ({ children, tone = "ok", still }: { children: ReactNode; tone?: "ok" | "warn" | "bad" | "info" | "neutral"; still?: boolean }) => <span className={k(`live-pill ${tone} ${still ? "" : "on"}`)}><i className={k("live-dot")} aria-hidden />{children}</span>;
/** One count in the summary card. With `onClick` it is a filter or a jump. */
export function Kpi({ label, value, meta, tone = "", txt, onClick, title }: { label: string; value: ReactNode; meta?: ReactNode; tone?: string; txt?: boolean; onClick?: () => void; title?: string }) {
  const inner = <span className={k("stat-main")}><span className={k("stat-label")}>{label}</span><span className={k(`stat-val ${txt ? "txt" : ""}`)}>{value}</span>{meta && <span className={k("stat-meta")}>{meta}</span>}</span>;
  return onClick ? <button type="button" className={k(`stat ${tone}`)} onClick={onClick} title={title}>{inner}</button> : <div className={k(`stat ${tone}`)} title={title}>{inner}</div>;
}
interface HeroProps { icon: string; group: string; title: string; tag?: string; live?: ReactNode; sub?: ReactNode; actions?: ReactNode; kpis?: ReactNode[] }
/** Every module opens with this: what it is, one live fact, a sentence, the page's actions and its counts. */
export function PageHero({ icon, group, title, tag, live, sub, actions, kpis = [] }: HeroProps) {
  return (
    <section className={k("hero ph")} aria-label={title}>
      <div className={k("hero-in")}>
        <div className={k("hero-l")}>
          <div className={k("hero-live")}><span className={k("ph-mod")}><span className={k("ph-ico")}><Ic n={icon} /></span>{group}</span>{live}<span className={k("hero-meta")}><Clock /><span className={k("hero-sep")} aria-hidden>•</span><span>{dayLong(new Date())}</span></span></div>
          <h1 className={k("hero-greet")}><span className={k("hg-hi")}>{title}</span>{tag && <span className={k("hg-tagline")}><span className={k("hg-dash")} aria-hidden>—</span><span className={k("hg-tag")}>{tag}</span></span>}</h1>
          {sub && <p className={k("hero-sub")}>{sub}</p>}
        </div>
        {actions && <div className={k("hero-r")}><div className={k("hero-acts")}>{actions}</div></div>}
      </div>
      {!!kpis.length && <div className={k("ph-kpis grid")} style={{ "--kc": kpis.length <= 6 ? kpis.length : Math.ceil(kpis.length / 2) } as CSSProperties}>{kpis.map((x, i) => <span key={i} style={{ display: "contents" }}>{x}</span>)}</div>}
    </section>
  );
}
/** The crew's shift right now, from the clock, Sundays and the holiday calendar. */
export function ShiftPill() {
  const { d } = useM();
  const now = useNow(30_000), h = now.getHours(), off = isHoliday(d, d.today);
  if (off) return <Live tone="warn" still>Holiday · {off.name}</Live>;
  if (now.getDay() === 0) return <Live tone="neutral" still>Sunday · crew off duty</Live>;
  const part = h >= 6 && h < 12 ? "Morning" : h >= 12 && h < 17 ? "Afternoon" : h >= 17 && h < 21 ? "Evening" : "";
  return part ? <Live>{part} Crew Shift Active</Live> : <Live tone="neutral" still>After hours · crew off shift</Live>;
}
/** A list of facts as a sentence: a, b and c. */
export const andList = (list: ReactNode[]) => list.map((x, i) => <span key={i}>{i ? (i === list.length - 1 ? " and " : ", ") : ""}{x}</span>);

/* ── Rings ─────────────────────────────────────────────────────────────── */
export function Ring({ pct, size = "", value, unit, label, title }: { pct: number; size?: "" | "sm" | "md" | "lg"; value?: string; unit?: string; label?: string; title?: string }) {
  const id = useId(), p = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div className={k(`nring ${size && `nring--${size}`} ${p ? "" : "is-zero"}`)} style={{ "--p": p } as CSSProperties} role="img" aria-label={title ?? `${label ? `${label}: ` : ""}${p}%`} title={title}>
      <svg viewBox="0 0 100 100" aria-hidden><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" style={{ stopColor: "var(--ring-from)" }} /><stop offset="100%" style={{ stopColor: "var(--ring-to)" }} /></linearGradient></defs>
        <circle className={k("nring-track")} cx="50" cy="50" r="41" pathLength="100" /><circle className={k("nring-arc")} cx="50" cy="50" r="41" pathLength="100" stroke={`url(#${id})`} /></svg>
      <div className={k("nring-txt")}><b>{value ?? p}{(unit ?? (value === undefined ? "%" : "")) && <i>{unit ?? "%"}</i>}</b>{label && <span>{label}</span>}</div>
    </div>
  );
}

/* ── Dialogs and the side panel ────────────────────────────────────────── */

/** The inside of a dialog: pass it to modal(). `foot` gets a Cancel button unless `plain`. */
export function Dialog({ title, sub, children, foot, plain, left }: { title: ReactNode; sub?: ReactNode; children?: ReactNode; foot?: ReactNode; plain?: boolean; left?: ReactNode }) {
  const { closeModal, phone } = useM();
  return (
    <>
      <div className={k("mo-head")}><div style={{ flex: 1, minWidth: 0 }}><h2 id="mo-title">{title}</h2>{sub && <p>{sub}</p>}</div>{phone && <IconB icon="x" label="Close" onClick={closeModal} />}</div>
      <div className={k("mo-body")}>{children}</div>
      <div className={k("mo-foot")}>{left && <span className={k("left")}>{left}</span>}{!plain && <B onClick={closeModal}>Cancel</B>}{foot ?? <B cls="primary" onClick={closeModal}>Close</B>}</div>
    </>
  );
}
/** "Are you sure", with an optional reason the person must type. */
export function Confirm({ title, sub, children, yes, danger, ask, run }: { title: string; sub?: ReactNode; children?: ReactNode; yes: string; danger?: boolean; ask?: string; run: (reason: string) => void }) {
  const { closeModal } = useM();
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <Dialog title={title} sub={sub} foot={<B cls={danger ? "danger" : "primary"} onClick={() => { if (ask && !text.trim()) return setTried(true); closeModal(); run(text.trim()); }}>{yes}</B>}>
      {children}
      {ask && <Field label={ask} need error={tried && !text.trim() ? "Add a short reason first" : null}><textarea className={k("inp")} value={text} onChange={(e) => setText(e.target.value)} /></Field>}
    </Dialog>
  );
}
/** The inside of the side panel: pass it to drawer(). */
export function DrawerFrame({ top, title, meta, children, foot }: { top?: ReactNode; title: ReactNode; meta?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  const { closeDrawer } = useM();
  return (
    <>
      <div className={k("dr-head")}><div className={k("dh-txt")}>{top && <div className={k("f ac gap2 mb1 wrap")}>{top}</div>}<h2 id="dr-title" tabIndex={-1}>{title}</h2>{meta && <div className={k("dh-meta")}>{meta}</div>}</div><IconB icon="x" label="Close panel" onClick={closeDrawer} /></div>
      <div className={k("dr-body")}>{children}</div>
      {foot && <div className={k("dr-foot")}>{foot}</div>}
    </>
  );
}

/* ── Filters ───────────────────────────────────────────────────────────── */

/** A filter that keeps any number of choices: the button counts them, the menu ticks them. */
export function PickMenu({ label, options, picked, set, cls = "btn sm" }: { label: string; options: { id: number; name: string; icon?: string }[]; picked: number[]; set: (ids: number[]) => void; cls?: string }) {
  return (
    <MenuB cls={cls} rows={() => [{ title: label }, ...options.map((o) => ({ label: o.name, icon: o.icon, on: picked.includes(o.id), run: () => set(picked.includes(o.id) ? picked.filter((x) => x !== o.id) : [...picked, o.id]) })), ...(picked.length ? [{ line: true as const }, { label: "Clear", icon: "x", run: () => set([]) }] : [])]}>
      {label}{picked.length ? ` · ${picked.length}` : ""} ▾
    </MenuB>
  );
}
export const Search = ({ value, set, placeholder, width = 250, cls = "" }: { value: string; set: (text: string) => void; placeholder: string; width?: number; cls?: string }) => <input type="search" className={k(`inp ${cls}`)} style={{ maxWidth: width }} placeholder={placeholder} aria-label={placeholder} value={value} onChange={(e) => set(e.target.value)} />;
export const matches = (q: string, ...text: (string | undefined)[]) => !q.trim() || text.join(" ").toLowerCase().includes(q.trim().toLowerCase());
/** The page for something a role may not open. */
export function Denied({ children }: { children: ReactNode }) {
  const { go } = useM();
  return <div className={k("empty")} style={{ padding: "64px 20px" }}><div className={k("e-ico")}>⚿</div><h4>Not available for your role</h4><p>{children}</p><B cls="mt3" onClick={() => go("/media/home")}>Go to Home</B></div>;
}
/** A number with its small unit, as the count cards write it */
export const Num = ({ n, u }: { n: ReactNode; u: string }) => <>{n}<small>{u}</small></>;
/** A person in a table's first column */
export function Who({ id, sub }: { id: number; sub?: ReactNode }) {
  const { d } = useM();
  const u = userOf(d, id);
  return <div className={k("f ac gap2")}><Av id={id} /><div><div className={k("t-main")}>{u.name}</div>{sub !== null && <div className={k("t-sub")}>{sub ?? u.job}</div>}</div></div>;
}
