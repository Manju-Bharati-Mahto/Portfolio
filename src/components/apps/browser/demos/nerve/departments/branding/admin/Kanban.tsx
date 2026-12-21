"use client";
import { type DragEvent, useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, Check, Clock, Flag, Inbox, ListChecks, Plus, Trash2, Users } from "lucide-react";
import { daysBetween } from "@/lib/demos/dates";
import { addProject, columnOf, isLead, leadProjects, moveProject, projectsFor, removeProjects, reportHours, reportsFor, roleName, setPriority } from "@/lib/demos/nerve-dept-branding";
import { type BoardStatus, type BrandingProject, type Person, type ProjectPriority } from "@/lib/demos/nerve-dept-branding-types";
import { monthStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { ask, Link, useSearchParams } from "../../../main/host";
import { dayMonth, useData, useMe } from "../host";
import { Avatar, Badge, cx, DS, EmptyState, Modal, Segmented } from "../parts/admin";
import { act } from "../store";

const STATUSES: { id: BoardStatus; label: string; head: string; title: string; count: string }[] = [
  { id: 'notstarted', label: 'Not Started', head: 'bg-(--nv-canvas)', title: 'text-(--nv-sub)', count: 'bg-(--nv-line) text-(--nv-sub)' },
  { id: 'inprogress', label: 'In Progress', head: 'bg-(--nerve-primary-soft)', title: 'text-[var(--nerve-primary-text)]', count: 'bg-(--nerve-primary-soft-border) text-[var(--nerve-primary-text)]' },
  { id: 'review', label: 'In Review', head: 'bg-(--nv-fffbeb)', title: 'text-(--nv-b45309)', count: 'bg-(--nv-fef3c7) text-(--nv-92400e)' },
  { id: 'changes', label: 'Changes Received', head: 'bg-(--nv-fef2f2)', title: 'text-(--nv-b91c1c)', count: 'bg-(--nv-fee2e2) text-(--nv-991b1b)' },
  { id: 'approved', label: 'Approved', head: 'bg-(--nv-f5f3ff)', title: 'text-(--nv-6d28d9)', count: 'bg-(--nv-ede9fe) text-(--nv-6d28d9)' },
  { id: 'delivered', label: 'Delivered', head: 'bg-(--nv-ecfdf5)', title: 'text-(--nv-047857)', count: 'bg-(--nv-d1fae5) text-(--nv-065f46)' },
];
const PRIORITY: Record<ProjectPriority, { dot: string; label: string; next: ProjectPriority }> = {
  high: { dot: 'bg-(--nv-ef4444)', label: 'High priority', next: 'medium' },
  medium: { dot: 'bg-(--nv-f59e0b)', label: 'Medium priority', next: 'low' },
  low: { dot: 'bg-(--nv-10b981)', label: 'Low priority', next: 'high' },
};
const LEAD_COLORS = ['#1A3C6E', '#2E5FA3', '#0A5C43', '#3C3489', '#7A4500'];
const CAT_TINTS = [
  'bg-(--nerve-primary-soft) text-[var(--nerve-primary-text)]',
  'bg-(--nv-ecfdf5) text-(--nv-065f46)',
  'bg-(--nv-fffbeb) text-(--nv-92400e)',
  'bg-(--nv-f5f3ff) text-(--nv-6d28d9)',
  'bg-(--nv-fef2f2) text-(--nv-991b1b)',
  'bg-(--nv-ecfeff) text-(--nv-0e7490)',
  'bg-(--nv-f7fee7) text-(--nv-4d7c0f)',
];
function catTint(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return CAT_TINTS[h % CAT_TINTS.length];
}
function deadlineChip(deadline: string | null) {
  if (!deadline) return null;
  const diff = daysBetween(today(), deadline), label = dayMonth(deadline);
  if (diff < 0) return <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-(--nv-fef2f2) text-(--nv-b91c1c)">Overdue · {label}</span>;
  if (diff <= 3) return <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-(--nv-fffbeb) text-(--nv-b45309)">Due {label}</span>;
  return (<span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-(--nv-raised) text-(--nv-sub) inline-flex items-center gap-1"><CalendarDays className="w-3 h-3" />{label}</span>);
}
export default function Kanban() {
  const { me, admin, lead: isLeadHere, can } = useMe();
  const data = useData((d) => d);
  const { users } = data;
  const canViewAll = admin || can('view_kanban');
  const canEdit = admin || isLeadHere;
  const projects = useMemo(() => projectsFor(data, me, canViewAll), [data, me, canViewAll]);
  const monthReports = useMemo(() => reportsFor(data, { dateFrom: monthStart(today()), dateTo: today(), lockedOnly: true }), [data]);
  const leads = users.filter(u => isLead(u) && (canViewAll || u.id === me.id));
  const [searchParams] = useSearchParams();
  const leadParam = searchParams.get('lead');
  const colParam = searchParams.get('col') as BoardStatus | null;
  const highlightCol = colParam && STATUSES.some(s => s.id === colParam) ? colParam : null;
  const [picked, setActiveLead] = useState('');
  const activeLead = [picked, leadParam, me.id].find(id => leads.some(l => l.id === id)) ?? leads[0]?.id ?? '';
  const lead = leads.find(l => l.id === activeLead) ?? null;
  const leadColor = (id: string) => LEAD_COLORS[ Math.max( 0, leads.findIndex(l => l.id === id), ) % LEAD_COLORS.length ];
  const onBoard = lead ? leadProjects(data, lead.id, projects) : [];
  const working = new Set(onBoard.flatMap(p => p.assigned_user_ids));
  const team = users.filter(u => lead && u.id !== lead.id && (u.managed_by === lead.id || working.has(u.id)));
  const [designer, setDesigner] = useState({ lead: '', id: 'all' });
  const activeDesigner = designer.lead === activeLead ? designer.id : 'all', setActiveDesigner = (id: string) => setDesigner({ lead: activeLead, id });
  const nameById = useMemo(() => new Map(users.map(u => [u.id, u.full_name])), [users]);
  const hoursByUser = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of monthReports) {
      const h = reportHours(r);
      m.set(r.user_id, (m.get(r.user_id) ?? 0) + h);
    }
    return m;
  }, [monthReports]);
  const teamHours = team.reduce((s, u) => s + (hoursByUser.get(u.id) ?? 0), 0) + (lead ? (hoursByUser.get(lead.id) ?? 0) : 0);
  const fmtH = (h: number) => (Math.round(h * 10) / 10).toString();
  const visible = activeDesigner === 'all' ? onBoard : onBoard.filter(p => p.assigned_user_ids.includes(activeDesigner));
  const day = today();
  const stats = {
    active: onBoard.filter(p => columnOf(p) === 'inprogress').length,
    delivered: onBoard.filter(p => columnOf(p) === 'delivered').length,
    overdue: onBoard.filter(p => p.deadline && p.deadline < day && columnOf(p) !== 'delivered').length,
  };
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<BoardStatus | null>(null);
  const label = (to: BoardStatus) => STATUSES.find(s => s.id === to)?.label;
  const moveTo = (p: BrandingProject, to: BoardStatus) => { if (canEdit && columnOf(p) !== to) act((d, now) => moveProject(d, p.id, to, me.id, now), `${p.name} moved to ${label(to)}.`); };
  async function deleteProject(p: BrandingProject) {
    if (await ask(`Delete "${p.name}"? This removes the project from the board for everyone and cannot be undone.`)) act(d => removeProjects(d, [p.id]), 'Project deleted.');
  }
  async function clearAll() {
    const n = onBoard.length, many = `${n} project${n === 1 ? '' : 's'}`;
    if (lead && (await ask(`Clear all ${many} on ${lead.full_name}'s board? This deletes them for everyone and cannot be undone.`))) act(d => removeProjects(d, onBoard.map(p => p.id)), `Cleared ${many}.`);
  }
  function onDragStart(e: DragEvent, id: string) {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  }
  function onDrop(e: DragEvent, to: BoardStatus) {
    e.preventDefault();
    const id = dragId ?? e.dataTransfer.getData('text/plain');
    setDragId(null);
    setOverCol(null);
    const p = projects.find(x => x.id === id);
    if (p) moveTo(p, to);
  }
  const [addOpen, setAddOpen] = useState<BoardStatus | null>(null);
  if (!leads.length) {
    return (<div className={DS.card}><EmptyState icon={Users} title="No design leads yet" body="Add a team lead under Team Members and their board will appear here." /></div>);
  }
  return (
    <div className="space-y-4">
      <div className={cx(DS.card, 'px-2 flex flex-wrap items-center gap-x-1')}>
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none min-w-0 max-w-full">
          {leads.map(l => {
            const on = l.id === activeLead;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setActiveLead(l.id)}
                className={cx(
                  'flex items-center gap-2 px-4 min-h-11 text-[13px] font-semibold whitespace-nowrap border-b-[3px] transition-colors cursor-pointer -mb-px',
                  on ? 'text-(--nv-ink) border-(--nerve-primary)' : 'text-(--nv-sub) border-transparent hover:text-(--nv-ink)',
                )}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: leadColor(l.id) }} />
                {l.full_name.split(' ')[0]}
                {l.id === me.id && (<Badge tone="accent" className="!px-1.5 !py-0.5 !text-[9px]">You</Badge>)}
              </button>
            );
          })}
        </div>
        <div className="w-full @2xl:w-auto @2xl:ml-auto px-2 @2xl:px-0 py-2 flex items-center justify-between @2xl:justify-end gap-3 border-t @2xl:border-t-0 border-(--nv-border)">
          {(canEdit) && (
            <Link to="/branding/members/manage?tab=live" className={cx(DS.link, 'text-[12px]')}>Members & live reports <ArrowUpRight className="w-3.5 h-3.5" /></Link>
          )}
          {admin && lead && onBoard.length > 0 && (
            <button type="button" onClick={() => void clearAll()} className={cx(DS.btn, DS.btnSm, 'text-(--nv-b91c1c) border border-(--nv-fca5a5) hover:bg-(--nv-fef2f2)')}>
              <Trash2 className="w-3.5 h-3.5" /> Clear all
            </button>
          )}
          {canEdit && (
            <button type="button" onClick={() => setAddOpen('notstarted')} className={cx(DS.btn, DS.btnPrimary, DS.btnSm)}><Plus className="w-3.5 h-3.5 stroke-[2.5]" /> Add project</button>
          )}
        </div>
      </div>

      {lead && (
        <>
          <div className={cx(DS.card, DS.cardPad, 'flex items-center gap-4 @2xl:gap-5 flex-wrap')}>
            {lead.avatar_url ? <Avatar url={lead.avatar_url} name={lead.full_name} email={lead.email} size="lg" /> : (
              <div className="w-[52px] h-[52px] rounded-[6px] grid place-items-center text-lg font-semibold text-white shrink-0" style={{ background: leadColor(lead.id) }}>{lead.full_name.split(' ').map(s => s[0]).slice(0, 2).join('')}</div>
            )}
            <div className="flex-1 min-w-[200px]">
              <p className="text-base font-semibold text-(--nv-ink) tracking-tight">{lead.full_name}</p>
              <p className="text-[13px] font-medium text-(--nv-sub) mt-0.5">
                {lead.role === 'sub_admin' ? 'Design Lead' : roleName(lead.role)}{lead.department ? ` · ${lead.department}` : ''}
              </p>
            </div>
            <div className="flex gap-4 @2xl:gap-7">
              {[
                { v: `${fmtH(teamHours)} hr`, l: 'This month' },
                { v: stats.active, l: 'Active' },
                { v: stats.delivered, l: 'Delivered' },
                { v: stats.overdue, l: 'Overdue', warn: stats.overdue > 0 },
              ].map(s => (
                <div key={s.l} className="text-center">
                  <p className={cx('text-xl font-semibold tabular-nums leading-none', s.warn ? 'text-(--nv-dc2626)' : 'text-[var(--nerve-primary-text)]')}>{s.v}</p>
                  <p className="text-[10px] font-semibold text-(--nv-sub) mt-1 uppercase tracking-wider">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className={cx(DS.eyebrow, 'mr-1')}>Team</span>
            <button type="button" onClick={() => setActiveDesigner('all')} className={cx(DS.pill, '!py-1 !text-xs', activeDesigner === 'all' ? DS.pillOn : DS.pillOff)}>All designers</button>
            {team.map(u => (
              <button key={u.id} type="button" onClick={() => setActiveDesigner(u.id)} className={cx(DS.pill, '!py-1 !text-xs', activeDesigner === u.id ? DS.pillOn : DS.pillOff)}>
                {u.full_name}
              </button>
            ))}
            {team.length === 0 && <span className="text-xs text-(--nv-faint) font-medium">No designers on this lead&rsquo;s team yet.</span>}
          </div>

          <div className="overflow-x-auto -mx-1 px-1 pb-2">
            <div className="flex gap-3 min-w-max items-start">
              {STATUSES.map(st => {
                const cards = visible.filter(p => columnOf(p) === st.id);
                const over = overCol === st.id;
                const lit = highlightCol === st.id;
                return (
                  <div
                    key={st.id}
                    className={cx(DS.card, 'w-[248px] flex flex-col max-h-[calc(100cqh-18rem)] overflow-hidden transition-colors', (over || lit) && 'ring-2 ring-(--nerve-primary)')}
                    onDragOver={e => {
                      if (!canEdit) return;
                      e.preventDefault();
                      if (overCol !== st.id) setOverCol(st.id);
                    }}
                    onDragLeave={() => {
                      if (overCol === st.id) setOverCol(null);
                    }}
                    onDrop={e => onDrop(e, st.id)}>
                    <div className={cx('px-3.5 py-3 flex items-center justify-between border-b border-(--nv-border)', st.head)}>
                      <span className={cx('text-[11px] font-semibold uppercase tracking-wider', st.title)}>{st.label}</span>
                      <span className={cx('text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums', st.count)}>{cards.length}</span>
                    </div>
                    <div className={cx('p-2.5 flex flex-col gap-2 overflow-y-auto flex-1 min-h-[80px]', over && 'bg-(--nerve-primary-soft)/40')}>
                      {cards.length === 0 && <p className="text-xs text-(--nv-faint) font-medium text-center py-5">No projects</p>}
                      {cards.map(p => (
                        <ProjectCard
                          key={p.id}
                          p={p}
                          nameById={nameById}
                          canEdit={canEdit}
                          onMove={to => moveTo(p, to)}
                          dragging={dragId === p.id}
                          onDragStart={e => onDragStart(e, p.id)}
                          onDragEnd={() => {
                            setDragId(null);
                            setOverCol(null);
                          }}
                          onPriority={() => act(d => setPriority(d, p.id, PRIORITY[p.priority].next), `${p.name} is now ${PRIORITY[PRIORITY[p.priority].next].label.toLowerCase()}.`)}
                          onDelete={admin ? () => void deleteProject(p) : undefined}
                        />
                      ))}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setAddOpen(st.id)}
                          className="w-full py-2 rounded-[6px] border border-dashed border-(--nv-faint) text-xs font-semibold text-(--nv-sub) hover:border-(--nerve-primary) hover:text-[var(--nerve-primary-text)] hover:bg-(--nerve-primary-soft)/60 transition-colors cursor-pointer">
                          + Add project
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {addOpen && lead && (
        <AddProjectModal
          status={addOpen}
          lead={lead}
          team={team}
          onClose={() => setAddOpen(null)}
        />
      )}
    </div>
  );
}
function ProjectCard({
  p,
  nameById,
  canEdit,
  onMove,
  dragging,
  onDragStart,
  onDragEnd,
  onPriority,
  onDelete,
}: {
  p: BrandingProject;
  nameById: Map<string, string>;
  canEdit: boolean;
  onMove: (to: BoardStatus) => void;
  dragging: boolean;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  onPriority: () => void;
  onDelete?: () => void;
}) {
  const done = p.assignments.filter(a => a.status === 'completed').length;
  const designers = p.assigned_user_ids.map(id => nameById.get(id) ?? 'Someone who left');
  return (
    <div
      draggable={canEdit}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cx(
        'group bg-(--nv-surface) border border-(--nv-border) rounded-[6px] px-3 py-2.5 relative select-none transition-shadow hover:border-(--nerve-primary-soft-border)',
        canEdit ? 'cursor-grab active:cursor-grabbing active:shadow-lg' : '',
        dragging && 'opacity-50',
      )}>
      <div className="absolute top-1 right-1 flex items-center">
        {onDelete && (
          <button type="button" onClick={onDelete} title="Delete project" aria-label={`Delete ${p.name}`} className="grid place-items-center w-7 h-7 rounded text-(--nv-faint) hover:text-(--nv-b91c1c) hover:bg-(--nv-fef2f2) transition-colors cursor-pointer">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
        <button type="button" onClick={onPriority} disabled={!canEdit} title={`${PRIORITY[p.priority].label}${canEdit ? ', choose to change' : ''}`} aria-label={`${PRIORITY[p.priority].label}, ${p.name}`} className="grid place-items-center w-7 h-7 rounded cursor-pointer disabled:cursor-default">
          <span className={cx('w-2 h-2 rounded-full', PRIORITY[p.priority].dot)} />
        </button>
      </div>
      <p className="text-[13px] font-semibold text-(--nv-ink) leading-snug pr-14 min-h-5">{p.name}</p>
      {p.type_of_work && <span className={cx('inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full', catTint(p.type_of_work))}>{p.type_of_work}</span>}
      <p className="mt-1.5 text-[11px] font-medium text-(--nv-sub) flex items-center gap-1.5 min-w-0">
        <span className="w-1.5 h-1.5 rounded-full bg-(--nerve-primary) shrink-0" />
        <span className="truncate">{designers.length ? designers.join(', ') : 'Unassigned'}</span>
      </p>
      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
        {deadlineChip(p.deadline)}
        {p.assignments.length > 0 && (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-(--nv-raised) text-(--nv-sub) inline-flex items-center gap-1">
            <Check className="w-3 h-3" />
            {done}/{p.assignments.length} done
          </span>
        )}
      </div>
      {canEdit && (
        <select aria-label={`Move ${p.name} to`} value={columnOf(p)} onChange={e => onMove(e.target.value as BoardStatus)} className={cx(DS.select, '!h-8 !text-[12px] mt-2')}>
          {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      )}
    </div>
  );
}
function AddProjectModal({ status, lead, team, onClose }: { status: BoardStatus; lead: Person; team: Person[]; onClose: () => void }) {
  const { me } = useMe();
  const categories = useData((d) => d.categories);
  const [name, setName] = useState('');
  const [cat, setCat] = useState('');
  const [sub, setSub] = useState('');
  const [priority, setLevel] = useState<ProjectPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [designers, setDesigners] = useState<string[]>([]);
  const [specific, setSpecific] = useState('');
  const [col, setCol] = useState<BoardStatus>(status);
  const subs = categories.find(c => c.name === cat)?.sub_categories ?? [];
  function submit() {
    const ok = act((d, now) => {
      if (!name.trim()) throw new Error('Project name is required.');
      if (!cat) throw new Error('Pick a category.');
      return addProject(d, { name, description: specific.trim(), deadline, assigned_user_ids: designers, type_of_work: cat, sub_category: sub, specific_work: specific.trim(), board_status: col, priority, assigned_lead_id: lead.id }, me.id, now);
    }, 'Project added to the board.');
    if (ok) onClose();
  }
  return (
    <Modal
      title="Add new project"
      subtitle={`On ${lead.full_name}'s board`}
      onClose={onClose}
      size="md"
      footer={
        <>
          <button type="button" onClick={onClose} className={cx(DS.btn, DS.btnSecondary)}>Cancel</button>
          <button type="button" onClick={submit} className={cx(DS.btn, DS.btnPrimary)}>
            <ListChecks className="w-4 h-4" /> Create project
          </button>
        </>
      }>
      <div className="space-y-4">
        <div>
          <label className={DS.label}>Project name <span className="text-(--nv-ef4444)">*</span></label>
          <input className={DS.input} value={name} onChange={e => setName(e.target.value)} placeholder="For example, Admission brochure" autoFocus />
        </div>
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
          <div>
            <label className={DS.label}>Category <span className="text-(--nv-ef4444)">*</span></label>
            <select className={DS.select} value={cat} onChange={e => { setCat(e.target.value); setSub(''); }}>
              <option value="">Select…</option>
              {categories.map(c => (<option key={c.id} value={c.name}>{c.name}</option>))}
            </select>
          </div>
          <div>
            <label className={DS.label}>Sub-category</label>
            <select className={DS.select} value={sub} onChange={e => setSub(e.target.value)} disabled={!cat}>
              <option value="">{cat ? 'Select…' : 'Pick a category first'}</option>
              {subs.map(s => (<option key={s.id} value={s.name}>{s.name}</option>))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
          <div>
            <label className={DS.label}>Priority</label>
            <Segmented<ProjectPriority>
              round={false}
              value={priority}
              onChange={setLevel}
              options={[ { id: 'high', label: 'High' }, { id: 'medium', label: 'Medium' }, { id: 'low', label: 'Low' }, ]}
            />
          </div>
          <div><label className={DS.label}>Deadline</label><input type="date" className={DS.input} value={deadline} onChange={e => setDeadline(e.target.value)} /></div>
        </div>
        <div>
          <label className={DS.label}>Column</label>
          <select className={DS.select} value={col} onChange={e => setCol(e.target.value as BoardStatus)}>{STATUSES.map(s => (<option key={s.id} value={s.id}>{s.label}</option>))}</select>
        </div>
        <div>
          <label className={DS.label}>Designers{' '}{designers.length > 0 && (<Badge tone="info" className="ml-2">{designers.length} selected</Badge>)}</label>
          {team.length === 0 ? (
            <EmptyState compact icon={Inbox} title="No designers on this team" body="The project will be created unassigned." className="border border-dashed border-(--nv-border) rounded-[6px]" />
          ) : (
            <div className="border border-(--nv-border) rounded-[6px] divide-y divide-(--nv-border) max-h-44 overflow-y-auto">
              {team.map(d => {
                const on = designers.includes(d.id);
                return (
                  <label key={d.id} className={cx('flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors', on ? 'bg-(--nerve-primary-soft)/60' : 'hover:bg-(--nv-canvas)')}>
                    <span className={cx('w-[18px] h-[18px] rounded-[8px] grid place-items-center border shrink-0', on ? 'bg-(--nerve-primary) border-(--nerve-primary) text-white' : 'border-(--nv-faint) bg-(--nv-surface)')}>
                      {on && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => setDesigners(a => (on ? a.filter(x => x !== d.id) : [...a, d.id]))} />
                    <span className="text-sm font-medium text-(--nv-ink) truncate">{d.full_name || d.email}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
        <div>
          <label className={DS.label}>Brief</label>
          <textarea className={DS.textarea} rows={2} value={specific} onChange={e => setSpecific(e.target.value)} placeholder="What needs to be designed" />
        </div>
        <p className={cx(DS.hint, 'flex items-center gap-1.5')}>
          <Flag className="w-3.5 h-3.5 text-[var(--nerve-primary-text)]" /> Drag the card between columns to move it along. <Clock className="w-3.5 h-3.5 text-[var(--nerve-primary-text)] ml-1" /> Hours come from submitted daily reports.
        </p>
      </div>
    </Modal>
  );
}
