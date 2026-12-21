"use client";
import { ListTodo } from "lucide-react";
import { type Person } from "@/lib/demos/nerve-dept-branding-types";
import { dayMonth, useData } from "../host";
import { Badge, cx, DotItem, DS, EmptyState, MiniStat, Modal } from "../parts/admin";

/** The to-dos one person keeps in their Today's Schedule, to read. */
export function MemberTodos({ member, onClose }: { member: Person; onClose: () => void }) {
  const todos = useData((d) => d.todos.filter((t) => t.user_id === member.id));
  const done = todos.filter((t) => t.completed).length, dated = todos.filter((t) => !t.completed && t.due_date).length;
  return (
    <Modal title={`${member.full_name}: Schedule and To-Dos`} subtitle="Tasks this member keeps in Today&rsquo;s Schedule" onClose={onClose} size="lg" footer={<button type="button" onClick={onClose} className={cx(DS.btn, DS.btnSecondary)}>Close</button>}>
      <div className="grid grid-cols-3 gap-2 mb-5">
        <MiniStat dot="bg-(--nv-10b981)" n={done} label="Completed" />
        <MiniStat dot="bg-[var(--nerve-primary)]" n={dated} label="Scheduled" />
        <MiniStat dot="bg-(--nv-faint)" n={todos.length - done - dated} label="Pending" />
      </div>
      {!todos.length ? <EmptyState icon={ListTodo} title="No to-dos yet" body="This member has not added any to-dos to their schedule." /> : (
        <ul className="divide-y divide-(--nv-border)">
          {todos.map((t) => (
            <DotItem key={t.id} title={<span className={t.completed ? "line-through text-(--nv-faint)" : undefined}>{t.title}</span>}
              meta={[`Added ${dayMonth(t.created_at)}`, t.completed_at && `Done ${dayMonth(t.completed_at)}`, t.due_date && `Due ${dayMonth(t.due_date)}`].filter(Boolean).join(" · ")}
              trailing={t.completed ? <Badge tone="success">Completed</Badge> : t.due_date ? <Badge tone="info">Scheduled</Badge> : <Badge>Pending</Badge>} />
          ))}
        </ul>
      )}
    </Modal>
  );
}
