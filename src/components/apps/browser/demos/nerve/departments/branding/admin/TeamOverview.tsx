"use client";
import { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Award, CheckCircle2, Eye, Radio, ShieldCheck, SquareKanban, Undo2, UserPlus, Users } from "lucide-react";
import { columnOf, dayReport, isLead, leadProjects, onLeave, reportHours, reportsFor } from "@/lib/demos/nerve-dept-branding";
import { type BoardStatus, type BrandingData, type BrandingProject, type DailyReport, MONTHS, type Person } from "@/lib/demos/nerve-dept-branding-types";
import { monthStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { Link } from "../../../main/host";
import { fmtHours, useData, useMe } from "../host";
import { Avatar, Badge, BlockHeader, cx, DS, EmptyState, Meter, Modal, StatusPill, TONE } from "../parts/admin";

/** A card for each lead's team: who filed today, what is open on their board and what needs a decision. */
const STAGES: { key: BoardStatus; label: string; dot: string }[] = [
  { key: "notstarted", label: "Not started", dot: "bg-(--nv-line-strong)" }, { key: "inprogress", label: "In progress", dot: "bg-[var(--nerve-primary)]" }, { key: "review", label: "In review", dot: "bg-(--nv-f59e0b)" },
  { key: "changes", label: "Changes", dot: "bg-(--nv-ef4444)" }, { key: "approved", label: "Approved", dot: "bg-(--nv-8b5cf6)" }, { key: "delivered", label: "Delivered", dot: "bg-(--nv-10b981)" },
];
interface Team { lead: Person; team: Person[]; projects: BrandingProject[]; filed: number; present: number; hoursToday: number; hoursMonth: number; stage: Record<BoardStatus, number>; awaiting: number; late: number; doneToday: number; open: number }

function teamsOf(d: BrandingData, day: string): Team[] {
  const month = reportsFor(d, { dateFrom: monthStart(day), dateTo: day, lockedOnly: true });
  return d.users.filter(isLead).map((lead) => {
    const team = d.users.filter((u) => u.managed_by === lead.id && u.id !== lead.id), projects = leadProjects(d, lead.id);
    const stage = Object.fromEntries(STAGES.map((s) => [s.key, projects.filter((p) => columnOf(p) === s.key).length])) as Record<BoardStatus, number>;
    const sum = (list: DailyReport[]) => list.reduce((n, r) => n + reportHours(r), 0);
    return {
      lead, team, projects, stage,
      filed: team.filter((u) => dayReport(d, u.id, day)?.is_locked).length, present: team.filter((u) => !onLeave(d, u.id, day)).length,
      hoursToday: team.length ? sum(team.flatMap((u) => dayReport(d, u.id, day) ?? [])) / team.length : 0,
      hoursMonth: team.length ? sum(month.filter((r) => team.some((u) => u.id === r.user_id))) / team.length : 0,
      awaiting: projects.filter((p) => p.assignments.length > 0 && p.assignments.every((a) => a.status === "completed") && !["approved", "delivered"].includes(columnOf(p))).length,
      late: projects.filter((p) => p.deadline && p.deadline < day && columnOf(p) !== "delivered").length,
      doneToday: projects.filter((p) => p.assignments.some((a) => a.completed_at?.slice(0, 10) === day)).length,
      open: projects.filter((p) => columnOf(p) !== "delivered").length,
    };
  });
}
const dotFor = (d: BrandingData, u: Person, day: string) => (dayReport(d, u.id, day)?.is_locked ? ["bg-(--nv-10b981)", "Filed today"] : onLeave(d, u.id, day) ? ["bg-(--nv-line-strong)", "On leave"] : ["bg-(--nv-f59e0b)", "Not filed yet"]);
const manage = (lead: string, tab?: "live") => `/branding/members/manage?lead=${lead}${tab ? `&tab=${tab}` : ""}`;

export default function TeamOverview() {
  const data = useData((d) => d);
  const { admin } = useMe();
  const day = today();
  const teams = useMemo(() => teamsOf(data, day), [data, day]);
  const [picked, setPicked] = useState<string | null>(null);
  const shown = teams.find((t) => t.lead.id === picked);
  const loose = data.users.filter((u) => u.role === "user" && !u.managed_by);
  return (
    <div className="space-y-4">
      <BlockHeader title="Teams" subtitle={`${teams.length} lead${teams.length === 1 ? "" : "s"} · ${data.users.length} people · ${MONTHS[+day.slice(5, 7) - 1]} ${day.slice(0, 4)}`}
        action={<>
          <Link to="/branding/team" className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}><SquareKanban className="w-4 h-4" /> Kanban board</Link>
          <Link to="/branding/members/manage" className={cx(DS.btn, DS.btnPrimary, DS.btnSm)}><UserPlus className="w-4 h-4" /> Manage members</Link>
        </>} />
      {!teams.length ? <div className={DS.card}><EmptyState icon={Users} title="No team leads yet" body="Make someone a lead under Manage Members and their team card will appear here." /></div> : (
        <div className="grid grid-cols-1 @3xl:grid-cols-2 @6xl:grid-cols-3 gap-4">
          {teams.map((t) => {
            const urgent = t.awaiting + t.stage.changes + t.late;
            return (
              <button key={t.lead.id} type="button" onClick={() => setPicked(t.lead.id)} className={cx(DS.card, "text-left p-4 flex flex-col gap-4 cursor-pointer group min-w-0")}>
                <div className="flex items-center gap-3 w-full">
                  <Avatar url={t.lead.avatar_url} name={t.lead.full_name} size="lg" className="!rounded-[6px]" />
                  <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold text-(--nv-ink) truncate">{t.lead.full_name}</p><p className="text-[13px] text-(--nv-sub) truncate">{t.lead.department}</p></div>
                  {t.open ? <StatusPill tone={urgent ? "danger" : "warning"} className="shrink-0">{t.open} open</StatusPill> : <StatusPill tone="success" className="shrink-0"><CheckCircle2 className="w-3 h-3 mr-1" /> All clear</StatusPill>}
                </div>
                <div className="flex items-center gap-3 w-full">
                  <div className="flex -space-x-2 shrink-0">
                    {t.team.slice(0, 5).map((u) => { const [dot, says] = dotFor(data, u, day); return <span key={u.id} className="relative" title={`${u.full_name}: ${says}`}><Avatar url={u.avatar_url} name={u.full_name} size="sm" className="ring-2 ring-(--nv-surface)" /><span className={cx("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-(--nv-surface)", dot)} /></span>; })}
                    {t.team.length > 5 && <span className="w-8 h-8 rounded-full bg-(--nv-raised) ring-2 ring-(--nv-surface) grid place-items-center text-[11px] font-semibold text-(--nv-sub)">+{t.team.length - 5}</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-(--nv-ink)">{t.team.length ? `${t.team.length} member${t.team.length === 1 ? "" : "s"}` : "No members yet"}</p>
                    <p className={cx("text-[12px] font-medium", t.team.length && t.filed === t.team.length ? "text-(--nv-047857)" : "text-(--nv-sub)")}>{t.filed}/{t.team.length} filed today</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-(--nv-border) w-full">
                  <span className={cx("inline-flex items-center gap-1.5 text-[12px] font-semibold truncate", urgent ? "text-(--nv-b91c1c)" : t.stage.review ? "text-[var(--nerve-primary-text)]" : "text-(--nv-047857)")}>
                    {urgent ? <><AlertCircle className="w-3.5 h-3.5 shrink-0" /> {urgent} need{urgent === 1 ? "s" : ""} attention</> : t.stage.review ? <><Eye className="w-3.5 h-3.5 shrink-0" /> {t.stage.review} in review</> : <><CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> On track</>}
                    <span className="text-(--nv-sub) font-medium">· {t.stage.inprogress} active</span>
                  </span>
                  <span className={cx(DS.link, "text-[12px] shrink-0")}>Details <ArrowRight className="w-3 h-3" /></span>
                </div>
              </button>
            );
          })}
        </div>
      )}
      {loose.length > 0 && (
        <div className={cx(DS.card, DS.cardPad)}>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[6px] bg-(--nv-fffbeb) text-(--nv-b45309) grid place-items-center shrink-0"><AlertCircle className="w-5 h-5" /></div>
              <div><p className="text-[15px] font-semibold text-(--nv-ink)">Not on any team</p><p className="text-[13px] text-(--nv-sub) mt-0.5">{loose.length} member{loose.length === 1 ? "" : "s"} without a lead. Their work does not show on a board until a lead is assigned.</p></div>
            </div>
            {admin && <Link to="/branding/members/manage" className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}>Assign leads</Link>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">{loose.map((u) => <span key={u.id} className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-(--nv-canvas) border border-(--nv-border) text-[12px] font-semibold text-(--nv-body)"><Avatar url={u.avatar_url} name={u.full_name} size="xs" />{u.full_name}</span>)}</div>
        </div>
      )}
      <p className="text-[12px] text-(--nv-sub)"><Badge className="mr-1.5">How to read</Badge>Member dots: green has filed today, amber has not, grey is on leave. Open a team for its board by stage.</p>
      {shown && (
        <Modal size="lg" onClose={() => setPicked(null)} title={shown.lead.full_name} subtitle={`${shown.lead.department} · ${shown.team.length} member${shown.team.length === 1 ? "" : "s"}`}
          footer={<>
            <Link to={manage(shown.lead.id)} className={cx(DS.btn, DS.btnSecondary)}><Users className="w-4 h-4" /> Members</Link>
            <Link to={manage(shown.lead.id, "live")} className={cx(DS.btn, DS.btnSecondary)}><Radio className="w-4 h-4" /> Live reports</Link>
            {admin && <Link to="/branding/kra" className={cx(DS.btn, DS.btnSecondary)}><Award className="w-4 h-4" /> KRA</Link>}
            <Link to={`/branding/team?lead=${shown.lead.id}`} className={cx(DS.btn, DS.btnPrimary)}><SquareKanban className="w-4 h-4" /> Open Kanban board</Link>
          </>}>
          <TeamDetail t={shown} />
        </Modal>
      )}
    </div>
  );
}

