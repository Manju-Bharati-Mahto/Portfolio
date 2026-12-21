"use client";
import { useState } from "react";
import { CheckCircle, ChevronDown, ChevronUp, Inbox, Users } from "lucide-react";
import { nameOf, onLeave, reportHours, reportsFor, rowHours, submitters } from "@/lib/demos/nerve-dept-branding";
import { type DailyReport, type Person } from "@/lib/demos/nerve-dept-branding-types";
import { clock, fmtHours, longDay, useData } from "../host";
import { Avatar, Badge, CardHead, cx, DS, EmptyState, Modal, StatusPill } from "../parts/admin";

/** The small windows and cards the team overview opens. */
export interface Tally { id: string; name: string; email: string; avatar_url: string | null; hours: number; reports: number }
/** Hours and reports for each person in the list, most hours first */
export function tallies(people: Person[], reports: DailyReport[]): Tally[] {
  const out = new Map(people.map((u) => [u.id, { id: u.id, name: u.full_name, email: u.email, avatar_url: u.avatar_url, hours: 0, reports: 0 }]));
  for (const r of reports) { const t = out.get(r.user_id); if (t) { t.reports++; t.hours += reportHours(r); } }
  return [...out.values()].sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
}

export function PersonCard({ t, onClick }: { t: Tally; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag {...(onClick ? { type: "button" as const, onClick } : {})} className={cx("bg-(--nv-surface) rounded-[6px] border border-(--nv-border) p-4 text-left w-full min-w-0 transition-colors hover:border-[var(--nerve-primary)]", onClick && "cursor-pointer")}>
      <div className="flex items-center gap-3 min-w-0">
        <Avatar url={t.avatar_url} name={t.name} size="md" />
        <div className="min-w-0"><p className="text-sm font-semibold text-(--nv-ink) truncate">{t.name}</p><p className="text-[12px] text-(--nv-sub) truncate">{t.email}</p></div>
      </div>
      <p className="mt-3 text-lg font-semibold tabular-nums leading-none text-(--nv-ink)">{fmtHours(t.hours)}</p>
      <p className="text-[12px] mt-1 text-(--nv-sub)">{t.reports} report{t.reports === 1 ? "" : "s"}</p>
    </Tag>
  );
}

