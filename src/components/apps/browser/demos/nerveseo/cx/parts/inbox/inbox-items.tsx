"use client";

import { AlarmClock, ArrowUpRight, Expand, GitBranch, Paperclip } from "lucide-react";
import { cn } from "@/lib/cn";
import Link from "../../shim/link";
import { Checkbox } from "../../ui/input";
import { publicLink } from "../../model/inbox/links";
import { crmLabel, toPlainText } from "../../model/inbox/model";
import type { TicketListRow } from "../../model/inbox/store";
import { dateTimeLabel } from "../../base/format";
import { Ago, SlaChip } from "./time";
import { Avatar, ChannelIcon, PriorityBadge, StatusBadge } from "./ui";

type ItemProps = { t: TicketListRow; active: boolean; checked: boolean; onCheck: (v: boolean) => void; href: string; full: string };
function Flags({ t }: { t: TicketListRow }) {
  return (
    <>
      {t.has_attachment && <span title="Has attachments"><Paperclip className="h-3 w-3 text-text-3" /></span>}
      {t.escalated_at && <span title="Escalated"><ArrowUpRight className="h-3 w-3 text-serious-ink" /></span>}
      {t.next_reminder && <span title={`Reminder ${dateTimeLabel(t.next_reminder)}`}><AlarmClock className="h-3 w-3 text-warning-ink" /></span>}
      {(t.parent_id || t.children > 0) && <span title={t.parent_id ? "Child ticket" : `${t.children} child tickets`}><GitBranch className="h-3 w-3 text-text-3" /></span>}
    </>
  );
}
function FullLink({ href }: { href: string }) {
  return <Link href={href} className="shrink-0 self-start rounded p-1 text-text-3 opacity-60 hover:bg-surface-3 hover:text-text hover:opacity-100 group-hover:opacity-100" title="Open One Ticket View" aria-label="Open One Ticket View"><Expand className="h-3.5 w-3.5" /></Link>;
}
export function TicketItem({ t, active, checked, onCheck, href, full }: ItemProps) {
  const unanswered = t.last_direction === "in" && !["solved", "closed", "ignored"].includes(t.crm_status);
  return (
    <li data-selected={active || undefined} className={cn("group flex gap-2.5 border-b border-border px-3 py-2.5", active ? "bg-brand-soft" : "hover:bg-surface-2")}>
      <Checkbox checked={checked} onChange={(e) => onCheck(e.target.checked)} className="mt-0.5" aria-label={`Select ticket ${t.number}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <ChannelIcon kind={t.channel_kind} className="text-text-3" />
          <Link href={href} scroll={false} className={cn("min-w-0 flex-1 truncate text-[14px] text-text", unanswered && "font-semibold")}>{t.contact_name || t.contact_email || "Unknown"}</Link>
          <Flags t={t} />
          <Ago href={publicLink({ threadKey: t.external_thread_id, mentionUrl: t.mention_url, postUrl: t.post_url, firstBody: t.first_body })} iso={t.last_at ?? t.updated_at} className="shrink-0 text-[12.5px] text-text-3" />
        </div>
        <Link href={href} scroll={false} className="block">
        <div className={cn("mt-0.5 truncate text-[14px]", unanswered ? "font-medium text-text" : "text-text-2")}>
          <span className="text-text-3">#{t.number}</span> {t.subject}
        </div>
        {t.last_body && <div className="mt-0.5 truncate text-[13px] text-text-3">{t.last_direction === "out" ? "You: " : ""}{toPlainText(t.last_body)}</div>}
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <StatusBadge status={t.crm_status} />
          <PriorityBadge priority={t.priority} />
          {t.severity && <span className="rounded border border-border px-1 text-[12px] text-text-2">{t.severity}</span>}
          {t.assignee_name ? <span className="text-[12.5px] text-text-3">{t.assignee_name}</span> : !["solved", "closed", "ignored"].includes(t.crm_status) && <span className="text-[12.5px] text-warning-ink">Unassigned</span>}
          {t.team && <span className="text-[12.5px] text-text-3">· {t.team}</span>}
          {t.tags.slice(0, 2).map((g, i) => <span key={`${g}-${i}`} className="rounded bg-surface-3 px-1.5 text-[12px] text-text-2">{g}</span>)}
          <span className="ml-auto"><SlaChip ticket={t} /></span>
        </div>
        </Link>
      </div>
      <FullLink href={full} />
    </li>
  );
}

export function ChatItem({ t, active, checked, onCheck, href, full }: ItemProps) {
  const unanswered = t.last_direction === "in" && !["solved", "closed", "ignored"].includes(t.crm_status);
  return (
    <li data-selected={active || undefined} className={cn("group flex items-center gap-2 border-b border-border px-3 py-2", active ? "bg-brand-soft" : "hover:bg-surface-2")}>
      <Checkbox checked={checked} onChange={(e) => onCheck(e.target.checked)} aria-label={`Select ticket ${t.number}`} />
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Link href={href} scroll={false} className="relative">
          <Avatar name={t.contact_name || t.contact_email || "?"} className="h-9 w-9" />
          <span className="absolute -right-0.5 -bottom-0.5 rounded-full border border-border bg-surface p-0.5"><ChannelIcon kind={t.channel_kind} className="h-3 w-3 text-text-2" /></span>
        </Link>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <Link href={href} scroll={false} className={cn("min-w-0 flex-1 truncate text-[14px] text-text", unanswered && "font-semibold")}>{t.contact_name || t.contact_email || "Unknown"}</Link>
            <Flags t={t} />
            <Ago href={publicLink({ threadKey: t.external_thread_id, mentionUrl: t.mention_url, postUrl: t.post_url, firstBody: t.first_body })} iso={t.last_at ?? t.updated_at} className="shrink-0 text-[12px] text-text-3" />
          </span>
          <Link href={href} scroll={false} className="flex items-center gap-1.5">
            <span className={cn("min-w-0 flex-1 truncate text-[13.5px]", unanswered ? "text-text" : "text-text-3")}>{t.last_direction === "out" ? "You: " : ""}{t.last_body ? toPlainText(t.last_body) : t.subject}</span>
            {unanswered && <span className="h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Awaiting reply" />}
            <span className="shrink-0 text-[12px] text-text-3">{crmLabel(t.crm_status)}</span>
          </Link>
        </span>
      </div>
      <FullLink href={full} />
    </li>
  );
}
