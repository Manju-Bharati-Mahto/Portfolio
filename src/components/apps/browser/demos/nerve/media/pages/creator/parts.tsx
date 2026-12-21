"use client";

import { useState, type ReactNode } from "react";
import { clockNow } from "@/lib/demos/nerve-media-actions";
import { fmt } from "@/lib/demos/nerve-media";
import type { Look } from "@/lib/demos/nerve-media-config";
import type { CreatorData, CreatorRole, CreatorStatus, EventStatus, JobStatus, PayStatus, SubStatus } from "@/lib/demos/nerve-media-creator";
import type { Act } from "@/lib/demos/nerve-media-creator-rules";
import { k, useM } from "../../media-context";
import { B, Dialog, Field, Pill, Row } from "../../ui";

/** The network's data, and one way to change it: every edit also lands in Audit Logs. */
export function useCreators() {
  const { d, me, change, ...rest } = useM();
  const run = (edit: (c: CreatorData, act: Act) => Partial<CreatorData>, message?: string, what?: string) =>
    change((now) => ({ creator: { ...now.creator, ...edit(now.creator, { by: me.name, at: `${now.today}T${clockNow()}` }) } }), message, what ? { kind: "other", what } : undefined);
  return { c: d.creator, now: `${d.today}T${clockNow()}`, me, run, ...rest };
}
export const roleName: Record<CreatorRole, string> = { creator_admin: "Creator Admin", team_lead: "Team Lead", creator: "Creator" };
export const statusLook: Record<CreatorStatus, Look> = { active: { l: "Active", c: "st-success", i: "✓", ico: "check" }, inactive: { l: "Inactive", c: "st-neutral", i: "◌", ico: "pending" }, suspended: { l: "Suspended", c: "st-warn", i: "⏸", ico: "pause" }, archived: { l: "Archived", c: "st-neutral", i: "▣", ico: "archive" } };
export const Standing = ({ s }: { s: CreatorStatus }) => <Pill s={statusLook[s]} />;
const Word = ({ look }: { look: [string, string] }) => <span className={k(`status ${look[1]}`)}>{look[0]}</span>;
export const jobLook: Record<JobStatus, [string, string]> = { assigned: ["Assigned", "st-info"], accepted: ["Accepted", "st-info"], in_progress: ["In progress", "st-warn"], completed: ["Completed", "st-success"], declined: ["Declined", "st-neutral"], cancelled: ["Cancelled", "st-neutral"] };
export const JobPill = ({ s }: { s: JobStatus }) => <Word look={jobLook[s]} />;
const subLook: Record<SubStatus, [string, string]> = { submitted: ["Under review", "st-info"], changes_requested: ["Changes requested", "st-warn"], approved: ["Approved", "st-success"], rejected: ["Not accepted", "st-neutral"] };
export const SubPill = ({ s }: { s: SubStatus }) => <Word look={subLook[s]} />;
export const payLook: Record<PayStatus, [string, string]> = { calculated: ["Awaiting review", "st-info"], approved: ["Approved · payable", "st-warn"], paid: ["Paid", "st-success"], rejected: ["Rejected", "st-neutral"], voided: ["Voided", "st-neutral"] };
export const PayPill = ({ s }: { s: PayStatus }) => <Word look={payLook[s]} />;
export const eventName: Record<EventStatus, string> = { draft: "Draft", open: "Open", closed: "Closed", completed: "Completed", cancelled: "Cancelled", archived: "Archived" };
export const entryName = { payout: "Payout", adjustment: "Adjustment", reversal: "Reversal", payment: "Payment" };
export const title = (s: string) => s.replace(/[_-]+/g, " ").replace(/\b\w/g, (x) => x.toUpperCase());

