"use client";

import { useBrand, useData } from "../../data/common";
import { NotificationFilters } from "../../parts/settings/notification-filters";
import { NotificationList } from "../../parts/settings/notification-list";
import { Page, PageHeader } from "../../shell/page";
import Link from "../../shim/link";
import { useQuery } from "../../shim/nav";
import { buttonClass } from "../../ui/button";
import { Card } from "../../ui/card";
import { matches, type NotificationFilter } from "./actions";

const PAGE_SIZE = 30;
const LABELS: Record<string, string> = { publishing: "Publishing", crisis: "Crisis", review: "Reviews", trending: "Trending", quality: "Quality", mention: "Mentions", task: "Tasks", ticket: "Tickets", sla: "SLA", alert: "Alerts", listening: "Listening", reminder: "Reminders", report: "Reports" };

export default function NotificationsPage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const filter: NotificationFilter = { tool: sp.tool, project: sp.project, severity: sp.severity, unread: sp.unread === "1" || undefined };
  const list = d.notices.filter(matches(filter)), page = Math.max(1, Math.floor(Number(sp.page) || 1)), pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const tools = [...new Set(d.notices.map((n) => n.kind))].map((id) => ({ id, label: LABELS[id] ?? id, total: d.notices.filter((n) => n.kind === id).length }));
  const href = (n: number) => `/cx/notifications?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(sp).filter(([, v]) => v)) as Record<string, string>), page: String(n) })}`;
  const items = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((n) => ({ id: n.id, tool: n.kind, severity: n.severity, title: n.title, body: n.body, link: n.link, read: n.read, projectName: brand.name, createdAt: n.created_at }));
  return (
    <Page wide>
      <PageHeader title="Notifications" />
      <Card>
        <NotificationFilters tools={tools} projects={[{ id: brand.id, name: brand.name }]} />
        <div className="border-t border-border">
          <NotificationList items={items} toolLabels={LABELS} filter={filter} filtered={!!(filter.tool || filter.project || filter.severity || filter.unread)} emptyAll={!d.notices.length} />
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-[14px] text-text-2">
            <span>{list.length.toLocaleString()} notifications · Page {page} of {pages}</span>
            <div className="flex gap-2">{page > 1 && <Link className={buttonClass("secondary", "sm")} href={href(page - 1)}>Previous</Link>}{page < pages && <Link className={buttonClass("secondary", "sm")} href={href(page + 1)}>Next</Link>}</div>
          </div>
        )}
      </Card>
    </Page>
  );
}
