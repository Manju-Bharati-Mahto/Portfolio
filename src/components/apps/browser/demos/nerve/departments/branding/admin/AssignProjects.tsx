"use client";
import { useMemo, useState } from "react";
import { CalendarDays, Check, CheckCircle2, Clock, FolderPlus, ListChecks, Users } from "lucide-react";
import { daysBetween } from "@/lib/demos/dates";
import { assignProject, filesReports, isAdmin, isLead, projectsFor, roleName } from "@/lib/demos/nerve-dept-branding";
import { type BrandingProject } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { dayMonth, useData, useMe } from "../host";
import { Badge, BlockHeader, Card, cx, DarkStatCard, DS, EmptyState, Meter, StatCard, toneForStatus } from "../parts/admin";
import { act } from "../store";

export default function AssignProjects() {
  const { me } = useMe();
  const data = useData((d) => d);
  const { categories, users } = data;
  const projects = useMemo(() => projectsFor(data, me), [data, me]);
  const day = today();
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [subCat, setSubCat] = useState('');
  const [specific, setSpecific] = useState('');
  const [deadline, setDeadline] = useState('');
  const [workDate, setWorkDate] = useState(day);
  const [assignees, setAssignees] = useState<string[]>([]);
  const [assignLead, setAssignLead] = useState('');
  const designers = users.filter(u => filesReports(u) && u.id !== me.id);
  const leads = users.filter(u => isAdmin(u) || isLead(u));
  const subCategories = categories.find(c => c.name === type)?.sub_categories ?? [];
  const nameById = useMemo(() => new Map(users.map(u => [u.id, u.full_name])), [users]);
  function toggleAssignee(id: string) {
    setAssignees(a => (a.includes(id) ? a.filter(x => x !== id) : [...a, id]));
  }
  function reset() {
    setName('');
    setType('');
    setSubCat('');
    setSpecific('');
    setDeadline('');
    setWorkDate(day);
    setAssignees([]);
    setAssignLead('');
  }
  function submit() {
    const ok = act((d, now) => {
      if (!name.trim()) throw new Error('Project name is required.');
      if (!type) throw new Error('Type of work is required.');
      if (!subCat) throw new Error('Sub-category is required.');
      if (!specific.trim()) throw new Error('Specific work is required.');
      if (!workDate) throw new Error('Work date is required.');
      if (!assignees.length) throw new Error('Select at least one designer to assign.');
      return assignProject(d, { name, deadline, type_of_work: type, sub_category: subCat, specific_work: specific.trim(), assigned_user_ids: assignees, assigned_lead_id: assignLead || null }, workDate, me.id, now);
    }, `Assigned to ${assignees.length} member${assignees.length === 1 ? '' : 's'}. The work is in their daily report.`);
    if (ok) reset();
  }
  const pending = projects.filter(p => p.status !== 'completed');
  const completed = projects.filter(p => p.status === 'completed');
  const openAssignments = pending.reduce((n, p) => n + p.assignments.filter(a => a.status !== 'completed').length, 0);
  const dueSoon = pending.filter(p => p.deadline && daysBetween(day, p.deadline) >= 0 && daysBetween(day, p.deadline) <= 7).length;
  return (
    <div className="space-y-4 @5xl:flex-1 flex flex-col">
      <div>
        <BlockHeader title="At a glance" subtitle={`${projects.length} project${projects.length === 1 ? '' : 's'} · branding team`} />
        <div className="grid grid-cols-2 @5xl:grid-cols-4 gap-3 @2xl:gap-4">
          <DarkStatCard title="Open projects" value={String(pending.length).padStart(2, '0')} sub="Still being worked on" icon={ListChecks} />
          <StatCard
            title="Completed"
            value={completed.length}
            sub="Every assignee signed off"
            icon={CheckCircle2}
            meter={projects.length > 0 ? { done: completed.length, total: projects.length, label: `${Math.round((completed.length / projects.length) * 100)}% of all projects` } : undefined}
          />
          <StatCard title="Open assignments" value={openAssignments} sub="Parts still to be signed off" icon={Users} />
          <StatCard title="Due this week" value={dueSoon} sub={dueSoon > 0 ? 'Deadlines inside 7 days' : 'Nothing due soon'} icon={CalendarDays} />
        </div>
      </div>

      <div className="grid grid-cols-1 @5xl:grid-cols-3 gap-4 items-stretch @5xl:flex-1">
        <Card title="New assignment" subtitle="Each selected member gets a row in their daily report on the work date." eyebrow="Create" bodyClassName="flex-1 flex flex-col min-h-0">
          <div className="space-y-4 flex-1 flex flex-col">
            <div>
              <label className={DS.label}>Project name <span className="text-(--nv-ef4444)">*</span></label>
              <input className={DS.input} placeholder="For example, Convocation posters" value={name} onChange={e => setName(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className={DS.label}>Type of work <span className="text-(--nv-ef4444)">*</span></label>
                <select className={DS.select} value={type} onChange={e => { setType(e.target.value); setSubCat(''); }}>
                  <option value="">Select type of work…</option>
                  {categories.map(c => (<option key={c.id} value={c.name}>{c.name}</option>))}
                </select>
              </div>
              <div>
                <label className={DS.label}>Sub-category <span className="text-(--nv-ef4444)">*</span></label>
                <select className={DS.select} value={subCat} onChange={e => setSubCat(e.target.value)} disabled={!type}>
                  <option value="">{type ? 'Select sub-category…' : 'Pick a type first'}</option>
                  {subCategories.map(s => (<option key={s.id} value={s.name}>{s.name}</option>))}
                </select>
              </div>
            </div>

            <div>
              <label className={DS.label}>Specific work <span className="text-(--nv-ef4444)">*</span></label>
              <input className={DS.input} placeholder="For example, three Instagram creatives" value={specific} onChange={e => setSpecific(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div><label className={DS.label}>Deadline</label><input type="date" className={DS.input} value={deadline} onChange={e => setDeadline(e.target.value)} /></div>
              <div>
                <label className={DS.label}>Work date <span className="text-(--nv-ef4444)">*</span></label>
                <input type="date" className={DS.input} value={workDate} onChange={e => setWorkDate(e.target.value)} />
                <p className={DS.hint}>Day the row appears in the designer&rsquo;s report.</p>
              </div>
            </div>

            <div className="@5xl:flex-1 flex flex-col">
              <label className={DS.label}>
                Assign to designers / leads <span className="text-(--nv-ef4444)">*</span>
                {assignees.length > 0 && (<Badge tone="info" className="ml-2">{assignees.length} selected</Badge>)}
              </label>
              {designers.length === 0 ? (
                <EmptyState
                  compact
                  icon={Users}
                  title="No members to assign"
                  body="Add branding team members first."
                  className="border border-dashed border-(--nv-border) rounded-[6px]"
                />
              ) : (
                <div className="relative border border-(--nv-border) rounded-[6px] divide-y divide-(--nv-border) max-h-56 @5xl:max-h-none @5xl:grow @5xl:h-0 @5xl:min-h-56 overflow-y-auto">
                  {designers.map(d => {
                    const checked = assignees.includes(d.id);
                    const roleLabel = d.role === 'user' ? 'Designer' : roleName(d.role);
                    return (
                      <label key={d.id} className={cx('flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors', checked ? 'bg-(--nerve-primary-soft)/60' : 'hover:bg-(--nv-canvas)')}>
                        <span
                          className={cx(
                            'w-[18px] h-[18px] rounded-[5px] grid place-items-center border transition-colors shrink-0',
                            checked ? 'bg-(--nerve-primary) border-(--nerve-primary) text-white' : 'border-(--nv-faint) bg-(--nv-surface)',
                          )}>
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggleAssignee(d.id)} />
                        <span className="text-sm font-medium text-(--nv-ink) truncate">{d.full_name}</span>
                        <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider text-(--nv-faint) shrink-0">{roleLabel}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className={DS.label}>Supervising lead <span className="font-medium text-(--nv-faint)">(optional, no report row)</span></label>
              <select className={DS.select} value={assignLead} onChange={e => setAssignLead(e.target.value)}>
                <option value="">No supervising lead</option>
                {leads.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.full_name}
                    {` (${roleName(l.role)})`}
                  </option>
                ))}
              </select>
            </div>

            <button type="button" onClick={submit} className={cx(DS.btn, DS.btnPrimary, 'w-full !py-3')}>
              <FolderPlus className="w-4 h-4 stroke-[2.5]" />
              Create &amp; assign
            </button>
          </div>
        </Card>

        <div className="relative @5xl:min-h-0">
          <div className="@5xl:absolute @5xl:inset-0">
            <ProjectStatusColumn title="Pending projects" eyebrow="In progress" empty="No pending projects." emptyBody="Create one on the left and it will appear here." items={pending} nameById={nameById} />
          </div>
        </div>
        <div className="relative @5xl:min-h-0">
          <div className="@5xl:absolute @5xl:inset-0">
            <ProjectStatusColumn
              title="Completed projects"
              eyebrow="Delivered"
              empty="No completed projects yet."
              emptyBody="Projects move here once every assignee has signed off."
              items={completed}
              nameById={nameById}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
function ProjectStatusColumn({ title, eyebrow, empty, emptyBody, items, nameById }: { title: string; eyebrow: string; empty: string; emptyBody?: string; items: BrandingProject[]; nameById: Map<string, string> }) {
  return (
    <Card title={title} eyebrow={eyebrow} action={<Badge tone="neutral">{items.length}</Badge>} className="h-full" bodyClassName="flex-1 min-h-0 flex flex-col">
      {items.length === 0 ? (<EmptyState compact icon={ListChecks} title={empty} body={emptyBody} className="my-auto" />) : (
        <div className="space-y-3 flex-1 min-h-0 max-h-[70cqh] @5xl:max-h-none overflow-y-auto -mx-1 px-1">
          {items.map(p => {
            const doneCount = p.assignments.filter(a => a.status === 'completed').length;
            const overdue = p.status !== 'completed' && !!p.deadline && p.deadline < today();
            return (
              <div key={p.id} className="border border-(--nv-border) rounded-[6px] p-3.5 hover:border-(--nerve-primary-soft-border) transition-colors bg-(--nv-surface)">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-(--nv-ink) leading-snug">{p.name}</p>
                  <Badge tone={overdue ? 'danger' : toneForStatus(p.status)} className="capitalize">{overdue ? 'overdue' : p.status.replace('_', ' ')}</Badge>
                </div>
                {(p.type_of_work || p.specific_work) && (
                  <p className="text-xs text-(--nv-sub) font-medium mt-1 leading-relaxed">
                    {[p.type_of_work, p.sub_category].filter(Boolean).join(' · ')}
                    {p.specific_work ? `: ${p.specific_work}` : ''}
                  </p>
                )}
                {p.assignments.length > 0 && p.status !== 'completed' && (
                  <Meter value={doneCount} max={p.assignments.length} className="mt-2.5" label={`${doneCount} of ${p.assignments.length} assignee${p.assignments.length === 1 ? '' : 's'} done`} />
                )}
                <div className="flex items-center flex-wrap gap-x-3.5 gap-y-1 mt-2.5 text-[11px] font-semibold text-(--nv-sub)">
                  {p.deadline && (
                    <span className={cx('inline-flex items-center gap-1', overdue && 'text-(--nv-dc2626)')}>
                      <CalendarDays className="w-3 h-3" /> Due {dayMonth(p.deadline)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" /> {p.assigned_user_ids.length} assigned</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {dayMonth(p.created_at)}
                  </span>
                </div>
                {p.assignments.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.assignments.map(a => (
                      <Badge key={a.user_id} tone={a.status === 'completed' ? 'success' : 'neutral'}>
                        {a.status === 'completed' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        {nameById.get(a.user_id) ?? 'Someone who left'}
                      </Badge>
                    ))}
                  </div>
                )}
                {p.assigned_lead_id && <p className="text-[11px] font-medium text-(--nv-sub) mt-2">Lead · {nameById.get(p.assigned_lead_id) ?? 'Unknown'}</p>}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
