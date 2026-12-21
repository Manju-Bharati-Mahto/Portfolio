"use client";
import { useMemo, useState } from "react";
import { ArrowRight, Check, CheckCircle2, ClipboardList, Clock, FileText, Layers, Pause, Plus, Timer, TrendingUp, Users } from "lucide-react";
import { addDays } from "@/lib/demos/dates";
import { myStatus, reportHours, reportsFor } from "@/lib/demos/nerve-dept-branding";
import { type BrandingProject, MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { hoursNow, isSundayOn, mainWork, monthStart, teamToday, workingDaysSoFar } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { useNavigate } from "../../../main/host";
import { dayMonth, dayMonthYear, fmtHours, useData, useMe, useNow, useTodaysReport } from "../host";
import { CardTitle, TEXT_LINK } from "../shared/Bits";
import { ActivityItem, Avatar, Badge, Card, cx, EmptyState, hueForStatus, L, StatCard, StatusText, Th } from "../parts/member";
import { WorkActivity } from "./WorkActivity";
import { LogCollaboration } from "./LogCollaboration";

export default function Dashboard() {
  const { me, lead } = useMe();
  const data = useData((d) => d);
  const go = useNavigate();
  const onNavigate = (tab: string) => go(`/branding/user?tab=${tab}`);
  const [logging, setLogging] = useState(false);
  const day = today(), todayReport = useTodaysReport();
  const now = useNow(todayReport?.rows.some((r) => r.stopwatch_status === 'running') ? 15_000 : 0);
  const month = useMemo(() => reportsFor(data, { userIds: [me.id], dateFrom: monthStart(day), dateTo: day }), [data, me.id, day]);
  const projects = useMemo(() => {
    const done = (p: BrandingProject) => myStatus(p, me.id) === 'completed';
    return data.projects.filter((p) => p.assigned_user_ids.includes(me.id)).sort((a, b) => (done(a) !== done(b) ? (done(a) ? 1 : -1) : done(a) ? (b.deadline ?? '').localeCompare(a.deadline ?? '') : (a.deadline ?? '9').localeCompare(b.deadline ?? '9')));
  }, [data.projects, me.id]);
  const teamRows = useMemo(() => teamToday(data, me.id, day, now), [data, me.id, day, now]);
  const recentReports = useMemo(() => reportsFor(data, { userIds: [me.id], dateFrom: addDays(day, -60) }).filter((r) => r.rows.length).sort((a, b) => b.report_date.localeCompare(a.report_date)).slice(0, 3), [data, me.id, day]);
  const workingDays = workingDaysSoFar(day), submitted = month.filter((r) => r.is_locked && !isSundayOn(r.report_date)).length;
  const todayHours = hoursNow(todayReport, now), totalHoursThisMonth = month.reduce((n, r) => n + hoursNow(r, now), 0);
  const openProjects = projects.filter((p) => myStatus(p, me.id) !== 'completed');
  const todaySubmitted = !!todayReport?.is_locked;
  const attention: { title: string; body: string; action: string; run: () => void }[] = [];
  const unfinished = todaySubmitted ? 0 : (todayReport?.rows.filter((r) => r.stopwatch_status !== 'finished').length ?? 0);
  if (unfinished) attention.push({ title: "Finish today's active tasks", body: `${unfinished} ${unfinished === 1 ? 'task is' : 'tasks are'} still in progress`, action: 'Open', run: () => onNavigate('daily-reports') });
  const nextDue = openProjects.find((p) => p.deadline);
  if (nextDue?.deadline) attention.push({ title: 'Review upcoming project dates', body: `${nextDue.name} · ${nextDue.deadline < day ? 'was due' : 'due'} ${dayMonth(nextDue.deadline)}`, action: 'View', run: () => onNavigate('daily-reports') });
  if (!data.self.some((x) => x.user_id === me.id && x.month === +day.slice(5, 7) && x.year === +day.slice(0, 4))) attention.push({ title: 'Complete monthly reflection', body: 'Score your own month before it closes', action: 'Review', run: () => onNavigate('self-appraisal') });
  return (
    <div className="w-full space-y-4">
      <section className="rounded-[6px] bg-[var(--nerve-primary-dark)] overflow-hidden">
        <div className="grid grid-cols-1">
          <div className="p-4 @2xl:p-7 flex flex-col justify-center min-w-0">
            <p className={cx(L.eyebrow, '!text-[var(--nerve-on-primary-muted)]')}>Your workspace · {new Date(now).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
            <h2 className="mt-2 text-[22px] @2xl:text-[24px] font-semibold text-[var(--nerve-on-primary)] tracking-[-0.01em] leading-tight">Good work starts with a clear view.</h2>
            <p className="mt-2 text-[13px] text-[var(--nerve-on-primary-muted)] leading-relaxed max-w-xl">Track today’s activity, close open tasks and see what your team needs from you.</p>
            <div className="mt-5 flex items-center gap-2 flex-wrap">
              <button type="button" onClick={() => onNavigate('daily-reports')} className={cx(L.btn, 'bg-[var(--nv-white)] text-[var(--nerve-primary-ink)] hover:bg-[var(--nv-white-hover)]')}>
                Open today’s worklog <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(lead ? 'team' : 'analytics')}
                className={cx(L.btn, 'bg-transparent border border-[var(--nerve-on-primary-muted)] text-[var(--nerve-on-primary)] hover:bg-[var(--nerve-primary)]')}>
                {lead ? 'View team activity' : 'View analytics'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div><h2 className="text-[14px] font-semibold text-(--nv-ink)">At a glance</h2><p className={L.meta}>{MONTHS[+day.slice(5, 7) - 1]} {day.slice(0, 4)} · your personal workspace</p></div>
        </div>
        <div className="mt-3 grid grid-cols-2 @5xl:grid-cols-4 gap-4">
          <StatCard title="Today's Hours" icon={Clock} value={fmtHours(todayHours)} sub={`${dayMonth(day)} · ${todaySubmitted ? 'submitted' : 'draft in progress'}`} onClick={() => onNavigate('daily-reports')} />
          <StatCard title="Hours this month" icon={TrendingUp} value={fmtHours(totalHoursThisMonth)} sub={`${dayMonth(monthStart(day))} to ${dayMonth(day)}`} onClick={() => onNavigate('analytics')} />
          <StatCard title="Active projects" icon={Layers} value={String(openProjects.length).padStart(2, '0')} sub="Assigned to you and still open" onClick={() => onNavigate('daily-reports')} />
          <StatCard
            title="Reports submitted"
            icon={CheckCircle2}
            value={
              <>
                {submitted}
                <span className="text-(--nv-faint) font-medium">{' / '}{workingDays}</span>
              </>
            }
            sub={`Filed out of ${workingDays} working days so far`}
            onClick={() => onNavigate('daily-reports')}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4 items-stretch">
        <WorkActivity onOpen={() => onNavigate('daily-reports')} />

        <Card
          title={<CardTitle title="Projects in motion" sub={`${openProjects.length} running · ${projects.length - openProjects.length} completed`} />}
          action={
            <button type="button" onClick={() => onNavigate('analytics')} className={TEXT_LINK}>View analytics <ArrowRight className="inline w-3.5 h-3.5" strokeWidth={1.75} /></button>
          }
          bodyClassName="flex-1">
          {projects.length === 0 ? (<EmptyState icon={Layers} title="No projects assigned to you yet." />) : (
            <div className="divide-y divide-(--nv-border) max-h-[22rem] overflow-y-auto -mr-2 pr-2">
              {projects.map(pr => {
                const done = myStatus(pr, me.id) === 'completed';
                const state = done ? 'completed' : pr.status === 'on_hold' ? 'paused' : 'open';
                const hue = hueForStatus(state);
                return (
                  <ActivityItem
                    key={pr.id}
                    icon={done ? CheckCircle2 : pr.status === 'on_hold' ? Pause : Layers}
                    hue={hue}
                    title={pr.name}
                    meta={
                      <>
                        {pr.type_of_work || pr.sub_category || 'Project'}
                        {pr.deadline ? ` · due ${dayMonth(pr.deadline)}` : ''}
                      </>
                    }
                    time={<Badge hue={hue}>{done ? 'Delivered' : pr.status === 'on_hold' ? 'On hold' : 'In progress'}</Badge>}
                  />
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4 items-stretch">
        <Card
          title={<CardTitle title="Recent reports" sub="Pick up where you left off" />}
          action={
            <button type="button" onClick={() => onNavigate('daily-reports')} className={TEXT_LINK}>All reports <ArrowRight className="inline w-3.5 h-3.5" strokeWidth={1.75} /></button>
          }>
          {recentReports.length === 0 ? (<EmptyState compact icon={ClipboardList} title="No reports filed yet." />) : (
            <div className="divide-y divide-(--nv-border)">
              {recentReports.map(rep => (
                <ActivityItem
                  key={rep.id}
                  icon={FileText}
                  hue={rep.is_locked ? 'green' : 'amber'}
                  title={mainWork(rep)}
                  meta={
                    <>
                      {dayMonthYear(rep.report_date)}
                      {' · '}
                      {fmtHours(reportHours(rep))}
                    </>
                  }
                  time={<Badge hue={rep.is_locked ? 'green' : 'amber'}>{rep.is_locked ? 'Submitted' : 'Draft'}</Badge>}
                  onClick={() => onNavigate('daily-reports')}
                />
              ))}
            </div>
          )}
        </Card>

        <Card title={<CardTitle title="Needs your attention" sub="Prioritised next steps" />}>
          {attention.length === 0 ? (<EmptyState compact icon={CheckCircle2} title="Nothing needs your attention right now." />) : (
            <div className="divide-y divide-(--nv-border)">
              {attention.map((item, i) => (
                <div key={item.title} className="flex items-start gap-3 py-3">
                  <span className="w-8 h-8 rounded-[6px] border border-(--nv-border) bg-(--nv-canvas) grid place-items-center text-[11px] font-semibold text-(--nv-sub) tabular-nums shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-(--nv-ink)">{item.title}</p>
                    <p className="text-[12px] text-(--nv-sub) mt-0.5">{item.body}</p>
                  </div>
                  <button type="button" onClick={item.run} className={cx(TEXT_LINK, 'shrink-0')}>{item.action} <ArrowRight className="inline w-3.5 h-3.5" strokeWidth={1.75} /></button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card
        title={<CardTitle title="Team Collaboration" sub="What everyone is working on today" />}
        padded={false}
        action={
          <button type="button" onClick={() => setLogging(true)} className={cx(L.btn, L.btnSecondary, L.btnSm)}>
            <Plus className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} /> Add Log
          </button>
        }>
        {teamRows.length === 0 ? (<EmptyState compact icon={Users} title="No team members found." />) : (
          <div className="overflow-auto max-h-[464px]">
            <table className={cx(L.table, 'min-w-[640px] border-collapse')}>
              <thead className={cx(L.thead, 'sticky top-0 z-10')}><tr><Th>Colleague</Th><Th>Activity</Th><Th>Hours</Th><Th align="right">Status</Th></tr></thead>
              <tbody>
                {teamRows.map(r => (
                  <tr key={r.id} className={L.trHover}>
                    <td className={cx(L.td, 'font-medium')}>
                      <span className="flex items-center gap-2.5 max-w-[220px]"><Avatar name={r.name} url={r.avatar} size="sm" /><span className="truncate">{r.name}</span></span>
                    </td>
                    <td className={cx(L.td, '!text-(--nv-sub) max-w-[320px]')}><span className="block truncate">{r.work}</span></td>
                    <td className={cx(L.td, 'tabular-nums whitespace-nowrap')}>{r.hours > 0 ? fmtHours(r.hours) : 'None yet'}</td>
                    <td className={cx(L.td, 'text-right')}>
                      {r.status === 'completed' ? (<StatusText icon={Check} hue="green">Filed</StatusText>) : r.status === 'in-progress' ? (<StatusText icon={Timer} hue="blue">In progress</StatusText>) : (<StatusText icon={Clock} hue="amber">Pending</StatusText>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {teamRows.length > 0 && (
          <p className={cx(L.meta, 'text-center px-4 py-2.5 border-t border-(--nv-border)')}>{teamRows.length} {teamRows.length === 1 ? 'member' : 'members'}</p>
        )}
      </Card>

      {logging && <LogCollaboration onClose={() => setLogging(false)} />}
    </div>
  );
}
