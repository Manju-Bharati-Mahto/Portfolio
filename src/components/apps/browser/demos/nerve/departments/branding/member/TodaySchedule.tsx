"use client";
import { type FormEvent, useMemo, useState } from "react";
import { AlertCircle, Award, Calendar, Check, CheckCircle2, Eye, ListTodo, Plus, Send, Trash2, UserCheck } from "lucide-react";
import { addTodo, completeMine, dayReport, myStatus, removeTodo, reportHours, toggleTodo } from "@/lib/demos/nerve-dept-branding";
import { MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { useNavigate } from "../../../main/host";
import { dayMonth, fmtHours, useData, useMe } from "../host";
import { TEXT_LINK } from "../shared/Bits";
import { Badge, cx, IconTile, L, Modal, Segmented } from "../parts/member";
import { act } from "../store";

export function TodaySchedule({ onClose, onOpenReports }: { onClose: () => void; onOpenReports: () => void }) {
  const { me } = useMe();
  const data = useData((d) => d);
  const go = useNavigate();
  const [activeTab, setActiveTab] = useState<'all' | 'assigned' | 'todos'>('all');
  const [title, setTitle] = useState('');
  const now = new Date();
  const report = dayReport(data, me.id, today());
  const todaySubmitted = !!report?.is_locked;
  const assignedProjects = useMemo(() => data.projects.filter((p) => p.assigned_user_ids.includes(me.id)).sort((a, b) => (myStatus(a, me.id) === 'completed' ? 1 : 0) - (myStatus(b, me.id) === 'completed' ? 1 : 0)), [data.projects, me.id]);
  const todos = data.todos.filter((t) => t.user_id === me.id);
  const pendingAssigned = assignedProjects.filter((p) => myStatus(p, me.id) !== 'completed').length;
  const pendingTodos = todos.filter((t) => !t.completed).length;
  const add = (e: FormEvent) => { e.preventDefault(); if (act((d, at) => addTodo(d, me.id, title, null, at), 'To-do added. Your lead and the admin can see it.')) setTitle(''); };
  return (
    <Modal
      size="md"
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">Today&rsquo;s Schedule <span className="w-2 h-2 rounded-full bg-(--nv-22c55e)" aria-hidden="true" /></span>
      }
      subtitle={
        <span className="flex items-center justify-between gap-3 flex-wrap">
          <span>Assigned work, personal to-dos &amp; report status</span>
          <Badge hue="grey">{dayMonth(now)}</Badge>
        </span>
      }
      footer={
        <>
          <button type="button" onClick={onClose} className={cx(L.btn, L.btnSecondary)}>Close</button>
          <button type="button" onClick={onOpenReports} className={cx(L.btn, L.btnPrimary)}>
            <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{todaySubmitted ? "View Today's Report" : "Open Today's Daily Report"}</span>
          </button>
        </>
      }>
      <div className="space-y-4">
        {!todaySubmitted ? (
          <div className="rounded-[6px] bg-(--nv-fffbeb) border border-(--nv-fef3c7) p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <IconTile icon={AlertCircle} hue="amber" />
              <div>
                <p className="text-[13px] font-semibold text-(--nv-ink) leading-tight">Daily Report Pending</p>
                <p className="text-[12px] text-(--nv-b45309) mt-0.5">Submit all logged hours before midnight</p>
              </div>
            </div>
            <button type="button" onClick={onOpenReports} className={cx(L.btn, L.btnPrimary, L.btnSm)}>Log Now</button>
          </div>
        ) : (
          <div className="rounded-[6px] bg-(--nv-ecfdf5) border border-(--nv-d1fae5) p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <IconTile icon={CheckCircle2} hue="green" />
              <div>
                <p className="text-[13px] font-semibold text-(--nv-ink) leading-tight">Daily Report Submitted</p>
                <p className="text-[12px] text-(--nv-047857) mt-0.5">{fmtHours(report ? reportHours(report) : 0)} logged for today</p>
              </div>
            </div>
            <Badge hue="green">Locked</Badge>
          </div>
        )}

        <Segmented<typeof activeTab>
          className="w-full [&>button]:flex-1"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { id: 'all' as const, label: `All (${assignedProjects.length + todos.length})` },
            {
              id: 'assigned' as const,
              label: (
                <>
                  Lead &amp; Admin Tasks
                  {pendingAssigned > 0 && <span className="ml-1.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-(--nv-f59e0b) text-white text-[10px] font-semibold">{pendingAssigned}</span>}
                </>
              ),
            },
            {
              id: 'todos' as const,
              label: (
                <>My To-Dos{pendingTodos > 0 && <span className="ml-1.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-(--nv-sub) text-white text-[10px] font-semibold">{pendingTodos}</span>}</>
              ),
            },
          ]}
        />

        {(activeTab === 'all' || activeTab === 'assigned') && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} />
                <h4 className={L.eyebrow}>Assigned by Lead &amp; Admin</h4>
              </div>
              <Badge hue="grey">{assignedProjects.length} {assignedProjects.length === 1 ? 'task' : 'tasks'}</Badge>
            </div>

            {assignedProjects.length === 0 ? (
              <div className="rounded-[6px] border border-dashed border-(--nv-border) p-4 text-center text-[12px] text-(--nv-sub)">No tasks assigned by your team lead or admin yet.</div>
            ) : (
              <div className="space-y-2">
                {assignedProjects.map(p => {
                  const assigner = data.users.find(u => u.id === p.created_by);
                  const assignerName = assigner?.full_name || 'Team Lead';
                  const isSuper = assigner?.role === 'admin';
                  const isDone = myStatus(p, me.id) === 'completed';
                  return (
                    <div
                      key={p.id}
                      className={cx('rounded-[6px] border p-3.5 transition-colors', isDone ? 'bg-(--nv-canvas) border-(--nv-border) opacity-80' : 'bg-(--nv-surface) border-(--nv-border) hover:border-(--nv-border)')}>
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={cx('text-[13px] font-semibold', isDone ? 'line-through text-(--nv-faint)' : 'text-(--nv-ink)')}>{p.name}</span>
                            {p.type_of_work && (<Badge hue="grey" className="!h-5 !text-[11px]">{p.type_of_work}{p.sub_category ? ` · ${p.sub_category}` : ''}</Badge>)}
                          </div>
                          {p.description && <p className="text-[12px] text-(--nv-sub) mt-1 line-clamp-2">{p.description}</p>}
                          <div className="flex items-center gap-3 mt-2 text-[11px] text-(--nv-faint) flex-wrap">
                            <span className="flex items-center gap-1 text-(--nv-sub)">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--nerve-primary)]" />
                              Assigned by <strong className="text-(--nv-ink) font-semibold">{assignerName}</strong> ({isSuper ? 'Admin' : 'Lead'})
                            </span>
                            {p.deadline && (
                              <span className="flex items-center gap-1 text-(--nv-sub)">
                                <Calendar className="w-3 h-3 text-(--nv-faint)" strokeWidth={1.75} />
                                Due {dayMonth(p.deadline)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center">
                          {isDone ? (<Badge hue="green"><Check className="w-3 h-3" strokeWidth={2.5} /> Done</Badge>) : (
                            <button type="button" onClick={() => act((d, at) => completeMine(d, p.id, me.id, at), `${p.name} marked as done.`)} className={cx(L.btn, L.btnSecondary, L.btnSm)} title="Mark this assigned task completed">
                              Mark Done
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {(activeTab === 'all' || activeTab === 'todos') && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><ListTodo className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} /><h4 className={L.eyebrow}>My To-Do List</h4></div>

              <Badge hue="green" className="!h-5 !text-[11px]"><Eye className="w-2.5 h-2.5" strokeWidth={1.75} /> Visible to Admin &amp; Lead</Badge>
            </div>

            <form onSubmit={add} className="flex items-center gap-2">
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Add a new to-do or schedule task" className={L.input} />
              <button type="submit" disabled={!title.trim()} className={cx(L.btn, L.btnPrimary, 'shrink-0')}>
                <Plus className="w-3.5 h-3.5" strokeWidth={2} /><span>Add</span>
              </button>
            </form>

            {todos.length === 0 ? (
              <div className="rounded-[6px] border border-dashed border-(--nv-border) p-4 text-center text-[12px] text-(--nv-sub)">No personal to-dos yet. Add a task above to plan your day.</div>
            ) : (
              <div className="space-y-1.5">
                {todos.map(todo => (
                  <div
                    key={todo.id}
                    className={cx(
                      'flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[6px] border transition-colors',
                      todo.completed ? 'bg-(--nv-canvas) border-(--nv-border)' : 'bg-(--nv-surface) border-(--nv-border) hover:border-(--nv-border)',
                    )}>
                    <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer select-none">
                      <input type="checkbox" checked={todo.completed} onChange={() => act((d, at) => toggleTodo(d, todo.id, !todo.completed, at))} className="w-4 h-4 rounded-[5px] border-(--nv-border) accent-[var(--nerve-primary)] cursor-pointer" />
                      <span className={cx('text-[13px] break-words', todo.completed ? 'line-through text-(--nv-faint)' : 'text-(--nv-ink) font-medium')}>{todo.title}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => act((d) => removeTodo(d, todo.id), 'To-do deleted.')}
                      aria-label={`Delete ${todo.title}`}
                      className="grid place-items-center w-8 h-8 -my-1 rounded-[5px] text-(--nv-faint) hover:text-(--nv-dc2626) hover:bg-(--nv-fef2f2) transition-colors cursor-pointer shrink-0"
                      title="Delete to-do">
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {now.getDate() >= 20 && !data.self.some((x) => x.user_id === me.id && x.month === now.getMonth() + 1 && x.year === now.getFullYear()) && (
          <div className="rounded-[6px] bg-[var(--nerve-primary-soft)] border border-[var(--nerve-primary-soft-border)] p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Award className="w-4 h-4 text-[var(--nerve-primary)] shrink-0" strokeWidth={1.75} />
              <p className="text-[12px] text-[var(--nerve-primary-text)] font-medium">Self Appraisal Window is open for {MONTHS[now.getMonth()]}</p>
            </div>
            <button type="button" onClick={() => { onClose(); go('/branding/user?tab=self-appraisal'); }} className={cx(TEXT_LINK, 'shrink-0')}>Start</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