export const pts = (n: number) => `${n > 0 ? "+" : ""}${n}`;
export const Pts = ({ n }: { n: number }) => <span style={{ color: `var(--${n < 0 ? "danger" : "success"})`, fontVariantNumeric: "tabular-nums" }}>{pts(n)}</span>;
/** Money is held in paise */
export const rs = (paise: number) => `${paise < 0 ? "−" : ""}₹${(Math.abs(paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const perPoint = (rate: number) => rs(Math.round(rate * 100));
export const Cash = ({ n }: { n: number }) => <span style={{ color: n < 0 ? "var(--danger)" : undefined, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{rs(n)}</span>;
export const on = (stamp?: string | null) => (stamp ? fmt(stamp.slice(0, 10)) : "—");
export const hrs = (h: number | null) => (h === null ? <span className={k("mut3")}>—</span> : h < 1 ? `${Math.round(h * 60)}m` : h < 48 ? `${h}h` : `${Math.round(h / 24)}d`);
export const share = (n: number | null) => (n === null ? <span className={k("mut3")}>—</span> : `${n}%`);
export const dash = <span className={k("mut3")}>—</span>;
/** A quiet empty state, with the same spacing in every Creator card */
export const None = ({ title: t, children, pad = 36, icon = "◌" }: { title?: string; children?: ReactNode; pad?: number; icon?: string }) => <div className={k("empty")} style={{ padding: pad }}>{t && <><div className={k("e-ico")}>{icon}</div><h4>{t}</h4></>}<p>{children}</p></div>;
export const Pick = ({ value, set, options, label }: { value: string; set: (v: string) => void; options: readonly (readonly [string, string])[]; label: string }) => <select className={k("inp")} style={{ width: "auto", maxWidth: "100%", height: 30, fontSize: 12 }} aria-label={label} value={value} onChange={(e) => set(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
export const Subs = <T extends string>({ tabs, on: at, set, children }: { tabs: readonly (readonly [T, string])[]; on: T; set: (t: T) => void; children?: ReactNode }) => <div className={k("f ac gap2 sec wrap")}><span className={k("f ac gap2 wrap")} role="tablist">{tabs.map(([key, l]) => <B key={key} role="tab" aria-selected={at === key} cls={`xs ${at === key ? "primary" : ""}`} onClick={() => set(key)}>{l}</B>)}</span>{children && <span className={k("ml-auto f gap2 ac wrap")}>{children}</span>}</div>;
/** Rows 25 at a time */
export function usePages<T>(rows: T[], size = 25) {
  const [page, setPage] = useState(0), last = Math.max(0, Math.ceil(rows.length / size) - 1), at = Math.min(page, last);
  const bar = rows.length > size && <span className={k("f gap2 ac")}><span className={k("small mut3")}>{at * size + 1}–{Math.min(rows.length, (at + 1) * size)} of {rows.length}</span><B cls="xs" disabled={!at} onClick={() => setPage(at - 1)}>← Previous</B><B cls="xs" disabled={at >= last} onClick={() => setPage(at + 1)}>Next →</B></span>;
  return { shown: rows.slice(at * size, (at + 1) * size), bar, first: () => setPage(0) };
}

export interface FormField { key: string; label: string; type?: "text" | "area" | "select" | "number" | "date" | "datetime-local" | "email" | "time" | "check"; options?: readonly (readonly [string, string])[]; place?: string; need?: boolean; hint?: ReactNode; show?: (v: Record<string, string>) => boolean; half?: boolean; off?: boolean }
interface FormProps { title: ReactNode; sub?: ReactNode; fields: FormField[]; start?: Record<string, string>; yes: string; danger?: boolean; no?: ReactNode; above?: ReactNode; below?: ReactNode; check?: (v: Record<string, string>) => string; run: (v: Record<string, string>) => void }
/** One dialog for every short form here. Fields marked half sit two to a row. */
export function FormDialog({ title: t, sub, fields, start = {}, yes, danger, above, below, check, run }: FormProps) {
  const { closeModal } = useM();
  const [v, setV] = useState<Record<string, string>>(() => ({ ...Object.fromEntries(fields.map((f) => [f.key, f.type === "select" ? f.options?.[0]?.[0] ?? "" : ""])), ...start })), [error, setError] = useState("");
  const shown = fields.filter((f) => !f.show || f.show(v));
  const go = () => {
    const empty = shown.find((f) => f.need && !v[f.key].trim()), bad = empty ? `${empty.label} is required` : check?.(v) ?? "";
    if (bad) return setError(bad);
    closeModal();
    run(v);
  };
  const one = (f: FormField) => {
    const set = (x: string) => { setError(""); setV({ ...v, [f.key]: x }); };
    if (f.type === "check") return <label key={f.key} className={k("chk")}><input type="checkbox" checked={v[f.key] === "1"} onChange={(e) => set(e.target.checked ? "1" : "")} /> {f.label}</label>;
    return <Field key={f.key} label={f.label} need={f.need} hint={f.hint}>{f.type === "area" ? <textarea className={k("inp")} rows={3} placeholder={f.place} value={v[f.key]} onChange={(e) => set(e.target.value)} /> : f.type === "select" ? <select className={k("inp")} disabled={f.off} value={v[f.key]} onChange={(e) => set(e.target.value)}>{f.options?.map(([x, l]) => <option key={x} value={x}>{l}</option>)}</select> : <input className={k("inp")} type={f.type ?? "text"} placeholder={f.place} value={v[f.key]} onChange={(e) => set(e.target.value)} />}</Field>;
  };
  const rows: FormField[][] = [];
  for (const f of shown) { const last = rows.at(-1); if (f.half && last?.length === 1 && last[0].half) last.push(f); else rows.push([f]); }
  return <Dialog title={t} sub={sub} foot={<B cls={danger ? "danger" : "primary"} onClick={go}>{yes}</B>}>{above}{rows.map((r) => (r.length > 1 ? <Row key={r[0].key}>{r.map(one)}</Row> : one(r[0])))}{below}{error && <div className={k("field-err")} role="alert">{error}</div>}</Dialog>;
}
export const reason = (place: string): FormField => ({ key: "why", label: "Reason", type: "area", need: true, place });
export const short = (v: Record<string, string>) => (v.why.trim().length < 3 ? "Add a reason of at least three letters" : "");
export const whole = (s: string) => /^-?\d+$/.test(s.trim()) && Number(s) !== 0;
/** The table beside another one in a statement: two columns, no head */
export const Facts = ({ rows }: { rows: (readonly [ReactNode, ReactNode] | false)[] }) => <table className={k("tbl compact")}><tbody>{rows.filter((r) => r !== false).map((r, i) => <tr key={i}><td>{r[0]}</td><td className={k("num")}>{r[1]}</td></tr>)}</tbody></table>;
