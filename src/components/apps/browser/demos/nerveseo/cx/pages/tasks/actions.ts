import type { CxData } from "../../store";
import { AppError, edit, get, logged, me, newId, nowIso, run } from "../../data/common";
import { logEvent } from "../../data/events";
import { handOff, newTask, note, updateTickets } from "../../data/tickets";
import { classificationPath } from "../../model/admin/pure/fields";
import { type TaskInput } from "../../model/ops/tasks";

const label = (d: CxData, id: string | null | undefined) => (id ? classificationPath(d.settings.classes, id).join(" › ") : "");
const taskOr = (id: string) => {
  const k = get().tasks.find((x) => x.id === id);
  if (!k) throw new AppError("Task not found.");
  return k;
};
export const createTaskAction = (_brand: string, input: TaskInput) =>
  run(() => {
    if (!input.title.trim()) throw new AppError("Give the task a title.");
    const d = get(), task = newTask(d, { title: input.title.trim().slice(0, 200), description: input.description?.trim() ?? "", status: input.status ?? "open", priority: input.priority ?? "normal", due_at: input.dueAt ? new Date(input.dueAt).toISOString() : null, remind_minutes: input.remindMinutes ?? 60, assignee_id: input.assigneeId === undefined ? d.me : input.assigneeId, ticket_id: input.ticketId ?? null, classification_path: label(d, input.classificationId) });
    edit((x) => {
      const next = logged({ ...x, tasks: [task, ...x.tasks] }, "Tasks", "Created a task", task.title, "/cx/tasks?view=all");
      return task.ticket_id ? logEvent(next, task.ticket_id, me(x).name, "task", `created task "${task.title}"`) : next;
    });
    return { id: task.id, number: task.number };
  });
export const updateTaskAction = (_brand: string, id: string, p: Partial<TaskInput>) =>
  run(() => {
    const old = taskOr(id), now = nowIso();
    if (p.title !== undefined && !p.title.trim()) throw new AppError("Give the task a title.");
    edit((d) => {
      const status = p.status ?? old.status, done = status === "done" || status === "cancelled";
      const next = { ...old, title: p.title?.trim() ?? old.title, description: p.description ?? old.description, status, priority: p.priority ?? old.priority, due_at: p.dueAt === undefined ? old.due_at : p.dueAt ? new Date(p.dueAt).toISOString() : null, remind_minutes: p.remindMinutes ?? old.remind_minutes, assignee_id: p.assigneeId === undefined ? old.assignee_id : p.assigneeId, ticket_id: p.ticketId === undefined ? old.ticket_id : p.ticketId, classification_path: p.classificationId === undefined ? old.classification_path : label(d, p.classificationId), updated_at: now, completed_at: done ? (old.completed_at ?? now) : null };
      const data = logged({ ...d, tasks: d.tasks.map((k) => (k.id === id ? next : k)) }, "Tasks", p.status === "done" ? "Completed a task" : "Changed a task", next.title, "/cx/tasks?view=all");
      return next.ticket_id && p.status ? logEvent(data, next.ticket_id, me(d).name, "task", `task "${next.title}" → ${status.replace("_", " ")}`) : data;
    });
    return null;
  });
export const commentTaskAction = (_brand: string, id: string, body: string) =>
  run(() => {
    if (!body.trim()) throw new AppError("Write a comment first.");
    taskOr(id);
    edit((d) => ({ ...d, tasks: d.tasks.map((k) => (k.id === id ? { ...k, updated_at: nowIso(), comments: [...k.comments, { id: newId(), author: me(d).name, body: body.trim(), created_at: nowIso() }] } : k)) }));
    return null;
  });
export const deleteTaskAction = (_brand: string, id: string) => run(() => (edit((d) => logged({ ...d, tasks: d.tasks.filter((k) => k.id !== id) }, "Tasks", "Deleted a task", d.tasks.find((k) => k.id === id)?.title)), null));
/** Answers whoever handed the ticket over: the ticket and a task go back to them. */
export const respondToAssignerAction = (_brand: string, taskId: string, text: string) =>
  run(() => {
    const k = taskOr(taskId), d = get(), to = d.agents.find((a) => a.name === k.created_by), body = text.trim();
    if (!body) throw new AppError("Write your response first.");
    if (k.source !== "handoff" || !k.ticket_id) throw new AppError("This task isn't an assigned ticket.");
    if (k.assignee_id !== d.me) throw new AppError("Only the person the ticket was assigned to can respond.");
    if (k.completed_at) throw new AppError("This task is already completed.");
    if (!to || to.id === d.me) throw new AppError("There's nobody to respond to on this ticket.");
    edit((x) => {
      const told = note({ ...x, tasks: x.tasks.map((t) => (t.id === taskId ? { ...t, status: "done" as const, completed_at: nowIso(), updated_at: nowIso() } : t)) }, k.ticket_id!, `Response to ${to.name}: ${body}`);
      return handOff(logEvent(updateTickets(told, [k.ticket_id!], { assignee_id: to.id }), k.ticket_id!, me(x).name, "handoff", `responded to ${to.name} and handed the ticket back`), [k.ticket_id!], to.id, body);
    });
    return null;
  });
