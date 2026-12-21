"use client";

import { allRows } from "../../model/inbox/store";
import { useBrand, useData } from "../../data/common";
import { useQuery } from "../../shim/nav";
import { BrandSwitcher } from "../../parts/brand-switcher";
import { AssignedTickets } from "../../parts/ops/assigned-tickets";
import { TasksClient } from "../../parts/ops/tasks-client";
import { streamPageData } from "../../model/inbox/page-data";
import { ticketCard } from "../../model/inbox/stream";
import { Page, PageHeader } from "../../shell/page";
import { Metric, MetricStrip } from "../../ui/metric";
import { TabsNav } from "../../ui/tabs";
import { getTask, listTasks, taskCounts, TASK_VIEWS, type TaskView } from "../../model/ops/tasks";
import { num } from "../../base/format";


export default function TasksPage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const crumbs = [{ label: "CX" }, { label: "Tasks" }];
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const view = (TASK_VIEWS.some((v) => v.id === s("view")) ? s("view") : "mine") as TaskView;
  const filters = { view, q: s("q"), status: s("status"), priority: s("priority"), assignee: s("assignee") };

  const cardsToo = view !== "done";
  const tasks = listTasks(d, { ...filters, source: cardsToo ? "other" : undefined }), handed = cardsToo ? listTasks(d, { ...filters, source: "handoff" }) : [], counts = taskCounts(d), all = new Map(allRows(d).map((r) => [r.id, r]));
  const openHanded = handed.filter((k) => k.ticket_id && !["done", "cancelled"].includes(k.status));
  const ctx = streamPageData(d).ctx;
  const cards = openHanded.flatMap((k) => {
    const row = all.get(k.ticket_id!);
    if (!row) return [];
    return [{ ...ticketCard(row), key: `k:${k.id}`, assigned: { taskId: k.id, fromId: k.created_by, fromName: k.created_by_name || "a teammate", toId: k.assignee_id, toName: k.assignee_name, note: k.handoff_note || null } }];
  });
  const base = `/cx/tasks?brand=${brand.id}`;
  return (
    <Page>
      <PageHeader
        title="Tasks"
        subject={brand.name}
        breadcrumbs={crumbs}
        description="CRM tasks for follow-ups: standalone or created from a ticket, with due dates, reminders, assignees, priority and classification. Changes show up in the linked ticket's activity."
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      <MetricStrip className="mb-4 grid-cols-2 divide-y-0 csm:grid-cols-none">
        <Metric label="My open tasks" value={num(counts.mine)} size="sm" href={`${base}&view=mine`} />
        <Metric label="Due today" value={num(counts.today)} size="sm" href={`${base}&view=today`} />
        <Metric label="Overdue" value={num(counts.overdue)} size="sm" href={`${base}&view=overdue`} info="Open tasks past their due time (all assignees)." />
        <Metric label="Created by me" value={num(counts.created)} size="sm" href={`${base}&view=created`} />
        <Metric label="Completed" value={num(counts.done)} size="sm" href={`${base}&view=done`} />
      </MetricStrip>
      <TabsNav param="view" className="mb-3" items={TASK_VIEWS.map((v) => ({ href: `${base}&view=${v.id}`, label: v.label, count: counts[v.id], match: v.id }))} />
      {cards.length > 0 && <AssignedTickets ctx={ctx} cards={cards} title={view === "mine" ? "Tickets assigned to you" : "Assigned tickets"} />}
      <TasksClient
        brand={brand.id}
        me={ctx.me}
        role={brand.role}
        view={view}
        filters={{ q: filters.q ?? "", status: filters.status ?? "", priority: filters.priority ?? "", assignee: filters.assignee ?? "" }}
        tasks={tasks}
        agents={ctx.agents.map((a) => ({ id: a.id, name: a.name }))}
        tree={d.settings.classes}
        open={s("task") ? getTask(d, s("task")!) : null}
        withCards={cards.length > 0}
      />
    </Page>
  );
}