function TeamDetail({ t }: { t: Team }) {
  const data = useData((d) => d);
  const day = today();
  const board = (col?: BoardStatus) => `/branding/team?lead=${t.lead.id}${col ? `&col=${col}` : ""}`;
  const attention = ([[t.awaiting, "awaiting your approval", "warning", board("inprogress"), ShieldCheck], [t.stage.changes, "changes requested", "danger", board("changes"), Undo2], [t.late, "past deadline", "danger", board(), AlertCircle], [t.stage.review, "in review", "info", board("review"), Eye]] as const).filter(([n]) => n > 0);
  const total = t.projects.length;
  return (
    <div className="space-y-4">
      <div className={cx(DS.card, "p-4 bg-(--nv-canvas)")}>
        <p className={cx(DS.eyebrow, "mb-2")}>Needs attention</p>
        <div className="flex items-center gap-2 flex-wrap">
          {!attention.length ? <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-(--nv-047857)"><CheckCircle2 className="w-4 h-4" /> Nothing waiting on you</span>
            : attention.map(([n, label, tone, to, Icon]) => <Link key={label} to={to} className={cx("inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-semibold border", TONE[tone].badge)}><Icon className="w-3.5 h-3.5" /> {n} {label}</Link>)}
        </div>
      </div>
      <div className={cx(DS.card, "p-4")}>
        <div className="flex items-center justify-between gap-3 mb-3"><p className={DS.eyebrow}>Team today</p><Link to={manage(t.lead.id, "live")} className={cx(DS.link, "text-[12px]")}>Live reports <ArrowRight className="w-3 h-3" /></Link></div>
        <div className="flex flex-wrap gap-2 mb-3">
          {t.team.map((u) => { const [dot, says] = dotFor(data, u, day); return (
            <span key={u.id} title={says} className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-(--nv-canvas) border border-(--nv-border) text-[12px] font-semibold text-(--nv-body)">
              <span className="relative"><Avatar url={u.avatar_url} name={u.full_name} size="xs" /><span className={cx("absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ring-1 ring-(--nv-surface)", dot)} /></span>{u.full_name}<span className="sr-only">: {says}</span>
            </span>
          ); })}
          {!t.team.length && <span className="text-[12px] text-(--nv-sub)">No members yet</span>}
        </div>
        <div className="grid grid-cols-1 @2xl:grid-cols-[1fr_auto] gap-4 items-center">
          <div>
            <p className="text-sm font-semibold text-(--nv-ink)">{t.team.length} member{t.team.length === 1 ? "" : "s"} · <span className={t.present < t.team.length ? "text-(--nv-b45309)" : ""}>{t.present} present</span></p>
            <Meter className="mt-1.5" value={t.filed} max={Math.max(t.team.length, 1)} tone={t.team.length && t.filed === t.team.length ? "success" : "warning"} label={`${t.filed} of ${t.team.length} filed today`} />
          </div>
          <div className="flex @2xl:flex-col gap-4 @2xl:gap-2 @2xl:text-right @2xl:border-l @2xl:border-(--nv-border) @2xl:pl-4">
            <div><p className="text-[22px] font-semibold text-(--nv-ink) tabular-nums leading-none">{fmtHours(t.hoursToday)}</p><p className="text-[11px] font-medium uppercase tracking-wide text-(--nv-sub) mt-1">avg today</p></div>
            <div><p className="text-[15px] font-semibold text-(--nv-body) tabular-nums leading-none">{fmtHours(t.hoursMonth)}</p><p className="text-[11px] font-medium uppercase tracking-wide text-(--nv-sub) mt-1">avg this month</p></div>
          </div>
        </div>
      </div>
      <div className={cx(DS.card, "p-4")}>
        <div className="flex items-center justify-between gap-3 mb-3"><p className={DS.eyebrow}>Board · {total} project{total === 1 ? "" : "s"}</p><Link to={board()} className={cx(DS.link, "text-[12px]")}>Open board <ArrowRight className="w-3 h-3" /></Link></div>
        {!total ? <p className="text-[12px] text-(--nv-sub)">No projects on this board yet.</p> : (
          <>
            <div className="flex h-2.5 rounded-full overflow-hidden bg-(--nv-raised) gap-px">{STAGES.filter((s) => t.stage[s.key]).map((s) => <Link key={s.key} to={board(s.key)} title={`${t.stage[s.key]} ${s.label.toLowerCase()}`} className={cx("h-full hover:opacity-80", s.dot)} style={{ width: `${(t.stage[s.key] / total) * 100}%` }} />)}</div>
            <div className="mt-3 grid grid-cols-2 @2xl:grid-cols-3 gap-2">
              {STAGES.map((s) => <Link key={s.key} to={board(s.key)} className="flex items-center gap-2 rounded-[6px] border border-(--nv-border) px-3 h-10 hover:border-(--nv-faint)"><span className={cx("w-2 h-2 rounded-full shrink-0", t.stage[s.key] ? s.dot : "bg-(--nv-line)")} /><span className="text-sm font-semibold tabular-nums">{t.stage[s.key]}</span><span className="text-[12px] text-(--nv-sub) truncate">{s.label}</span></Link>)}
            </div>
            {t.doneToday > 0 && <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-(--nv-047857)"><CheckCircle2 className="w-3.5 h-3.5" /> {t.doneToday} signed off today</p>}
          </>
        )}
      </div>
    </div>
  );
}