const Who = ({ name, url }: { name: string; url: string | null }) => (
  <div className="flex items-center gap-2 max-w-[220px]"><Avatar url={url} name={name} size="xs" /><span className="truncate font-semibold">{name}</span></div>
);
/** Who filed on one day, and who did not */
export function DayDrill({ day, missing, onOpen, onClose }: { day: string; missing?: boolean; onOpen: (userId: string) => void; onClose: () => void }) {
  const data = useData((d) => d);
  const people = submitters(data);
  const filed = reportsFor(data, { dateFrom: day, dateTo: day, lockedOnly: true }).filter((r) => people.some((u) => u.id === r.user_id)).sort((a, b) => reportHours(b) - reportHours(a));
  const absent = people.filter((u) => !filed.some((r) => r.user_id === u.id));
  const total = filed.reduce((n, r) => n + reportHours(r), 0);
  return (
    <Modal size="md" onClose={onClose} title={missing ? `Did not file: ${longDay(day)}` : `Filed: ${longDay(day)}`}
      subtitle={missing ? `${absent.length} of ${people.length} team members have no submitted report for this day.` : `${filed.length} of ${people.length} filed · ${fmtHours(total)} in all`}>
      {missing ? (!absent.length ? <EmptyState icon={CheckCircle} title="Everyone filed on this day." /> : (
        <div className="overflow-x-auto -mx-1">
          <table className={cx(DS.tableSoft, "min-w-[420px]")}>
            <thead><tr><th className={DS.thSoft}>Colleague</th><th className={DS.thSoft}>On leave</th><th className={cx(DS.thSoft, "text-right")}>Status</th></tr></thead>
            <tbody>{absent.map((u) => { const off = onLeave(data, u.id, day); return (
              <tr key={u.id} className={DS.trSoftEven}><td className={DS.tdSoft}><Who name={u.full_name} url={u.avatar_url} /></td><td className={cx(DS.tdSoft, "text-(--nv-sub)")}>{off ? (off.is_half_day ? "Half day" : "Yes") : "No"}</td><td className={cx(DS.tdSoft, "text-right")}><StatusPill tone={off && !off.is_half_day ? "neutral" : "warning"}>{off && !off.is_half_day ? "On leave" : "Not filed"}</StatusPill></td></tr>
            ); })}</tbody>
          </table>
        </div>
      )) : !filed.length ? <EmptyState icon={Inbox} title="No one filed on this day." /> : (
        <div className="overflow-x-auto -mx-1">
          <table className={cx(DS.tableSoft, "min-w-[460px]")}>
            <thead><tr><th className={DS.thSoft}>Colleague</th><th className={DS.thSoft}>Activity</th><th className={cx(DS.thSoft, "text-center")}>Hours</th><th className={cx(DS.thSoft, "text-right")}>Report</th></tr></thead>
            <tbody>{filed.map((r) => (
              <tr key={r.id} className={DS.trSoftEven}>
                <td className={DS.tdSoft}><Who name={r.user_name ?? ""} url={data.users.find((u) => u.id === r.user_id)?.avatar_url ?? null} /></td>
                <td className={cx(DS.tdSoft, "text-(--nv-sub) whitespace-nowrap")}>{r.rows.length} entr{r.rows.length === 1 ? "y" : "ies"}{r.submitted_at && ` · ${clock(r.submitted_at)}`}</td>
                <td className={cx(DS.tdSoft, "text-center font-semibold whitespace-nowrap")}>{fmtHours(reportHours(r))}</td>
                <td className={cx(DS.tdSoft, "text-right")}><button type="button" onClick={() => onOpen(r.id)} className={cx(DS.link, "h-8")}>Open</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

export interface Pair { a: string; b: string; hours: number; sessions: number; projects: string[] }
/** Hours each two people logged together, counted once for the pair */
export function pairsOf(reports: DailyReport[], people: Set<string>): Pair[] {
  const out = new Map<string, Pair>();
  for (const r of reports) for (const row of r.rows) for (const with_ of row.collaborative_colleagues) {
    if (with_ === r.user_id || !people.has(with_) || !people.has(r.user_id)) continue;
    const [a, b] = [r.user_id, with_].sort(), key = `${a}:${b}`, p = out.get(key) ?? { a, b, hours: 0, sessions: 0, projects: [] };
    const work = row.specific_work || row.type_of_work;
    out.set(key, { ...p, hours: p.hours + rowHours(row), sessions: p.sessions + 1, projects: p.projects.includes(work) ? p.projects : [...p.projects, work] });
  }
  return [...out.values()].filter((p) => p.hours > 0).sort((x, y) => y.hours - x.hours);
}
export function CollaborationMap({ pairs }: { pairs: Pair[] }) {
  const data = useData((d) => d);
  const [open, setOpen] = useState<string | null>(null);
  const top = pairs[0]?.hours ?? 0, who = (id: string) => data.users.find((u) => u.id === id);
  return (
    <div className={cx(DS.card, "p-4")}>
      <CardHead title="Collaboration Map" subtitle="Hours each pair of team members spent working together this month" className="mb-4" />
      {!pairs.length ? <EmptyState compact icon={Users} title="No collaborative work yet this month." /> : (
        <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
          {pairs.slice(0, 15).map((p) => {
            const key = `${p.a}:${p.b}`, on = open === key, a = who(p.a), b = who(p.b);
            return (
              <div key={key} className="rounded-[6px] border border-(--nv-border)">
                <button type="button" onClick={() => setOpen(on ? null : key)} aria-expanded={on} className="w-full flex items-center gap-3 p-3 hover:bg-(--nv-canvas) text-left cursor-pointer rounded-[6px]">
                  <div className="flex items-center -space-x-2 shrink-0"><Avatar url={a?.avatar_url} name={a?.full_name} size="sm" className="ring-2 ring-(--nv-surface)" /><Avatar url={b?.avatar_url} name={b?.full_name} size="sm" className="ring-2 ring-(--nv-surface)" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-(--nv-ink) truncate">{nameOf(data, p.a)} <span className="text-(--nv-faint) font-normal">and</span> {nameOf(data, p.b)}</p>
                    <div className="mt-1 h-1.5 rounded-full bg-(--nv-raised) overflow-hidden"><div className="h-full rounded-full bg-[var(--nerve-primary)]" style={{ width: `${Math.max(8, (p.hours / top) * 100)}%` }} /></div>
                    <p className="text-[12px] mt-1 text-(--nv-sub)">{fmtHours(p.hours)} together · {p.sessions} session{p.sessions === 1 ? "" : "s"} · {p.projects.length} piece{p.projects.length === 1 ? "" : "s"} of work</p>
                  </div>
                  {on ? <ChevronUp className="w-4 h-4 text-(--nv-faint) shrink-0" /> : <ChevronDown className="w-4 h-4 text-(--nv-faint) shrink-0" />}
                </button>
                {on && <div className="px-3 pb-3 pt-1"><p className={cx(DS.eyebrow, "mb-1.5")}>Worked on together</p><div className="flex flex-wrap gap-1.5">{p.projects.map((w) => <Badge key={w} tone="info">{w}</Badge>)}</div></div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
