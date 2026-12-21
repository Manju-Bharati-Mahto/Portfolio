import { NetworkIcon } from "../network-icon";
import type { ReactNode } from "react";
import { Badge, type Tone } from "../../ui/badge";
import { channelInfo } from "../../model/channels";
import { CRM_STATUSES, crmLabel } from "../../model/inbox/model";
import { cn } from "@/lib/cn";

export function ChannelIcon({ kind, className }: { kind: string; className?: string }) {
  return <NetworkIcon kind={kind} className={className} />;
}
export const channelLabel = (kind: string) => channelInfo(kind)?.name ?? (kind === "phone" ? "Phone" : kind === "other" ? "Other" : kind);

export const STATUS_TONE: Record<string, Tone> = {
  new: "brand", open: "info", assigned: "info", wip: "serious", responded: "neutral", reopened: "critical", follow_up: "warning", pending: "warning", on_hold: "neutral", solved: "good", closed: "neutral", ignored: "neutral",
};
export const PRIORITY_TONE: Record<string, Tone> = { low: "neutral", normal: "neutral", high: "warning", urgent: "critical" };
export const SENTIMENT_TONE: Record<string, Tone> = { positive: "good", neutral: "neutral", negative: "critical", mixed: "warning" };
export const statusLabel = (s: string) => crmLabel(s);

export const StatusBadge = ({ status }: { status: string }) => <Badge tone={STATUS_TONE[status] ?? "neutral"} title={CRM_STATUSES.find((x) => x.id === status)?.hint}>{statusLabel(status)}</Badge>;
export const PriorityBadge = ({ priority }: { priority: string }) => (priority === "normal" ? null : <Badge tone={PRIORITY_TONE[priority]}>{priority[0].toUpperCase() + priority.slice(1)}</Badge>);
export const SentimentBadge = ({ sentiment }: { sentiment: string | null }) => (sentiment ? <Badge tone={SENTIMENT_TONE[sentiment] ?? "neutral"}>{sentiment[0].toUpperCase() + sentiment.slice(1)}</Badge> : null);

export function Avatar({ name, className }: { name: string; className?: string; src?: string | null }) {
  const initials = (name || "?").split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";
  return <span className={cn("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-semibold text-link", className)} aria-hidden>{initials}</span>;
}

export function KeyValue({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1 text-[13.5px]">
      <span className="shrink-0 text-text-3">{label}</span>
      <span className="min-w-0 text-right text-text">{children}</span>
    </div>
  );
}
