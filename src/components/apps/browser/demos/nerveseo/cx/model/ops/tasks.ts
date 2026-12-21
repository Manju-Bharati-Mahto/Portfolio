import type { CxTask } from "@/lib/demos/nerveseo-cx";
import { agentName } from "../../data/common";
import type { CxData } from "../../store";

export type Task = Omit<CxTask, "comments" | "created_by"> & {
  reminded_at: string | null; assignee_name: string | null; classification_id: string | null; ticket_number: number | null; ticket_subject: string | null; contact_id: string | null; contact_name: string | null; created_by: string | null; created_by_name: string;
};
export type TaskInput = { title: string; description?: string; status?: CxTask["status"]; priority?: CxTask["priority"]; dueAt?: string | null; remindMinutes?: number; assigneeId?: string | null; classificationId?: string | null; ticketId?: string | null };
export type TaskView = "mine" | "all" | "overdue" | "today" | "created" | "done";
export const TASK_VIEWS: { id: TaskView; label: string }[] = [
  { id: "mine", label: "My tasks" },
  { id: "today", label: "Due today" },
  { id: "overdue", label: "Overdue" },
  { id: "created", label: "Created by me" },
  { id: "all", label: "All tasks" },
  { id: "done", label: "Completed" },
];
const over = (k: { status: string }) => k.status === "done" || k.status === "cancelled";

function toTask(d: CxData, k: CxTask): Task {
  const t = d.tickets.find((x) => x.id === k.ticket_id), c = d.contacts.find((x) => x.id === t?.contact_id), { created_by, ...rest } = k;
  return { ...rest, reminded_at: null, assignee_name: agentName(d, k.assignee_id), classification_id: null, ticket_number: t?.number ?? null, ticket_subject: t?.subject ?? null, contact_id: c?.id ?? null, contact_name: c?.name ?? null, created_by: d.agents.find((a) => a.name === created_by)?.id ?? null, created_by_name: created_by };
}
function inView(d: CxData, k: Task, view: TaskView, now: number) {
  switch (view) {
    case "mine": return k.assignee_id === d.me && !over(k);
    case "overdue": return !!k.due_at && Date.parse(k.due_at) < now && !over(k);
    case "today": return !!k.due_at && new Date(k.due_at).toDateString() === new Date(now).toDateString() && !over(k);
    case "created": return k.created_by === d.me;
    case "done": return over(k);
    default: return true;
  }
}
const RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
export function listTasks(d: CxData, f: { view?: TaskView; q?: string; status?: string; priority?: string; assignee?: string; ticketId?: string; source?: "handoff" | "other" } = {}, now = Date.now()): Task[] {
  const q = (f.q ?? "").trim().toLowerCase();
  return d.tasks.map((k) => toTask(d, k))
    .filter((k) => (f.ticketId ? k.ticket_id === f.ticketId : inView(d, k, f.view ?? "mine", now)) && (!f.source || (f.source === "handoff") === (k.source === "handoff")) && (!f.status || k.status === f.status) && (!f.priority || k.priority === f.priority) && (!f.assignee || (f.assignee === "none" ? !k.assignee_id : k.assignee_id === f.assignee)) && (!q || [k.title, k.description, k.classification_path, k.ticket_subject].some((x) => x?.toLowerCase().includes(q))))
    .sort((a, b) => Number(over(a)) - Number(over(b)) || (a.due_at ?? "~").localeCompare(b.due_at ?? "~") || RANK[a.priority] - RANK[b.priority] || b.created_at.localeCompare(a.created_at));
}
export function taskCounts(d: CxData, now = Date.now()) {
  const all = d.tasks.map((k) => toTask(d, k));
  return Object.fromEntries(TASK_VIEWS.map((v) => [v.id, all.filter((k) => inView(d, k, v.id, now)).length])) as Record<TaskView, number>;
}
export function getTask(d: CxData, id: string) {
  const k = d.tasks.find((x) => x.id === id);
  if (!k) return null;
  const events = [{ id: `${k.id}-made`, actor: k.created_by, kind: "create", detail: "created the task", created_at: k.created_at }, ...k.comments.map((c) => ({ id: c.id, actor: c.author, kind: "comment", detail: c.body, created_at: c.created_at })), ...(k.completed_at ? [{ id: `${k.id}-done`, actor: agentName(d, k.assignee_id) ?? k.created_by, kind: "update", detail: "completed the task", created_at: k.completed_at }] : [])];
  return { task: toTask(d, k), events: events.sort((a, b) => b.created_at.localeCompare(a.created_at)) };
}
